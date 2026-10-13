"""
Central Decision Orchestrator.
Orchestrates multi-agent execution pipeline:
Input Validation -> Neural Agent -> Symbolic Agent -> Validation Agent -> Decision Fusion Agent -> Explanation Agent
Captures complete execution traces and inter-agent messages.
"""

import time
import uuid
import logging
from datetime import datetime
from typing import Dict, Any, List, Optional

from .neural_agent import NeuralAnalysisAgent
from .symbolic_agent import SymbolicReasoningAgent
from .validation_agent import ValidationAgent
from .fusion_agent import DecisionFusionAgent
from .explanation_agent import ExplanationAgent
from ..rules.engine import SymbolicRuleEngine

logger = logging.getLogger("DecisionOrchestrator")

class DecisionOrchestrator:
    """Coordinates the end-to-end hybrid symbolic-neural decision pipeline."""

    def __init__(self, rule_engine: Optional[SymbolicRuleEngine] = None):
        self.neural_agent = NeuralAnalysisAgent()
        self.symbolic_agent = SymbolicReasoningAgent(rule_engine=rule_engine)
        self.validation_agent = ValidationAgent()
        self.fusion_agent = DecisionFusionAgent()
        self.explanation_agent = ExplanationAgent()

    def process(
        self,
        input_features: Dict[str, Any],
        user_id: Optional[str] = None,
        assessment_metadata: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Executes complete multi-agent pipeline and returns comprehensive decision trace.
        """
        run_id = str(uuid.uuid4())
        pipeline_start = time.perf_counter()
        logger.info(f"[Orchestrator] Beginning decision pipeline run: {run_id}")

        agent_runs: List[Dict[str, Any]] = []
        agent_messages: List[Dict[str, Any]] = []

        # --- STEP 1: Neural Analysis Agent ---
        step1_input = dict(input_features)
        try:
            neural_output = self.neural_agent.run(step1_input)
            agent_runs.append({
                "agent_name": "NeuralAnalysisAgent",
                "step_order": 1,
                "input_payload": step1_input,
                "output_payload": neural_output,
                "status": "SUCCESS",
                "duration_ms": neural_output["duration_ms"],
                "error_message": None
            })
        except Exception as e:
            logger.error(f"[Orchestrator] Step 1 Neural Agent failed: {e}")
            raise

        agent_messages.append({
            "sender_agent": "NeuralAnalysisAgent",
            "receiver_agent": "ValidationAgent",
            "message_type": "NEURAL_PREDICTION_DISPATCH",
            "payload": {
                "predicted_class": neural_output["predicted_class"],
                "confidence": neural_output["confidence"]
            }
        })

        # --- STEP 2: Symbolic Reasoning Agent ---
        step2_input = dict(input_features)
        try:
            symbolic_output = self.symbolic_agent.run(step2_input)
            agent_runs.append({
                "agent_name": "SymbolicReasoningAgent",
                "step_order": 2,
                "input_payload": step2_input,
                "output_payload": symbolic_output,
                "status": "SUCCESS",
                "duration_ms": symbolic_output["duration_ms"],
                "error_message": None
            })
        except Exception as e:
            logger.error(f"[Orchestrator] Step 2 Symbolic Agent failed: {e}")
            raise

        agent_messages.append({
            "sender_agent": "SymbolicReasoningAgent",
            "receiver_agent": "ValidationAgent",
            "message_type": "SYMBOLIC_EVALUATION_DISPATCH",
            "payload": {
                "symbolic_decision": symbolic_output["symbolic_decision"],
                "max_priority": symbolic_output["max_priority"],
                "triggered_count": symbolic_output["triggered_count"]
            }
        })

        # --- STEP 3: Validation Agent ---
        step3_input = {
            "neural_class": neural_output["predicted_class"],
            "symbolic_class": symbolic_output["symbolic_decision"],
            "triggered_rules_count": len(symbolic_output["triggered_rules"])
        }
        try:
            validation_output = self.validation_agent.run(
                neural_output=neural_output,
                symbolic_output=symbolic_output,
                input_features=input_features
            )
            agent_runs.append({
                "agent_name": "ValidationAgent",
                "step_order": 3,
                "input_payload": step3_input,
                "output_payload": validation_output,
                "status": "SUCCESS",
                "duration_ms": validation_output["duration_ms"],
                "error_message": None
            })
        except Exception as e:
            logger.error(f"[Orchestrator] Step 3 Validation Agent failed: {e}")
            raise

        agent_messages.append({
            "sender_agent": "ValidationAgent",
            "receiver_agent": "DecisionFusionAgent",
            "message_type": "VALIDATION_ASSESSMENT_DISPATCH",
            "payload": {
                "validation_status": validation_output["validation_status"],
                "requires_override": validation_output["requires_override"],
                "conflicts_count": len(validation_output["conflicts"])
            }
        })

        # --- STEP 4: Decision Fusion Agent ---
        step4_input = {
            "neural_pred": neural_output["predicted_class"],
            "symbolic_decision": symbolic_output["symbolic_decision"],
            "validation_status": validation_output["validation_status"],
            "requires_override": validation_output["requires_override"]
        }
        try:
            fusion_output = self.fusion_agent.run(
                neural_output=neural_output,
                symbolic_output=symbolic_output,
                validation_output=validation_output
            )
            agent_runs.append({
                "agent_name": "DecisionFusionAgent",
                "step_order": 4,
                "input_payload": step4_input,
                "output_payload": fusion_output,
                "status": "SUCCESS",
                "duration_ms": fusion_output["duration_ms"],
                "error_message": None
            })
        except Exception as e:
            logger.error(f"[Orchestrator] Step 4 Fusion Agent failed: {e}")
            raise

        agent_messages.append({
            "sender_agent": "DecisionFusionAgent",
            "receiver_agent": "ExplanationAgent",
            "message_type": "FUSED_DECISION_DISPATCH",
            "payload": {
                "final_decision": fusion_output["final_decision"],
                "final_confidence": fusion_output["final_confidence"],
                "fusion_strategy": fusion_output["fusion_strategy"]
            }
        })

        # --- STEP 5: Explanation Agent ---
        step5_input = {
            "final_decision": fusion_output["final_decision"],
            "top_features_count": len(neural_output.get("feature_contributions", [])[:3]),
            "triggered_rules_count": len(symbolic_output.get("triggered_rules", []))
        }
        try:
            explanation_output = self.explanation_agent.run(
                neural_output=neural_output,
                symbolic_output=symbolic_output,
                validation_output=validation_output,
                fusion_output=fusion_output,
                input_features=input_features
            )
            agent_runs.append({
                "agent_name": "ExplanationAgent",
                "step_order": 5,
                "input_payload": step5_input,
                "output_payload": explanation_output,
                "status": "SUCCESS",
                "duration_ms": explanation_output["duration_ms"],
                "error_message": None
            })
        except Exception as e:
            logger.error(f"[Orchestrator] Step 5 Explanation Agent failed: {e}")
            raise

        total_duration_ms = round((time.perf_counter() - pipeline_start) * 1000, 2)

        # Assemble Full Decision Trace
        decision_trace = {
            "run_id": run_id,
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "total_duration_ms": total_duration_ms,
            "user_id": user_id,
            "assessment_metadata": assessment_metadata or {},
            "input_features": input_features,
            # Core Decisions
            "neural_prediction": {
                "predicted_class": neural_output["predicted_class"],
                "confidence": neural_output["confidence"],
                "class_probabilities": neural_output["class_probabilities"],
                "feature_contributions": neural_output["feature_contributions"]
            },
            "symbolic_reasoning": {
                "symbolic_decision": symbolic_output["symbolic_decision"],
                "max_priority": symbolic_output["max_priority"],
                "triggered_rules": symbolic_output["triggered_rules"],
                "risk_factors": symbolic_output["risk_factors"],
                "rule_executions": symbolic_output["rule_executions"],
                "total_rules_evaluated": symbolic_output["total_rules_evaluated"]
            },
            "validation": {
                "validation_status": validation_output["validation_status"],
                "is_agreement": validation_output["is_agreement"],
                "conflicts": validation_output["conflicts"],
                "warnings": validation_output["warnings"],
                "requires_override": validation_output["requires_override"],
                "override_reason": validation_output["override_reason"]
            },
            "decision_fusion": {
                "final_decision": fusion_output["final_decision"],
                "final_confidence": fusion_output["final_confidence"],
                "fusion_strategy": fusion_output["fusion_strategy"],
                "rationale": fusion_output["rationale"]
            },
            "explanation": {
                "summary_text": explanation_output["summary_text"],
                "neural_evidence": explanation_output["neural_evidence"],
                "symbolic_evidence": explanation_output["symbolic_evidence"],
                "validation_notes": explanation_output["validation_notes"],
                "actionable_recommendations": explanation_output["actionable_recommendations"],
                "generation_method": explanation_output["generation_method"]
            },
            "pipeline_trace": {
                "agent_runs": agent_runs,
                "agent_messages": agent_messages
            }
        }

        logger.info(
            f"[Orchestrator] Completed run {run_id} in {total_duration_ms}ms. "
            f"Final Fused Decision: {fusion_output['final_decision']} ({fusion_output['final_confidence']:.2%})"
        )
        return decision_trace
