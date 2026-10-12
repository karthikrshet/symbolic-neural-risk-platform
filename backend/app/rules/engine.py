"""
Symbolic Rule Engine Subsystem.
Coordinates rule parsing, condition evaluation, deterministic conflict resolution,
and generates structured symbolic evidence for decision support.
"""

from typing import List, Dict, Any, Optional
import logging
from .parser import RuleParser
from .evaluator import ConditionEvaluator

logger = logging.getLogger("RuleEngine")

SEVERITY_ORDER = {
    "CRITICAL": 4,
    "HIGH": 3,
    "MEDIUM": 2,
    "LOW": 1
}

# Standard Default Knowledge Base Rules grounded in Chicago empirical domain features
DEFAULT_RULES = [
    {
        "id": "rule-001",
        "code": "RULE-CRITICAL-VIOLENT-DARKNESS",
        "name": "High Violent Crime Density & Severe Darkness",
        "description": "If violent crime ratio is above 35% and environmental lighting is low (< 0.25), risk is CRITICAL.",
        "conditions": {
            "logic": "AND",
            "conditions": [
                {"field": "violent_crime_ratio", "operator": ">=", "value": 0.35},
                {"field": "lighting_level", "operator": "<=", "value": 0.25}
            ]
        },
        "outcome": "CRITICAL",
        "priority": 100,
        "is_active": True,
        "version": 1
    },
    {
        "id": "rule-002",
        "code": "RULE-HIGH-CRIME-DENSITY-LOW-LIGHT",
        "name": "High Crime Density with Inadequate Lighting",
        "description": "If crime density score is above 65.0 and lighting is below 0.40, risk factor is HIGH.",
        "conditions": {
            "logic": "AND",
            "conditions": [
                {"field": "crime_density_score", "operator": ">=", "value": 65.0},
                {"field": "lighting_level", "operator": "<", "value": 0.40}
            ]
        },
        "outcome": "HIGH",
        "priority": 85,
        "is_active": True,
        "version": 1
    },
    {
        "id": "rule-003",
        "code": "RULE-CRITICAL-VULNERABLE-NIGHT",
        "name": "Vulnerable Isolated Location at Night",
        "description": "If location vulnerability index is >= 0.85 (e.g. alley, vacant lot) during late night hours (>= 22 or <= 4), risk is CRITICAL.",
        "conditions": {
            "logic": "AND",
            "conditions": [
                {"field": "location_vulnerability_score", "operator": ">=", "value": 0.85},
                {"field": "lighting_level", "operator": "<=", "value": 0.30}
            ]
        },
        "outcome": "CRITICAL",
        "priority": 95,
        "is_active": True,
        "version": 1
    },
    {
        "id": "rule-004",
        "code": "RULE-HIGH-DELAYED-EMERGENCY-RESPONSE",
        "name": "Prolonged Emergency Response Latency",
        "description": "If emergency response time exceeds 14.0 minutes in an area with elevated crime density (> 50.0), risk is HIGH.",
        "conditions": {
            "logic": "AND",
            "conditions": [
                {"field": "emergency_response_time_min", "operator": ">=", "value": 14.0},
                {"field": "crime_density_score", "operator": ">=", "value": 50.0}
            ]
        },
        "outcome": "HIGH",
        "priority": 75,
        "is_active": True,
        "version": 1
    },
    {
        "id": "rule-005",
        "code": "RULE-MEDIUM-HIGH-COMMUNITY-INCIDENT",
        "name": "Elevated Community Disturbance Activity",
        "description": "If community 311 disturbance score is >= 60.0, risk factor is at least MEDIUM.",
        "conditions": [
            {"field": "community_incident_score", "operator": ">=", "value": 60.0}
        ],
        "outcome": "MEDIUM",
        "priority": 60,
        "is_active": True,
        "version": 1
    },
    {
        "id": "rule-006",
        "code": "RULE-LOW-SAFE-ENVIRONMENT",
        "name": "High Commercial Activity with Daylight & Police Deterrence",
        "description": "If lighting level is high (>= 0.75), commercial density is >= 60.0, and violent crime ratio is low (< 0.15), risk is LOW.",
        "conditions": {
            "logic": "AND",
            "conditions": [
                {"field": "lighting_level", "operator": ">=", "value": 0.75},
                {"field": "commercial_density_score", "operator": ">=", "value": 60.0},
                {"field": "violent_crime_ratio", "operator": "<", "value": 0.15}
            ]
        },
        "outcome": "LOW",
        "priority": 70,
        "is_active": True,
        "version": 1
    },
    {
        "id": "rule-007",
        "code": "RULE-HIGH-LOW-POLICE-DETERRENCE",
        "name": "Low Police Presence with Elevated Incidents",
        "description": "If police presence score is low (< 20.0) and crime density is >= 60.0, risk factor is HIGH.",
        "conditions": {
            "logic": "AND",
            "conditions": [
                {"field": "police_presence_score", "operator": "<", "value": 20.0},
                {"field": "crime_density_score", "operator": ">=", "value": 60.0}
            ]
        },
        "outcome": "HIGH",
        "priority": 80,
        "is_active": True,
        "version": 1
    }
]

