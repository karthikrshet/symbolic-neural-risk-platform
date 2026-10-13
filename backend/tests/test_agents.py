"""
Unit Tests for Multi-Agent Decision Architecture and Orchestration.
"""

import pytest
from app.agents.neural_agent import NeuralAnalysisAgent
from app.agents.symbolic_agent import SymbolicReasoningAgent
from app.agents.validation_agent import ValidationAgent
from app.agents.fusion_agent import DecisionFusionAgent
from app.agents.explanation_agent import ExplanationAgent
from app.agents.orchestrator import DecisionOrchestrator

SAMPLE_SAFE_FEATURES = {
    "crime_density_score": 15.0,
    "violent_crime_ratio": 0.05,
    "lighting_level": 0.85,
    "emergency_response_time_min": 6.0,
    "community_incident_score": 12.0,
    "police_presence_score": 75.0,
    "commercial_density_score": 70.0,
    "hour_of_day": 14,
    "is_weekend": 0,
    "location_vulnerability_score": 0.20
}

SAMPLE_HAZARD_FEATURES = {
    "crime_density_score": 85.0,
    "violent_crime_ratio": 0.50,
    "lighting_level": 0.10,
    "emergency_response_time_min": 18.0,
    "community_incident_score": 80.0,
    "police_presence_score": 10.0,
    "commercial_density_score": 10.0,
    "hour_of_day": 2,
    "is_weekend": 1,
    "location_vulnerability_score": 0.95
}

def test_neural_analysis_agent():
    agent = NeuralAnalysisAgent()
    res = agent.run(SAMPLE_SAFE_FEATURES)
    assert res["status"] == "SUCCESS"
    assert res["predicted_class"] in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    assert 0.0 <= res["confidence"] <= 1.0
    assert len(res["feature_contributions"]) == 10

def test_symbolic_reasoning_agent():
    agent = SymbolicReasoningAgent()
    res = agent.run(SAMPLE_HAZARD_FEATURES)
    assert res["status"] == "SUCCESS"
    assert res["symbolic_decision"] == "CRITICAL"
    assert res["triggered_count"] > 0

def test_validation_agent_agreement():
    val_agent = ValidationAgent()
    neural_out = {"predicted_class": "LOW", "confidence": 0.92, "validation_warnings": []}
    symbolic_out = {"symbolic_decision": "LOW", "triggered_rules": [], "max_priority": 0}

    val_res = val_agent.run(neural_out, symbolic_out, SAMPLE_SAFE_FEATURES)
    assert val_res["validation_status"] == "AGREEMENT"
    assert val_res["requires_override"] is False

def test_validation_agent_safety_override():
    val_agent = ValidationAgent()
    neural_out = {"predicted_class": "MEDIUM", "confidence": 0.95, "validation_warnings": []}
    symbolic_out = {
        "symbolic_decision": "CRITICAL",
        "max_priority": 95,
        "triggered_rules": [
            {"rule_code": "RULE-CRITICAL-VIOLENT-DARKNESS", "priority": 95, "outcome": "CRITICAL"}
        ]
    }

    val_res = val_agent.run(neural_out, symbolic_out, SAMPLE_HAZARD_FEATURES)
    assert val_res["validation_status"] == "CONFLICT_DETECTED"
    assert val_res["requires_override"] is True

def test_decision_fusion_override_logic():
    fusion_agent = DecisionFusionAgent()
    neural_out = {"predicted_class": "LOW", "confidence": 0.88}
    symbolic_out = {"symbolic_decision": "CRITICAL"}
    val_out = {
        "validation_status": "CONFLICT_DETECTED",
        "requires_override": True,
        "override_reason": "High priority safety constraint violated"
    }

    res = fusion_agent.run(neural_out, symbolic_out, val_out)
    assert res["final_decision"] == "CRITICAL"
    assert res["fusion_strategy"] == "SAFETY_RULE_OVERRIDE"

def test_orchestrator_complete_trace():
    orchestrator = DecisionOrchestrator()
    trace = orchestrator.process(SAMPLE_HAZARD_FEATURES)

    assert "run_id" in trace
    assert trace["decision_fusion"]["final_decision"] in ["CRITICAL", "HIGH"]
    assert len(trace["pipeline_trace"]["agent_runs"]) == 5
    assert len(trace["pipeline_trace"]["agent_messages"]) == 4
    assert len(trace["explanation"]["summary_text"]) > 20
