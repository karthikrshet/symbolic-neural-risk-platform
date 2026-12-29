# Installation & Local Setup Guide

This guide walks you through setting up and running the Hybrid Symbolic-Neural Decision Support Framework locally or via Docker.

---

## Prerequisites
- **Python**: Version 3.10+
- **Node.js**: Version 18+ (tested on Node v20/v22) and `npm`
- **Docker & Docker Compose** (Optional, for containerized deployment)
- **PostgreSQL** (Optional; SQLite fallback runs automatically out of the box with zero external configuration)

---

## Quickstart: Docker Compose (Recommended for Production)

Run the entire stack with a single command:
```bash
docker compose up --build
```
This automatically starts:
1. `symbolic_postgres`: PostgreSQL 15 on port `5432` with preloaded `database/schema.sql`.
2. `symbolic_backend`: FastAPI Python backend on port `8000`.
3. `symbolic_frontend`: Next.js 16 App on port `3000`.

Open your browser at `http://localhost:3000`.

---

## Local Development Setup

### 1. Backend Setup
1. Open a terminal in the project root:
   ```bash
   cd backend
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. (Optional) Run dataset ingestion and ML training pipeline:
   ```bash
   python ml_pipeline/ingest_dataset.py
   python ml_pipeline/preprocess.py
   python ml_pipeline/train.py
   python ml_pipeline/evaluate_hybrid.py
   ```
   *(Pre-ingested Chicago dataset and trained model weights are already committed in `data/` and `artifacts/`)*
4. Run the automated test suite:
   ```bash
   python -m pytest tests/
   ```
5. Start the FastAPI development server:
   ```bash
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   Backend will be live at `http://localhost:8000`.
   Interactive API docs are available at `http://localhost:8000/docs`.

### 2. Frontend Setup
1. In a separate terminal, navigate to `frontend`:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
4. Access the web application at `http://localhost:3000`.

---

## Environment Configuration & Passwords

The system manages credentials and keys via `.env` (configured from `.env.example`):

| Variable | Description | Default / Example Value |
| :--- | :--- | :--- |
| `POSTGRES_USER` | PostgreSQL superuser | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL database password | `postgres_secure_password_123` |
| `POSTGRES_DB` | Relational database name | `symbolic_risk_db` |
| `DATABASE_URL` | Complete DB connection string | `postgresql://postgres:postgres_secure_password_123@localhost:5432/symbolic_risk_db` |
| `ADMIN_EMAIL` | Default administrator account email | `admin@symbolic-ai.org` |
| `ADMIN_PASSWORD` | Administrator password. Without it, a random one is printed at the first start | |
| `JWT_SECRET_KEY` | HMAC-SHA256 signature secret | Secure 32+ byte string |

### Default Seeded Credentials
The database automatically seeds an initial system administrator on first startup using the values from `.env`:
- **Email**: `admin@symbolic-ai.org` (or `$ADMIN_EMAIL`)
- **Password**: `$ADMIN_PASSWORD`, or the one that was printed at the first start
- **Role**: `ADMIN`

You can also self-register new accounts with `USER`, `ANALYST`, or `ADMIN` privileges via the `/register` page.
