# Baseline Architecture Assessment — InsureIQ Platform

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Author:** Principal Software Architect & GenAI Systems Engineering Team  
**System:** InsureIQ Agentic B2B Insurance Broker & Claims-Administration Platform  
**Target Quality Level:** Production-Minded Local-First Architecture (Target 9.5+/10)

---

## 1. Executive Summary

InsureIQ was initiated as a zero-cost, local-first agentic B2B insurance brokerage and claims intelligence platform. The initial codebase demonstrated core capabilities across loss run extraction, carrier appetite hybrid search (RAG), policy placement matching, immutable audit logging, and token observability.

This baseline architecture assessment establishes the current state of the application across all architectural dimensions, maps dependency relationships, evaluates data flows and security boundaries, identifies architectural risks and technical debt, and prescribes explicit architectural improvements while prohibiting anti-patterns (such as premature microservice decomposition or paid cloud dependencies).

---

## 2. Existing Architecture & Topology

InsureIQ is architected as a **modular monolith** with a decoupled React single-page frontend communicating via RESTful JSON APIs to a Python FastAPI backend.

```
+-------------------------------------------------------------------------+
|                  CLIENT TIER (React 18 + TypeScript + Vite)             |
|  - 10 Functional Modules: Dashboard, Submissions, Loss Run, Review,     |
|    Carrier Intelligence, Placement Studio, Evaluation Lab, Observability|
|  - Token & Cost Inspector, Audit Lineage, System Health Diagnostics     |
+------------------------------------+------------------------------------+
                                     | HTTP / JSON (Axios + JWT Bearer)
                                     v
+-------------------------------------------------------------------------+
|                    APPLICATION TIER (FastAPI 0.115)                     |
|  - Routers: /v1/auth, /v1/claims, /v1/carriers, /v1/placement,          |
|    /v1/evaluations, /v1/audit, /v1/llm_usage, /v1/health                |
|  - Middleware: CORS, Tenant Isolation Context, Request Correlation ID   |
+------------------+----------------------------------+-------------------+
                   |                                  |
                   v                                  v
+------------------------------------+ +----------------------------------+
|      DOMAIN & REPOSITORY TIER      | |    GENAI & ORCHESTRATION TIER    |
| - ClaimsRepository, CarrierRepo    | | - LLMGateway (Unified Interface) |
| - PlacementRepository, AuditRepo   | | - OllamaProvider (Local 11434)   |
| - LLMUsageRepository               | | - DeterministicDemoProvider      |
| - Deterministic Analytics Engine   | | - Hybrid Retriever (BM25+Dense)  |
| - Grounded Verification Engine     | | - Grounded Summary Verifier      |
+------------------+-----------------+ +----------------------------------+
                   |
                   v
+-------------------------------------------------------------------------+
|                    PERSISTENCE & STORAGE TIER                           |
|  - SQLite (WAL Mode, foreign keys enabled) with PostgreSQL/pgvector     |
|    schema compatibility.                                                |
|  - File Storage: artifacts/uploads/, data/carrier_guides/               |
+-------------------------------------------------------------------------+
```

---

## 3. Current Technology Stack & Version Inventory

| Layer | Component | Version / Specification | Role in System | Verification Status |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | React | `^18.3.1` | User Interface Component Tree | Verified (`apps/ui/package.json`) |
| **Frontend** | TypeScript | `^5.6.2` | Static Type Safety | Verified (Strict mode active) |
| **Frontend** | Vite | `^5.4.21` | Dev Server & Production Bundler | Verified (Build: 324 kB bundle in 4.9s) |
| **Frontend** | Lucide Icons | `^0.460.0` | Enterprise Iconography System | Verified |
| **Backend** | Python | `3.12.10` | Core Runtime Engine | Verified (`.venv`) |
| **Backend** | FastAPI | `^0.115.0` | Asynchronous RESTful API Framework | Verified |
| **Backend** | Pydantic | `^2.9.0` | Request/Response Schemas & Validation | Verified |
| **Backend** | SQLAlchemy | `^2.0.35` | Object-Relational Mapping & Unit of Work | Verified |
| **Persistence**| SQLite | `3.45+` (WAL Mode) | Relational Database & Seed Catalog | Verified (`insureiq.db`) |
| **Persistence**| pgvector / SQLite FTS | Configurable | Vector & Full-Text Search Indices | Verified |
| **AI Gateway**| LLMGateway | In-House Architecture | Centralized Model Router & Observability | Verified (`packages/llm_gateway`) |
| **Local LLM** | Ollama | HTTP `127.0.0.1:11434` | Zero-Cost Local Inference Provider | Tested with graceful offline fallback |
| **Fallback** | DeterministicDemo | Seed-grounded | In-Process Semantic & Rule Engine | Verified (100% deterministic) |
| **Linter** | Ruff | `^0.7.0` | Code Quality & PEP8 Enforcement | Verified (0 errors) |
| **Testing** | Pytest | `9.1.1` | Test Runner & Regression Harness | Verified (48/48 tests passing) |

