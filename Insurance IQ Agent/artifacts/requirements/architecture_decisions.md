# InsureIQ Architecture Decision Records (ADRs)

## Overview
This document records key architectural decisions made for the InsureIQ platform. Each decision balances functional requirements, zero-cost constraints, security guarantees, performance requirements, and maintainability.

---

### ADR-01: Dual-Dialect Storage Strategy (PostgreSQL + pgvector / SQLite Fallback)
* **Status:** Accepted
* **Context:** The application must run locally without requiring paid cloud databases or heavy infrastructure, while supporting production-grade deployments with vector indexing and relational multi-tenancy.
* **Decision:** Implement a dual-dialect repository pattern using SQLAlchemy 2.0:
  1. **Primary Target:** PostgreSQL 16+ with the `pgvector` extension and Row-Level Security (RLS) for Docker Compose / staging environments.
  2. **Standalone Local Fallback:** SQLite with SQLite FTS5 for full-text search and in-process cosine similarity for vector search.
* **Consequences:**
  - Zero setup friction on developer and demo workstations.
  - Requires database dialect-agnostic JSON column types (`sqlalchemy.dialects.sqlite.JSON` compatible with both).
  - Explicit documentation that RLS is enforced at the database layer on PostgreSQL and at the repository layer on SQLite.

---

### ADR-02: Deterministic Financial Calculations with Decimal Precision
* **Status:** Accepted
* **Context:** Insurance analytics (loss ratios, total paid, total reserved, total incurred, average severity, YoY trends) require absolute mathematical precision. LLMs are non-deterministic and prone to calculation hallucinations.
* **Decision:** All financial metrics, totals, and validations are computed exclusively in deterministic Python code using `decimal.Decimal` (14-digit precision, 2 decimal places). LLMs are strictly forbidden from calculating or modifying authoritative numbers.
* **Consequences:**
  - Prevents floating-point rounding errors (e.g. `0.1 + 0.2 != 0.3`).
  - Auditable and mathematically reproducible financial summaries.
  - LLMs are restricted to narrative drafting; generated summaries must pass through a strict `ComputedFact` verifier that cross-references every numeric token against persisted facts.

---

### ADR-03: Local-First Zero-Cost LLM Gateway Abstraction
* **Status:** Accepted
* **Context:** Mandatory zero-cost directive ($0.00 spend). Local machine constraints (12GB RAM visible, ~1.7GB free on reference system) mean running heavy LLMs in memory may cause out-of-memory crashes.
* **Decision:** Build a layered LLM Gateway (`packages/llm_gateway/`) supporting:
  1. `DeterministicDemoProvider`: Pattern- and rule-grounded responses requiring 0 MB additional GPU/VRAM and running with sub-10ms latency.
  2. `FakeLLMProvider`: Static structured responses for deterministic unit tests.
  3. `OllamaProvider`: Local LLM connector when a local Ollama daemon is active (e.g. `llama3.2:1b`, `qwen2.5:1.5b`).
  4. Local `SentenceTransformers` (`all-MiniLM-L6-v2`) running in-process for embeddings.
* **Consequences:**
  - 100% of functional tests and stakeholder demo workflows pass in completely air-gapped, offline, zero-RAM-risk environments.
  - Zero cloud API keys or billing required.

---

### ADR-04: Hybrid RAG (Dense Embeddings + BM25 Lexical + Reciprocal Rank Fusion)
* **Status:** Accepted
* **Context:** Commercial carrier appetite guidelines contain specific insurance terminology (e.g. "ISO GL code 54321", "NAICS 238160", "Habitational", "E&O") that semantic dense embeddings alone often miss, while pure keyword search fails on semantic paraphrasing.
* **Decision:** Implement a hybrid retrieval pipeline:
  1. **Dense Retrieval:** In-process sentence embeddings via `all-MiniLM-L6-v2` with cosine distance ranking.
  2. **Lexical Retrieval:** BM25 scoring over tokenized guideline chunks preserving exact policy codes and business classes.
  3. **Combiner:** Reciprocal Rank Fusion (RRF) with constant $k=60$ to merge dense and sparse rankings:
     $$RRF(d) = \frac{1}{60 + r_{dense}(d)} + \frac{1}{60 + r_{bm25}(d)}$$
  4. **Grounding & Abstention:** Strict citation requirement (`[Carrier | Guide | Section | Page]`); explicit abstention message if top score is below confidence threshold.
* **Consequences:**
  - High precision on exact insurance code lookups and broad industry queries.
  - Zero external search service dependencies (no Pinecone, no Weaviate).

---

