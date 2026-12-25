# INSUREIQ – THE ETERNAL SAGA: SYSTEM ARCHITECTURE

## 1. Full-Stack Overview
- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Zustand (persisted preferences/mode/auth), TanStack Query, Framer Motion, Three.js / React Three Fiber / Drei, Lucide Icons.
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic migrations, local-first SQLite + full PostgreSQL/pgvector schema parity, in-process async task runner + Redis/Celery-compatible job abstraction, local storage + MinIO/S3 interface.
- **AI & Document Intelligence**:
  - Local-first provider abstraction (`OllamaProvider` primary, plus optional `OpenAIProvider`, `GeminiProvider`, and honest `HeuristicFallbackProvider` when no LLM server is reachable).
  - Real PDF text/page extraction via `pypdf` and image inspection via `Pillow`, with real bounding coordinates mapped from document layout.
  - 13 typed AI Agents with max-depth, timeout, retry policy, structured Pydantic outputs, correlation IDs, and human escalation.
  - Evidence-grounded RAG (`KnowledgeService`) with chunked source indexing, cosine similarity scoring, exact page references, and strict "Evidence not found" fallback.
  - Visual 13-stage Ram Setu workflow orchestration with versioning, conditional branches, human approval gates, and rollback.

## 2. Security & Governance
- PBKDF2-HMAC-SHA256 password hashing (260,000 iterations) + HS256 signed JWT tokens + optional TOTP MFA verification.
- Server-side RBAC (`admin`, `underwriter`, `qc_analyst`, `broker_ops`, `auditor`, `viewer`) and tenant isolation (`tenant_id` enforced on all queries).
- Path-traversal-safe storage filenames + extension/MIME/size checks + SHA-256 deduplication hashing.
- Prompt-injection guardrails: document text is sanitized and tagged as untrusted data; AI never autonomously approves, declines, or binds coverage.
- Append-only `audit_events` table recording actor, correlation ID, resource, before/after state, and evidence references.