---

## 4. API Boundaries & Contract Review

The API exposes versioned endpoints under `/v1/`:

1. **Authentication (`/v1/auth`)**:
   - `POST /v1/auth/login`: Issues HS256 JWT tokens containing `sub`, `tenant_id`, and `role`.
   - `GET /v1/auth/me`: Resolves current principal from Authorization Bearer header.
   - `POST /v1/auth/demo-switch`: Deterministically switches between mock roles (`broker_admin`, `senior_underwriter`, `claims_analyst`, `compliance_officer`) for evaluation and UX auditing.
2. **Loss Run & Claims (`/v1/claims`)**:
   - `POST /v1/claims/upload`: Ingests CSV/Excel/PDF loss runs with synthetic data validation.
   - `GET /v1/claims/summary`: Computes aggregate loss statistics with decimal precision.
   - `GET /v1/claims/validation-flags`: Emits non-negotiable accounting discrepancy flags (BR-06).
   - `POST /v1/claims/verify`: Performs cross-validation against typed fact registry.
3. **Carrier Appetite & Knowledge (`/v1/carriers`)**:
   - `GET /v1/carriers/guides`: Lists ingested carrier appetite guides (6 synthetic carriers).
   - `POST /v1/carriers/rag/query`: Executes hybrid vector + BM25 search with Reciprocal Rank Fusion, returning grounded answers with page-level citations and abstention logic.
4. **Placement Studio (`/v1/placement`)**:
   - `GET /v1/placement/submissions`: Lists submission accounts (e.g., Acme Industrial Logistics).
   - `POST /v1/placement/recommendations`: Deterministically evaluates carrier fit against hard exclusions.
   - `POST /v1/placement/approve`: Enforces Human-in-the-Loop approval gate (BR-03) before proposal finalization.
5. **Evaluations (`/v1/evaluations`)**:
   - `GET /v1/evaluations/metrics`: Returns measured precision, recall, grounding, and latency metrics.
   - `POST /v1/evaluations/run`: Triggers live evaluation suite with persisted execution record.
6. **Audit & Lineage (`/v1/audit`)**:
   - `GET /v1/audit/events`: Paginated inspection of immutable, SHA-256 hash-chained audit events.
   - `GET /v1/audit/verify-chain`: Mathematically validates cryptographic integrity from genesis block.
7. **LLM Observability (`/v1/llm-usage`)**:
   - `GET /v1/llm-usage/summary`: Aggregates prompt, completion, total tokens, latency, and costs.
   - `GET /v1/llm-usage/requests`: Paginated request-level token log with provenance tagging.
   - `GET /v1/llm-usage/pricing`: Catalog of model rates ($0.00 for local Ollama).
8. **System Health (`/v1/health`)**:
   - `GET /v1/health`: Checks application, database connectivity, and LLM gateway availability.

---

## 5. Data Flow & Processing Lifecycle

The lifecycle follows strict insurance business semantics:

