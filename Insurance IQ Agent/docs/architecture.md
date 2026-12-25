# InsureIQ Architecture Specification

## 1. System Overview
InsureIQ is an agentic, modular-monolith B2B insurance platform designed for commercial insurance brokers, account managers, and placement specialists. It automates:
1. Ingestion, OCR, layout extraction, and deterministic validation of multi-format loss runs (PDF, XLSX, CSV, Scanned).
2. Human-in-the-loop review queue with optimistic locking and line-item audit trails.
3. Deterministic financial metrics calculation and fact-grounded renewal summary drafting.
4. Hybrid RAG (dense vector + BM25 keyword + Reciprocal Rank Fusion) over synthetic carrier appetite guidelines.
5. Deterministic underwriting eligibility matching, gap analysis, and quote/submission generation.

```
                           +-----------------------------------+
                           |    Streamlit UI (Port 8501)       |
                           | (5 Tabs: Loss Runs, Review, RAG & |
                           |  Placement, KPIs, Audit/Lineage)  |
                           +-----------------+-----------------+
                                             | HTTP / REST
                                             v
                           +-----------------------------------+
                           |    FastAPI Backend (Port 8000)    |
                           |    API Routers (/v1/...)          |
                           +-----------------+-----------------+
                                             |
             +-------------------------------+-------------------------------+
             |                               |                               |
             v                               v                               v
+------------------------+      +------------------------+      +------------------------+
|   Loss Run Analyzer    |      |  Placement & Appetite  |      |   Audit, Security &    |
|   (LangGraph Workflow) |      |  (Hybrid RAG + Rules)  |      |   Evaluation Engine    |
+-----------+------------+      +-----------+------------+      +-----------+------------+
            |                               |                               |
            +-------------------------------+-------------------------------+
                                            |
                                            v
+----------------------------------------------------------------------------------------+
| Repositories & Storage Layer                                                           |
| - Relational DB: PostgreSQL + pgvector (Standard) / SQLite + vector/FTS (Local Fallback)|
| - File Storage: Local filesystem directory (`./data/storage`)                          |
| - In-Memory Cache & Fact Registry                                                      |
+----------------------------------------------------------------------------------------+
                                            |
                                            v
+----------------------------------------------------------------------------------------+
| Local-First LLM Gateway (`packages/llm_gateway`)                                       |
| - Deterministic Demo / Fake Provider (Zero-Cost, Zero-RAM risk, Instant)               |
| - Ollama Local Provider (when local daemon is running, e.g. Llama-3.2, Qwen-2.5)       |
| - Local SentenceTransformers Embeddings (`all-MiniLM-L6-v2`) in-process                |
+----------------------------------------------------------------------------------------+
```

---

## 2. Layered Architecture

### 2.1 Presentation Layer (`apps/ui`)
* Built with Streamlit, configured with a persistent synthetic-data warning header.
* Five functional tabs:
  1. **Loss Runs:** Document upload, parsing progress, normalized claims table, deterministic KPIs (frequency, severity, large losses, loss ratios), renewal talking points, and export buttons.
  2. **Review Queue:** Interactive resolution of validation flags with original vs proposed values, source page evidence, approve/edit/reject/undo actions, and concurrency conflict detection.
  3. **Placement & RAG:** Interactive carrier appetite Q&A with direct guide citations, client submission selector, exposure extraction, missing info checklist, carrier eligibility ranking, and email draft export.
  4. **KPIs & Quality:** Live extraction precision/recall/F1, financial reconciliation rate, RAG hit rate, latency, and simulated user trust/satisfaction metrics.
  5. **Audit & Lineage:** End-to-end provenance tracing from summary fact -> computed fact -> contributing claim -> extracted field -> source document page/coordinates.

### 2.2 Application & API Layer (`apps/api`)
* FastAPI application exposing typed OpenAPI 3.1 endpoints under `/v1/`.
* Dependency-injected service layer ensuring business logic is decoupled from presentation.
* Role-based access control (Admin, Broker, Account Manager, Placement Specialist, Compliance Reviewer) and tenant context propagation.

### 2.3 Core Domain & Workflows (`packages/`)
* **`document_processing`:** 
  * Layout detectors: L1 (Clean Tabular PDF), L2 (Multiline Claims), L3 (Grouped Policy-Year Subtotals), L4 (Landscape Split Paid/Reserve), L5 (Excel Merged Header), L6 (Degraded Scanned PDF).
  * PDF text extraction via PyMuPDF (`fitz`) and `pdfplumber`.
  * Spreadsheet parsing via `openpyxl` and `pandas`.
  * Scanned PDF parsing via Tesseract OCR (`pytesseract`).
* **`agents/loss_run`:**
  * LangGraph state graph orchestrating ingestion, extraction, rule validation, review gating, analytics, and fact-checked summarization.
* **`agents/placement`:**
  * LangGraph state graph handling underwriting exposure parsing, gap analysis, hybrid RAG over carrier appetite documents, and deterministic eligibility rule verification.
* **`rag`:**
  * Section-aware chunking preserving hierarchy (Line of Business > Appetite > Exclusions > Limits).
  * Hybrid retrieval combining dense vector similarity with BM25 lexical search via Reciprocal Rank Fusion (RRF).
  * Grounded answer synthesizer requiring explicit page/section citation or returning standard abstention phrase.
* **`llm_gateway`:**
  * Unified interface: `generate()`, `generate_structured()`, `embed()`, `health_check()`.
  * Supported providers: `FakeLLMProvider` (mock/unit testing), `DeterministicDemoProvider` (rule/pattern-grounded zero-cost fallback), `OllamaProvider` (local LLM), and optional free-tier cloud adapters.

### 2.4 Data & Storage Layer (`packages/db`)
* SQLAlchemy 2.0 async/sync ORM with clean repository pattern.
* Multi-tenant data model with explicit `tenant_id` on all business entities.
* Audit table with SHA-256 cryptographic hash chaining for tamper-evident provenance.
* Dual-dialect database support:
  * Primary: PostgreSQL + `pgvector`.
  * Standalone Demo Mode: SQLite with in-process vector similarity + SQLite FTS5 for seamless setup without Docker or external DB daemons.

---

## 3. Reliability, Security & Concurrency Guarantees
* **Deterministic Computations:** Zero financial numbers produced by LLM hallucination. Financial fields use `decimal.Decimal` to avoid floating-point drift.
* **Optimistic Locking:** Review tasks and claims include a `version` column. Concurrent modifications trigger HTTP 409 Conflict with the current database state.
* **Prompt Injection Resilience:** Carrier documents and user claims are treated as untrusted text. System prompts isolate input in strict XML-tagged delimiters; deterministic rules evaluate eligibility independently of LLM reasoning.
* **Zero-Cost Assurance:** No mandatory cloud accounts, credit cards, or API subscriptions. Application boots and passes 100% of functional gates in an isolated offline environment.
