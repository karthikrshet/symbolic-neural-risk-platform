"""
Risk Assessment & Prediction Endpoints.
Executes the multi-agent pipeline and persists complete traceable decisions.
"""

import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...repositories.prediction_repository import PredictionRepository
from ...repositories.rule_repository import RuleRepository
from ...repositories.audit_repository import AuditRepository
from ...agents.orchestrator import DecisionOrchestrator
from ...rules.engine import SymbolicRuleEngine
from ...schemas.schemas import AssessmentCreate, DecisionTraceResponse, PredictionListItem
from ..deps import get_current_user_optional, get_current_user

router = APIRouter(prefix="/predictions", tags=["Predictions & Risk Assessment"])

@router.post("/", response_model=DecisionTraceResponse, status_code=status.HTTP_201_CREATED)
def create_prediction(
    assessment: AssessmentCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user_optional)
):
    # 1. Load active rules from DB
    rule_repo = RuleRepository(db)
    active_rules_dict = rule_repo.to_engine_dict_list()
    rule_engine = SymbolicRuleEngine(rules=active_rules_dict)

    # 2. Run Decision Orchestrator
    orchestrator = DecisionOrchestrator(rule_engine=rule_engine)
    user_id = current_user.id if current_user else None

    features_dict = assessment.features.model_dump()
    meta_dict = {
        "location_name": assessment.location_name,
        "latitude": assessment.latitude,
        "longitude": assessment.longitude,
        "time_of_day": assessment.time_of_day,
        "notes": assessment.notes
    }

    try:
        decision_trace = orchestrator.process(
            input_features=features_dict,
            user_id=user_id,
            assessment_metadata=meta_dict
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Decision pipeline processing failed: {str(e)}"
        )

    # 3. Persist complete decision trace in database
    pred_repo = PredictionRepository(db)
    prediction_record = pred_repo.save_decision_trace(decision_trace, user_id=user_id)

    # 4. Audit Log
    AuditRepository(db).log(
        action="DECISION_PIPELINE_EXECUTED",
        resource_type="PREDICTION",
        user_id=user_id,
        resource_id=prediction_record.id,
        details={
            "final_decision": decision_trace["decision_fusion"]["final_decision"],
            "validation_status": decision_trace["validation"]["validation_status"],
            "duration_ms": decision_trace["total_duration_ms"]
        }
    )

    return {
        "prediction_id": prediction_record.id,
        "run_id": decision_trace["run_id"],
        "timestamp": decision_trace["timestamp"],
        "total_duration_ms": decision_trace["total_duration_ms"],
        "final_decision": decision_trace["decision_fusion"]["final_decision"],
        "final_confidence": decision_trace["decision_fusion"]["final_confidence"],
        "validation_status": decision_trace["validation"]["validation_status"],
        "fusion_strategy": decision_trace["decision_fusion"]["fusion_strategy"],
        "fusion_rationale": decision_trace["decision_fusion"]["rationale"],
        "neural_prediction": decision_trace["neural_prediction"],
        "symbolic_reasoning": decision_trace["symbolic_reasoning"],
        "validation": decision_trace["validation"],
        "explanation": decision_trace["explanation"],
        "agent_runs": decision_trace["pipeline_trace"]["agent_runs"],
        "agent_messages": decision_trace["pipeline_trace"]["agent_messages"],
        "input_features": decision_trace["input_features"],
        "assessment_metadata": decision_trace["assessment_metadata"]
    }

@router.get("/", response_model=List[PredictionListItem])
def list_predictions(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user_optional)
):
    repo = PredictionRepository(db)
    # If standard user, filter by user_id; if ADMIN or ANALYST, show all
    user_id_filter = None
    if current_user and current_user.role and current_user.role.name == "USER":
        user_id_filter = current_user.id

    return repo.list_predictions(user_id=user_id_filter, skip=skip, limit=limit)