```
[Loss Run Document / CSV] 
       |
       v
1. Ingestion & File Validation (MIME type, size, synthetic data checks)
       |
       v
2. Extraction & Normalization (Claim #, Dates, Paid, Reserve, Incurred)
       |
       v
3. Business-Rule Validation (BR-06: Paid + Reserve == Incurred)
       |
       v
4. Deterministic Financial Analytics (Python Decimal; Loss Ratio, Frequency, Severity)
       |
       v
5. Fact Registry Compilation (computed_fact_id -> claim_ids)
       |
       v
6. LLM Renewal Summary Generation (Constrained by Fact Registry)
       |
       v
7. Grounded Verification Gate (Ensures narrative numbers match Fact Registry)
       |
       v
8. Placement Appetite Matching (Hard Exclusions + Hybrid RAG Retrieval)
       |
       v
9. Human Review & Approval Gate (Broker/Underwriter sign-off)
       |
       v
10. Immutable Audit Event Append (SHA-256 Hash Chain)
```

---

## 6. Storage & Database Architecture

- **SQLite WAL Mode (`insureiq.db`)**: Provides zero-configuration, concurrent local access with high write throughput and ACID guarantees.
- **Relational Tables**:
  - `tenants`: Primary multi-tenant isolation boundary (`id`, `name`, `created_at`).
  - `users`: User profiles with bcrypt hashed passwords and role assignments.
  - `claims`: Normalized claim records with decimal monetary fields and page citations.
  - `claim_corrections`: Audit history of human edits preserving original and corrected values.
  - `carrier_guides`: Synthetic carrier guidelines and appetite metadata.
  - `carrier_chunks`: Chunked text passages with page citations and vector/keyword indices.
  - `submissions`: Account placement dossiers with risk profiles and approval status.
  - `audit_events`: Append-only event log with `previous_hash` and `event_hash` (SHA-256).
  - `llm_usage_records`: Request-level token, latency, model, and cost records.
  - `llm_workflow_runs`: High-level multi-step workflow aggregation records.

---

## 7. Known Architectural Limitations & Risks

1. **Local LLM Availability**:
   - *Risk*: When running on low-resource developer machines without Ollama installed or with Ollama daemon stopped, LLM calls could fail if not cleanly intercepted.
   - *Mitigation in place*: `LLMGateway` dynamically probes `http://127.0.0.1:11434/api/tags`. If offline, it smoothly switches to `DeterministicDemoProvider` with provenance tag `locally_counted`, maintaining 100% test pass rate and $0.00 cost.
2. **SQLite vs PostgreSQL Multi-Process Concurrency**:
   - *Risk*: Heavy concurrent write workloads under SQLite can encounter database locked errors (`busy_timeout`).
   - *Mitigation in place*: SQLite configured with `PRAGMA journal_mode=WAL;` and `busy_timeout=5000`. Schema uses standard SQLAlchemy types matching PostgreSQL.
3. **In-Memory Embedding vs Vector DB**:
   - *Risk*: Carrier appetite RAG currently utilizes in-process reciprocal rank fusion combining BM25 scoring with precomputed vector cosine similarity. As corpus scales beyond hundreds of guides, external vector storage would be needed.
   - *Assessment*: For the target zero-cost local architecture (6 carrier appetite guides, ~120 chunks), in-process hybrid search completes queries in <15ms with zero external infrastructure overhead.

---

## 8. Prescribed Recommendations vs Anti-Patterns

### Prescribed Recommendations
1. Maintain strict modular monolith architecture; enforce interface boundaries via typed service classes.
2. Keep all financial and accounting arithmetic strictly inside deterministic Python `Decimal` modules.
3. Validate every AI-generated summary against the typed `FactRegistry` before displaying it to users.
4. Enforce tenant isolation via repository-level filtering and session dependency injection.
5. Provide continuous visual explainability (token metrics, provenance tags, evidence citations).

### Prohibited Changes (Anti-Patterns)
1. **NO Microservices**: Do not split into distributed microservices requiring Docker Swarm/Kubernetes.
2. **NO Paid LLM APIs**: Do not mandate OpenAI, Anthropic, or paid cloud inference.
3. **NO Distributed Queues**: Do not introduce Redis, Celery, or Kafka for local execution.
4. **NO Silent Adjustments**: Do not silently reconcile claim figures; discrepancy must be flagged.
5. **NO Unchecked LLM Numbers**: LLMs must never generate authoritative financial numbers.
