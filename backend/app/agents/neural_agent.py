"""
Agent 1: Neural Analysis Agent.
Responsible for:
- Validating physical and statistical boundaries of input features
- Executing trained Tabular MLP inference
- Outputting predicted risk category, confidence, and class probabilities
- Calculating local feature attribution rankings
"""

import time
import logging
from typing import Dict, Any, List
from ..ml.inference import NeuralInferenceService

logger = logging.getLogger("NeuralAnalysisAgent")

# Valid physical domain boundaries for sanity checks
FEATURE_BOUNDS = {
    "crime_density_score": (0.0, 100.0),
    "violent_crime_ratio": (0.0, 1.0),
    "lighting_level": (0.0, 1.0),
    "emergency_response_time_min": (1.0, 60.0),
    "community_incident_score": (0.0, 100.0),
    "police_presence_score": (0.0, 100.0),
    "commercial_density_score": (0.0, 100.0),
    "hour_of_day": (0, 23),
    "is_weekend": (0, 1),
    "location_vulnerability_score": (0.0, 1.0)
}

class NeuralAnalysisAgent:
    """Agent executing neural network prediction and feature attribution."""

    def __init__(self, inference_service: NeuralInferenceService = None):
        self.inference_service = inference_service or NeuralInferenceService.get_instance()
        self.agent_name = "NeuralAnalysisAgent"

    def run(self, input_features: Dict[str, Any]) -> Dict[str, Any]:
        start_time = time.perf_counter()
        logger.info(f"[{self.agent_name}] Beginning neural analysis execution...")

        # 1. Feature Boundary Validation
        validation_warnings = []
        clean_features = {}
        for feat_name, (min_val, max_val) in FEATURE_BOUNDS.items():
            if feat_name not in input_features:
                raise ValueError(f"Input feature missing required domain variable: '{feat_name}'")
            try:
                val = float(input_features[feat_name])
            except (ValueError, TypeError):
                raise ValueError(f"Feature '{feat_name}' must be numeric, got {input_features[feat_name]}")

            if val < min_val or val > max_val:
                validation_warnings.append(
                    f"Feature '{feat_name}' value {val} is outside standard empirical bounds [{min_val}, {max_val}]."
                )
            clean_features[feat_name] = val

        # 2. Run Inference
        try:
            inference_result = self.inference_service.predict(clean_features)
        except Exception as e:
            logger.error(f"[{self.agent_name}] Inference error: {e}")
            raise RuntimeError(f"Neural inference failed: {e}")

        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

        output_payload = {
            "agent": self.agent_name,
            "status": "SUCCESS",
            "predicted_class": inference_result["predicted_class"],
            "confidence": inference_result["confidence"],
            "class_probabilities": inference_result["class_probabilities"],
            "feature_contributions": inference_result["feature_contributions"],
            "validation_warnings": validation_warnings,
            "duration_ms": duration_ms
        }

        logger.info(
            f"[{self.agent_name}] Completed in {duration_ms}ms. "
            f"Prediction: {output_payload['predicted_class']} (Confidence: {output_payload['confidence']:.2%})"
        )
        return output_payload
