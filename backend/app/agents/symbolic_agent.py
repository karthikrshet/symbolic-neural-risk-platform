"""
Agent 2: Symbolic Reasoning Agent.
Responsible for:
- Loading active domain safety rules
- Evaluating input features against rule conditions
- Identifying triggered rules and violation evidence
- Calculating symbolic risk category and maximum priority
- Providing traceable rule execution logs
"""

import time
import logging
from typing import Dict, Any, List, Optional
from ..rules.engine import SymbolicRuleEngine

logger = logging.getLogger("SymbolicReasoningAgent")

class SymbolicReasoningAgent:
    """Agent executing rule-based deterministic reasoning on domain features."""

    def __init__(self, rule_engine: Optional[SymbolicRuleEngine] = None):
        self.rule_engine = rule_engine or SymbolicRuleEngine()
        self.agent_name = "SymbolicReasoningAgent"

    def run(self, input_features: Dict[str, Any]) -> Dict[str, Any]:
        start_time = time.perf_counter()
        logger.info(f"[{self.agent_name}] Beginning symbolic rule evaluation...")

        # Evaluate rules
        engine_result = self.rule_engine.evaluate(input_features)
        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

        output_payload = {
            "agent": self.agent_name,
            "status": "SUCCESS",
            "symbolic_decision": engine_result["symbolic_decision"],
            "max_priority": engine_result["max_priority"],
            "triggered_rules": engine_result["triggered_rules"],
            "risk_factors": engine_result["risk_factors"],
            "rule_executions": engine_result["rule_executions"],
            "total_rules_evaluated": engine_result["total_rules_evaluated"],
            "triggered_count": engine_result["triggered_count"],
            "duration_ms": duration_ms
        }

        logger.info(
            f"[{self.agent_name}] Completed in {duration_ms}ms. "
            f"Decision: {output_payload['symbolic_decision']}, Triggered: {output_payload['triggered_count']} rules."
        )
        return output_payload
