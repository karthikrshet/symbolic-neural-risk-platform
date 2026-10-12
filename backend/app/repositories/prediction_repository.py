"""
Repository for Decision Traces, Predictions, Features, Agent Runs, and Analytics.
"""

import json
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, case

from ..models.entities import (
    Prediction, PredictionFeature, RuleExecution, AgentRun, AgentMessage,
    Explanation, RiskAssessment, User, Rule
)

class PredictionRepository:
    def __init__(self, db: Session):
        self.db = db

    def save_decision_trace(self, trace: Dict[str, Any], user_id: Optional[str] = None) -> Prediction:
        """Persists the complete decision trace and all relational artifacts."""
        run_id = trace.get("run_id")
        final_dec = trace["decision_fusion"]["final_decision"]
        final_conf = trace["decision_fusion"]["final_confidence"]
        fusion_rat = trace["decision_fusion"]["rationale"]
        neural_pred = trace["neural_prediction"]["predicted_class"]
        neural_conf = trace["neural_prediction"]["confidence"]
        symbolic_dec = trace["symbolic_reasoning"]["symbolic_decision"]
        val_status = trace["validation"]["validation_status"]

        # 1. Prediction root
        prediction = Prediction(
            id=run_id,
            user_id=user_id,
            neural_predicted_class=neural_pred,
            neural_confidence=neural_conf,
            symbolic_risk_class=symbolic_dec,
            validation_status=val_status,
            final_decision=final_dec,
            final_confidence=final_conf,
            fusion_rationale=fusion_rat,
            created_at=datetime.utcnow()
        )
        self.db.add(prediction)

        # 2. Input Features & Local Attributions
        feat_contribs = {
            f["feature_name"]: f.get("importance_score", 0.0)
            for f in trace["neural_prediction"].get("feature_contributions", [])
        }
        for f_name, f_val in trace["input_features"].items():
            feat_obj = PredictionFeature(
                prediction_id=run_id,
                feature_name=f_name,
                feature_value=float(f_val),
                feature_importance=feat_contribs.get(f_name, 0.0)
            )
            self.db.add(feat_obj)

        # 3. Rule Executions
        for r_exec in trace["symbolic_reasoning"].get("rule_executions", []):
            exec_obj = RuleExecution(
                prediction_id=run_id,
                rule_id=r_exec.get("rule_id"),
                evaluated_at=datetime.utcnow(),
                triggered=r_exec.get("triggered", False),
                matched_condition_details=json.dumps(r_exec.get("condition_details", [])),
                outcome=r_exec.get("outcome")
            )
            self.db.add(exec_obj)

        # 4. Agent Runs
        for a_run in trace["pipeline_trace"].get("agent_runs", []):
            run_obj = AgentRun(
                prediction_id=run_id,
                agent_name=a_run["agent_name"],
                step_order=a_run["step_order"],
                input_payload=json.dumps(a_run["input_payload"]),
                output_payload=json.dumps(a_run["output_payload"]),
                status=a_run["status"],
                duration_ms=a_run["duration_ms"],
                error_message=a_run.get("error_message")
            )
            self.db.add(run_obj)

        # 5. Agent Messages
        for a_msg in trace["pipeline_trace"].get("agent_messages", []):
            msg_obj = AgentMessage(
                prediction_id=run_id,
                sender_agent=a_msg["sender_agent"],
                receiver_agent=a_msg["receiver_agent"],
                message_type=a_msg["message_type"],
                payload=json.dumps(a_msg["payload"])
            )
            self.db.add(msg_obj)

        # 6. Explanation
        expl = trace["explanation"]
        expl_obj = Explanation(
            prediction_id=run_id,
            summary_text=expl["summary_text"],
            neural_evidence=expl["neural_evidence"],
            symbolic_evidence=expl["symbolic_evidence"],
            validation_notes=expl["validation_notes"],
            actionable_recommendations=json.dumps(expl["actionable_recommendations"]),
            generation_method=expl.get("generation_method", "TEMPLATE_GROUNDED")
        )
        self.db.add(expl_obj)

        # 7. Assessment Metadata
        meta = trace.get("assessment_metadata", {})
        assess_obj = RiskAssessment(
            prediction_id=run_id,
            user_id=user_id,
            location_name=meta.get("location_name", "Assessed Location"),
            latitude=meta.get("latitude"),
            longitude=meta.get("longitude"),
            time_of_day=meta.get("time_of_day"),
            notes=meta.get("notes")
        )
        self.db.add(assess_obj)

        self.db.commit()
        self.db.refresh(prediction)
        return prediction

    def get_by_id(self, prediction_id: str) -> Optional[Prediction]:
        return self.db.query(Prediction).filter(Prediction.id == prediction_id).first()

    def list_predictions(
        self,
        user_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 50
    ) -> List[Dict[str, Any]]:
        query = self.db.query(Prediction, RiskAssessment.location_name, User.email).\
            outerjoin(RiskAssessment, Prediction.id == RiskAssessment.prediction_id).\
            outerjoin(User, Prediction.user_id == User.id)

        if user_id:
            query = query.filter(Prediction.user_id == user_id)

        records = query.order_by(desc(Prediction.created_at)).offset(skip).limit(limit).all()

        results = []
        for pred, loc_name, user_email in records:
            results.append({
                "id": pred.id,
                "created_at": pred.created_at,
                "final_decision": pred.final_decision,
                "final_confidence": pred.final_confidence,
                "neural_predicted_class": pred.neural_predicted_class,
                "symbolic_risk_class": pred.symbolic_risk_class,
                "validation_status": pred.validation_status,
                "location_name": loc_name or "N/A",
                "user_email": user_email or "Anonymous"
            })
        return results

    def get_dashboard_overview(self) -> Dict[str, Any]:
        total = self.db.query(func.count(Prediction.id)).scalar() or 0
        high_crit = self.db.query(func.count(Prediction.id)).\
            filter(Prediction.final_decision.in_(["HIGH", "CRITICAL"])).scalar() or 0
        avg_conf = self.db.query(func.avg(Prediction.final_confidence)).scalar() or 0.0
        conflicts = self.db.query(func.count(Prediction.id)).\
            filter(Prediction.validation_status == "CONFLICT_DETECTED").scalar() or 0
        agreements = self.db.query(func.count(Prediction.id)).\
            filter(Prediction.validation_status == "AGREEMENT").scalar() or 0

        recent = self.list_predictions(skip=0, limit=5)

        return {
            "total_assessments": int(total),
            "high_critical_risk_count": int(high_crit),
            "average_confidence": round(float(avg_conf), 4),
            "conflict_count": int(conflicts),
            "agreement_count": int(agreements),
            "recent_decisions": recent
        }

    def get_risk_distribution(self) -> List[Dict[str, Any]]:
        total = self.db.query(func.count(Prediction.id)).scalar() or 0
        rows = self.db.query(
            Prediction.final_decision,
            func.count(Prediction.id).label("count")
        ).group_by(Prediction.final_decision).all()

        counts = {r[0]: r[1] for r in rows}
        classes = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
        distribution = []
        for cls in classes:
            c = counts.get(cls, 0)
            pct = round((c / total * 100), 1) if total > 0 else 0.0
            distribution.append({
                "name": cls,
                "count": c,
                "percentage": pct
            })
        return distribution

    def get_predictions_over_time(self, days: int = 7) -> List[Dict[str, Any]]:
        since_date = datetime.utcnow() - timedelta(days=days)
        rows = self.db.query(
            func.date(Prediction.created_at).label("day"),
            func.count(Prediction.id).label("total"),
            func.sum(
                case((Prediction.final_decision.in_(["HIGH", "CRITICAL"]), 1), else_=0)
            ).label("high_risk")
        ).filter(Prediction.created_at >= since_date).\
          group_by(func.date(Prediction.created_at)).\
          order_by(func.date(Prediction.created_at).asc()).all()

        results = []
        for r in rows:
            results.append({
                "date": str(r[0]),
                "count": int(r[1]),
                "high_risk_count": int(r[2] or 0)
            })
        return results

    def get_rule_trigger_frequency(self) -> List[Dict[str, Any]]:
        rows = self.db.query(
            Rule.code,
            Rule.name,
            Rule.priority,
            Rule.outcome,
            func.count(RuleExecution.id).label("trigger_count")
        ).join(RuleExecution, Rule.id == RuleExecution.rule_id).\
          filter(RuleExecution.triggered == True).\
          group_by(Rule.code, Rule.name, Rule.priority, Rule.outcome).\
          order_by(desc("trigger_count")).limit(10).all()

        results = []
        for r in rows:
            results.append({
                "rule_code": r[0],
                "rule_name": r[1],
                "priority": r[2],
                "outcome": r[3],
                "trigger_count": int(r[4])
            })
        return results
