# DecisionOS — Evidence-Driven AI Decision Intelligence Platform

DecisionOS is an enterprise-grade AI decision intelligence and risk mitigation platform engineered for high-consequence business workflows (such as tier-1 core banking release management). 

Rather than relying on ungrounded generative models that hallucinate status or gloss over mathematical discrepancies, DecisionOS combines **deterministic mathematical reconciliation**, an **in-memory multi-document Evidence Graph**, **hypothesis priority ranking**, **strict citation-grounded Hybrid RAG with honest abstention**, and **mandatory human-in-the-loop approval gates** backed by an immutable SQLite audit store.

---

## 1. System Architecture

```mermaid
flowchart TB
    subgraph Clients["Presentation Layer (React 19 + TypeScript + Vite)"]
        UI1[Executive Command Center]
        UI2[Data & Evidence Workspace]
        UI3[Root Cause Investigation]
        UI4[Risk Explorer & Heatmap]
        UI5[Decision Center & Approval Gates]
        UI6[Board Brief & Outcomes]
        UI7[AI Observability & Cost Studio]
        UI8[Synthetic Data Lab]
    end

    subgraph API["Application Layer (FastAPI + Pydantic v2)"]
        AUTH[RBAC & Permission Enforcement]
        INGEST[Multi-Format Ingestion Pipeline]
        RECON[Deterministic Reconciliation Engine]
        GRAPH[Bi-directional Evidence Graph]
        HYP[Root-Cause Hypothesis Engine]
        RAG[Hybrid RAG & Honest Abstention Engine]
        HUMAN[Human Approval Lifecycle Engine]
        OBS[Token Accounting & Latency Profiler]
        COST[Configurable Cross-Provider Cost Engine]
        BENCH[8-Case Golden Evaluation Benchmark]
        SYNTH[Statistical Synthetic Data Generator]
        DR[Atomic Backup & SHA-256 Disaster Recovery]
    end

    subgraph Storage["Persistence & Data Foundation"]
        SQLITE[(SQLite Immutable Audit DB - decisionos_audit.db)]
        DOCS[(Raw Multi-Format Artifacts - Excel, Word, Text)]
        SYNTH_STORE[(Synthetic Scenario Store & Profiles)]
    end

    Clients <-->|REST API + Correlation IDs| API
    INGEST -->|Parse & Normalize| DOCS
    API <--> SQLITE
    SYNTH --> SYNTH_STORE
```

---

## 2. Core Functional Modules

### 2.1 Multi-Format Ingestion & Evidence Provenance (`packages/decisionos/ingestion`)
- Parses heterogeneous enterprise release documents:
  - Excel workbooks (`.xlsx` via `openpyxl`) — e.g. QA execution logs, defect logs, dependency tracking.
  - Word documents (`.docx` via `python-docx`) — e.g. Deployment cutover plans, rollback runbooks.
  - Plaintext & logs (`.txt`) — e.g. Status reports, executive summaries.
- Enforces strict character/cell-level **provenance metadata**: every extracted entity retains `source_doc`, `sheet_name`, `row_index`, `column_name`, or `paragraph_index`.

### 2.2 Deterministic Reconciliation Engine (`packages/decisionos/reconciliation`)
- Evaluates hard mathematical invariants to detect misleading qualitative reporting:
  - Ground truth: $\text{Execution Rate} = \frac{\text{Executed Tests}}{\text{Planned Tests}} \times 100 = \frac{320}{500} \times 100 = 64.0\%$
  - Self-reported status: Claims $70\%$ complete.
  - Reconciler flags **`DISC-001`**: $6.0\%$ qualitative overstatement.
  - Pass rate: $\frac{250}{320} \times 100 = 78.1\%$.
  - Defect rule: Zero critical defects allowed for production go-live (flags open critical blocker `DEF-101`).

### 2.3 Bi-directional Evidence Graph (`packages/decisionos/graph`)
- In-memory graph modeling interconnected enterprise entities:
  - Tasks $\leftrightarrow$ Dependencies $\leftrightarrow$ Defects $\leftrightarrow$ Teams $\leftrightarrow$ Milestones.
  - Traces cascading risks: Core Banking API cutover delay (`DEP-001`) cascades into downstream Payment Gateway verification blocker.

