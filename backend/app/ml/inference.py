"""
Inference Service for Neural Tabular Risk Model.
Loads pre-trained model and scaler, performs validation, inference, and local feature attribution.
"""

import os
import json
import pickle
import logging
from typing import Dict, Any, List, Tuple
import numpy as np
import pandas as pd

logger = logging.getLogger("InferenceService")

ARTIFACTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "artifacts"))

class NeuralInferenceService:
    _instance = None

    def __init__(self):
        self.model = None
        self.baseline_model = None
        self.scaler = None
        self.feature_names = []
        self.classes = []
        self._load_artifacts()

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = NeuralInferenceService()
        return cls._instance

    def _load_artifacts(self):
        try:
            model_path = os.path.join(ARTIFACTS_DIR, "neural_mlp_model.pkl")
            baseline_path = os.path.join(ARTIFACTS_DIR, "baseline_neural_model.pkl")
            scaler_path = os.path.join(ARTIFACTS_DIR, "scaler.pkl")
            features_path = os.path.join(ARTIFACTS_DIR, "feature_names.json")
            labels_path = os.path.join(ARTIFACTS_DIR, "label_encoder.json")

            with open(model_path, "rb") as f:
                self.model = pickle.load(f)

            if os.path.exists(baseline_path):
                with open(baseline_path, "rb") as f:
                    self.baseline_model = pickle.load(f)

            with open(scaler_path, "rb") as f:
                self.scaler = pickle.load(f)

            with open(features_path, "r", encoding="utf-8") as f:
                self.feature_names = json.load(f)

            with open(labels_path, "r", encoding="utf-8") as f:
                label_meta = json.load(f)
                self.classes = label_meta["classes"]

            logger.info("Neural model and preprocessing artifacts successfully loaded into memory.")
        except Exception as e:
            logger.error(f"Failed to load ML artifacts from {ARTIFACTS_DIR}: {e}")
            raise

    def predict(self, feature_dict: Dict[str, Any]) -> Dict[str, Any]:
        """
        Runs neural model inference on input features.
        Returns:
            - predicted_class: str
            - confidence: float
            - class_probabilities: Dict[str, float]
            - feature_contributions: List[Dict[str, Any]]
        """
        # Validate and assemble vector
        x_raw = []
        for name in self.feature_names:
            if name not in feature_dict:
                raise ValueError(f"Missing required feature: '{name}'")
            x_raw.append(float(feature_dict[name]))

        x_df = pd.DataFrame([x_raw], columns=self.feature_names)
        x_scaled = self.scaler.transform(x_df)

        probas = self.model.predict_proba(x_scaled)[0]
        pred_idx = int(np.argmax(probas))
        pred_class = self.classes[pred_idx]
        confidence = float(probas[pred_idx])

        class_probabilities = {
            self.classes[i]: round(float(probas[i]), 4)
            for i in range(len(self.classes))
        }

        # Calculate local feature attribution via perturbation sensitivity
        feature_contributions = self._compute_local_importance(x_raw, x_scaled, pred_idx)

        return {
            "predicted_class": pred_class,
            "confidence": round(confidence, 4),
            "class_probabilities": class_probabilities,
            "feature_contributions": feature_contributions
        }

    def predict_baseline(self, feature_dict: Dict[str, Any]) -> Dict[str, Any]:
        """Runs baseline model inference."""
        if self.baseline_model is None:
            raise RuntimeError("Baseline model not loaded.")

        x_raw = [float(feature_dict[name]) for name in self.feature_names]
        x_scaled = self.scaler.transform([x_raw])

        probas = self.baseline_model.predict_proba(x_scaled)[0]
        pred_idx = int(np.argmax(probas))
        pred_class = self.classes[pred_idx]
        confidence = float(probas[pred_idx])

        return {
            "predicted_class": pred_class,
            "confidence": round(confidence, 4),
            "class_probabilities": {
                self.classes[i]: round(float(probas[i]), 4)
                for i in range(len(self.classes))
            }
        }

    def _compute_local_importance(self, x_raw: List[float], x_scaled: np.ndarray, pred_idx: int) -> List[Dict[str, Any]]:
        """
        Calculates local feature sensitivity by perturbing each scaled feature
        and measuring impact on predicted class probability.
        """
        base_proba = self.model.predict_proba(x_scaled)[0, pred_idx]
        contributions = []

        delta = 0.25 # standard perturbation in z-space
        for i, f_name in enumerate(self.feature_names):
            x_pert = x_scaled.copy()
            x_pert[0, i] += delta
            pert_proba = self.model.predict_proba(x_pert)[0, pred_idx]
            impact = float(pert_proba - base_proba) / delta

            contributions.append({
                "feature_name": f_name,
                "feature_value": round(float(x_raw[i]), 3),
                "importance_score": round(abs(impact), 4),
                "direction": "RISK_INCREASING" if impact > 0 else "RISK_DECREASING"
            })

        # Sort by magnitude of importance descending
        contributions.sort(key=lambda item: item["importance_score"], reverse=True)
        return contributions
