// TypeScript Domain & API Type Definitions

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type UserRole = 'ADMIN' | 'ANALYST' | 'USER';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  created_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface AssessmentFeatures {
  crime_density_score: number;
  violent_crime_ratio: number;
  lighting_level: number;
  emergency_response_time_min: number;
  community_incident_score: number;
  police_presence_score: number;
  commercial_density_score: number;
  hour_of_day: number;
  is_weekend: number;
  location_vulnerability_score: number;
}

export interface AssessmentInput {
  features: AssessmentFeatures;
  location_name?: string;
  latitude?: number;
  longitude?: number;
  time_of_day?: string;
  notes?: string;
}

export interface FeatureContribution {
  feature_name: string;
  feature_value: number;
  importance_score: number;
  direction: 'RISK_INCREASING' | 'RISK_DECREASING';
}

export interface ConditionEvidence {
  field?: string;
  operator?: string;
  threshold?: number | string;
  actual_value?: number | string | null;
  satisfied?: boolean;
  error?: string;
}

export interface TriggeredRule {
  rule_id: string;
  rule_code: string;
  rule_name: string;
  priority: number;
  outcome: RiskLevel;
  description?: string;
  condition_details?: ConditionEvidence[];
}

export interface RuleExecution {
  rule_id: string;
  rule_code: string;
  rule_name: string;
  priority: number;
  outcome: RiskLevel;
  triggered: boolean;
  condition_details?: ConditionEvidence[];
}

export interface AgentRun {
  agent_name: string;
  step_order: number;
  input_payload: Record<string, unknown>;
  output_payload: Record<string, unknown>;
  status: 'SUCCESS' | 'FAILED' | 'WARNING';
  duration_ms: number;
  error_message?: string | null;
}

export interface AgentMessage {
  sender_agent: string;
  receiver_agent: string;
  message_type: string;
  payload: Record<string, unknown>;
}

export interface ExplanationData {
  summary_text: string;
  neural_evidence: string;
  symbolic_evidence: string;
  validation_notes: string;
  actionable_recommendations: string[];
  generation_method: string;
}

export interface DecisionTrace {
  prediction_id: string;
  run_id: string;
  timestamp: string;
  total_duration_ms: number;
  final_decision: RiskLevel;
  final_confidence: number;
  validation_status: 'AGREEMENT' | 'CONFLICT_DETECTED' | 'DISAGREEMENT' | 'LOW_CONFIDENCE_REVIEW' | 'WARNING';
  fusion_strategy: string;
  fusion_rationale: string;
  neural_prediction: {
    predicted_class: RiskLevel;
    confidence: number;
    class_probabilities: Record<string, number>;
    feature_contributions: FeatureContribution[];
  };
  symbolic_reasoning: {
    symbolic_decision: RiskLevel;
    max_priority: number;
    triggered_rules: TriggeredRule[];
    risk_factors: string[];
    rule_executions: RuleExecution[];
    total_rules_evaluated: number;
  };
  validation: {
    validation_status: string;
    is_agreement: boolean;
    conflicts: string[];
    warnings: string[];
    requires_override: boolean;
    override_reason?: string | null;
  };
  explanation: ExplanationData;
  agent_runs: AgentRun[];
  agent_messages: AgentMessage[];
  input_features: AssessmentFeatures;
  assessment_metadata: {
    location_name?: string;
    latitude?: number;
    longitude?: number;
    time_of_day?: string;
    notes?: string;
  };
}

export interface PredictionListItem {
  id: string;
  created_at: string;
  final_decision: RiskLevel;
  final_confidence: number;
  neural_predicted_class: RiskLevel;
  symbolic_risk_class?: RiskLevel | null;
  validation_status: string;
  location_name?: string;
  user_email?: string;
}

export interface RuleItem {
  id: string;
  code: string;
  name: string;
  description: string;
  conditions: Record<string, unknown> | Array<Record<string, unknown>>;
  outcome: RiskLevel;
  priority: number;
  is_active: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface RouteSegment {
  segment_index: number;
  start_lat: number;
  start_lon: number;
  end_lat: number;
  end_lon: number;
  distance_m: number;
  segment_risk_level: RiskLevel;
  segment_risk_score: number;
  risk_factors: string[];
}

export interface RouteData {
  route_id: string;
  origin_name: string;
  dest_name: string;
  total_distance_km: number;
  estimated_duration_min: number;
  overall_risk_level: RiskLevel;
  overall_risk_score: number;
  is_recommended: boolean;
  geometry: [number, number][]; // [lat, lon]
  segments: RouteSegment[];
  alternative_available: boolean;
  alternative_route?: {
    distance_km: number;
    duration_min: number;
    overall_risk_level: RiskLevel;
    overall_risk_score: number;
    is_recommended: boolean;
    geometry: [number, number][];
    segments: RouteSegment[];
  } | null;
}

export interface EvaluationMetrics {
  model_name: string;
  accuracy: number;
  precision_macro: number;
  recall_macro: number;
  f1_macro: number;
  precision_weighted: number;
  recall_weighted: number;
  f1_weighted: number;
  average_confidence: number;
  confusion_matrix: number[][];
}

export interface ComparativeEvaluationData {
  evaluation_name: string;
  sample_size: number;
  classes: RiskLevel[];
  neural_baseline: EvaluationMetrics;
  hybrid_system: EvaluationMetrics;
  hybrid_specific_metrics: {
    rule_consistency_rate: number;
    validation_conflict_rate: number;
    decision_agreement_rate: number;
    explanation_coverage: number;
    total_conflicts_resolved: number;
    total_consensus_decisions: number;
  };
  per_class_hybrid: Record<string, { precision: number; recall: number; f1_score: number; support: number }>;
  evaluated_at: string;
}

export interface DashboardOverviewData {
  total_assessments: number;
  high_critical_risk_count: number;
  average_confidence: number;
  conflict_count: number;
  agreement_count: number;
  recent_decisions: PredictionListItem[];
}

export interface RiskDistributionItem {
  name: RiskLevel;
  count: number;
  percentage: number;
}

export interface PredictionsOverTimeItem {
  date: string;
  count: number;
  high_risk_count: number;
}

export interface RuleTriggerFrequencyItem {
  rule_code: string;
  rule_name: string;
  trigger_count: number;
  priority: number;
  outcome: RiskLevel;
}

export interface DatasetInfo {
  dataset_name: string;
  source: string;
  license: string;
  sha256_checksum?: string;
  total_records: number;
  train_records: number;
  val_records: number;
  test_records: number;
  features: string[];
  target_distribution: Record<string, number>;
  data_leakage_checks: Record<string, unknown>;
  quality_report: Record<string, unknown>;
}