### 2.4 Root-Cause Hypothesis Engine (`packages/decisionos/hypotheses`)
- Formulates risk hypotheses with priority scores:
  $$\text{Priority Score} = (\text{Confidence} \times 0.4) + (\text{Impact} \times 0.4) + (\text{Evidence Count Factor} \times 0.2)$$
- Generates targeted corrective actions (e.g. conditional approval, rollback rehearsal, contractor surge).

### 2.5 Hybrid RAG & Honest Abstention (`packages/decisionos/rag`)
- Performs token-aware lexical/semantic retrieval against indexed document chunks.
- Validates citation bounds: every claim cites source document and section.
- **Honest Abstention Protocol**: When queries reference nonexistent entities or unsubstantiated claims (e.g. *"What is the rollback procedure for AWS DynamoDB?"* when only Oracle on-prem is deployed), the engine refrains from hallucinating, returns zero confidence, and explicitly flags unverified claims.

### 2.6 Human Approval & Audit Engine (`packages/decisionos/security`)
- Role-based authorization (`Release Manager`, `Executive`, `Auditor`).
- Supports strict lifecycle states: `PENDING_APPROVAL` $\rightarrow$ `APPROVED` | `REJECTED` | `CHANGES_REQUESTED`.
- Immutable audit log written to SQLite (`decisionos_audit.db`) with SHA-256 verification and caller attribution.

### 2.7 AI Observability & Cost Accounting (`packages/decisionos/observability`)
- Captures token usage across input, output, cached, reasoning, and embedding tokens.
- Cross-model comparative cost simulation:
  - **Local Deterministic Rules**: \$0.00 / 1M tokens.
  - **OpenAI GPT-4o-mini**: \$0.15 / 1M input, \$0.60 / 1M output.
  - **Google Gemini 1.5 Flash**: \$0.075 / 1M input, \$0.30 / 1M output.
  - **Anthropic Claude 3.5 Sonnet**: \$3.00 / 1M input, \$15.00 / 1M output.
  - **Local Ollama (Llama 3.2)**: \$0.00 API cost (tracks infrastructure duration).
- Tracks p50, p95, p99 latency distributions.

### 2.8 8-Case Golden Evaluation Benchmark (`packages/decisionos/evaluation`)
- Automated quality release gate running 8 deterministic test cases:
  1. Test Execution Rate Math Verification ($320/500 = 64.0\%$).
  2. Pass Rate Math Verification ($250/320 = 78.1\%$).
  3. Qualitative vs Quantitative Discrepancy Detection ($70\%$ vs $64\%$).
  4. Critical Blocker Defect Detection (`DEF-101`).
  5. Cascading Dependency Identification (`DEP-001`).
  6. RAG Grounded Retrieval & Citation Verification.
  7. RAG Honest Abstention on Missing Evidence.
  8. Security RBAC & Human Approval Gate Invariant Enforcement.

### 2.9 Synthetic Data Generator (`packages/decisionos/ingestion/synthetic_generator.py`)
- Generates statistically and structurally sound multi-document project bundles.
- 5 Scenario Archetype Profiles:
  - `development` (~100 records for rapid local unit testing).
  - `functional_testing` (~500 records baseline banking release).
  - `integration_testing` (~1,500 records scaled multi-team integration).
  - `evaluation` (adversarial hard negatives and missing evidence cases).
  - `stress_testing` (~5,000+ records to stress-test memory and ingestion).
- Validates structural conformance, referential foreign-key integrity, mathematical consistency, and distribution metrics.

---

## 3. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite | Modern high-density analyst workspace |
| **Styling** | Vanilla CSS Design Tokens, Glassmorphism | Curated dark mode, responsive layout |
| **Icons** | Lucide React | Visual iconography and operational status indicators |
| **Backend API** | FastAPI, Uvicorn, Pydantic v2 | High-throughput asynchronous REST services |
| **Data Processing** | Pandas, Openpyxl, Python-docx | Multi-format tabular and document ingestion |
| **Testing** | Pytest 9.1.1, Starlette TestClient | Unit, integration, RAG, and benchmark tests |
| **Database & Audit** | SQLite (with WAL mode) | Zero-dependency immutable audit store |
| **Linting & Quality** | Oxlint, TypeScript (`tsc -b`) | Zero-error frontend code quality |

