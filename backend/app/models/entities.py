"""
SQLAlchemy ORM Database Models for Hybrid Symbolic-Neural Decision Support System.
"""

from datetime import datetime
import uuid
from sqlalchemy import (
    Column, String, Text, Float, Integer, Boolean, DateTime, ForeignKey, Index
)
from sqlalchemy.orm import relationship
from ..core.database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

class Role(Base):
    __tablename__ = "roles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(50), unique=True, nullable=False) # 'ADMIN', 'ANALYST', 'USER'
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    users = relationship("User", back_populates="role")


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role_id = Column(String(36), ForeignKey("roles.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    emergency_contact_name = Column(String(255), nullable=True)
    emergency_contact_phone = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    role = relationship("Role", back_populates="users")
    predictions = relationship("Prediction", back_populates="user")
    routes = relationship("Route", back_populates="user")


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    source = Column(String(500), nullable=False)
    license = Column(String(100), nullable=True)
    domain = Column(String(100), default="personal_safety")
    created_at = Column(DateTime, default=datetime.utcnow)

    versions = relationship("DatasetVersion", back_populates="dataset", cascade="all, delete-orphan")


class DatasetVersion(Base):
    __tablename__ = "dataset_versions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    dataset_id = Column(String(36), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    version = Column(String(50), nullable=False)
    record_count = Column(Integer, nullable=False)
    feature_count = Column(Integer, nullable=False)
    file_path = Column(String(500), nullable=False)
    checksum_sha256 = Column(String(64), nullable=True)
    quality_report = Column(Text, nullable=True) # JSON serialized
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="versions")
    model_versions = relationship("ModelVersion", back_populates="dataset_version")


class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    version = Column(String(50), nullable=False)
    model_type = Column(String(100), nullable=False) # 'tabular_mlp', 'baseline_mlp'
    architecture_details = Column(Text, nullable=True) # JSON
    dataset_version_id = Column(String(36), ForeignKey("dataset_versions.id"), nullable=True)
    artifact_path = Column(String(500), nullable=False)
    hyperparameters = Column(Text, nullable=True) # JSON
    metrics = Column(Text, nullable=True) # JSON: accuracy, precision, recall, f1
    status = Column(String(50), default="ACTIVE")
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset_version = relationship("DatasetVersion", back_populates="model_versions")
    predictions = relationship("Prediction", back_populates="model_version")


class Rule(Base):
    __tablename__ = "rules"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    code = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    conditions = Column(Text, nullable=False) # JSON condition tree
    outcome = Column(String(50), nullable=False) # 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
    priority = Column(Integer, default=1, nullable=False)
    is_active = Column(Boolean, default=True, index=True)
    version = Column(Integer, default=1)
    created_by = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    executions = relationship("RuleExecution", back_populates="rule", cascade="all, delete-orphan")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    model_version_id = Column(String(36), ForeignKey("model_versions.id"), nullable=True)
    neural_predicted_class = Column(String(50), nullable=False)
    neural_confidence = Column(Float, nullable=False)
    symbolic_risk_class = Column(String(50), nullable=True)
    validation_status = Column(String(50), nullable=False)
    final_decision = Column(String(50), nullable=False, index=True)
    final_confidence = Column(Float, nullable=False)
    fusion_rationale = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="predictions")
    model_version = relationship("ModelVersion", back_populates="predictions")
    features = relationship("PredictionFeature", back_populates="prediction", cascade="all, delete-orphan")
    rule_executions = relationship("RuleExecution", back_populates="prediction", cascade="all, delete-orphan")
    agent_runs = relationship("AgentRun", back_populates="prediction", cascade="all, delete-orphan")
    agent_messages = relationship("AgentMessage", back_populates="prediction", cascade="all, delete-orphan")
    explanation = relationship("Explanation", back_populates="prediction", uselist=False, cascade="all, delete-orphan")
    assessment = relationship("RiskAssessment", back_populates="prediction", uselist=False, cascade="all, delete-orphan")


class PredictionFeature(Base):
    __tablename__ = "prediction_features"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False, index=True)
    feature_name = Column(String(100), nullable=False)
    feature_value = Column(Float, nullable=False)
    feature_importance = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    prediction = relationship("Prediction", back_populates="features")


class RuleExecution(Base):
    __tablename__ = "rule_executions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False, index=True)
    rule_id = Column(String(36), ForeignKey("rules.id", ondelete="CASCADE"), nullable=False, index=True)
    evaluated_at = Column(DateTime, default=datetime.utcnow)
    triggered = Column(Boolean, nullable=False)
    matched_condition_details = Column(Text, nullable=True) # JSON
    outcome = Column(String(50), nullable=True)

    prediction = relationship("Prediction", back_populates="rule_executions")
    rule = relationship("Rule", back_populates="executions")


