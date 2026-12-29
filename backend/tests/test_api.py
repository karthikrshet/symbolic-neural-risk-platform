"""
Integration Tests for FastAPI API v1 Endpoints.
"""

import os

import pytest
from fastapi.testclient import TestClient
from app.main import app, init_db_and_seed

@pytest.fixture(scope="module")
def client():
    init_db_and_seed()
    with TestClient(app) as c:
        yield c

def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "HEALTHY"

def test_admin_login(client):
    login_payload = {
        "email": "admin@symbolic-ai.org",
        "password": os.environ["ADMIN_PASSWORD"]
    }
    response = client.post("/api/v1/auth/login", json=login_payload)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "ADMIN"

def test_user_registration_and_login(client):
    reg_payload = {
        "email": "testuser_qa@symbolic-ai.org",
        "password": "PasswordQA123!",
        "full_name": "QA Test Analyst",
        "role": "ADMIN"
    }
    response = client.post("/api/v1/auth/register", json=reg_payload)
    # 201 Created or 400 if already exists from repeated run
    if response.status_code == 201:
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == "testuser_qa@symbolic-ai.org"
        assert data["user"]["role"] == "USER", "nobody may choose their own role"
    else:
        assert response.status_code == 400

def test_create_prediction(client):
    assessment_payload = {
        "features": {
            "crime_density_score": 70.0,
            "violent_crime_ratio": 0.35,
            "lighting_level": 0.25,
            "emergency_response_time_min": 14.0,
            "community_incident_score": 60.0,
            "police_presence_score": 25.0,
            "commercial_density_score": 30.0,
            "hour_of_day": 22,
            "is_weekend": 1,
            "location_vulnerability_score": 0.80
        },
        "location_name": "Michigan Ave & Jackson Blvd",
        "latitude": 41.8781,
        "longitude": -87.6298,
        "time_of_day": "Night"
    }
    response = client.post("/api/v1/predictions/", json=assessment_payload)
    assert response.status_code == 201
    data = response.json()
    assert "prediction_id" in data
    assert data["final_decision"] in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    assert "explanation" in data
    assert "agent_runs" in data
    assert len(data["agent_runs"]) == 5

def test_get_rules_list(client):
    response = client.get("/api/v1/rules/")
    assert response.status_code == 200
    rules = response.json()
    assert isinstance(rules, list)
    assert len(rules) >= 5

def test_get_evaluations_current(client):
    response = client.get("/api/v1/evaluations/current")
    assert response.status_code == 200
    data = response.json()
    assert "neural_baseline" in data
    assert "hybrid_system" in data
    assert "hybrid_specific_metrics" in data

def test_get_dashboard_overview(client):
    response = client.get("/api/v1/dashboard/overview")
    assert response.status_code == 200
    data = response.json()
    assert "total_assessments" in data
    assert data["total_assessments"] >= 1

def test_only_an_administrator_gives_rights(client):
    def login(email, password):
        token = client.post("/api/v1/auth/login", json={"email": email, "password": password}).json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    account = {"email": "rights@example.com", "password": "PasswordQA123!", "full_name": "Asha", "role": "ADMIN"}
    user = client.post("/api/v1/auth/register", json=account).json()["user"]
    assert user["role"] == "USER"
    path = f"/api/v1/users/{user['id']}/role"

    me = login(account["email"], account["password"])
    assert client.put(path, json={"role": "ADMIN"}, headers=me).status_code == 403
    admin = login("admin@symbolic-ai.org", os.environ["ADMIN_PASSWORD"])
    assert client.put(path, json={"role": "KING"}, headers=admin).status_code == 422
    assert client.put(path, json={"role": "ANALYST"}, headers=admin).json()["role"] == "ANALYST"