@router.get("/{prediction_id}", response_model=DecisionTraceResponse)
def get_prediction_trace(prediction_id: str, db: Session = Depends(get_db)):
    repo = PredictionRepository(db)
    pred = repo.get_by_id(prediction_id)
    if not pred:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prediction record not found.")

    # Reconstruct trace response from persisted relational records
    features = {f.feature_name: f.feature_value for f in pred.features}
    feature_contribs = [
        {
            "feature_name": f.feature_name,
            "feature_value": f.feature_value,
            "importance_score": f.feature_importance or 0.0,
            "direction": "RISK_INCREASING" if (f.feature_importance or 0) > 0 else "RISK_DECREASING"
        }
        for f in pred.features
    ]
    feature_contribs.sort(key=lambda x: x["importance_score"], reverse=True)

    agent_runs = [
        {
            "agent_name": r.agent_name,
            "step_order": r.step_order,
            "input_payload": json.loads(r.input_payload),
            "output_payload": json.loads(r.output_payload),
            "status": r.status,
            "duration_ms": r.duration_ms,
            "error_message": r.error_message
        }
        for r in sorted(pred.agent_runs, key=lambda x: x.step_order)
    ]

    agent_messages = [
        {
            "sender_agent": m.sender_agent,
            "receiver_agent": m.receiver_agent,
            "message_type": m.message_type,
            "payload": json.loads(m.payload)
        }
        for m in pred.agent_messages
    ]

    # Reconstruct triggered rules
    triggered_rules = []
    rule_executions = []
    for rx in pred.rule_executions:
        r_dict = {
            "rule_id": rx.rule_id,
            "rule_code": rx.rule.code if rx.rule else "N/A",
            "rule_name": rx.rule.name if rx.rule else "Rule",
            "priority": rx.rule.priority if rx.rule else 1,
            "outcome": rx.outcome or "MEDIUM",
            "triggered": rx.triggered,
            "condition_details": json.loads(rx.matched_condition_details) if rx.matched_condition_details else []
        }
        rule_executions.append(r_dict)
        if rx.triggered:
            triggered_rules.append(r_dict)

    # Explanation
    expl = pred.explanation
    expl_data = {
        "summary_text": expl.summary_text if expl else "",
        "neural_evidence": expl.neural_evidence if expl else "",
        "symbolic_evidence": expl.symbolic_evidence if expl else "",
        "validation_notes": expl.validation_notes if expl else "",
        "actionable_recommendations": json.loads(expl.actionable_recommendations) if expl and expl.actionable_recommendations else [],
        "generation_method": expl.generation_method if expl else "TEMPLATE_GROUNDED"
    }

    # Assessment
    meta = {}
    if pred.assessment:
        meta = {
            "location_name": pred.assessment.location_name,
            "latitude": pred.assessment.latitude,
            "longitude": pred.assessment.longitude,
            "time_of_day": pred.assessment.time_of_day,
            "notes": pred.assessment.notes
        }

    total_duration = sum(r["duration_ms"] for r in agent_runs)

    return {
        "prediction_id": pred.id,
        "run_id": pred.id,
        "timestamp": pred.created_at.isoformat() + "Z",
        "total_duration_ms": round(total_duration, 2),
        "final_decision": pred.final_decision,
        "final_confidence": pred.final_confidence,
        "validation_status": pred.validation_status,
        "fusion_strategy": "PERSISTED_TRACE",
        "fusion_rationale": pred.fusion_rationale,
        "neural_prediction": {
            "predicted_class": pred.neural_predicted_class,
            "confidence": pred.neural_confidence,
            "class_probabilities": {},
            "feature_contributions": feature_contribs
        },
        "symbolic_reasoning": {
            "symbolic_decision": pred.symbolic_risk_class,
            "max_priority": max([r["priority"] for r in triggered_rules], default=0),
            "triggered_rules": triggered_rules,
            "risk_factors": [],
            "rule_executions": rule_executions,
            "total_rules_evaluated": len(rule_executions)
        },
        "validation": {
            "validation_status": pred.validation_status,
            "is_agreement": (pred.neural_predicted_class == pred.symbolic_risk_class),
            "conflicts": [],
            "warnings": [],
            "requires_override": (pred.validation_status == "CONFLICT_DETECTED"),
            "override_reason": None
        },
        "explanation": expl_data,
        "agent_runs": agent_runs,
        "agent_messages": agent_messages,
        "input_features": features,
        "assessment_metadata": meta
    }
