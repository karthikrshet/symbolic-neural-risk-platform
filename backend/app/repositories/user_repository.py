"""
Repository for User and Role database persistence.
"""

from typing import Optional, List
from sqlalchemy.orm import Session
from ..models.entities import User, Role
from ..core.security import hash_password

class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_role_by_name(self, name: str) -> Optional[Role]:
        return self.db.query(Role).filter(Role.name == name.upper()).first()

    def create_role(self, name: str, description: Optional[str] = None) -> Role:
        role = Role(name=name.upper(), description=description)
        self.db.add(role)
        self.db.commit()
        self.db.refresh(role)
        return role

    def get_by_email(self, email: str) -> Optional[User]:
        return self.db.query(User).filter(User.email == email.lower()).first()

    def get_by_id(self, user_id: str) -> Optional[User]:
        return self.db.query(User).filter(User.id == user_id).first()

    def create_user(
        self,
        email: str,
        password: str,
        full_name: str,
        role_name: str = "USER",
        emergency_contact_name: Optional[str] = None,
        emergency_contact_phone: Optional[str] = None
    ) -> User:
        role = self.get_role_by_name(role_name)
        if not role:
            role = self.create_role(name=role_name, description=f"Default role for {role_name}")

        hashed = hash_password(password)
        user = User(
            email=email.lower(),
            hashed_password=hashed,
            full_name=full_name,
            role_id=role.id,
            is_active=True,
            emergency_contact_name=emergency_contact_name,
            emergency_contact_phone=emergency_contact_phone
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def list_users(self, skip: int = 0, limit: int = 50) -> List[User]:
        return self.db.query(User).offset(skip).limit(limit).all()
