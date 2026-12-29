"""
Application Configuration and Environment Settings.
"""

import logging
import os
import secrets
from pydantic_settings import BaseSettings
from typing import List

logger = logging.getLogger("Settings")


def secret_or_random(name: str) -> str:
    """A default that is written in public code protects nothing. Without a value, every start gets a new one."""
    value = os.getenv(name)
    if value:
        return value
    logger.warning("%s is not set. A random value is used until the next start.", name)
    return secrets.token_urlsafe(32)

class Settings(BaseSettings):
    PROJECT_NAME: str = "Hybrid Symbolic-Neural Decision Support Framework"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    
    # Database Credentials
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "postgres")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "postgres_secure_password_123")
    POSTGRES_DB: str = os.getenv("POSTGRES_DB", "symbolic_risk_db")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./symbolic_risk.db")

    # Initial Seed Administrator Credentials
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "admin@symbolic-ai.org")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")
    
    # JWT Security
    JWT_SECRET_KEY: str = secret_or_random("JWT_SECRET_KEY")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000"
    ]
    
    # Model & Artifacts
    ARTIFACTS_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "artifacts"))
    DATA_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data"))
    
    # Optional External Routing API
    OSRM_ROUTING_URL: str = os.getenv("OSRM_ROUTING_URL", "https://router.project-osrm.org")

    class Config:
        case_sensitive = True
        env_file = ".env"
        extra = "ignore"

settings = Settings()
