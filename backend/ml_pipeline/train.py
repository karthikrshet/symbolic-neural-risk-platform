"""
Model Training Pipeline.
Trains:
1. Primary Deep Tabular Multi-Layer Perceptron (NeuralTabularMLP)
2. Conventional Neural Baseline (BaselineNeuralModel)
Evaluates on held-out test set and saves real metrics, confusion matrices, and feature attributions.
"""

import os
import json
import pickle
import logging
import numpy as np
import pandas as pd
from datetime import datetime
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix
from sklearn.inspection import permutation_importance

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("ModelTrainer")

PROCESSED_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "processed"))
ARTIFACTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "artifacts"))

def train_and_evaluate():
    logger.info("Loading processed splits and artifacts...")
    train_df = pd.read_csv(os.path.join(PROCESSED_DIR, "train.csv"))
    val_df = pd.read_csv(os.path.join(PROCESSED_DIR, "val.csv"))
    test_df = pd.read_csv(os.path.join(PROCESSED_DIR, "test.csv"))

    with open(os.path.join(ARTIFACTS_DIR, "scaler.pkl"), "rb") as f:
        scaler = pickle.load(f)

    with open(os.path.join(ARTIFACTS_DIR, "feature_names.json"), "r", encoding="utf-8") as f:
        feature_names = json.load(f)

    with open(os.path.join(ARTIFACTS_DIR, "label_encoder.json"), "r", encoding="utf-8") as f:
        label_meta = json.load(f)

    classes = label_meta["classes"]

    X_train = scaler.transform(train_df[feature_names])
    y_train = train_df["target_encoded"].values

    X_val = scaler.transform(val_df[feature_names])
    y_val = val_df["target_encoded"].values

    X_test = scaler.transform(test_df[feature_names])
    y_test = test_df["target_encoded"].values

    # 1. Train Primary Multi-Layer Perceptron (Tabular Neural Network)
    logger.info("Training Primary Tabular Neural Network (MLP 64x32, ReLU, Adam)...")
    primary_mlp = MLPClassifier(
        hidden_layer_sizes=(64, 32),
        activation="relu",
        solver="adam",
        alpha=0.0005,
        batch_size=64,
        learning_rate_init=0.003,
        max_iter=400,
        early_stopping=True,
        n_iter_no_change=15,
        random_state=42,
        verbose=False
    )
    primary_mlp.fit(X_train, y_train)

    # 2. Train Conventional Neural Baseline (Simpler shallow architecture)
    logger.info("Training Conventional Neural Baseline (Shallow MLP 16, SGD/Adam)...")
    baseline_mlp = MLPClassifier(
        hidden_layer_sizes=(16,),
        activation="tanh",
        solver="adam",
        alpha=0.01,
        batch_size=128,
        learning_rate_init=0.01,
        max_iter=150,
        random_state=123,
        verbose=False
    )
    baseline_mlp.fit(X_train, y_train)

    # 3. Evaluate Both Models on Held-out Test Set
    def calculate_metrics(model, name):
        y_pred = model.predict(X_test)
        y_proba = model.predict_proba(X_test)
        
        acc = float(accuracy_score(y_test, y_pred))
        p_macro, r_macro, f1_macro, _ = precision_recall_fscore_support(y_test, y_pred, average="macro", zero_division=0)
        p_weight, r_weight, f1_weight, _ = precision_recall_fscore_support(y_test, y_pred, average="weighted", zero_division=0)
        p_class, r_class, f1_class, support = precision_recall_fscore_support(y_test, y_pred, average=None, zero_division=0)
        cm = confusion_matrix(y_test, y_pred, labels=list(range(len(classes)))).tolist()

        avg_confidence = float(np.mean(np.max(y_proba, axis=1)))

        per_class_metrics = {}
        for idx, cls in enumerate(classes):
            per_class_metrics[cls] = {
                "precision": round(float(p_class[idx]), 4),
                "recall": round(float(r_class[idx]), 4),
                "f1_score": round(float(f1_class[idx]), 4),
                "support": int(support[idx])
            }

        return {
            "model_name": name,
            "accuracy": round(acc, 4),
            "precision_macro": round(float(p_macro), 4),
            "recall_macro": round(float(r_macro), 4),
            "f1_macro": round(float(f1_macro), 4),
            "precision_weighted": round(float(p_weight), 4),
            "recall_weighted": round(float(r_weight), 4),
            "f1_weighted": round(float(f1_weight), 4),
            "average_confidence": round(avg_confidence, 4),
            "per_class": per_class_metrics,
            "confusion_matrix": cm,
            "classes": classes,
            "test_sample_size": len(y_test),
            "evaluated_at": datetime.utcnow().isoformat() + "Z"
        }

    primary_metrics = calculate_metrics(primary_mlp, "Primary Tabular Neural Network (MLP 64x32)")
    baseline_metrics = calculate_metrics(baseline_mlp, "Conventional Neural Baseline (MLP 16)")

    logger.info(f"Primary Model Accuracy: {primary_metrics['accuracy']:.4f} | F1 Weighted: {primary_metrics['f1_weighted']:.4f}")
    logger.info(f"Baseline Model Accuracy: {baseline_metrics['accuracy']:.4f} | F1 Weighted: {baseline_metrics['f1_weighted']:.4f}")

    # 4. Global Feature Importance via Permutation Importance on Test Set
    logger.info("Calculating empirical feature attributions on test set...")
    perm_importance = permutation_importance(primary_mlp, X_test, y_test, n_repeats=10, random_state=42)
    importance_scores = {}
    for i, f_name in enumerate(feature_names):
        importance_scores[f_name] = {
            "mean": round(float(perm_importance.importances_mean[i]), 5),
            "std": round(float(perm_importance.importances_std[i]), 5)
        }

    # Sort descending
    sorted_importance = dict(sorted(importance_scores.items(), key=lambda item: item[1]["mean"], reverse=True))

    # 5. Save Model Weights and Artifacts
    primary_model_path = os.path.join(ARTIFACTS_DIR, "neural_mlp_model.pkl")
    baseline_model_path = os.path.join(ARTIFACTS_DIR, "baseline_neural_model.pkl")

    with open(primary_model_path, "wb") as f:
        pickle.dump(primary_mlp, f)

    with open(baseline_model_path, "wb") as f:
        pickle.dump(baseline_mlp, f)

    with open(os.path.join(ARTIFACTS_DIR, "model_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(primary_metrics, f, indent=2)

    with open(os.path.join(ARTIFACTS_DIR, "baseline_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(baseline_metrics, f, indent=2)

    with open(os.path.join(ARTIFACTS_DIR, "feature_importance.json"), "w", encoding="utf-8") as f:
        json.dump(sorted_importance, f, indent=2)

    model_metadata = {
        "model_name": "TabularRiskMLP",
        "version": "1.0.0",
        "architecture": {
            "type": "Multi-Layer Perceptron (Tabular MLP)",
            "hidden_layers": [64, 32],
            "activation": "ReLU",
            "solver": "Adam",
            "loss": "Cross-Entropy"
        },
        "features": feature_names,
        "classes": classes,
        "artifacts": {
            "model_file": "neural_mlp_model.pkl",
            "baseline_file": "baseline_neural_model.pkl",
            "scaler_file": "scaler.pkl"
        },
        "created_at": datetime.utcnow().isoformat() + "Z"
    }

    with open(os.path.join(ARTIFACTS_DIR, "model_metadata.json"), "w", encoding="utf-8") as f:
        json.dump(model_metadata, f, indent=2)

    logger.info("Training pipeline and metric evaluation completed successfully.")
    return primary_metrics, baseline_metrics

if __name__ == "__main__":
    train_and_evaluate()
