"""
Rule Condition Evaluator for Symbolic Reasoning Subsystem.
Safely evaluates parsed condition trees against input feature dictionaries without eval/exec.
"""

from typing import Any, Dict, Tuple, List
from .parser import ConditionNode, LogicalGroupNode, SUPPORTED_OPERATORS

class ConditionEvaluator:
    """Evaluates AST condition nodes against a feature dictionary."""

    @staticmethod
    def evaluate(node: Any, features: Dict[str, Any]) -> Tuple[bool, List[Dict[str, Any]]]:
        """
        Returns:
            (is_satisfied: bool, trace_evidence: List[Dict])
        """
        if isinstance(node, ConditionNode):
            return ConditionEvaluator._eval_condition(node, features)
        elif isinstance(node, LogicalGroupNode):
            return ConditionEvaluator._eval_logical_group(node, features)
        else:
            raise TypeError(f"Unknown condition node type: {type(node)}")

    @staticmethod
    def _eval_condition(node: ConditionNode, features: Dict[str, Any]) -> Tuple[bool, List[Dict[str, Any]]]:
        if node.field not in features:
            # Missing feature: fails condition
            evidence = {
                "field": node.field,
                "operator": node.op,
                "threshold": node.value,
                "actual_value": None,
                "satisfied": False,
                "error": "Field missing from input"
            }
            return False, [evidence]

        actual = features[node.field]
        op_func = SUPPORTED_OPERATORS[node.op]

        try:
            # Cast actual value to type of target if both numeric
            if isinstance(node.value, (int, float)) and isinstance(actual, (int, float, str)):
                actual_num = float(actual)
                satisfied = bool(op_func(actual_num, float(node.value)))
            else:
                satisfied = bool(op_func(actual, node.value))
        except Exception as e:
            satisfied = False

        evidence = {
            "field": node.field,
            "operator": node.op,
            "threshold": node.value,
            "actual_value": actual,
            "satisfied": satisfied
        }
        return satisfied, [evidence]

    @staticmethod
    def _eval_logical_group(group: LogicalGroupNode, features: Dict[str, Any]) -> Tuple[bool, List[Dict[str, Any]]]:
        child_evidences = []
        
        if group.logic == "AND":
            overall_satisfied = True
            for child in group.children:
                sat, ev = ConditionEvaluator.evaluate(child, features)
                child_evidences.extend(ev)
                if not sat:
                    overall_satisfied = False
            return overall_satisfied, child_evidences

        elif group.logic == "OR":
            overall_satisfied = False
            for child in group.children:
                sat, ev = ConditionEvaluator.evaluate(child, features)
                child_evidences.extend(ev)
                if sat:
                    overall_satisfied = True
            return overall_satisfied, child_evidences

        raise ValueError(f"Unknown logic operator: {group.logic}")
