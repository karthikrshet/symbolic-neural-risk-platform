"""
Evaluation Endpoints: Baseline vs Hybrid Comparison Metrics and Live Evaluation Trigger.
"""

import os
import json
from fastapi import APIRouter, HTTPException, Depends, status
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...core.config import settings
from ...schemas.schemas import HybridComparativeEvaluationResponse
from ...repositories.audit_repository import AuditRepository
from ..deps import get_current_user_optional, require_role

router = APIRouter(prefix="/evaluations", tags=["Model Evaluations"])

EVAL_FILE = os.path.join(settings.ARTIFACTS_DIR, "hybrid_vs_baseline_evaluation.json")

@router.get("/current", response_model=HybridComparativeEvaluationResponse)
def get_current_evaluation():
    if not os.path.exists(EVAL_FILE):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evaluation report not found. Trigger /evaluations/run to generate empirical metrics."
        )
    with open(EVAL_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)

    return {
        "evaluation_name": data["evaluation_name"],
        "sample_size": data["sample_size"],
        "classes": data["classes"],
        "neural_baseline": data["neural_baseline"],
        "hybrid_system": data["hybrid_system"],
        "hybrid_specific_metrics": data["hybrid_specific_metrics"],
        "per_class_hybrid": data["hybrid_system"]["per_class"],
        "evaluated_at": data["evaluated_at"]
    }

@router.post("/run", response_model=HybridComparativeEvaluationResponse)
def run_evaluation_trigger(
    db: Session = Depends(get_db),
    admin_user = Depends(require_role("ADMIN"))
):
    """
    Executes live evaluation against held-out test split,
    calculates empirical confusion matrices, and updates artifacts.
    """
    try:
        import sys
        backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../"))
        if backend_dir not in sys.path:
            sys.path.insert(0, backend_dir)
        from ml_pipeline.evaluate_hybrid import run_comparative_evaluation
        report = run_comparative_evaluation()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Evaluation execution failed: {str(e)}"
        )

    AuditRepository(db).log(
        action="EVALUATION_EXECUTED",
        resource_type="EVALUATION",
        user_id=admin_user.id,
        details={"samples": report["sample_size"], "hybrid_acc": report["hybrid_system"]["accuracy"]}
    )

    return {
        "evaluation_name": report["evaluation_name"],
        "sample_size": report["sample_size"],
        "classes": report["classes"],
        "neural_baseline": report["neural_baseline"],
        "hybrid_system": report["hybrid_system"],
        "hybrid_specific_metrics": report["hybrid_specific_metrics"],
        "per_class_hybrid": report["hybrid_system"]["per_class"],
        "evaluated_at": report["evaluated_at"]
    }
