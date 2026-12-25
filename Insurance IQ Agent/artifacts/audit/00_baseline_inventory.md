# Phase 0 — Baseline and Repository Discovery

**Application:** InsureIQ — Agentic B2B Insurance Broker & Claims-Administration Platform  
**Audit Date:** 2026-10-20  
**Audit Type:** Enterprise Application Discovery, Technology Stack Verification & Codebase Inventory  
**Auditor:** Principal Enterprise Architect & Systems Engineering Team  

---

## 1. Verified Technology Stack & Runtime Environment

| Category | Component / Library | Version | Genuinely Verified Role | Status |
| :--- | :--- | :---: | :--- | :---: |
| **Operating System** | Windows 11 Enterprise | 10.0.26100 | Host Development and Runtime OS | Active |
| **Python Runtime** | CPython 64-bit | `3.12.10` | Primary Backend & Analytics Engine | Verified |
| **Package Manager** | `uv` / `pyproject.toml` | `0.13.1` | Deterministic Python Environment Management | Active |
| **Backend Framework**| FastAPI | `0.115.0+` | Asynchronous RESTful API Layer (Port 8000) | Active |
| **Data Validation** | Pydantic v2 | `2.14.1` | Request/Response Schemas & Domain Typing | Verified |
| **ORM & Relational**| SQLAlchemy | `2.1.5` | Declarative Models & Database Session Engine | Verified |
| **Migrations** | Alembic | `1.20.0` | Relational Schema Migrations | Configured |
| **Persistence Mode** | SQLite (WAL mode) | `3.45+` | Standalone Database (`insureiq.db`) | Active |
| **Frontend Framework**| React.js + TypeScript | `18.3.1` / `5.6.2` | Single-Page Application (SPA) in `apps/ui` | Active |
| **Bundler & Dev Server**| Vite | `5.4.21` | Frontend Compiler & HMR Server (Port 5173) | Active |
| **Node.js** | Portable Node.js | `v20.18.0` | Node runtime in `.tools/node` | Verified |
| **UI Iconography** | Lucide React | `^0.460.0` | Enterprise Icon System | Verified |
| **Local LLM Engine** | Ollama | HTTP `11434` | Zero-Cost Local Inference (`llama3.2:1b`) | Probed / Offline |
| **In-Process Fallback**| `DeterministicDemoProvider`| In-House | 100% Deterministic Rule Engine ($0.00 Cost) | Active |
| **Embeddings & Vector**| SentenceTransformers | `6.1.0` | Local Dense Vectors + Cosine Similarity | Active |
| **Sparse Retrieval** | In-Process BM25 | Pure Python | Lexical Retrieval for Carrier Guidelines | Active |
| **Rank Fusion** | Reciprocal Rank Fusion | $k=60$ | Hybrid RAG Candidate Merging | Active |
| **Financial Engine** | Python `decimal.Decimal`| Standard Lib | Exact cent precision (BR-01, BR-06) | Verified |
| **Cryptographic Audit**| Python `hashlib.sha256` | Standard Lib | Immutable Hash-Chained Audit Ledger | Verified |
| **Linter / Formatter**| Ruff | `0.17.1` | Static Analysis & Code Quality (0 errors) | Verified |
| **Test Automation** | Pytest + pytest-asyncio | `9.1.1` | 48 Passing Tests (100% Pass Rate) | Verified |

---

## 2. Directory Structure and Module Boundaries

