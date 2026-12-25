# InsureIQ Step-by-Step Implementation Plan

## Phase 0: Repository Audit, Setup & Baselines (Current)
* [x] Inspect workspace environment (Python 3.12.10, uv 0.13.1, RAM ~12GB, disk 58GB, no pre-existing code).
* [x] Initialize Git repository and enforce `.gitignore` for zero-cost and security compliance.
* [x] Establish core governance docs: `AGENTS.md`, `docs/architecture.md`, `docs/requirements.md`, `docs/implementation-plan.md`.
* [x] Set up initial `artifacts/stakeholder_demo/execution_checkpoint.json`.

---

## Phase 1: Foundation & LLM Gateway
* **Task 1.1: Project Packaging & Environment Config**
  * Create `pyproject.toml` with pinned, compatible dependencies (`fastapi`, `uvicorn`, `streamlit`, `pydantic`, `sqlalchemy`, `alembic`, `pandas`, `openpyxl`, `pymupdf`, `pdfplumber`, `sentence-transformers`, `langchain-core`, `langgraph`, `structlog`, `pytest`, `ruff`, `mypy`).
  * Initialize virtual environment via `uv sync` / `uv pip`.
  * Create `.env.example` and `packages/core/config.py` with typed Pydantic Settings.
* **Task 1.2: Core Logging, Security & Exceptions**
  * Implement structured JSON logger (`packages/core/logging.py`) with PII redaction and correlation IDs.
  * Implement custom exception hierarchy (`packages/core/exceptions.py`).
  * Implement security helpers: password hashing (bcrypt/argon2), JWT token handling, tenant context manager.
* **Task 1.3: Dual-Dialect Database & Repositories**
  * Design SQLAlchemy models (`packages/db/models.py`) covering tenants, users, documents, jobs, claims, validation flags, review tasks, rag chunks, computed facts, audit log.
  * Implement session factory (`packages/db/session.py`) supporting PostgreSQL+pgvector with graceful SQLite fallback.
  * Implement repository classes with strict `tenant_id` query scoping and hash-chained audit logging.
* **Task 1.4: Zero-Cost LLM Gateway**
  * Define gateway interface: `generate()`, `generate_structured()`, `embed()`, `health_check()`.
  * Implement `FakeLLMProvider` (for deterministic unit tests).
  * Implement `DeterministicDemoProvider` (pattern-based, zero-RAM, zero-latency demo mode).
  * Implement `OllamaProvider` (connects to local Ollama if active).
  * Implement `SentenceTransformerEmbedder` for local in-process embeddings.
* **Task 1.5: FastAPI API Skeleton & Health Checks**
  * Create `apps/api/main.py` with `/v1/health`, `/v1/auth/token`, `/v1/me`.
* **Task 1.6: Streamlit UI Skeleton**
  * Create `apps/ui/app.py` with multi-tab layout and persistent synthetic data banner.

---

## Phase 2: Synthetic Data Generator
* **Task 2.1: Carrier Appetite Guides Generator**
  * Generate 6 distinct, structured PDF/text appetite guides for synthetic carriers (Northwind, Pinecrest, Harbor Shield, Summit, BlueRidge, Orion).
* **Task 2.2: Synthetic Loss Run Generator (Layouts L1-L6)**
  * Generate 24 multi-page loss runs (4 per layout) in PDF, XLSX, and CSV with planted issues (duplicates, invalid totals, missing fields, wrapped lines).
  * Generate ground-truth JSON files for 100% of generated documents with known claim counts, financial totals, and planted validation flags.
* **Task 2.3: Adversarial Test Fixtures**
  * Generate 5 adversarial files: prompt injection in claim description, spreadsheet formula injection, corrupted file, blank page, wrong extension.
* **Task 2.4: Evaluation Ground-Truth Manifest & 30 Labeled RAG Questions**
  * Create `data/synthetic/manifest.json` and 30 labeled Q&A evaluation benchmarks with expected citations and answer strings.

---

## Phase 3: Loss Run Analyzer Agent
* **Task 3.1: Document Intake & Pre-validation**
  * Implement file type sniffing (magic bytes), size limits (20MB), page count limits (60 pages).
* **Task 3.2: Multi-Layout Parsers & OCR**
  * Implement native PDF table parser, Excel parser, CSV parser, and layout-specific extractors for L1-L5.
  * Implement Tesseract OCR fallback for L6 scanned layouts.
* **Task 3.3: Normalization & Validation Engine**
  * Map extracted claims to `NormalizedClaim` schema.
  * Implement validation rules: duplicate check, financial equation `paid + reserved = incurred`, date logic, negative value restrictions.
* **Task 3.4: Review Queue with Optimistic Concurrency**
  * Implement review endpoints and workflow: Approve, Edit, Reject, Undo.
  * Enforce version checking (HTTP 409 Conflict on concurrent update).
* **Task 3.5: Deterministic Analytics & Fact Registry**
  * Calculate claims count, paid/reserved/incurred totals, average severity, large loss analysis (> $50,000), YoY trends.
  * Store all metrics in `ComputedFact` registry.
* **Task 3.6: Summary Drafting & Numerical Verification**
  * Draft renewal talking points grounded strictly in computed facts.
  * Implement verification pass: enforce zero unsupported numbers.
* **Task 3.7: Export Engine**
  * Export normalized claims to CSV and Excel; export approved summary to PDF with approval watermark.

---

## Phase 4: Carrier Appetite RAG & Placement Agent
* **Task 4.1: Carrier Guide Ingestion & Section Chunking**
  * Section-aware chunking preserving hierarchy and guide metadata.
* **Task 4.2: Hybrid Retrieval (Dense Vector + BM25 + RRF)**
  * In-process local embedding indexing and lexical BM25 index.
  * Reciprocal Rank Fusion combiner and score thresholding.
* **Task 4.3: Grounded Q&A Synthesizer & Injection Defense**
  * Generate answers citing carrier name, section, and page.
  * Return standard abstention phrase when confidence is below threshold.
* **Task 4.4: Exposure Extractor & Gap Checker**
  * Parse client submissions for industry, revenue, payroll, vehicles, prior losses.
  * Highlight missing underwriting data required by carrier guides.
* **Task 4.5: Deterministic Carrier Matcher & Ranker**
  * Evaluate hard exclusions and eligibility rules deterministically.
  * Rank carriers with citation-backed justifications.
* **Task 4.6: Submission Package & Broker Email Drafts**
  * Assemble submission package and broker cover email drafts with human approval gate.

---

## Phase 5: Streamlit User Interface Integration
* Connect all five tabs to backend services and repositories.
* Polish interactive tables, charts, review forms, and lineage drill-down modal.

---

## Phase 6: Simulated Personas & Verification Scenarios
* Implement 10 simulated user personas (U01-U10) across 2 tenants.
* Execute 10 distinct operational scenarios (S1-S10) with simulated audit events and metrics recording.

---

## Phase 7: Evaluation Suite, Release Gates & Demonstration Freeze
* Execute automated test suite (`pytest`) across unit, integration, and security boundaries.
* Run evaluations: Extraction accuracy, financial correctness, RAG hit rate / citation precision, placement accuracy.
* Generate markdown reports and demonstration runbook.
