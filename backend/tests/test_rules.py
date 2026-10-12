"""
Unit Tests for Symbolic Rule Parser and Evaluator.
"""

import pytest
from app.rules.parser import RuleParser, ConditionNode, LogicalGroupNode
from app.rules.evaluator import ConditionEvaluator
from app.rules.engine import SymbolicRuleEngine

def test_atomic_condition_parser():
    cond = {"field": "crime_density_score", "operator": ">", "value": 50.0}
    node = RuleParser.parse(cond)
    assert isinstance(node, ConditionNode)
    assert node.field == "crime_density_score"
    assert node.op == ">"
    assert node.value == 50.0

def test_logical_group_parser():
    data = {
        "logic": "AND",
        "conditions": [
            {"field": "lighting_level", "operator": "<", "value": 0.3},
            {"field": "violent_crime_ratio", "operator": ">=", "value": 0.25}
        ]
    }
    node = RuleParser.parse(data)
    assert isinstance(node, LogicalGroupNode)
    assert node.logic == "AND"
    assert len(node.children) == 2

def test_evaluator_numeric_comparison():
    node = ConditionNode(field="crime_density_score", op=">=", value=60.0)
    features_pass = {"crime_density_score": 75.0}
    features_fail = {"crime_density_score": 45.0}

    sat, ev = ConditionEvaluator.evaluate(node, features_pass)
    assert sat is True
    assert ev[0]["satisfied"] is True

    sat_fail, ev_fail = ConditionEvaluator.evaluate(node, features_fail)
    assert sat_fail is False
    assert ev_fail[0]["satisfied"] is False

def test_evaluator_missing_field():
    node = ConditionNode(field="unknown_feature", op="==", value=10.0)
    sat, ev = ConditionEvaluator.evaluate(node, {"other_feature": 5.0})
    assert sat is False
    assert "missing" in ev[0].get("error", "").lower()

def test_rule_engine_evaluation():
    engine = SymbolicRuleEngine()
    features = {
        "crime_density_score": 80.0,
        "violent_crime_ratio": 0.45,
        "lighting_level": 0.15,
        "emergency_response_time_min": 16.0,
        "community_incident_score": 70.0,
        "police_presence_score": 15.0,
        "commercial_density_score": 20.0,
        "hour_of_day": 23,
        "is_weekend": 1,
        "location_vulnerability_score": 0.90
    }
    result = engine.evaluate(features)
    assert result["symbolic_decision"] == "CRITICAL"
    assert len(result["triggered_rules"]) >= 3
    assert result["max_priority"] >= 95