### ADR-05: Human-in-the-Loop Review Queue with Optimistic Concurrency Control (OCC)
* **Status:** Accepted
* **Context:** Multiple underwriters or brokers may review loss-run validation flags simultaneously. Overwriting concurrent edits without detection risks financial misstatements.
* **Decision:** Implement Optimistic Concurrency Control on review entities:
  - Add an integer `version` column to `NormalizedClaimModel`, `ValidationFlagModel`, and `ReviewTask`.
  - Review actions (`APPROVE`, `EDIT`, `REJECT`, `UNDO`) must send the `expected_version`.
  - If the database `version != expected_version`, reject the update with `HTTP 409 Conflict`.
  - Persist original value, corrected value, reviewer ID, timestamp, and rationale in `ReviewAction`.
* **Consequences:**
  - Complete before/after audit lineage.
  - Prevention of lost updates in multi-user broker teams.

---

### ADR-06: Tamper-Evident Audit Logging via SHA-256 Hash Chaining
* **Status:** Accepted
* **Context:** Compliance administrators require verifiable assurance that audit records, extraction events, and approval actions have not been altered or deleted.
* **Decision:** Implement a cryptographic SHA-256 hash chain on the `audit_log` table:
  - Each entry computes `hash = SHA256(prev_hash : tenant_id : entity_name : action : timestamp : json_payload)`.
  - Provide a deterministic verification method `verify_audit_chain(tenant_id)` that recalculates the chain and flags any mismatch as a critical `Incident`.
* **Consequences:**
  - High tamper-evidence without external blockchain or cloud HSM costs.
  - Explicitly documented that privileged DB superusers could recalculate an entire table; the chain provides tamper *evidence*, not absolute physical immutability.

---

### ADR-07: Frontend Architecture (React + TypeScript + Vite + Tailwind CSS)
* **Status:** Accepted
* **Context:** The consolidated Master Execution Prompt authorizes a production-grade enterprise frontend with 10 dedicated screens, responsive design, data tables, charts, and diff modals.
* **Decision:** Use **React 18 / 19 with TypeScript, Vite, and Tailwind CSS**:
  - State Management: TanStack Query (React Query) for server state caching and optimistic UI updates.
  - Data Grids: TanStack Table for claims and validation flag tabular manipulation.
  - Visualizations: Recharts for loss trends, large loss distributions, and latency charts.
  - Design Tokens: Consistent enterprise palette (slate, indigo, emerald, rose) with dark/light mode and persistent synthetic warning banner.
* **Consequences:**
  - Responsive, modular, testable UI with clean component boundaries.
  - Independent of Streamlit limitations for complex multi-modal interactions.

---

### ADR-08: Fact Registry & Renewal Summary Verifier
* **Status:** Accepted
* **Context:** LLMs drafting renewal narratives or broker executive summaries can fabricate numbers (e.g. claiming "$1.2M total incurred" when the real figure is "$850k").
* **Decision:** Implement a two-phase summary verification pipeline:
  1. **Phase A (Fact Registry):** All deterministic metrics are registered in an immutable `ComputedFact` table with `metric_name`, `numeric_value`, `calculation_formula`, and `contributing_claim_ids`.
  2. **Phase B (Verification Pass):** Any LLM-generated summary is scanned for numerical figures and currency amounts using regular expressions. If any number in the text cannot be mapped to a registered `ComputedFact`, the summary is flagged with `verification_status="FLAGGED_FOR_REVIEW"` and blocked from client export.
* **Consequences:**
  - 100% elimination of hallucinated financial statistics in client-facing documents.

---

### ADR-09: Multi-Tenancy Scope & Enforcement Boundary
* **Status:** Accepted
* **Context:** InsureIQ serves commercial brokerages where data leak between competing broker tenants is an existential legal risk.
* **Decision:** Multi-tenancy is enforced at three distinct layers:
  1. **JWT & ContextVar:** Active `tenant_id` extracted from validated JWT and stored in a request-scoped `ContextVar`.
  2. **Repository Layer:** All database queries automatically filter on `tenant_id == current_tenant_id`.
  3. **Security Auditing:** Any attempt to query an entity with a mismatched `tenant_id` immediately aborts with `HTTP 403 Forbidden`, logs a `SECURITY_VIOLATION` in `Incident`, and records the attempt.
* **Consequences:**
  - Defense-in-depth across application and data access layers.

---

### ADR-10: Deferral of Phase 3 Claims Triage Agent
* **Status:** Accepted
* **Context:** Product roadmap includes Phase 1 (Loss Run Analyzer), Phase 2 (Placement & Appetite Agent), and Phase 3 (Claims Triage). The 48-hour stakeholder demo window requires strict prioritization.
* **Decision:** Explicitly defer Phase 3 Claims Triage Agent until Phases 1 and 2 pass all automated test suites, release gates A-D, and stakeholder demo criteria.
* **Consequences:**
  - Concentrates engineering bandwidth on the core loss run extraction and carrier placement workflows.
  - Zero impact on Phase 1 & 2 deliverables.