---

## 4. Setup and Local Execution

### Prerequisites
- Python 3.11+ (Python 3.15 used in development)
- Node.js 18+ and npm

### Backend Setup & Execution
```bash
# 1. Activate virtual environment
.venv\Scripts\activate   # Windows
# or source .venv/bin/activate  # Linux/macOS

# 2. Run automated test suite (18 test cases)
pytest -v

# 3. Start the FastAPI development server
uvicorn apps.backend.main:app --host 127.0.0.1 --port 8000 --reload
```
API Documentation will be live at: `http://127.0.0.1:8000/docs`

### Frontend Setup & Execution
```bash
cd apps/frontend

# 1. Install dependencies
npm install

# 2. Run typecheck and production build
npm run build

# 3. Run linter
npm run lint

# 4. Start Vite development server
npm run dev
```
The UI will be accessible at: `http://localhost:5173`

---

## 5. API Reference Summary

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health, audit DB status, and ingestion timestamps |
| `GET` | `/api/project/overview` | Complete release state, KPIs, discrepancies, hypotheses, graph |
| `POST` | `/api/rag/query` | Citation-grounded RAG query with honest abstention |
| `POST` | `/api/decisions/approve` | Human approval gate for recommended actions (with audit log) |
| `POST` | `/api/decisions/reject` | Rejection gate requiring mandatory justification comment |
| `GET` | `/api/decisions/audit` | Query immutable audit trail events |
| `GET` | `/api/observability/tokens` | Real-time token usage summary and breakdown |
| `GET` | `/api/observability/costs` | Multi-model comparative cost simulation |
| `GET` | `/api/observability/latency` | p50, p95, p99 request and model latency metrics |
| `GET` | `/api/evaluation/benchmark` | Runs 8-case Golden Evaluation Benchmark suite |
| `GET` | `/api/security/audit` | Comprehensive RBAC role-permission matrix and security controls |
| `POST` | `/api/system/backup` | Creates atomic SQLite database backup with SHA-256 hash |
| `POST` | `/api/system/restore-test` | Non-destructive sandbox restore integrity validation |
| `GET` | `/api/synthetic/profiles` | Lists available synthetic scenario profiles and parameters |
| `POST` | `/api/synthetic/generate` | Generates a deterministic, relationship-aware synthetic dataset |
| `POST` | `/api/synthetic/validate` | Validates structural, referential, and statistical integrity |
| `GET` | `/api/brief/export` | Generates and exports executive decision brief (`.json` / `.md`) |

---

## 6. Verification and Evidence

All system capabilities are backed by 18 comprehensive automated test suites in `tests/test_all.py`:
- Ingestion & Entity Extraction (`test_ingestion_files_parsed`, `test_ingestion_entity_extraction`)
- Evidence Provenance (`test_evidence_provenance`)
- Deterministic Math Reconciliation (`test_deterministic_kpi_calculations`, `test_progress_discrepancy_detection`)
- Graph & Hypotheses (`test_evidence_graph_structure`, `test_hypotheses_and_priority_scores`)
- Human Approval & Audit (`test_approval_lifecycle`)
- RAG Grounding & Abstention (`test_rag_abstention_on_missing_evidence`, `test_rag_verified_defect_query`)
- Observability & Economics (`test_token_and_cost_accounting`, `test_golden_benchmark_evaluation`)
- Security & Sanitization (`test_security_sanitization`)
- Disaster Recovery (`test_backup_and_restore_integrity`)
- Synthetic Data Engine (`test_synthetic_data_generation_reproducibility`, `test_synthetic_statistical_validation`)
- Live API Integration (`test_backend_api_integration`)

Run verification at any time:
```bash
.venv\Scripts\pytest -v
```
