"""
Repository for Symbolic Rule database operations and synchronization with rule engine.
"""

import json
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from ..models.entities import Rule
from ..rules.engine import DEFAULT_RULES

class RuleRepository:
    def __init__(self, db: Session):
        self.db = db

    def seed_default_rules(self, admin_id: Optional[str] = None):
        """Seeds initial default safety rules if database table is empty."""
        count = self.db.query(Rule).count()
        if count == 0:
            for r in DEFAULT_RULES:
                rule_obj = Rule(
                    id=r["id"],
                    code=r["code"],
                    name=r["name"],
                    description=r["description"],
                    conditions=json.dumps(r["conditions"]),
                    outcome=r["outcome"],
                    priority=r["priority"],
                    is_active=r["is_active"],
                    version=r["version"],
                    created_by=admin_id
                )
                self.db.add(rule_obj)
            self.db.commit()

    def get_all(self, active_only: bool = False) -> List[Rule]:
        query = self.db.query(Rule)
        if active_only:
            query = query.filter(Rule.is_active == True)
        return query.order_by(Rule.priority.desc()).all()

    def get_by_id(self, rule_id: str) -> Optional[Rule]:
        return self.db.query(Rule).filter(Rule.id == rule_id).first()

    def get_by_code(self, code: str) -> Optional[Rule]:
        return self.db.query(Rule).filter(Rule.code == code).first()

    def create(self, rule_data: Dict[str, Any], user_id: Optional[str] = None) -> Rule:
        conditions_str = (
            rule_data["conditions"]
            if isinstance(rule_data["conditions"], str)
            else json.dumps(rule_data["conditions"])
        )
        rule = Rule(
            code=rule_data["code"],
            name=rule_data["name"],
            description=rule_data["description"],
            conditions=conditions_str,
            outcome=rule_data["outcome"],
            priority=rule_data.get("priority", 50),
            is_active=rule_data.get("is_active", True),
            version=1,
            created_by=user_id
        )
        self.db.add(rule)
        self.db.commit()
        self.db.refresh(rule)
        return rule

    def update(self, rule_id: str, update_data: Dict[str, Any]) -> Optional[Rule]:
        rule = self.get_by_id(rule_id)
        if not rule:
            return None

        if "name" in update_data and update_data["name"] is not None:
            rule.name = update_data["name"]
        if "description" in update_data and update_data["description"] is not None:
            rule.description = update_data["description"]
        if "outcome" in update_data and update_data["outcome"] is not None:
            rule.outcome = update_data["outcome"]
        if "priority" in update_data and update_data["priority"] is not None:
            rule.priority = update_data["priority"]
        if "is_active" in update_data and update_data["is_active"] is not None:
            rule.is_active = update_data["is_active"]
        if "conditions" in update_data and update_data["conditions"] is not None:
            rule.conditions = (
                update_data["conditions"]
                if isinstance(update_data["conditions"], str)
                else json.dumps(update_data["conditions"])
            )
            rule.version += 1

        self.db.commit()
        self.db.refresh(rule)
        return rule

    def to_engine_dict_list(self) -> List[Dict[str, Any]]:
        """Converts active DB rules into the format expected by the SymbolicRuleEngine."""
        rules = self.get_all(active_only=True)
        result = []
        for r in rules:
            try:
                conds = json.loads(r.conditions)
            except Exception:
                conds = r.conditions
            result.append({
                "id": r.id,
                "code": r.code,
                "name": r.name,
                "description": r.description,
                "conditions": conds,
                "outcome": r.outcome,
                "priority": r.priority,
                "is_active": r.is_active,
                "version": r.version
            })
        return result
