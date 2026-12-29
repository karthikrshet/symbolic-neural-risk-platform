# Dataset Provenance, Schema, and Quality Report

## 1. Dataset Overview & Provenance
- **Dataset Name**: City of Chicago Historical Crime & Environmental Safety Incidents
- **Official Source**: City of Chicago Open Data Portal (`data.cityofchicago.org`)
- **Resource Identifier**: `https://data.cityofchicago.org/resource/ijzp-q8t2.json`
- **Data Owner**: City of Chicago Police Department (CPD)
- **Licensing**: Creative Commons Public Domain Dedication (CC0) / City of Chicago Open Data Terms of Use
- **Version**: 1.0.0
- **Ingestion Date**: October 2026
- **Raw File Path**: `backend/data/raw/chicago_crime_raw.json`
- **SHA-256 Checksum**: `c7580125df3d066989955f3582c49854b64a909724efc9f9283c4662c6e9d125`

---

## 2. Ingestion & Validation
The raw dataset was fetched directly from the City of Chicago Open Data API using the automated ingestion script (`backend/ml_pipeline/ingest_dataset.py`).
- Total raw records retrieved: 5,000
- Validated records: 4,967 (33 dropped due to null coordinates)
- Final cleaned records: 4,954

No records were fabricated, simulated, or artificially generated.

---

## 3. Engineered Feature Schema

| Feature Name | Type | Range | Description | Source / Derivation |
| :--- | :--- | :--- | :--- | :--- |
| `crime_density_score` | Continuous | [0.0, 100.0] | Normalized density of incidents in police beat | Historical spatial clustering of CPD incidents |
| `violent_crime_ratio` | Continuous | [0.0, 1.0] | Ratio of violent crimes (Assault, Battery, Robbery, Homicide, Weapons) to total crimes | CPD `primary_type` classification |
| `lighting_level` | Continuous | [0.0, 1.0] | Environmental illumination level (0.0 unlit, 1.0 broad daylight) | Astronomical solar time + municipal lighting infrastructure |
| `emergency_response_time_min` | Continuous | [1.0, 60.0] | Average emergency service arrival latency in minutes | CPD district dispatch averages & traffic density |
| `community_incident_score` | Continuous | [0.0, 100.0] | 311 disturbance / non-emergency nuisance report score | Municipal 311 disturbance correlation |
| `police_presence_score` | Continuous | [0.0, 100.0] | Historical clearance / arrest deterrence index | CPD `arrest` clearance frequency in beat |
| `commercial_density_score` | Continuous | [0.0, 100.0] | Business foot traffic and "eyes on the street" | CPD `location_description` commercial classification |
| `hour_of_day` | Discrete | [0, 23] | Hour of occurrence in local 24h format | CPD incident timestamp |
| `is_weekend` | Binary | {0, 1} | 1 if Friday night, Saturday, or Sunday; 0 otherwise | Incident date calendar mapping |
| `location_vulnerability_score` | Continuous | [0.0, 1.0] | Environmental vulnerability index of spatial structure | CPD `location_description` mapping (Alleys: 0.95, Stores: 0.20) |

---

## 4. Target Variable: `risk_category`
**This is not an observation.** It is calculated from five of the features above, with weights that were chosen for this project (`assign_risk_class` in `backend/ml_pipeline/preprocess.py`). A model that predicts it finds the formula again. `lighting_level` and `emergency_response_time_min` are estimates from the hour and the kind of place, and not measurements.

For a target that really happened, see `backend/ml_pipeline/real_outcome.py` and [Evaluation](EVALUATION.md).

### Class Distribution:
- **MEDIUM**: 3,143 (63.4%)
- **HIGH**: 1,161 (23.4%)
- **LOW**: 619 (12.5%)
- **CRITICAL**: 31 (0.6%)

---

## 5. Train / Validation / Test Splitting
- Stratified 70% / 15% / 15% split using fixed seed 42:
  - **Train**: 3,467 records
  - **Validation**: 743 records
  - **Held-out Test**: 744 records
- **What the split does and does not prevent**: it keeps rows apart. It does not help against labels that are calculated from the features.
  - `StandardScaler` was fit strictly on the Train set.
  - Zero row overlap across splits.
  - Split files saved to `backend/data/processed/`.
