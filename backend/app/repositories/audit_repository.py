"""
Repository for System Audit Logging.
"""

import json
from typing import Optional, Dict, Any, List
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import desc
from ..models.entities import AuditLog

class AuditRepository:
    def __init__(self, db: Session):
        self.db = db

    def log(
        self,
        action: str,
        resource_type: str,
        user_id: Optional[str] = None,
        resource_id: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
        ip_address: Optional[str] = None
    ) -> AuditLog:
        details_str = json.dumps(details) if details else None
        audit = AuditLog(
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details=details_str,
            ip_address=ip_address,
            created_at=datetime.utcnow()
        )
        self.db.add(audit)
        self.db.commit()
        self.db.refresh(audit)
        return audit

    def list_logs(self, skip: int = 0, limit: int = 50) -> List[AuditLog]:
        return self.db.query(AuditLog).order_by(desc(AuditLog.created_at)).offset(skip).limit(limit).all()
