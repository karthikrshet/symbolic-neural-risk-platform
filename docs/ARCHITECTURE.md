# System Architecture & Technical Specifications

## 1. Abstract & Problem Formulation
Conventional deep neural models applied to safety-critical decisions often operate as opaque "black boxes", exhibiting high empirical accuracy but lacking hard behavioral constraints, mathematical guarantees, or transparent reasoning traces. Conversely, purely symbolic rule-based expert systems offer deterministic traceability and strict constraint enforcement, but struggle with high-dimensional tabular data, noisy continuous distributions, and statistical generalization.

This project implements a **Hybrid Symbolic-Neural Decision Support Framework** applied to **Personal Safety and Route Risk Prediction**. The system couples a trained Tabular Multi-Layer Perceptron (Neural Tabular MLP) with a deterministic Symbolic Rule Engine, orchestrated by specialized software agents performing cross-paradigm validation, safety-first conflict resolution, and fact-grounded explanation synthesis.

---

## 2. Multi-Agent Hybrid Pipeline

```
  [User / Client Input Features]
               │
               ▼
┌────────────────────────────────────────────────────────┐
│             Decision Orchestrator                      │
│ (Coordinates pipeline execution & captures audit trace)│
└──────────────┬───────────────────────────┬─────────────┘
               │                           │
       ┌───────┴───────────────┐           │
       ▼                       ▼           │
┌────────────────────────┐ ┌────────────────────────┐
│  Neural Analysis Agent │ │ Symbolic Reasoning     │
│ (Tabular MLP + Local   │ │         Agent          │
│  Attribution Engine)   │ │ (AST Evaluator & Rule  │
│                        │ │  Priority Knowledge)   │
└──────────────┬─────────┘ └───────────┬────────────┘
               │                       │
               │ [Prediction & Conf]   │ [Rules & Evidence]
               ▼                       ▼
       ┌────────────────────────────────────────┐
       │           Validation Agent             │
       │ (Cross-paradigm consistency, agreement │
       │  conflict & safety boundary detection) │
       └───────────────────┬────────────────────┘
                           │
                           │ [Validation Status & Conflicts]
                           ▼
       ┌────────────────────────────────────────┐
       │         Decision Fusion Agent          │
       │ (Deterministic, safety-first overrides │
       │  mathematical consensus & calibrated)  │
       └───────────────────┬────────────────────┘
                           │
                           │ [Fused Decision & Rationale]
                           ▼
       ┌────────────────────────────────────────┐
       │           Explanation Agent            │
       │ (Fact-grounded natural language logic, │
       │  multi-paradigm evidence reconciliation│
       └───────────────────┬────────────────────┘
                           │
                           ▼
  [Complete Persisted Decision Trace & Audit Record]
```

---

## 3. Specialized Agent Specifications

### Agent 1: Neural Analysis Agent (`NeuralAnalysisAgent`)
- **Role**: Statistical probability estimation and continuous representation inference.
- **Input**: 10 normalized continuous/discrete domain features.
- **Model**: PyTorch/Scikit-Learn Multi-Layer Perceptron (64, 32 units, ReLU, Adam optimizer, early stopping).
- **Outputs**:
  - `predicted_class`: Class with maximal softmax activation (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  - `confidence`: Softmax probability $P(y = \hat{y} \mid \mathbf{x})$.
  - `class_probabilities`: Vector across all target categories.
  - `feature_contributions`: Local perturbation sensitivity scores $\frac{\partial P}{\partial x_i}$ indicating directional influence.

### Agent 2: Symbolic Reasoning Agent (`SymbolicReasoningAgent`)
- **Role**: Deterministic domain constraint evaluation and deductive reasoning.
- **Knowledge Base**: Active rule definitions structured as Abstract Syntax Trees (ASTs).
- **Outputs**:
  - `triggered_rules`: All rules whose conditions are satisfied by input values.
  - `symbolic_decision`: Highest-priority or most severe outcome among fired rules.
  - `max_priority`: Integer priority score $[1, 100]$.
  - `condition_details`: Grounded evidence verifying exact variable values vs thresholds.

### Agent 3: Validation Agent (`ValidationAgent`)
- **Role**: Cross-paradigm arbitration, anomaly detection, and safety violation detection.
- **Protocol**:
  - **Agreement**: Neural and symbolic outputs match.
  - **Disagreement**: Predictions diverge with no high-priority safety constraint violated.
  - **Conflict Detected**: A high-priority safety rule ($\text{Priority} \ge 80$) fires with a risk severity exceeding the neural prediction.
  - **Low Confidence Review**: Neural confidence $< 0.65$.

### Agent 4: Decision Fusion Agent (`DecisionFusionAgent`)
- **Role**: Deterministic, reproducible policy execution.
- **Formal Policies**:
  $$\text{Decision} = \begin{cases}
  \text{Symbolic}, & \text{if } \text{RequiresOverride} = \text{True} \text{ (Safety Rule Priority } \ge 80) \\
  \text{Neural}, & \text{if } \text{ValidationStatus} = \text{AGREEMENT} \\
  \max(\text{Neural}, \text{Symbolic}), & \text{if } \text{ValidationStatus} = \text{LOW\_CONFIDENCE\_REVIEW} \\
  \text{Neural}, & \text{if } P(\hat{y}) \ge 0.85 \land \neg \text{RequiresOverride}
  \end{cases}$$
- **Outputs**: `final_decision`, `final_confidence`, `fusion_strategy`, and explicit mathematical rationale.

### Agent 5: Explanation Agent (`ExplanationAgent`)
- **Role**: Grounded natural language synthesis.
- **Fact-Checking Invariant**: Narrative statements are strictly derived from verified agent outputs, model attributions, and rule condition details. No external facts or hallucinations are permitted.

---

## 4. Database Architecture
The backend uses a normalized relational schema (PostgreSQL / SQLite) with 18 tables:
- `users`, `roles`: RBAC authentication and credentials.
- `datasets`, `dataset_versions`: Provenance, SHA-256 checksums, and quality reports.
- `model_versions`: Model weights, training configurations, and test metrics.
- `rules`, `rule_executions`: AST conditions, priorities, and per-decision evaluation logs.
- `predictions`, `prediction_features`: Persisted multi-paradigm decisions and local attributions.
- `agent_runs`, `agent_messages`: Full operational traces of each agent execution.
- `explanations`: Grounded natural language narrative records.
- `routes`, `route_segments`: OpenStreetMap geometries and segment-level risk evaluations.
- `evaluations`: Held-out comparative benchmark records.
- `audit_logs`: Immutable ledger of administrative and inference actions.
- `emergency_events`: Geolocation-tagged emergency beacon logs.
