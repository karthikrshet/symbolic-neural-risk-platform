"""
Rule Condition Parser for Symbolic Reasoning Subsystem.
Parses AST condition expressions and condition dictionaries into evaluatable objects.
"""

from typing import Any, Dict, List, Union
import json
import operator

SUPPORTED_OPERATORS = {
    ">": operator.gt,
    "<": operator.lt,
    ">=": operator.ge,
    "<=": operator.le,
    "==": operator.eq,
    "!=": operator.ne,
    "in": lambda val, container: val in container,
    "not_in": lambda val, container: val not in container,
    "between": lambda val, bounds: bounds[0] <= val <= bounds[1]
}

class ConditionNode:
    """Represents a single atomic condition: field operator value."""
    def __init__(self, field: str, op: str, value: Any):
        if op not in SUPPORTED_OPERATORS:
            raise ValueError(f"Unsupported operator: {op}. Supported: {list(SUPPORTED_OPERATORS.keys())}")
        self.field = field
        self.op = op
        self.value = value

    def to_dict(self) -> Dict[str, Any]:
        return {"field": self.field, "operator": self.op, "value": self.value}

    def __repr__(self) -> str:
        return f"{self.field} {self.op} {self.value}"


class LogicalGroupNode:
    """Represents a logical grouping (AND / OR) of conditions or nested groups."""
    def __init__(self, logic: str, children: List[Union[ConditionNode, 'LogicalGroupNode']]):
        logic_upper = logic.upper()
        if logic_upper not in ("AND", "OR"):
            raise ValueError(f"Unsupported logical operator: {logic}. Must be 'AND' or 'OR'.")
        self.logic = logic_upper
        self.children = children

    def to_dict(self) -> Dict[str, Any]:
        return {
            "logic": self.logic,
            "conditions": [c.to_dict() for c in self.children]
        }

    def __repr__(self) -> str:
        return f"({f' {self.logic} '.join([repr(c) for c in self.children])})"


class RuleParser:
    """Parses JSON or dict structures into executable condition trees."""
    
    @staticmethod
    def parse(conditions_data: Union[str, Dict[str, Any], List[Dict[str, Any]]]) -> Union[LogicalGroupNode, ConditionNode]:
        if isinstance(conditions_data, str):
            try:
                conditions_data = json.loads(conditions_data)
            except Exception as e:
                raise ValueError(f"Invalid JSON condition string: {e}")

        # If it's a list of atomic conditions, treat as implicit AND
        if isinstance(conditions_data, list):
            children = [RuleParser._parse_single(c) for c in conditions_data]
            return LogicalGroupNode(logic="AND", children=children)

        # If it's a dict with explicit logical operator
        if isinstance(conditions_data, dict):
            if "logic" in conditions_data and "conditions" in conditions_data:
                logic = conditions_data["logic"].upper()
                children = [RuleParser.parse(c) for c in conditions_data["conditions"]]
                return LogicalGroupNode(logic=logic, children=children)
            elif "field" in conditions_data:
                return RuleParser._parse_single(conditions_data)
            else:
                raise ValueError("Condition dict must contain either 'logic' & 'conditions' or 'field' & 'operator' & 'value'.")

        raise ValueError(f"Unexpected conditions structure: {type(conditions_data)}")

    @staticmethod
    def _parse_single(item: Dict[str, Any]) -> ConditionNode:
        field = item.get("field")
        op = item.get("operator") or item.get("op")
        value = item.get("value") or item.get("val")
        if field is None or op is None or value is None:
            raise ValueError(f"Atomic condition requires 'field', 'operator', and 'value'. Got: {item}")
        return ConditionNode(field=field, op=op, value=value)
