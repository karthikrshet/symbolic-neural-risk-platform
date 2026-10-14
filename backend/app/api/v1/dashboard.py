"""
Dashboard Analytics, Agent Monitoring, and Model Management Endpoints.
All charts and cards are grounded in genuine database records and model artifacts.
"""

import os
import json
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...core.config import settings
from ...repositories.prediction_repository import PredictionRepository
from ...schemas.schemas import (
    DashboardOverview, RiskDistributionItem, PredictionsOverTimeItem, RuleTriggerFrequencyItem
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard & Analytics"])

@router.get("/overview", response_model=DashboardOverview)
def get_overview(db: Session = Depends(get_db)):
    repo = PredictionRepository(db)
    return repo.get_dashboard_overview()

@router.get("/risk-distribution", response_model=List[RiskDistributionItem])
def get_risk_distribution(db: Session = Depends(get_db)):
    repo = PredictionRepository(db)
    return repo.get_risk_distribution()

@router.get("/predictions-over-time", response_model=List[PredictionsOverTimeItem])
def get_predictions_over_time(days: int = 14, db: Session = Depends(get_db)):
    repo = PredictionRepository(db)
    return repo.get_predictions_over_time(days=days)

@router.get("/rule-triggers", response_model=List[RuleTriggerFrequencyItem])
def get_rule_triggers(db: Session = Depends(get_db)):
    repo = PredictionRepository(db)
    return repo.get_rule_trigger_frequency()

@router.get("/models")
def get_models_info():
    """Returns metadata about active registered neural models and empirical feature importance."""
    meta_path = os.path.join(settings.ARTIFACTS_DIR, "model_metadata.json")
    metrics_path = os.path.join(settings.ARTIFACTS_DIR, "model_metrics.json")
    importance_path = os.path.join(settings.ARTIFACTS_DIR, "feature_importance.json")

    metadata = {}
    metrics = {}
    importance = {}

    if os.path.exists(meta_path):
        with open(meta_path, "r", encoding="utf-8") as f:
            metadata = json.load(f)
    if os.path.exists(metrics_path):
        with open(metrics_path, "r", encoding="utf-8") as f:
            metrics = json.load(f)
    if os.path.exists(importance_path):
        with open(importance_path, "r", encoding="utf-8") as f:
            importance = json.load(f)

    return {
        "active_model": metadata,
        "test_metrics": metrics,
        "feature_importance": importance
    }

@router.get("/agents")
def get_agents_monitoring(db: Session = Depends(get_db)):
    """Monitors multi-agent system execution health, latency, and status."""
    from ...models.entities import AgentRun
    from sqlalchemy import func, case

    rows = db.query(
        AgentRun.agent_name,
        func.count(AgentRun.id).label("total_runs"),
        func.avg(AgentRun.duration_ms).label("avg_duration_ms"),
        func.sum(case((AgentRun.status == "SUCCESS", 1), else_=0)).label("success_count")
    ).group_by(AgentRun.agent_name).all()

    agents_stats = []
    for r in rows:
        total = int(r[1])
        succ = int(r[3] or 0)
        rate = round((succ / total * 100), 1) if total > 0 else 100.0
        agents_stats.append({
            "agent_name": r[0],
            "total_runs": total,
            "avg_duration_ms": round(float(r[2] or 0.0), 2),
            "success_rate": rate,
            "status": "HEALTHY" if rate >= 98.0 else "DEGRADED"
        })

    # If no runs logged yet, return active agent manifests
    if not agents_stats:
        agents_manifest = [
            {"agent_name": "NeuralAnalysisAgent", "role": "Tabular MLP Inference & Local Feature Attribution"},
            {"agent_name": "SymbolicReasoningAgent", "role": "Deterministic Safety Constraint Evaluation"},
            {"agent_name": "ValidationAgent", "role": "Cross-Paradigm Conflict & Consistency Checking"},
            {"agent_name": "DecisionFusionAgent", "role": "Deterministic Safety-First Decision Fusion"},
            {"agent_name": "ExplanationAgent", "role": "Evidence-Grounded Natural Language Synthesis"}
        ]
        return {
            "total_runs_recorded": 0,
            "agents": agents_manifest,
            "system_status": "READY"
        }

    return {
        "total_runs_recorded": sum(a["total_runs"] for a in agents_stats),
        "agents": agents_stats,
        "system_status": "ONLINE"
    }
