# API Documentation (v1)

The backend provides a fully documented RESTful API conforming to OpenAPI 3.0 / Swagger specifications.
Interactive documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

All endpoints are versioned under the `/api/v1` prefix.

---

## 1. Authentication (`/api/v1/auth`)

### `POST /api/v1/auth/register`
Creates a new user account.
- **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "StrongPassword123!",
    "full_name": "Dr. Jane Doe",
    "role": "USER",
    "emergency_contact_name": "Emergency Contact Name",
    "emergency_contact_phone": "+1-312-555-0199"
  }
  ```
- **Response**: `201 Created` with JWT `access_token` and user object.

### `POST /api/v1/auth/login`
Authenticates credentials and returns a signed JWT bearer token.
- **Request Body**: `{"email": "...", "password": "..."}`
- **Response**: `200 OK` with `access_token` (expires in 24 hours).

### `GET /api/v1/auth/me`
Returns details of the currently authenticated user session.
- **Headers**: `Authorization: Bearer <token>`

---

## 2. Predictions & Risk Assessment (`/api/v1/predictions`)

### `POST /api/v1/predictions/`
Runs the complete multi-agent hybrid decision pipeline on input domain features and persists the complete decision trace to the database.
- **Request Body**:
  ```json
  {
    "features": {
      "crime_density_score": 75.0,
      "violent_crime_ratio": 0.40,
      "lighting_level": 0.20,
      "emergency_response_time_min": 15.0,
      "community_incident_score": 65.0,
      "police_presence_score": 20.0,
      "commercial_density_score": 25.0,
      "hour_of_day": 23,
      "is_weekend": 1,
      "location_vulnerability_score": 0.85
    },
    "location_name": "Downtown Chicago Corridor",
    "latitude": 41.8781,
    "longitude": -87.6298,
    "time_of_day": "Night"
  }
  ```
- **Response**: `201 Created` returning the complete `DecisionTraceResponse` containing:
  - `run_id`, `prediction_id`
  - `final_decision`: (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
  - `final_confidence`: calibrated confidence
  - `neural_prediction`: class probabilities and local feature attributions
  - `symbolic_reasoning`: triggered rules, priority, and condition details
  - `validation`: agreement/conflict status, override reasons
  - `decision_fusion`: fusion strategy and deterministic rationale
  - `explanation`: grounded natural language summary and actionable guidance
  - `agent_runs`: operational timings and status of each agent
  - `agent_messages`: inter-agent dispatch messages

### `GET /api/v1/predictions/`
Lists historical decision traces with pagination (`skip`, `limit`).

### `GET /api/v1/predictions/{id}`
Retrieves the full decision reasoning trace for a specific prediction ID.

---

## 3. Safe Routes (`/api/v1/routes`)

### `POST /api/v1/routes/calculate`
Calculates genuine driving/transit route geometries via OpenStreetMap OSRM, evaluates localized segment risk using neural and symbolic models, and identifies safer alternatives.
- **Request Body**:
  ```json
  {
    "origin_name": "Chicago Loop",
    "origin_lat": 41.8781,
    "origin_lon": -87.6298,
    "dest_name": "Lincoln Park",
    "dest_lat": 41.9214,
    "dest_lon": -87.6359,
    "travel_hour": 22,
    "is_weekend": 1
  }
  ```
- **Response**: `200 OK` with distance, duration, overall risk score, GeoJSON geometry, segment evaluations, and alternative route comparison.

---

## 4. Symbolic Rules (`/api/v1/rules`)

### `GET /api/v1/rules/`
Lists all active and inactive symbolic rules in the knowledge base.

### `POST /api/v1/rules/` (Admin only)
Creates a new symbolic rule with AST conditions.

### `POST /api/v1/rules/test`
Evaluates a specific rule or custom condition AST against provided feature values in an isolated sandbox.

---

## 5. Model Evaluations (`/api/v1/evaluations`)

### `GET /api/v1/evaluations/current`
Returns current comparative benchmark results between the conventional neural baseline and the hybrid system across the held-out test split.

### `POST /api/v1/evaluations/run` (Admin only)
Triggers a live benchmark evaluation across the held-out test split.

---

## 6. Dashboard & Analytics (`/api/v1/dashboard`)
- `GET /api/v1/dashboard/overview`: High-level metrics and recent decisions.
- `GET /api/v1/dashboard/risk-distribution`: Real database risk category breakdown.
- `GET /api/v1/dashboard/predictions-over-time`: Time-series assessment trend.
- `GET /api/v1/dashboard/rule-triggers`: Frequency of fired safety rules.
- `GET /api/v1/dashboard/models`: Model registry specifications and permutation importances.
- `GET /api/v1/dashboard/agents`: Multi-agent system health and latency monitoring.
