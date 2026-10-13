"""
Agent 3: Validation Agent.
Responsible for:
- Cross-validating neural statistical prediction against deterministic symbolic reasoning
- Detecting agreement, disagreement, and high-priority safety rule conflicts
- Flagging low-confidence or boundary anomaly conditions
- Assessing decision reliability
"""

import time
import logging
from typing import Dict, Any, List

logger = logging.getLogger("ValidationAgent")

SEVERITY_MAP = {
    "LOW": 1,
    "MEDIUM": 2,
    "HIGH": 3,
    "CRITICAL": 4
}

CONFIDENCE_THRESHOLD = 0.65

class ValidationAgent:
    """Agent performing cross-paradigm consistency checking and conflict detection."""

    def __init__(self):
        self.agent_name = "ValidationAgent"

    def run(
        self,
        neural_output: Dict[str, Any],
        symbolic_output: Dict[str, Any],
        input_features: Dict[str, Any]
    ) -> Dict[str, Any]:
        start_time = time.perf_counter()
        logger.info(f"[{self.agent_name}] Beginning validation and conflict check...")

        neural_class = neural_output["predicted_class"]
        neural_conf = neural_output["confidence"]
        symbolic_class = symbolic_output["symbolic_decision"]
        triggered_rules = symbolic_output["triggered_rules"]
        max_priority = symbolic_output["max_priority"]

        conflicts = []
        warnings = []
        requires_override = False
        override_reason = None

        neural_sev = SEVERITY_MAP.get(neural_class, 1)
        symbolic_sev = SEVERITY_MAP.get(symbolic_class, 1)

        # 1. Agreement Assessment
        if neural_class == symbolic_class:
            validation_status = "AGREEMENT"
        else:
            validation_status = "DISAGREEMENT"

        # 2. Safety Rule Conflict Check
        # If a high-priority safety constraint (priority >= 80) triggered with higher severity than neural
        high_priority_rules = [r for r in triggered_rules if r.get("priority", 0) >= 80]
        if high_priority_rules and symbolic_sev > neural_sev:
            validation_status = "CONFLICT_DETECTED"
            requires_override = True
            rule_codes = ", ".join([r["rule_code"] for r in high_priority_rules])
            conflict_msg = (
                f"Safety Conflict: Neural model predicted '{neural_class}', but high-priority safety "
                f"rule(s) [{rule_codes}] triggered with severity '{symbolic_class}'."
            )
            conflicts.append(conflict_msg)
            override_reason = conflict_msg

        # If neural predicts higher severity than symbolic, but no adverse rules fired
        elif neural_sev > symbolic_sev and len(triggered_rules) == 0:
            warnings.append(
                f"Neural model predicted elevated risk '{neural_class}', but no explicit symbolic rules were triggered."
            )

        # 3. Confidence Evaluation
        if neural_conf < CONFIDENCE_THRESHOLD:
            warnings.append(
                f"Neural confidence ({neural_conf:.2%}) is below certainty threshold ({CONFIDENCE_THRESHOLD:.0%})."
            )
            if validation_status == "DISAGREEMENT":
                validation_status = "LOW_CONFIDENCE_REVIEW"

        # 4. Check for input validation warnings
        if neural_output.get("validation_warnings"):
            warnings.extend(neural_output["validation_warnings"])

        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

        output_payload = {
            "agent": self.agent_name,
            "status": "SUCCESS",
            "validation_status": validation_status,
            "is_agreement": (neural_class == symbolic_class),
            "conflicts": conflicts,
            "warnings": warnings,
            "requires_override": requires_override,
            "override_reason": override_reason,
            "neural_confidence": neural_conf,
            "confidence_assessment": "HIGH" if neural_conf >= 0.85 else ("MEDIUM" if neural_conf >= 0.65 else "LOW"),
            "duration_ms": duration_ms
        }

        logger.info(
            f"[{self.agent_name}] Completed in {duration_ms}ms. "
            f"Status: {validation_status}, Conflicts: {len(conflicts)}, Warnings: {len(warnings)}"
        )
        return output_payload
