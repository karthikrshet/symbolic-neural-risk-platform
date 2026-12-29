"""
Pydantic v2 Schemas for Request Validation and Structured API Responses.
"""

from typing import List, Dict, Any, Literal, Optional
from datetime import datetime
from pydantic import BaseModel, Field, EmailStr

# --- AUTH SCHEMAS ---
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)
    full_name: str = Field(..., min_length=2)
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None

class RoleChange(BaseModel):
    role: Literal["USER", "ANALYST", "ADMIN"]

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- ASSESSMENT & PREDICTION SCHEMAS ---
class AssessmentFeatures(BaseModel):
    crime_density_score: float = Field(..., ge=0.0, le=100.0, description="Local crime incident density (0-100)")
    violent_crime_ratio: float = Field(..., ge=0.0, le=1.0, description="Proportion of violent crimes (0.0 - 1.0)")
    lighting_level: float = Field(..., ge=0.0, le=1.0, description="Environmental lighting index (0.0 unlit - 1.0 bright daylight)")
    emergency_response_time_min: float = Field(..., ge=1.0, le=60.0, description="Average emergency arrival minutes (1-60)")
    community_incident_score: float = Field(..., ge=0.0, le=100.0, description="Community 311 disturbance score (0-100)")
    police_presence_score: float = Field(..., ge=0.0, le=100.0, description="Police clearance and deterrence score (0-100)")
    commercial_density_score: float = Field(..., ge=0.0, le=100.0, description="Business & foot traffic score (0-100)")
    hour_of_day: int = Field(..., ge=0, le=23, description="Hour of assessment (0-23)")
    is_weekend: int = Field(..., ge=0, le=1, description="1 if weekend/late Fri, 0 otherwise")
    location_vulnerability_score: float = Field(..., ge=0.0, le=1.0, description="Physical environmental vulnerability (0.0 safe - 1.0 isolated/alley)")

class AssessmentCreate(BaseModel):
    features: AssessmentFeatures
    location_name: Optional[str] = "Downtown Chicago Sector"
    latitude: Optional[float] = 41.8781
    longitude: Optional[float] = -87.6298
    time_of_day: Optional[str] = "Night"
    notes: Optional[str] = None

class FeatureContribution(BaseModel):
    feature_name: str
    feature_value: float
    importance_score: float
    direction: str

class TriggeredRuleItem(BaseModel):
    rule_id: str
    rule_code: str
    rule_name: str
    priority: int
    outcome: str
    description: Optional[str] = None
    condition_details: Optional[List[Dict[str, Any]]] = None

class ExplanationResponse(BaseModel):
    summary_text: str
    neural_evidence: str
    symbolic_evidence: str
    validation_notes: str
    actionable_recommendations: List[str]
    generation_method: str

class DecisionTraceResponse(BaseModel):
    prediction_id: str
    run_id: str
    timestamp: str
    total_duration_ms: float
    final_decision: str
    final_confidence: float
    validation_status: str
    fusion_strategy: str
    fusion_rationale: str
    neural_prediction: Dict[str, Any]
    symbolic_reasoning: Dict[str, Any]
    validation: Dict[str, Any]
    explanation: ExplanationResponse
    agent_runs: List[Dict[str, Any]]
    agent_messages: List[Dict[str, Any]]
    input_features: Dict[str, float]
    assessment_metadata: Dict[str, Any]

class PredictionListItem(BaseModel):
    id: str
    created_at: datetime
    final_decision: str
    final_confidence: float
    neural_predicted_class: str
    symbolic_risk_class: Optional[str] = None
    validation_status: str
    location_name: Optional[str] = None
    user_email: Optional[str] = None


# --- RULE ENGINE SCHEMAS ---
class RuleCreate(BaseModel):
    code: str = Field(..., min_length=3, max_length=50)
    name: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=5)
    conditions: Any = Field(..., description="Condition dict with logic & conditions or field/operator/value")
    outcome: str = Field(..., pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$")
    priority: int = Field(default=50, ge=1, le=100)
    is_active: bool = True

class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    conditions: Optional[Any] = None
    outcome: Optional[str] = None
    priority: Optional[int] = None
    is_active: Optional[bool] = None

class RuleResponse(BaseModel):
    id: str
    code: str
    name: str
    description: str
    conditions: Any
    outcome: str
    priority: int
    is_active: bool
    version: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class RuleTestRequest(BaseModel):
    rule_code: Optional[str] = None
    rule_id: Optional[str] = None
    custom_conditions: Optional[Dict[str, Any]] = None
    features: AssessmentFeatures

class RuleTestResponse(BaseModel):
    rule_code: Optional[str]
    is_satisfied: bool
    outcome: Optional[str]
    priority: Optional[int]
    condition_evidence: List[Dict[str, Any]]


# --- ROUTE RISK SCHEMAS ---
class RouteCalculateRequest(BaseModel):
    origin_name: str
    origin_lat: float
    origin_lon: float
    dest_name: str
    dest_lat: float
    dest_lon: float
    travel_hour: Optional[int] = 20
    is_weekend: Optional[int] = 0

class RouteSegmentResponse(BaseModel):
    segment_index: int
    start_lat: float
    start_lon: float
    end_lat: float
    end_lon: float
    distance_m: float
    segment_risk_level: str
    segment_risk_score: float
    risk_factors: List[str]

class RouteResponse(BaseModel):
    route_id: str
    origin_name: str
    dest_name: str
    total_distance_km: float
    estimated_duration_min: float
    overall_risk_level: str
    overall_risk_score: float
    is_recommended: bool
    geometry: List[List[float]] # [[lat, lon], ...]
    segments: List[RouteSegmentResponse]
    alternative_available: bool
    alternative_route: Optional[Dict[str, Any]] = None


# --- EVALUATION SCHEMAS ---
class EvaluationMetrics(BaseModel):
    model_name: str
    accuracy: float
    precision_macro: float
    recall_macro: float
    f1_macro: float
    precision_weighted: float
    recall_weighted: float
    f1_weighted: float
    average_confidence: float
    confusion_matrix: List[List[int]]

class HybridComparativeEvaluationResponse(BaseModel):
    evaluation_name: str
    sample_size: int
    classes: List[str]
    neural_baseline: EvaluationMetrics
    hybrid_system: EvaluationMetrics
    hybrid_specific_metrics: Dict[str, Any]
    per_class_hybrid: Dict[str, Any]
    evaluated_at: str


# --- DASHBOARD & METRICS SCHEMAS ---
class DashboardOverview(BaseModel):
    total_assessments: int
    high_critical_risk_count: int
    average_confidence: float
    conflict_count: int
    agreement_count: int
    recent_decisions: List[PredictionListItem]

class RiskDistributionItem(BaseModel):
    name: str
    count: int
    percentage: float

class PredictionsOverTimeItem(BaseModel):
    date: str
    count: int
    high_risk_count: int

class RuleTriggerFrequencyItem(BaseModel):
    rule_code: str
    rule_name: str
    trigger_count: int
    priority: int
    outcome: str


# --- EMERGENCY SCHEMAS ---
class EmergencyEventCreate(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_description: Optional[str] = "Current User Location"
    event_type: str = "SOS_BEACON_TRIGGERED"
    metadata_payload: Optional[Dict[str, Any]] = None

class EmergencyEventResponse(BaseModel):
    id: str
    event_type: str
    status: str
    location_description: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    created_at: datetime
    emergency_contact_name: Optional[str]
    emergency_contact_phone: Optional[str]
    delivery_confirmation: str = "Saved in the log. Nobody was contacted: call the emergency number of your country."
