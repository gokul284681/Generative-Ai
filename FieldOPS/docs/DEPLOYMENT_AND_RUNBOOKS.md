# FIELDOPS AI — DEPLOYMENT, OPERATIONAL RUNBOOKS & ROLLBACK GUIDE

## 1. Quickstart (Local Development)

### Prerequisites
- Python 3.12+ (or `uv`)
- Node.js / Modern Web Browser (Chrome, Edge, Firefox)

### Installation & Execution
```bash
# 1. Create and activate virtual environment
uv venv .venv --python 3.12
.venv\Scripts\activate

# 2. Install dependencies
uv pip install -r requirements.txt

# 3. Start development server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
Open your browser to `http://localhost:8000` to access the interactive web dashboard!  
Interactive Swagger API documentation is available at `http://localhost:8000/docs`.

---

## 2. Containerized Production Deployment
```bash
# Build and start all services (API, PostgreSQL with pgvector, Redis)
docker compose up -d --build

# Verify container health
docker compose ps

# Check API health endpoint
curl http://localhost:8000/health/live
```

---

## 3. Operational Runbooks

### Runbook 1: Downstream ERP Gateway Timeout (INC-4021)
- **Symptom:** Agent runs halt with `TimeoutError (HTTP 504)` during ERP synchronization.
- **Triage Steps:**
  1. Navigate to the **Mock ERP** tab and inspect active simulation mode.
  2. Set failure simulation to `Normal (HTTP 200)`.
  3. Re-run agent workflow or retry the pending review task.
  4. In production: verify external firewall connectivity and connection pool limits.

### Runbook 2: Human Approval Queue Backlog
- **Symptom:** Transactions exceeding $10,000 accumulate in the approval queue.
- **Triage Steps:**
  1. Operator logs into the **Approval Gates** tab.
  2. Inspect supporting evidence and extracted fields.
  3. Enter audit commentary in the comment box.
  4. Click **Approve & Dispatch to ERP** to commit transaction.

### Runbook 3: Backup & Recovery Procedure
- **SQLite Database Backup:**
  ```bash
  python -c "import shutil, datetime; shutil.copy('./data/fieldops.db', f'./data/backup_fieldops_{datetime.date.today()}.db'); print('Backup created successfully!')"
  ```
- **PostgreSQL Database Backup:**
  ```bash
  docker compose exec db pg_dump -U fieldops fieldops_db > backup_fieldops.sql
  ```

### Runbook 4: Rollback Plan
If a deployment defect or breaking schema migration occurs:
1. Halt container instances: `docker compose down`.
2. Revert code repository to previous stable Git commit hash: `git checkout <STABLE_COMMIT_HASH>`.
3. Restore previous database snapshot from `./data/backup_fieldops_*.db`.
4. Launch previous container build: `docker compose up -d`.
5. Execute automated test suite to confirm zero regressions: `pytest -v`.
