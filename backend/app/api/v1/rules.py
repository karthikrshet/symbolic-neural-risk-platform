"""
Rule Management and Interactive Testing Endpoints.
"""

import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...repositories.rule_repository import RuleRepository
from ...repositories.audit_repository import AuditRepository
from ...rules.parser import RuleParser
from ...rules.evaluator import ConditionEvaluator
from ...schemas.schemas import RuleCreate, RuleUpdate, RuleResponse, RuleTestRequest, RuleTestResponse
from ..deps import get_current_user, require_role

router = APIRouter(prefix="/rules", tags=["Symbolic Rules"])

@router.get("/", response_model=List[RuleResponse])
def get_all_rules(active_only: bool = False, db: Session = Depends(get_db)):
    repo = RuleRepository(db)
    # Ensure default rules are seeded if table is empty
    repo.seed_default_rules()
    rules = repo.get_all(active_only=active_only)
    
    result = []
    for r in rules:
        try:
            conds = json.loads(r.conditions) if isinstance(r.conditions, str) else r.conditions
        except Exception:
            conds = {}
        result.append({
            "id": r.id,
            "code": r.code,
            "name": r.name,
            "description": r.description,
            "conditions": conds,
            "outcome": r.outcome,
            "priority": r.priority,
            "is_active": r.is_active,
            "version": r.version,
            "created_at": r.created_at,
            "updated_at": r.updated_at
        })
    return result

@router.post("/", response_model=RuleResponse, status_code=status.HTTP_201_CREATED)
def create_rule(
    rule_data: RuleCreate,
    db: Session = Depends(get_db),
    admin_user = Depends(require_role("ADMIN"))
):
    repo = RuleRepository(db)
    if repo.get_by_code(rule_data.code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A rule with code '{rule_data.code}' already exists."
        )

    # Validate condition structure before saving
    try:
        RuleParser.parse(rule_data.conditions)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid condition AST syntax: {str(e)}"
        )

    new_rule = repo.create(rule_data.model_dump(), user_id=admin_user.id)
    AuditRepository(db).log(
        action="RULE_CREATED",
        resource_type="RULE",
        user_id=admin_user.id,
        resource_id=new_rule.id,
        details={"code": new_rule.code, "priority": new_rule.priority}
    )

    return {
        "id": new_rule.id,
        "code": new_rule.code,
        "name": new_rule.name,
        "description": new_rule.description,
        "conditions": json.loads(new_rule.conditions),
        "outcome": new_rule.outcome,
        "priority": new_rule.priority,
        "is_active": new_rule.is_active,
        "version": new_rule.version,
        "created_at": new_rule.created_at,
        "updated_at": new_rule.updated_at
    }

@router.put("/{rule_id}", response_model=RuleResponse)
def update_rule(
    rule_id: str,
    update_data: RuleUpdate,
    db: Session = Depends(get_db),
    admin_user = Depends(require_role("ADMIN"))
):
    repo = RuleRepository(db)
    rule = repo.get_by_id(rule_id)
    if not rule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule not found.")

    if update_data.conditions is not None:
        try:
            RuleParser.parse(update_data.conditions)
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid condition AST: {e}")

    updated = repo.update(rule_id, update_data.model_dump(exclude_unset=True))
    AuditRepository(db).log(
        action="RULE_UPDATED",
        resource_type="RULE",
        user_id=admin_user.id,
        resource_id=rule_id,
        details={"updated_fields": list(update_data.model_dump(exclude_unset=True).keys())}
    )

    return {
        "id": updated.id,
        "code": updated.code,
        "name": updated.name,
        "description": updated.description,
        "conditions": json.loads(updated.conditions),
        "outcome": updated.outcome,
        "priority": updated.priority,
        "is_active": updated.is_active,
        "version": updated.version,
        "created_at": updated.created_at,
        "updated_at": updated.updated_at
    }

@router.post("/test", response_model=RuleTestResponse)
def test_rule(test_req: RuleTestRequest, db: Session = Depends(get_db)):
    """
    Evaluates a specific rule or custom condition AST against provided features
    without affecting the production database.
    """
    repo = RuleRepository(db)
    conditions = None
    outcome = "TEST_OUTCOME"
    priority = 50
    code = test_req.rule_code

    if test_req.custom_conditions:
        conditions = test_req.custom_conditions
    elif test_req.rule_id:
        rule = repo.get_by_id(test_req.rule_id)
        if not rule:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule ID not found.")
        conditions = json.loads(rule.conditions)
        outcome = rule.outcome
        priority = rule.priority
        code = rule.code
    elif test_req.rule_code:
        rule = repo.get_by_code(test_req.rule_code)
        if not rule:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Rule code not found.")
        conditions = json.loads(rule.conditions)
        outcome = rule.outcome
        priority = rule.priority
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Specify rule_id, rule_code, or custom_conditions.")

    try:
        condition_tree = RuleParser.parse(conditions)
        features_dict = test_req.features.model_dump()
        is_satisfied, evidence = ConditionEvaluator.evaluate(condition_tree, features_dict)
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Evaluation failed: {e}")

    return {
        "rule_code": code,
        "is_satisfied": is_satisfied,
        "outcome": outcome if is_satisfied else None,
        "priority": priority,
        "condition_evidence": evidence
    }
