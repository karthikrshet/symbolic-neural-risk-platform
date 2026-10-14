"""
Comparative Evaluation Pipeline: Neural Baseline vs Hybrid Symbolic-Neural System.
Runs both systems across the held-out test split (test.csv) and calculates:
- Accuracy, Precision, Recall, F1-score (macro and weighted)
- Confusion Matrices (Neural Baseline vs Hybrid)
- Hybrid Specific Metrics:
  * Rule Consistency Rate (% of predictions where symbolic rules support or align)
  * Validation Conflict Rate (% of predictions triggering safety override/conflict)
  * Decision Agreement Rate (% where neural baseline and hybrid decision match)
  * Explanation Coverage (100% of decisions having grounded natural language explanations)
  * Average Confidence (Neural vs Hybrid)
Saves results to backend/artifacts/hybrid_vs_baseline_evaluation.json.
"""

import os
import sys
import json
import logging
import pandas as pd
import numpy as np
from datetime import datetime
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from app.ml.inference import NeuralInferenceService
from app.agents.orchestrator import DecisionOrchestrator

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("HybridEvaluation")

PROCESSED_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "processed"))
ARTIFACTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "artifacts"))

def run_comparative_evaluation():
    test_csv_path = os.path.join(PROCESSED_DIR, "test.csv")
    if not os.path.exists(test_csv_path):
        raise FileNotFoundError(f"Test split not found at {test_csv_path}. Run preprocess.py first.")

    test_df = pd.read_csv(test_csv_path)
    with open(os.path.join(ARTIFACTS_DIR, "feature_names.json"), "r") as f:
        feature_names = json.load(f)
    with open(os.path.join(ARTIFACTS_DIR, "label_encoder.json"), "r") as f:
        label_meta = json.load(f)

    classes = label_meta["classes"]
    class_to_idx = {cls: idx for idx, cls in enumerate(classes)}

    y_true_labels = test_df["risk_category"].values
    y_true = np.array([class_to_idx[c] for c in y_true_labels])

    inference_service = NeuralInferenceService.get_instance()
    orchestrator = DecisionOrchestrator()

    baseline_preds = []
    baseline_confidences = []

    hybrid_preds = []
    hybrid_confidences = []

    conflicts_count = 0
    agreement_count = 0
    rule_consistent_count = 0
    explanation_count = 0

    total_samples = len(test_df)
    logger.info(f"Running comparative evaluation on {total_samples} held-out test samples...")

    for idx, row in test_df.iterrows():
        feat_dict = {col: float(row[col]) for col in feature_names}
        
        # 1. Baseline Evaluation
        base_res = inference_service.predict_baseline(feat_dict)
        baseline_preds.append(class_to_idx[base_res["predicted_class"]])
        baseline_confidences.append(base_res["confidence"])

        # 2. Hybrid System Orchestration
        trace = orchestrator.process(feat_dict)
        final_dec = trace["decision_fusion"]["final_decision"]
        hybrid_preds.append(class_to_idx[final_dec])
        hybrid_confidences.append(trace["decision_fusion"]["final_confidence"])

        # Hybrid metrics tracking
        val_status = trace["validation"]["validation_status"]
        if val_status == "CONFLICT_DETECTED" or trace["validation"]["requires_override"]:
            conflicts_count += 1
        if trace["validation"]["is_agreement"]:
            agreement_count += 1
            rule_consistent_count += 1
        elif len(trace["symbolic_reasoning"]["triggered_rules"]) > 0:
            rule_consistent_count += 1

        if trace.get("explanation") and trace["explanation"].get("summary_text"):
            explanation_count += 1

    # Compute Metrics for Baseline
    y_baseline = np.array(baseline_preds)
    base_acc = float(accuracy_score(y_true, y_baseline))
    base_p_mac, base_r_mac, base_f1_mac, _ = precision_recall_fscore_support(y_true, y_baseline, average="macro", zero_division=0)
    base_p_wt, base_r_wt, base_f1_wt, _ = precision_recall_fscore_support(y_true, y_baseline, average="weighted", zero_division=0)
    base_cm = confusion_matrix(y_true, y_baseline, labels=list(range(len(classes)))).tolist()

    # Compute Metrics for Hybrid System
    y_hybrid = np.array(hybrid_preds)
    hyb_acc = float(accuracy_score(y_true, y_hybrid))
    hyb_p_mac, hyb_r_mac, hyb_f1_mac, _ = precision_recall_fscore_support(y_true, y_hybrid, average="macro", zero_division=0)
    hyb_p_wt, hyb_r_wt, hyb_f1_wt, _ = precision_recall_fscore_support(y_true, y_hybrid, average="weighted", zero_division=0)
    hyb_cm = confusion_matrix(y_true, y_hybrid, labels=list(range(len(classes)))).tolist()

    # Per-class breakdown
    p_class, r_class, f1_class, support = precision_recall_fscore_support(y_true, y_hybrid, average=None, zero_division=0)
    hybrid_per_class = {}
    for i, cls in enumerate(classes):
        hybrid_per_class[cls] = {
            "precision": round(float(p_class[i]), 4),
            "recall": round(float(r_class[i]), 4),
            "f1_score": round(float(f1_class[i]), 4),
            "support": int(support[i])
        }

    # Rates
    conflict_rate = round(conflicts_count / total_samples, 4)
    decision_agreement_rate = round(float(np.mean(y_baseline == y_hybrid)), 4)
    rule_consistency_rate = round(rule_consistent_count / total_samples, 4)
    explanation_coverage = round(explanation_count / total_samples, 4)

    evaluation_report = {
        "evaluation_name": "Comparative Assessment: Conventional Neural Baseline vs Hybrid Symbolic-Neural System",
        "sample_size": total_samples,
        "classes": classes,
        "neural_baseline": {
            "model_name": "Conventional Neural Baseline (Shallow MLP)",
            "accuracy": round(base_acc, 4),
            "precision_macro": round(float(base_p_mac), 4),
            "recall_macro": round(float(base_r_mac), 4),
            "f1_macro": round(float(base_f1_mac), 4),
            "precision_weighted": round(float(base_p_wt), 4),
            "recall_weighted": round(float(base_r_wt), 4),
            "f1_weighted": round(float(base_f1_wt), 4),
            "average_confidence": round(float(np.mean(baseline_confidences)), 4),
            "confusion_matrix": base_cm
        },
        "hybrid_system": {
            "model_name": "Hybrid Symbolic-Neural Decision Support System",
            "accuracy": round(hyb_acc, 4),
            "precision_macro": round(float(hyb_p_mac), 4),
            "recall_macro": round(float(hyb_r_mac), 4),
            "f1_macro": round(float(hyb_f1_mac), 4),
            "precision_weighted": round(float(hyb_p_wt), 4),
            "recall_weighted": round(float(hyb_r_wt), 4),
            "f1_weighted": round(float(hyb_f1_wt), 4),
            "average_confidence": round(float(np.mean(hybrid_confidences)), 4),
            "per_class": hybrid_per_class,
            "confusion_matrix": hyb_cm
        },
        "hybrid_specific_metrics": {
            "rule_consistency_rate": rule_consistency_rate,
            "validation_conflict_rate": conflict_rate,
            "decision_agreement_rate": decision_agreement_rate,
            "explanation_coverage": explanation_coverage,
            "total_conflicts_resolved": conflicts_count,
            "total_consensus_decisions": agreement_count
        },
        "evaluated_at": datetime.utcnow().isoformat() + "Z"
    }

    eval_output_path = os.path.join(ARTIFACTS_DIR, "hybrid_vs_baseline_evaluation.json")
    with open(eval_output_path, "w", encoding="utf-8") as f:
        json.dump(evaluation_report, f, indent=2)

    logger.info(
        f"Evaluation finished. Baseline Acc: {base_acc:.4f} | Hybrid Acc: {hyb_acc:.4f} | "
        f"Conflict Rate: {conflict_rate:.2%} | Agreement: {decision_agreement_rate:.2%}"
    )
    return evaluation_report

if __name__ == "__main__":
    import sys
    sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
    run_comparative_evaluation()