class SymbolicRuleEngine:
    """Production rule engine for evaluating safety and risk rules."""

    def __init__(self, rules: Optional[List[Dict[str, Any]]] = None):
        self._rules = rules or list(DEFAULT_RULES)

    def set_rules(self, rules: List[Dict[str, Any]]) -> None:
        self._rules = rules

    def get_active_rules(self) -> List[Dict[str, Any]]:
        return [r for r in self._rules if r.get("is_active", True)]

    def evaluate(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Evaluates input features against all active rules.
        
        Returns:
            Dict containing:
            - triggered_rules: List of triggered rules with condition evidence
            - symbolic_decision: Overall symbolic risk level (CRITICAL, HIGH, MEDIUM, LOW)
            - max_priority: Highest priority of fired rules
            - risk_factors: List of human-readable factor descriptions
            - rule_executions: Detailed execution trace for all evaluated rules
        """
        active_rules = self.get_active_rules()
        # Sort by priority descending
        sorted_rules = sorted(active_rules, key=lambda r: r.get("priority", 0), reverse=True)

        triggered_rules = []
        rule_executions = []
        risk_factors = []

        highest_severity_val = 0
        symbolic_decision = "LOW"
        max_priority = 0

        for rule in sorted_rules:
            rule_id = rule.get("id")
            rule_code = rule.get("code")
            outcome = rule.get("outcome", "MEDIUM").upper()
            priority = rule.get("priority", 1)

            try:
                condition_tree = RuleParser.parse(rule.get("conditions"))
                is_satisfied, condition_evidence = ConditionEvaluator.evaluate(condition_tree, features)
            except Exception as e:
                logger.error(f"Error evaluating rule {rule_code}: {e}")
                is_satisfied = False
                condition_evidence = [{"error": str(e)}]

            execution_entry = {
                "rule_id": rule_id,
                "rule_code": rule_code,
                "rule_name": rule.get("name"),
                "priority": priority,
                "outcome": outcome,
                "triggered": is_satisfied,
                "condition_details": condition_evidence
            }
            rule_executions.append(execution_entry)

            if is_satisfied:
                triggered_entry = dict(execution_entry)
                triggered_entry["description"] = rule.get("description")
                triggered_rules.append(triggered_entry)

                factor_desc = f"{rule.get('name')}: indicates {outcome} risk ({rule.get('description')})"
                risk_factors.append(factor_desc)

                sev_val = SEVERITY_ORDER.get(outcome, 1)
                # Rule selection logic:
                # 1. Higher priority rule takes precedence
                # 2. Or higher severity if same priority
                if priority > max_priority or (priority == max_priority and sev_val > highest_severity_val):
                    max_priority = priority
                    highest_severity_val = sev_val
                    symbolic_decision = outcome
                elif sev_val > highest_severity_val and priority >= 50:
                    highest_severity_val = sev_val
                    symbolic_decision = outcome

        # If no rules fired, default symbolic decision is LOW or baseline
        if not triggered_rules:
            symbolic_decision = "LOW"
            risk_factors.append("No adverse safety rules triggered based on provided environmental features.")

        return {
            "triggered_rules": triggered_rules,
            "symbolic_decision": symbolic_decision,
            "max_priority": max_priority,
            "risk_factors": risk_factors,
            "rule_executions": rule_executions,
            "total_rules_evaluated": len(sorted_rules),
            "triggered_count": len(triggered_rules)
        }
