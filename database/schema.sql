-- Hybrid Symbolic-Neural Framework Schema
-- Production Relational Schema for PostgreSQL and compatible SQL engines

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role_id VARCHAR(36) REFERENCES roles(id),
    is_active BOOLEAN DEFAULT TRUE,
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);

-- 3. Datasets
CREATE TABLE IF NOT EXISTS datasets (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    source VARCHAR(500) NOT NULL,
    license VARCHAR(100),
    domain VARCHAR(100) DEFAULT 'personal_safety',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Dataset Versions
CREATE TABLE IF NOT EXISTS dataset_versions (
    id VARCHAR(36) PRIMARY KEY,
    dataset_id VARCHAR(36) REFERENCES datasets(id) ON DELETE CASCADE,
    version VARCHAR(50) NOT NULL,
    record_count INTEGER NOT NULL,
    feature_count INTEGER NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    checksum_sha256 VARCHAR(64),
    quality_report TEXT, -- JSON payload
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dataset_versions_dataset ON dataset_versions(dataset_id);

-- 5. Model Versions
CREATE TABLE IF NOT EXISTS model_versions (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    version VARCHAR(50) NOT NULL,
    model_type VARCHAR(100) NOT NULL,
    architecture_details TEXT, -- JSON
    dataset_version_id VARCHAR(36) REFERENCES dataset_versions(id),
    artifact_path VARCHAR(500) NOT NULL,
    hyperparameters TEXT, -- JSON
    metrics TEXT, -- JSON: accuracy, precision, recall, f1, confusion_matrix
    status VARCHAR(50) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_model_versions_status ON model_versions(status);

-- 6. Symbolic Rules
CREATE TABLE IF NOT EXISTS rules (
    id VARCHAR(36) PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    conditions TEXT NOT NULL, -- JSON structured AST
    outcome VARCHAR(50) NOT NULL,
    priority INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    version INTEGER DEFAULT 1,
    created_by VARCHAR(36) REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_rules_code ON rules(code);
CREATE INDEX IF NOT EXISTS idx_rules_active ON rules(is_active);

-- 7. Predictions
CREATE TABLE IF NOT EXISTS predictions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) REFERENCES users(id),
    model_version_id VARCHAR(36) REFERENCES model_versions(id),
    neural_predicted_class VARCHAR(50) NOT NULL,
    neural_confidence FLOAT NOT NULL,
    symbolic_risk_class VARCHAR(50),
    validation_status VARCHAR(50) NOT NULL,
    final_decision VARCHAR(50) NOT NULL,
    final_confidence FLOAT NOT NULL,
    fusion_rationale TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_predictions_user ON predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at ON predictions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_predictions_final_decision ON predictions(final_decision);

-- 8. Prediction Features
CREATE TABLE IF NOT EXISTS prediction_features (
    id VARCHAR(36) PRIMARY KEY,
    prediction_id VARCHAR(36) REFERENCES predictions(id) ON DELETE CASCADE,
    feature_name VARCHAR(100) NOT NULL,
    feature_value FLOAT NOT NULL,
    feature_importance FLOAT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_prediction_features_pred ON prediction_features(prediction_id);

-- 9. Rule Executions
CREATE TABLE IF NOT EXISTS rule_executions (
    id VARCHAR(36) PRIMARY KEY,
    prediction_id VARCHAR(36) REFERENCES predictions(id) ON DELETE CASCADE,
    rule_id VARCHAR(36) REFERENCES rules(id) ON DELETE CASCADE,
    evaluated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    triggered BOOLEAN NOT NULL,
    matched_condition_details TEXT, -- JSON
    outcome VARCHAR(50)
);

CREATE INDEX IF NOT EXISTS idx_rule_executions_pred ON rule_executions(prediction_id);
CREATE INDEX IF NOT EXISTS idx_rule_executions_rule ON rule_executions(rule_id);

-- 10. Agent Runs
CREATE TABLE IF NOT EXISTS agent_runs (
    id VARCHAR(36) PRIMARY KEY,
    prediction_id VARCHAR(36) REFERENCES predictions(id) ON DELETE CASCADE,
    agent_name VARCHAR(100) NOT NULL,
    step_order INTEGER NOT NULL,
    input_payload TEXT NOT NULL, -- JSON
    output_payload TEXT NOT NULL, -- JSON
    status VARCHAR(50) NOT NULL,
    duration_ms FLOAT NOT NULL,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_agent_runs_pred ON agent_runs(prediction_id);

-- 11. Agent Messages
CREATE TABLE IF NOT EXISTS agent_messages (
    id VARCHAR(36) PRIMARY KEY,
    prediction_id VARCHAR(36) REFERENCES predictions(id) ON DELETE CASCADE,
    sender_agent VARCHAR(100) NOT NULL,
    receiver_agent VARCHAR(100) NOT NULL,
    message_type VARCHAR(50) NOT NULL,
    payload TEXT NOT NULL, -- JSON
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_agent_messages_pred ON agent_messages(prediction_id);

-- 12. Explanations
CREATE TABLE IF NOT EXISTS explanations (
    id VARCHAR(36) PRIMARY KEY,
    prediction_id VARCHAR(36) REFERENCES predictions(id) ON DELETE CASCADE,
    summary_text TEXT NOT NULL,
    neural_evidence TEXT NOT NULL,
    symbolic_evidence TEXT NOT NULL,
    validation_notes TEXT NOT NULL,
    actionable_recommendations TEXT NOT NULL, -- JSON
    generation_method VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_explanations_pred ON explanations(prediction_id);

-- 13. Risk Assessments (Contextual submission)
CREATE TABLE IF NOT EXISTS risk_assessments (
    id VARCHAR(36) PRIMARY KEY,
    prediction_id VARCHAR(36) REFERENCES predictions(id) ON DELETE CASCADE,
    user_id VARCHAR(36) REFERENCES users(id),
    location_name VARCHAR(255),
    latitude FLOAT,
    longitude FLOAT,
    time_of_day VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_risk_assessments_user ON risk_assessments(user_id);

-- 14. Routes
CREATE TABLE IF NOT EXISTS routes (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) REFERENCES users(id),
    origin_name VARCHAR(255) NOT NULL,
    origin_lat FLOAT NOT NULL,
    origin_lon FLOAT NOT NULL,
    dest_name VARCHAR(255) NOT NULL,
    dest_lat FLOAT NOT NULL,
    dest_lon FLOAT NOT NULL,
    total_distance_km FLOAT NOT NULL,
    estimated_duration_min FLOAT NOT NULL,
    overall_risk_score FLOAT NOT NULL,
    overall_risk_level VARCHAR(50) NOT NULL,
    is_recommended BOOLEAN DEFAULT TRUE,
    geometry TEXT NOT NULL, -- GeoJSON string
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_routes_user ON routes(user_id);

-- 15. Route Segments
CREATE TABLE IF NOT EXISTS route_segments (
    id VARCHAR(36) PRIMARY KEY,
    route_id VARCHAR(36) REFERENCES routes(id) ON DELETE CASCADE,
    segment_index INTEGER NOT NULL,
    start_lat FLOAT NOT NULL,
    start_lon FLOAT NOT NULL,
    end_lat FLOAT NOT NULL,
    end_lon FLOAT NOT NULL,
    distance_m FLOAT NOT NULL,
    segment_risk_level VARCHAR(50) NOT NULL,
    segment_risk_score FLOAT NOT NULL,
    risk_factors TEXT, -- JSON
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_route_segments_route ON route_segments(route_id);

-- 16. Evaluations
CREATE TABLE IF NOT EXISTS evaluations (
    id VARCHAR(36) PRIMARY KEY,
    evaluation_type VARCHAR(100) NOT NULL,
    model_version_id VARCHAR(36) REFERENCES model_versions(id),
    baseline_model_id VARCHAR(36),
    dataset_version_id VARCHAR(36) REFERENCES dataset_versions(id),
    neural_metrics TEXT NOT NULL, -- JSON
    hybrid_metrics TEXT NOT NULL, -- JSON
    sample_size INTEGER NOT NULL,
    executed_by VARCHAR(36) REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_evaluations_created_at ON evaluations(created_at DESC);

-- 17. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(100),
    details TEXT, -- JSON
    ip_address VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- 18. Emergency Events
CREATE TABLE IF NOT EXISTS emergency_events (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) REFERENCES users(id),
    latitude FLOAT,
    longitude FLOAT,
    location_description VARCHAR(255),
    event_type VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'RECORDED',
    metadata_payload TEXT, -- JSON
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_emergency_events_user ON emergency_events(user_id);