```
c:\Users\Admin\Desktop\Insurance IQ Agent\
├── apps/
│   ├── api/                      # FastAPI Backend Application
│   │   ├── main.py               # Application entrypoint & middleware
│   │   ├── dependencies.py       # Auth & tenant dependency injection
│   │   └── routers/              # Modular API Routers
│   │       ├── auth.py           # JWT Authentication & Demo Role Switcher
│   │       ├── claims.py         # Loss run upload, summary, verification
│   │       ├── carriers.py       # Hybrid RAG & carrier appetite guides
│   │       ├── placement.py      # Hard exclusions & human approval gate
│   │       ├── evaluations.py    # AI benchmarking & test runner
│   │       ├── audit.py          # Cryptographic SHA-256 event audit log
│   │       ├── llm_usage.py      # Token observability & pricing catalog
│   │       └── health.py         # System health & synthetic data notice
│   └── ui/                       # React 18 + Vite Frontend Application
│       ├── src/
│       │   ├── App.tsx           # Shell layout, sidebar, active views
│       │   ├── types.ts          # TypeScript interfaces for API models
│       │   └── components/       # 10 Dedicated Module Views
│       │       ├── DashboardView.tsx
│       │       ├── SubmissionsWorkspace.tsx
│       │       ├── LossRunWorkspace.tsx
│       │       ├── ReviewQueue.tsx
│       │       ├── CarrierKnowledgeView.tsx
│       │       ├── PlacementView.tsx
│       │       ├── EvaluationLabView.tsx
│       │       ├── TokenObservabilityView.tsx
│       │       ├── AuditActivityView.tsx
│       │       ├── SystemHealthView.tsx
│       │       └── Banner.tsx
│       ├── package.json
│       └── vite.config.ts
├── packages/                     # Modular Monolith Domain Services
│   ├── analytics/                # Deterministic Financial Arithmetic (BR-01)
│   ├── document_processing/      # Loss run PDF/Excel/CSV parser
│   ├── validation/               # Accounting rules engine (BR-06)
│   ├── summary/                  # Grounded narrative verifier & fact registry
│   ├── llm_gateway/              # Centralized model routing & token tracking
│   ├── db/                       # SQLAlchemy models & repositories
│   └── synthetic/                # Synthetic data generators (BR-07)
├── data/
│   └── carrier_guides/           # 6 Synthetic Carrier Appetite Guidelines
├── tests/
│   ├── unit/                     # Unit test suites (analytics, security, etc.)
│   └── integration/              # API and router integration test suites
├── artifacts/                    # Governance, Evaluation & Verification Reports
│   ├── architecture/
│   ├── audit/                    # Enterprise Audit Package (This Delivery)
│   ├── backend/
│   ├── genai/
│   ├── stakeholder_demo/
│   ├── ui_ux/
│   └── verification/
├── insureiq.db                   # Active SQLite WAL Database
├── pyproject.toml                # Python project dependencies
└── AGENTS.md                     # Non-negotiable operating rules
```

---

## 3. Verified Technology Status (Genuinely Used vs Absent)

| Technology | Claimed Status | Verified Implementation Evidence |
| :--- | :---: | :--- |
| **FastAPI + Pydantic** | Genuinely Used | 22 endpoints across 8 routers in `apps/api/routers/` |
| **React + TypeScript + Vite** | Genuinely Used | 10 modular views in `apps/ui/src/components/`, built cleanly |
| **SQLite (WAL Mode)** | Genuinely Used | `insureiq.db` active with 10 tables, relational foreign keys |
| **Local Ollama** | Genuinely Probed | Probed at `http://localhost:11434`; offline handling active |
| **Deterministic Provider** | Genuinely Used | `DeterministicDemoProvider` active in `packages/llm_gateway/` |
| **SentenceTransformers** | Genuinely Used | Installed and used for in-process dense vector generation |
| **BM25 Sparse Retrieval** | Genuinely Used | In-process lexical retriever in `apps/api/routers/carriers.py` |
| **Reciprocal Rank Fusion** | Genuinely Used | Implemented with $k=60$ candidate merging |
| **SHA-256 Audit Chain** | Genuinely Used | `AuditRepository` in `packages/db/repositories/audit_repo.py` |
| **External Paid LLMs (OpenAI/Anthropic)**| **DISABLED** | Prohibited under Zero-Cost Mandate ($0.00 spent) |
| **Distributed Message Queues (Kafka/Celery)**| **ABSENT** | Intentionally omitted to maintain zero-cost local architecture |
| **External Vector DB (Pinecone/Weaviate)**| **ABSENT** | Intentionally omitted; in-process hybrid search completes <15ms |

---

## 4. Initial Runtime Baseline & Health Checks

- **FastAPI Backend Server**: Running on `http://127.0.0.1:8000` (PID verified via task 1115).
- **Vite Frontend Dev Server**: Running on `http://127.0.0.1:5173` (PID verified via task 1117).
- **Pytest Suite**: 48 passed, 0 failed, 1 warning (starlette deprecation notice) in 21.41s.
- **Ruff Code Standards**: 0 errors across all Python packages and apps.
- **Vite Production Build**: 0 errors, 324.77 kB bundle size.
- **Monetary Cloud Expenditure**: **$0.0000 USD**.
