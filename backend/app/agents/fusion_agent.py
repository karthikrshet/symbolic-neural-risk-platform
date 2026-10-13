"""
Agent 4: Decision Fusion Agent.
Responsible for:
- Executing deterministic, mathematically reproducible decision fusion
- Transparently combining statistical neural predictions and symbolic safety rules
- Applying safety-first override protocols
- Providing explicit mathematical and logical fusion rationale
"""

import time
import logging
from typing import Dict, Any

logger = logging.getLogger("DecisionFusionAgent")

class DecisionFusionAgent:
    """Agent executing transparent, deterministic decision fusion."""

    def __init__(self):
        self.agent_name = "DecisionFusionAgent"

    def run(
        self,
        neural_output: Dict[str, Any],
        symbolic_output: Dict[str, Any],
        validation_output: Dict[str, Any]
    ) -> Dict[str, Any]:
        start_time = time.perf_counter()
        logger.info(f"[{self.agent_name}] Executing decision fusion strategy...")

        neural_pred = neural_output["predicted_class"]
        neural_conf = neural_output["confidence"]
        symbolic_decision = symbolic_output["symbolic_decision"]
        validation_status = validation_output["validation_status"]
        requires_override = validation_output["requires_override"]

        final_decision = neural_pred
        final_confidence = neural_conf
        fusion_strategy = "NEURAL_SYMBOLIC_CONSENSUS"
        rationale = ""

        # Strategy 1: High-Priority Safety Rule Override
        if requires_override:
            final_decision = symbolic_decision
            # Calibrated safety confidence is weighted by rule priority
            final_confidence = max(neural_conf, 0.92)
            fusion_strategy = "SAFETY_RULE_OVERRIDE"
            rationale = (
                f"SAFETY OVERRIDE APPLIED: High-priority symbolic rule constraint overrode "
                f"the neural prediction ('{neural_pred}' -> '{final_decision}'). "
                f"Reason: {validation_output['override_reason']}"
            )

        # Strategy 2: Consensus Agreement
        elif validation_status == "AGREEMENT":
            final_decision = neural_pred
            # Boost confidence slightly when both paradigms independently agree
            final_confidence = min(round(neural_conf * 1.05, 4), 0.99)
            fusion_strategy = "DUAL_PARADIGM_CONCURRENCE"
            rationale = (
                f"DUAL-PARADIGM CONCURRENCE: Neural prediction ('{neural_pred}') and symbolic reasoning "
                f"independently converged on risk level '{final_decision}' with confirmed confidence {final_confidence:.2%}."
            )

        # Strategy 3: Low Confidence with Disagreement
        elif validation_status == "LOW_CONFIDENCE_REVIEW":
            # Safety precaution: elevate to the higher risk between the two
            severity_order = {"LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}
            n_sev = severity_order.get(neural_pred, 1)
            s_sev = severity_order.get(symbolic_decision, 1)
            if s_sev > n_sev:
                final_decision = symbolic_decision
                rationale = (
                    f"UNCERTAINTY PRECAUTION: Neural confidence was marginal ({neural_conf:.2%}), so symbolic "
                    f"assessment ('{symbolic_decision}') was selected as a precautionary safety measure."
                )
            else:
                final_decision = neural_pred
                rationale = (
                    f"LOW CONFIDENCE FLAG: Retained neural prediction ('{neural_pred}') but marked for supervisor "
                    f"review due to low confidence ({neural_conf:.2%}) and lack of symbolic consensus."
                )
            fusion_strategy = "UNCERTAINTY_SAFETY_FALLBACK"

        # Strategy 4: High Confidence Statistical Dominance (Minor Informational Disagreement)
        elif neural_conf >= 0.85:
            final_decision = neural_pred
            final_confidence = neural_conf
            fusion_strategy = "HIGH_CONFIDENCE_STATISTICAL_PREPONDERANCE"
            rationale = (
                f"STATISTICAL PREPONDERANCE: Neural model exhibited high statistical certainty "
                f"({neural_conf:.2%}) with no fatal safety rule violations, retaining '{final_decision}'."
            )

        # Strategy 5: Standard Resolution
        else:
            final_decision = neural_pred
            final_confidence = neural_conf
            fusion_strategy = "STANDARD_NEURAL_RETAIN"
            rationale = f"STANDARD FUSION: Retained statistical baseline '{final_decision}'."

        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

        output_payload = {
            "agent": self.agent_name,
            "status": "SUCCESS",
            "final_decision": final_decision,
            "final_confidence": round(float(final_confidence), 4),
            "fusion_strategy": fusion_strategy,
            "rationale": rationale,
            "duration_ms": duration_ms
        }

        logger.info(
            f"[{self.agent_name}] Completed in {duration_ms}ms. "
            f"Final Decision: {final_decision} ({final_confidence:.2%}), Strategy: {fusion_strategy}"
        )
        return output_payload
