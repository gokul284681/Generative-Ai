# FieldOps AI - Operational Runbook & Troubleshooting Guide

## 1. Quick Start & Local Execution

### Prerequisites
- Python 3.12+
- Node.js 20+ & npm 10+
- Git

### 1.1 Backend Startup
```bash
# In project root
python -m venv .venv
# Activate environment (Windows PowerShell: .venv\Scripts\Activate.ps1 or cmd: .venv\Scripts\activate.bat)
python -m pip install -r requirements.txt # or install fastapi, uvicorn, pydantic, sqlalchemy, reportlab, numpy
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
The backend initializes the database, seeds initial discovery records, and hosts the API at `http://localhost:8000`.

### 1.2 Frontend Startup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` to access the FieldOps Command Center.

---

## 2. Docker & Containerized Orchestration

To run using Docker Compose:
```bash
docker-compose up --build -d
```
Verify container health:
```bash
docker-compose ps
curl http://localhost:8000/api/v1/health
```

---

## 3. Automated Test Suite Execution

Run all 16 automated tests:
```bash
python -m pytest backend/tests -v
```

---

## 4. Operational Troubleshooting & Root Cause Analysis

### Incident Category 1: Idempotency Collision on Sync
- **Symptom**: Integration log reports HTTP 200 with `ALREADY_COMMITTED`.
- **Cause**: Upstream client re-submitted an identical invoice before receiving confirmation.
- **Action**: Safe behavior. No duplication occurred.

### Incident Category 2: Low Confidence Escalation
- **Symptom**: Document status transitions to `REVIEW_REQUIRED` and execution enters `PAUSED_REVIEW`.
- **Cause**: Missing mandatory fields or confidence fell below the 0.85 threshold.
- **Action**: Human operator opens the **Approval Gates** tab in the UI, verifies values, inputs corrections if needed, and clicks "Approve & Sync ERP".

### Incident Category 3: Adversarial Prompt Injection
- **Symptom**: Document flagged with `has_anomalies: true` and confidence capped at 0.40.
- **Cause**: Malicious prompt override string detected in document stream.
- **Action**: Review incident log under **Engineering Diagnostics**. Inspect the document text for malicious payloads before overriding.

---

## 5. Backup, Restoration & Rollback Procedures

### Backup Database:
```bash
# SQLite backup
cp fieldops.db fieldops_backup_$(date +%Y%m%d).db
```

### Rollback Strategy:
If an erroneous software version is deployed:
1. Revert container image: `docker-compose down && git checkout [STABLE_TAG] && docker-compose up -d --build`
2. Restore database snapshot if schema migrations were applied.
3. Validate health: `curl -f http://localhost:8000/api/v1/health`