class AgentRun(Base):
    __tablename__ = "agent_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False, index=True)
    agent_name = Column(String(100), nullable=False)
    step_order = Column(Integer, nullable=False)
    input_payload = Column(Text, nullable=False) # JSON
    output_payload = Column(Text, nullable=False) # JSON
    status = Column(String(50), nullable=False)
    duration_ms = Column(Float, nullable=False)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    prediction = relationship("Prediction", back_populates="agent_runs")


class AgentMessage(Base):
    __tablename__ = "agent_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_agent = Column(String(100), nullable=False)
    receiver_agent = Column(String(100), nullable=False)
    message_type = Column(String(50), nullable=False)
    payload = Column(Text, nullable=False) # JSON
    created_at = Column(DateTime, default=datetime.utcnow)

    prediction = relationship("Prediction", back_populates="agent_messages")


class Explanation(Base):
    __tablename__ = "explanations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False, index=True)
    summary_text = Column(Text, nullable=False)
    neural_evidence = Column(Text, nullable=False)
    symbolic_evidence = Column(Text, nullable=False)
    validation_notes = Column(Text, nullable=False)
    actionable_recommendations = Column(Text, nullable=False) # JSON array
    generation_method = Column(String(50), default="TEMPLATE_GROUNDED")
    created_at = Column(DateTime, default=datetime.utcnow)

    prediction = relationship("Prediction", back_populates="explanation")


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    prediction_id = Column(String(36), ForeignKey("predictions.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    location_name = Column(String(255), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    time_of_day = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    prediction = relationship("Prediction", back_populates="assessment")


class Route(Base):
    __tablename__ = "routes"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    origin_name = Column(String(255), nullable=False)
    origin_lat = Column(Float, nullable=False)
    origin_lon = Column(Float, nullable=False)
    dest_name = Column(String(255), nullable=False)
    dest_lat = Column(Float, nullable=False)
    dest_lon = Column(Float, nullable=False)
    total_distance_km = Column(Float, nullable=False)
    estimated_duration_min = Column(Float, nullable=False)
    overall_risk_score = Column(Float, nullable=False)
    overall_risk_level = Column(String(50), nullable=False)
    is_recommended = Column(Boolean, default=True)
    geometry = Column(Text, nullable=False) # GeoJSON string
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="routes")
    segments = relationship("RouteSegment", back_populates="route", cascade="all, delete-orphan")


class RouteSegment(Base):
    __tablename__ = "route_segments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    route_id = Column(String(36), ForeignKey("routes.id", ondelete="CASCADE"), nullable=False, index=True)
    segment_index = Column(Integer, nullable=False)
    start_lat = Column(Float, nullable=False)
    start_lon = Column(Float, nullable=False)
    end_lat = Column(Float, nullable=False)
    end_lon = Column(Float, nullable=False)
    distance_m = Column(Float, nullable=False)
    segment_risk_level = Column(String(50), nullable=False)
    segment_risk_score = Column(Float, nullable=False)
    risk_factors = Column(Text, nullable=True) # JSON
    created_at = Column(DateTime, default=datetime.utcnow)

    route = relationship("Route", back_populates="segments")


class Evaluation(Base):
    __tablename__ = "evaluations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    evaluation_type = Column(String(100), default="HYBRID_VS_BASELINE")
    model_version_id = Column(String(36), ForeignKey("model_versions.id"), nullable=True)
    baseline_model_id = Column(String(36), nullable=True)
    dataset_version_id = Column(String(36), ForeignKey("dataset_versions.id"), nullable=True)
    neural_metrics = Column(Text, nullable=False) # JSON
    hybrid_metrics = Column(Text, nullable=False) # JSON
    sample_size = Column(Integer, nullable=False)
    executed_by = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), nullable=True)
    action = Column(String(100), nullable=False, index=True)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(String(100), nullable=True)
    details = Column(Text, nullable=True) # JSON
    ip_address = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class EmergencyEvent(Base):
    __tablename__ = "emergency_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    location_description = Column(String(255), nullable=True)
    event_type = Column(String(100), nullable=False)
    status = Column(String(50), default="RECORDED")
    metadata_payload = Column(Text, nullable=True) # JSON
    created_at = Column(DateTime, default=datetime.utcnow)
