"""
User Administration and Emergency Beacon Endpoints.
"""

import json
from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...repositories.user_repository import UserRepository
from ...repositories.audit_repository import AuditRepository
from ...models.entities import EmergencyEvent, User
from ...schemas.schemas import UserResponse, RoleChange, EmergencyEventCreate, EmergencyEventResponse
from ..deps import get_current_user, require_role

router = APIRouter(tags=["Users & Emergency"])

@router.get("/users", response_model=List[UserResponse])
def list_users(
    skip: int = 0, limit: int = 50,
    db: Session = Depends(get_db),
    admin_user = Depends(require_role("ADMIN"))
):
    repo = UserRepository(db)
    users = repo.list_users(skip=skip, limit=limit)
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role.name if u.role else "USER",
            "is_active": u.is_active,
            "emergency_contact_name": u.emergency_contact_name,
            "emergency_contact_phone": u.emergency_contact_phone,
            "created_at": u.created_at
        }
        for u in users
    ]

@router.put("/users/{user_id}/role", response_model=UserResponse)
def change_role(
    user_id: str,
    change: RoleChange,
    db: Session = Depends(get_db),
    admin_user = Depends(require_role("ADMIN"))
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="There is no such user.")
    user.role = UserRepository(db).get_role_by_name(change.role)
    db.commit()
    AuditRepository(db).log(
        action="ROLE_CHANGED", resource_type="USER", user_id=admin_user.id, resource_id=user.id, details={"role": change.role}
    )
    return {
        "id": user.id, "email": user.email, "full_name": user.full_name, "role": user.role.name, "is_active": user.is_active,
        "emergency_contact_name": user.emergency_contact_name, "emergency_contact_phone": user.emergency_contact_phone,
        "created_at": user.created_at
    }

@router.get("/audit-logs")
def list_audit_logs(
    skip: int = 0, limit: int = 50,
    db: Session = Depends(get_db),
    admin_user = Depends(require_role("ADMIN"))
):
    repo = AuditRepository(db)
    logs = repo.list_logs(skip=skip, limit=limit)
    return [
        {
            "id": l.id,
            "user_id": l.user_id,
            "action": l.action,
            "resource_type": l.resource_type,
            "resource_id": l.resource_id,
            "details": json.loads(l.details) if l.details else None,
            "ip_address": l.ip_address,
            "created_at": l.created_at
        }
        for l in logs
    ]

@router.post("/emergency/beacon", response_model=EmergencyEventResponse, status_code=status.HTTP_201_CREATED)
def trigger_emergency_beacon(
    event_data: EmergencyEventCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    event = EmergencyEvent(
        user_id=current_user.id,
        latitude=event_data.latitude,
        longitude=event_data.longitude,
        location_description=event_data.location_description,
        event_type=event_data.event_type,
        status="RECORDED",
        metadata_payload=json.dumps(event_data.metadata_payload) if event_data.metadata_payload else None,
        created_at=datetime.utcnow()
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    AuditRepository(db).log(
        action="EMERGENCY_BEACON_TRIGGERED",
        resource_type="EMERGENCY",
        user_id=current_user.id,
        resource_id=event.id,
        details={"lat": event.latitude, "lon": event.longitude}
    )

    return {
        "id": event.id,
        "event_type": event.event_type,
        "status": event.status,
        "location_description": event.location_description,
        "latitude": event.latitude,
        "longitude": event.longitude,
        "created_at": event.created_at,
        "emergency_contact_name": current_user.emergency_contact_name,
        "emergency_contact_phone": current_user.emergency_contact_phone,
        "delivery_confirmation": "Emergency event recorded to server ledger. Emergency contacts and local safety authorities available for calling."
    }
