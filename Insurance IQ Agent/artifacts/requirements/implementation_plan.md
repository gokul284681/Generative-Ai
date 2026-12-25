# InsureIQ Detailed Implementation Plan (v4 Reconciled)

## 1. Session Structure & Governance

In accordance with **INSUREIQ MASTER EXECUTION PROMPT v4**, implementation is organized into three 16-hour sessions with explicit exit criteria, 80% feature freeze gates, and milestone boundaries.

| Session | Scope | Budget | Exit Criterion | Status |
|---|---|---:|---|---|
| **S1** | Phase 0 Audit & Planning, M1 Foundation, M2 Synthetic Data, M3 Loss Run Analyzer (P0) | 16 Hours | Gate A passes through the real running React UI | **Active (M1 & M2 Complete, M3 Pending Approval)** |
| **S2** | M4 Carrier RAG, M5 Placement, M6 Evaluation Framework | 16 Hours | Gate B passes and one deterministic evaluation run is persisted | Queued |
| **S3** | M7 KPIs, M8 Security & Audit, M9 Demo Scenarios, M10 Release Verification | 16 Hours | Gates C and D executed and final report written | Queued |

---

## 2. Session S1 Detailed Breakdown

### Milestone M1: Foundation, FastAPI App & Health Baseline [VERIFIED COMPLETE]
* **Scope:** FastAPI server entry point, CORS middleware, request correlation ID tracking, exception handlers, database session management with SQLite fallback, seed data, and initial test suite.
* **Verification Evidence:**
  - `apps/api/main.py`: Lifespan database initialization, error handlers, and route inclusion.
  - `apps/api/routers/health.py`: `/v1/health`, `/v1/health/db`, `/v1/health/llm`.
  - 15 unit and integration tests passing (`tests/unit/test_security.py`, `tests/unit/test_config.py`, `tests/integration/test_api_auth.py`).
  - Ruff linting and formatting 100% clean.

### Milestone M2: Synthetic Data & Ground-Truth Generator [VERIFIED COMPLETE]
* **Scope:** 67 synthetic assets generated with deterministic random seed 42.
* **Verification Evidence:**
  - 6 carrier appetite guides in Markdown and ReportLab PDF (`data/synthetic/carriers/`).
  - 24 loss runs across L1–L6 (PDF/XLSX) with 24 ground-truth JSON files (`data/synthetic/loss_runs/`).
  - 5 adversarial and boundary test fixtures (`data/synthetic/adversarial/`).
  - 30 labeled RAG benchmark cases (`data/synthetic/rag_benchmark.json`).
  - 8 synthetic client submissions (`data/synthetic/submissions/`).
  - Master manifest `data/synthetic/ground_truth_manifest.json` with SHA-256 hashes.
  - Database pre-seeded with carriers and submissions.
  - Automated test `tests/unit/test_synthetic_data.py` passes (16/16 total suite passing).

### Milestone M3: Loss Run Analyzer Agent & Review Engine (P0) [PENDING APPROVAL]
* **Scope:**
  1. **Multi-Layout Parsers (`packages/document_processing/`):**
     - Layout classification (L1–L6) based on heuristic headers and file type.
     - PDF tabular extractor (PyMuPDF / pdfplumber) for L1 (clean tabular), L2 (multiline wrap), L3 (grouped subtotals), and L4 (landscape split paid/reserve).
     - Excel parser (openpyxl / pandas) for L5.
     - Scanned OCR parser (pytesseract fallback) for L6.
     - Normalization to `NormalizedClaim` schema with page and bounding box evidence.
  2. **Rule-Based Validation Engine (`packages/validation/engine.py`):**
     - Rule BR-VAL-01: Duplicate claim detection across policy periods.
     - Rule BR-VAL-02: Mandatory field completeness.
     - Rule BR-VAL-03: Accounting reconciliation `paid + reserved = total_incurred` (BLOCKING).
     - Rule BR-VAL-04: Date logic (no future loss dates).
     - Rule BR-VAL-05: Non-negative financial values.
  3. **Deterministic Analytics & Fact Registry (`packages/analytics/engine.py`):**
     - Compute claim counts, paid/reserved/incurred totals, average severity, large loss count (> $50k), YoY trends using Python `Decimal`.
     - Register facts in immutable `ComputedFact` registry with formulas and contributing claim IDs.
  4. **Summary Drafter & Numerical Verifier (`packages/summary/verifier.py`):**
     - Generate renewal summary draft using LLM gateway.
     - Numerical verifier: scan all numbers in draft and verify against `ComputedFact` registry; reject unverified numbers.
  5. **Review Queue & OCC (`apps/api/routers/claims.py`):**
     - OCC version checking returning HTTP 409 Conflict on concurrent update.
     - Auditable `ReviewAction` logging.
     - Block finalization on unresolved BLOCKING flags.
  6. **Enterprise React Frontend (`apps/ui/`):**
     - Scaffold React + TypeScript + Vite + Tailwind CSS application.
     - Persistent Banner: `DEMO ENVIRONMENT — SYNTHETIC DATA ONLY`.
     - Implement Screen 2: **Loss Run Workspace** (upload, stage progress, claims table, filters, exports).
     - Implement Screen 3: **Human Review Queue** (diff viewer, OCC conflict modal, Approve/Edit/Reject actions).
  7. **Session S1 Exit Criterion Verification:**
     - Execute **Release Gate A** end-to-end workflow through the running React UI and verify all 16 gate steps.

---

## 3. Session S2 Detailed Breakdown (Queued)

### Milestone M4: Carrier Appetite Ingestion & Hybrid RAG
* Chunk 6 carrier guides hierarchically.
* Generate local embeddings (`all-MiniLM-L6-v2`) and BM25 index.
* Combine rankings using Reciprocal Rank Fusion (RRF).
* Grounded Q&A with citations (`[Carrier | Guide | Section | Page]`) and standard abstention.

### Milestone M5: Placement & Submission Agent
* Intake client underwriting exposures and detect missing data.
* Deterministic hard-exclusion matcher (class exclusions, revenue caps, fleet limits).
* Carrier ranking with citation-backed justifications.
* Submission package generator with mandatory broker approval gate.

### Milestone M6: AI Evaluation Framework
* Persist `EvalRun` and `EvalResult` records.
* Compute metrics against held-out ground truth: Extraction F1, RAG Recall@3, MRR, Citation Validity, Placement Accuracy.
* **Session S2 Exit Criterion:** Gate B passes and one deterministic evaluation run is persisted.

---

## 4. Session S3 Detailed Breakdown (Queued)

### Milestone M7: KPI Dashboards & Operations Monitoring
* Dynamic business and operational KPIs computed from database records.
* Time saved calculation with documented manual baseline (45 min/doc).
* N/A handling for missing data; visible labeling for simulations.

### Milestone M8: Security, Tenant Isolation & Audit Hardening
* Verify SHA-256 audit hash chain tamper detection.
* Cross-tenant access tests (HTTP 403 / 404).
* Prompt injection resistance and file upload security tests.

### Milestone M9: Stakeholder Demo Scenarios & UI Polish
* Complete remaining screens (Screen 1 Executive Dashboard, Screen 7 Operations, Screen 8 Audit & Lineage, Screen 9 Simulation Center, Screen 10 Admin).
* Reproducible demonstration walkthrough and accessibility checks.

### Milestone M10: Release Verification & Final Report
* Execute Gates C and D.
* Run Locust performance test if safe.
* Produce final comprehensive release report.
