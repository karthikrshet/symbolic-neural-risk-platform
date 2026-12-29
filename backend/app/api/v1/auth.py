"""
Authentication Endpoints: Registration, Login, Token Generation, and User Profile.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...core.database import get_db
from ...core.security import verify_password, create_access_token
from ...repositories.user_repository import UserRepository
from ...repositories.audit_repository import AuditRepository
from ...schemas.schemas import UserRegister, UserLogin, Token, UserResponse
from ..deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    repo = UserRepository(db)
    existing = repo.get_by_email(user_data.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    user = repo.create_user(
        email=user_data.email,
        password=user_data.password,
        full_name=user_data.full_name,
        role_name="USER",  # an administrator gives more rights later
        emergency_contact_name=user_data.emergency_contact_name,
        emergency_contact_phone=user_data.emergency_contact_phone
    )

    access_token = create_access_token(data={"sub": user.id, "email": user.email, "role": user.role.name})
    
    # Audit log
    AuditRepository(db).log(
        action="USER_REGISTERED",
        resource_type="USER",
        user_id=user.id,
        resource_id=user.id,
        details={"email": user.email, "role": user.role.name}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role.name,
            "emergency_contact_name": user.emergency_contact_name,
            "emergency_contact_phone": user.emergency_contact_phone
        }
    }

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    repo = UserRepository(db)
    user = repo.get_by_email(login_data.email)
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Account is deactivated.")

    role_name = user.role.name if user.role else "USER"
    access_token = create_access_token(data={"sub": user.id, "email": user.email, "role": role_name})

    AuditRepository(db).log(
        action="USER_LOGIN",
        resource_type="USER",
        user_id=user.id,
        resource_id=user.id
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": role_name,
            "emergency_contact_name": user.emergency_contact_name,
            "emergency_contact_phone": user.emergency_contact_phone
        }
    }

@router.get("/me", response_model=UserResponse)
def get_me(current_user = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role.name if current_user.role else "USER",
        "is_active": current_user.is_active,
        "emergency_contact_name": current_user.emergency_contact_name,
        "emergency_contact_phone": current_user.emergency_contact_phone,
        "created_at": current_user.created_at
    }

@router.post("/logout")
def logout(current_user = Depends(get_current_user)):
    return {"message": "Successfully logged out."}
