"""
Main FastAPI Application Entrypoint.
Initializes database tables, seeds initial admin & domain rules,
configures CORS and error handling, and mounts all versioned API routes.
"""

import os
import json
import logging
import secrets
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError

from .core.config import settings
from .core.database import engine, Base, SessionLocal
from .models.entities import Role, User, Dataset, DatasetVersion, ModelVersion, Rule
from .repositories.user_repository import UserRepository
from .repositories.rule_repository import RuleRepository
from .repositories.audit_repository import AuditRepository
from .rules.engine import DEFAULT_RULES

from .api.v1.auth import router as auth_router
from .api.v1.predictions import router as predictions_router
from .api.v1.rules import router as rules_router
from .api.v1.routes import router as routes_router
from .api.v1.evaluations import router as evaluations_router
from .api.v1.datasets import router as datasets_router
from .api.v1.dashboard import router as dashboard_router
from .api.v1.users import router as users_router

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("AppMain")

def init_db_and_seed():
    """Initializes tables and seeds default roles, admin, rules, and model metadata."""
    logger.info("Initializing database schema...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        user_repo = UserRepository(db)
        rule_repo = RuleRepository(db)

        # 1. Seed Roles
        for role_name in ["ADMIN", "ANALYST", "USER"]:
            if not user_repo.get_role_by_name(role_name):
                user_repo.create_role(role_name, f"System role {role_name}")

        # 2. Seed Default Admin Account
        admin_email = settings.ADMIN_EMAIL
        admin_user = user_repo.get_by_email(admin_email)
        if not admin_user:
            password = settings.ADMIN_PASSWORD or secrets.token_urlsafe(16)
            logger.info(f"Creating initial system administrator account ({admin_email})...")
            if not settings.ADMIN_PASSWORD:
                print(f"\nAdministrator: {admin_email}\nPassword:      {password}\nIt is shown once. Set ADMIN_PASSWORD to choose your own.\n")
            admin_user = user_repo.create_user(
                email=admin_email,
                password=password,
                full_name="System Administrator",
                role_name="ADMIN",
                emergency_contact_name=None,
                emergency_contact_phone=None
            )

        # 3. Seed Default Safety Rules
        rule_repo.seed_default_rules(admin_id=admin_user.id)

        # 4. Seed Dataset Metadata
        if db.query(Dataset).count() == 0:
            dataset_obj = Dataset(
                id="dataset-chicago-crime-01",
                name="City of Chicago Historical Crime & Environmental Safety Incidents",
                description="Real-world historical crime records, environmental factors, and community feedback from City of Chicago Open Data Portal.",
                source="https://data.cityofchicago.org/resource/ijzp-q8t2.json",
                license="City of Chicago Open Data Portal Terms of Use (Public Domain Dedication)",
                domain="personal_safety"
            )
            db.add(dataset_obj)
            db.commit()

            # Dataset version
            ds_version = DatasetVersion(
                id="dataset-version-1.0.0",
                dataset_id=dataset_obj.id,
                version="1.0.0",
                record_count=4954,
                feature_count=10,
                file_path="data/raw/chicago_crime_raw.json",
                checksum_sha256="c7580125df3d066989955f3582c49854b64a909724efc9f9283c4662c6e9d125"
            )
            db.add(ds_version)
            db.commit()

        # 5. Seed Model Version
        if db.query(ModelVersion).count() == 0:
            metrics_file = os.path.join(settings.ARTIFACTS_DIR, "model_metrics.json")
            metrics_data = {}
            if os.path.exists(metrics_file):
                with open(metrics_file, "r") as f:
                    metrics_data = json.load(f)

            model_obj = ModelVersion(
                id="model-tabular-mlp-v1",
                name="Deep Tabular Multi-Layer Perceptron (TabularRiskMLP)",
                version="1.0.0",
                model_type="tabular_mlp",
                architecture_details=json.dumps({"layers": [64, 32], "activation": "relu", "optimizer": "adam"}),
                dataset_version_id="dataset-version-1.0.0",
                artifact_path="artifacts/neural_mlp_model.pkl",
                metrics=json.dumps(metrics_data),
                status="ACTIVE"
            )
            db.add(model_obj)
            db.commit()

        logger.info("Database schema initialized and seed records verified.")
    except Exception as e:
        logger.error(f"Database initialization error: {e}")
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    init_db_and_seed()
    yield
    # Shutdown
    logger.info("Application shutting down.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="A Hybrid Symbolic-Neural Framework for Interpretable Personal Safety and Route Risk Decision Support.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Error Handling
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "success": False,
            "error": {
                "code": "VALIDATION_ERROR",
                "message": "Request parameter validation failed.",
                "details": exc.errors()
            }
        }
    )

@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": str(exc),
                "details": []
            }
        }
    )

# Mount Routers
api_v1 = settings.API_V1_PREFIX
app.include_router(auth_router, prefix=api_v1)
app.include_router(predictions_router, prefix=api_v1)
app.include_router(rules_router, prefix=api_v1)
app.include_router(routes_router, prefix=api_v1)
app.include_router(evaluations_router, prefix=api_v1)
app.include_router(datasets_router, prefix=api_v1)
app.include_router(dashboard_router, prefix=api_v1)
app.include_router(users_router, prefix=api_v1)

@app.get("/health")
def health_check():
    return {
        "status": "HEALTHY",
        "version": settings.VERSION,
        "database": "CONNECTED",
        "service": "Hybrid Symbolic-Neural Decision Support"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
