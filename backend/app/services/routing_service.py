"""
Geospatial Safe Route Analysis Service.
Interfaces with official OpenStreetMap OSRM API to fetch genuine road geometries,
evaluates localized segment-by-segment risk using Neural Model + Symbolic Rules,
and generates safer route alternatives.
"""

import os
import json
import logging
import math
from typing import Dict, Any, List, Optional
import requests
import pandas as pd
import numpy as np

from ..core.config import settings
from ..ml.inference import NeuralInferenceService
from ..rules.engine import SymbolicRuleEngine

logger = logging.getLogger("RoutingService")

SEVERITY_WEIGHTS = {
    "LOW": 0.20,
    "MEDIUM": 0.45,
    "HIGH": 0.75,
    "CRITICAL": 0.95
}

class RoutingService:
    def __init__(self):
        self.osrm_url = settings.OSRM_ROUTING_URL
        self.inference_service = NeuralInferenceService.get_instance()
        self.rule_engine = SymbolicRuleEngine()
        self._load_spatial_reference_data()

    def _load_spatial_reference_data(self):
        """Loads spatial reference points from processed Chicago dataset for neighborhood lookups."""
        try:
            train_csv = os.path.join(settings.DATA_DIR, "processed", "train.csv")
            if os.path.exists(train_csv):
                self.spatial_df = pd.read_csv(train_csv)
                logger.info(f"Loaded {len(self.spatial_df)} spatial reference points for localized segment assessment.")
            else:
                self.spatial_df = pd.DataFrame()
        except Exception as e:
            logger.warning(f"Could not load spatial reference data: {e}")
            self.spatial_df = pd.DataFrame()

    def _estimate_segment_features(self, lat: float, lon: float, hour: int, is_weekend: int) -> Dict[str, float]:
        """
        Estimates local domain features at a coordinate point based on nearest real historical clusters.
        """
        if not self.spatial_df.empty and "latitude" in self.spatial_df.columns:
            # Euclidean approximation in small radius
            dists = (self.spatial_df["latitude"] - lat)**2 + (self.spatial_df["longitude"] - lon)**2
            nearest_idx = dists.idxmin()
            nearest = self.spatial_df.iloc[nearest_idx]

            crime_density = float(nearest.get("crime_density_score", 45.0))
            violent_ratio = float(nearest.get("violent_crime_ratio", 0.20))
            police_score = float(nearest.get("police_presence_score", 35.0))
            comm_score = float(nearest.get("commercial_density_score", 40.0))
        else:
            crime_density = 40.0
            violent_ratio = 0.20
            police_score = 40.0
            comm_score = 40.0

        # Adjust lighting based on hour
        if 7 <= hour <= 18:
            lighting = 0.90
        elif 19 <= hour <= 21 or 5 <= hour <= 6:
            lighting = 0.55
        else: # late night 22-04
            lighting = 0.25

        response_time = round(5.5 + (crime_density / 100.0) * 4.0 + (2.5 if (hour >= 23 or hour <= 4) else 0.5), 1)
        community_score = round(min(crime_density * 0.7 + violent_ratio * 30.0, 95.0), 1)
        vuln_score = 0.40 if comm_score >= 50.0 else 0.65

        return {
            "crime_density_score": crime_density,
            "violent_crime_ratio": violent_ratio,
            "lighting_level": lighting,
            "emergency_response_time_min": response_time,
            "community_incident_score": community_score,
            "police_presence_score": police_score,
            "commercial_density_score": comm_score,
            "hour_of_day": int(hour),
            "is_weekend": int(is_weekend),
            "location_vulnerability_score": vuln_score
        }

    def calculate_safe_route(
        self,
        origin_lat: float, origin_lon: float,
        dest_lat: float, dest_lon: float,
        origin_name: str, dest_name: str,
        travel_hour: int = 20,
        is_weekend: int = 0
    ) -> Dict[str, Any]:
        """
        Queries OSRM API for primary and alternative routes, calculates segment risk scores,
        and generates safe route recommendations.
        """
        logger.info(f"Querying OSRM routing from ({origin_lat}, {origin_lon}) to ({dest_lat}, {dest_lon})...")

        # Format: {lon1},{lat1};{lon2},{lat2}
        url = f"{self.osrm_url}/route/v1/driving/{origin_lon},{origin_lat};{dest_lon},{dest_lat}"
        params = {
            "overview": "full",
            "geometries": "geojson",
            "steps": "true",
            "alternatives": "true"
        }

        try:
            resp = requests.get(url, params=params, timeout=12)
            resp.raise_for_status()
            data = resp.json()
        except Exception as e:
            logger.error(f"OSRM routing request failed: {e}")
            raise RuntimeError(
                f"Failed to obtain route from OpenStreetMap routing service ({self.osrm_url}): {e}. "
                "Ensure network connectivity or configure a local OSRM instance."
            )

        if not data.get("routes"):
            raise ValueError("No valid driving route returned between provided coordinates.")

        routes_data = data["routes"]
        primary_raw = routes_data[0]

        # Analyze primary route
        primary_analyzed = self._analyze_single_route(primary_raw, travel_hour, is_weekend)

        # Check for alternative route if returned by OSRM
        alternative_analyzed = None
        if len(routes_data) > 1:
            alt_raw = routes_data[1]
            alternative_analyzed = self._analyze_single_route(alt_raw, travel_hour, is_weekend)

        # Determine recommendation
        if alternative_analyzed and alternative_analyzed["overall_risk_score"] < primary_analyzed["overall_risk_score"] - 0.05:
            # Alternative route is demonstrably safer!
            primary_analyzed["is_recommended"] = False
            alternative_analyzed["is_recommended"] = True
        else:
            primary_analyzed["is_recommended"] = True
            if alternative_analyzed:
                alternative_analyzed["is_recommended"] = False

        return {
            "route_id": f"route-{abs(hash(str(origin_lat)+str(dest_lat))) % 1000000}",
            "origin_name": origin_name,
            "dest_name": dest_name,
            "total_distance_km": primary_analyzed["distance_km"],
            "estimated_duration_min": primary_analyzed["duration_min"],
            "overall_risk_level": primary_analyzed["overall_risk_level"],
            "overall_risk_score": primary_analyzed["overall_risk_score"],
            "is_recommended": primary_analyzed["is_recommended"],
            "geometry": primary_analyzed["geometry"],
            "segments": primary_analyzed["segments"],
            "alternative_available": (alternative_analyzed is not None),
            "alternative_route": alternative_analyzed
        }

    def _analyze_single_route(self, route_obj: Dict[str, Any], travel_hour: int, is_weekend: int) -> Dict[str, Any]:
        distance_m = route_obj["distance"]
        duration_s = route_obj["duration"]
        coords = route_obj["geometry"]["coordinates"] # [[lon, lat], ...]

        # GeoJSON coordinates format is [lon, lat], convert to [lat, lon] for Leaflet
        leaflet_coords = [[c[1], c[0]] for c in coords]

        # Partition route into logical segments (e.g., sample ~8-12 segments along the trajectory)
        num_coords = len(coords)
        step = max(1, num_coords // 10)
        sample_indices = list(range(0, num_coords, step))
        if sample_indices[-1] != num_coords - 1:
            sample_indices.append(num_coords - 1)

        segments = []
        segment_risk_scores = []

        for i in range(len(sample_indices) - 1):
            start_pt = coords[sample_indices[i]]
            end_pt = coords[sample_indices[i+1]]
            mid_lat = (start_pt[1] + end_pt[1]) / 2.0
            mid_lon = (start_pt[0] + end_pt[0]) / 2.0

            seg_dist = (sample_indices[i+1] - sample_indices[i]) * (distance_m / max(1, num_coords))

            feat_dict = self._estimate_segment_features(mid_lat, mid_lon, travel_hour, is_weekend)

            # Evaluate with Neural model + Rule engine
            neural_res = self.inference_service.predict(feat_dict)
            symbolic_res = self.rule_engine.evaluate(feat_dict)

            # Fusion for segment
            pred_class = neural_res["predicted_class"]
            sym_decision = symbolic_res["symbolic_decision"]

            # Safety override if rule triggered high severity
            if symbolic_res["max_priority"] >= 80 and SEVERITY_WEIGHTS.get(sym_decision, 0) > SEVERITY_WEIGHTS.get(pred_class, 0):
                seg_risk_level = sym_decision
            else:
                seg_risk_level = pred_class

            seg_score = SEVERITY_WEIGHTS.get(seg_risk_level, 0.45)
            segment_risk_scores.append(seg_score)

            risk_factors = []
            if feat_dict["lighting_level"] < 0.35:
                risk_factors.append("Low environmental lighting")
            if feat_dict["crime_density_score"] > 60:
                risk_factors.append("Elevated incident density corridor")
            if feat_dict["violent_crime_ratio"] > 0.30:
                risk_factors.append("High violent incident historical prevalence")
            if not risk_factors:
                risk_factors.append("Nominal conditions; standard vigilance advised")

            segments.append({
                "segment_index": i + 1,
                "start_lat": start_pt[1],
                "start_lon": start_pt[0],
                "end_lat": end_pt[1],
                "end_lon": end_pt[0],
                "distance_m": round(seg_dist, 1),
                "segment_risk_level": seg_risk_level,
                "segment_risk_score": round(seg_score, 2),
                "risk_factors": risk_factors
            })

        avg_score = float(np.mean(segment_risk_scores)) if segment_risk_scores else 0.35
        if avg_score >= 0.70:
            overall_level = "CRITICAL"
        elif avg_score >= 0.50:
            overall_level = "HIGH"
        elif avg_score >= 0.32:
            overall_level = "MEDIUM"
        else:
            overall_level = "LOW"

        return {
            "distance_km": round(distance_m / 1000.0, 2),
            "duration_min": round(duration_s / 60.0, 1),
            "overall_risk_score": round(avg_score, 3),
            "overall_risk_level": overall_level,
            "geometry": leaflet_coords,
            "segments": segments
        }
