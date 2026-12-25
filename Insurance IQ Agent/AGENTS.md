# AGENTS.md — InsureIQ Operating Rules and Agent Guidelines

## 1. Project Overview & Primary Directive
**Product:** InsureIQ  
**Category:** Agentic B2B Insurance Broker & Claims-Administration Platform  
**Architecture:** Zero-Cost, Local-First, Modular Monolith (Python 3.12, FastAPI, React + TypeScript + Vite, SQLAlchemy, LangGraph, SentenceTransformers/pgvector/sqlite-vec)  
**Primary Directive:** Deliver a fully working, locally runnable insurance intelligence platform using free and open-source software, featuring deterministic insurance analytics, evidence-grounded RAG carrier appetite search, human-reviewed loss analysis, carrier placement recommendations, measurable AI evaluations, and reproducible audit lineage.

---

## 2. Core Business Rules (Non-Negotiable)

* **BR-01 (Deterministic Calculations):** All financial metrics, totals, loss ratios, frequencies, and severities must be calculated by deterministic Python/Pandas code with decimal precision. LLMs may interpret and draft explanations but are strictly prohibited from generating authoritative numbers.
* **BR-02 (Review Before Finalization):** Any loss run or submission with unresolved blocking/critical validation flags cannot be marked final or exported as an approved package. Draft exports must be explicitly watermarked as drafts.
* **BR-03 (No Autonomous External Action):** Agents create drafts, proposals, and exportable submission packages. Agents must never autonomously send emails, bind policies, adjust reserves, or make coverage decisions.
* **BR-04 (Preserve Corrections):** Human corrections must preserve the original extracted value, corrected value, reviewer ID, timestamp, reason code, and bounding box/source page citation. Never silently overwrite extracted data.
* **BR-05 (Evidence Preservation):** Every extracted claim field and appetite recommendation must retain its source document ID, page number, and bounding box/text slice where technically feasible.
* **BR-06 (Explicit Accounting Conventions):** The accounting relationship `paid + reserved = total_incurred` is a configurable layout validation rule. Inconsistencies due to subrogation, salvage, or recoveries must be flagged, not silently adjusted.
* **BR-07 (Synthetic Data Only):** Display a persistent UI banner: `"DEMO / POC — SYNTHETIC DATA ONLY. DO NOT UPLOAD REAL CLIENT OR CLAIMANT DATA."` All entities, claim numbers, carrier names, and addresses must be completely fictional.

---

## 3. Agent Architecture & Scope

### Phase 1: Loss Run Analyzer Agent (Mandatory)
* **Pipeline:** Ingest → Layout Detect / Parse / OCR → Extract → Validate → Normalize → Review Gate → Deterministic Analytics → Fact Registry → Summary Generator → Finalize.
* **Extraction:** Hybrid approach — native PDF/Excel/CSV parser first, layout templates second, OCR fallback for scans, LLM fallback only for unstructured text.
* **Fact Registry:** Summaries must be mathematically verified against a typed fact registry (`computed_fact_id`, `metric_name`, `numeric_value`, `contributing_claim_ids`). Discrepancies trigger re-drafting or human review.

### Phase 2: Placement & Carrier Appetite Agent (Mandatory)
* **Pipeline:** Gather Inputs → Extract Exposures → Gap Check → Hybrid RAG (Dense + BM25 + RRF) → Deterministic Eligibility Matcher → Rank Carriers → Package Generator → Approval Gate.
* **Carriers:** 6 synthetic carriers (Northwind Mutual, Pinecrest Casualty, Harbor Shield, Summit Mutual, BlueRidge Insurance, Orion Specialty).
* **Guarantees:** Hard exclusions are enforced deterministically. No hallucinated acceptance probabilities. Explicit citations to carrier guide sections and pages.

### Phase 3: Claims Triage Agent (Deferred)
* Explicitly deferred until Phase 1 & 2 pass all acceptance and quality gates.

---

## 4. Local-First Zero-Cost Mandate & Fallback Hierarchy

1. **Monetary Cost:** Exactly $0.00. No required paid APIs (OpenAI, Anthropic, Gemini Paid, Groq, OpenRouter).
2. **LLM Gateway Abstraction:**
   * Primary local inference: Ollama (e.g. `llama3.2:1b` or `qwen2.5:1.5b` when available).
   * Default zero-dependency inference: `DeterministicDemoProvider` / `FakeLLMProvider` ensuring 100% test and demo functionality without downloading heavy models or crashing limited-RAM systems.
   * Optional hosted free-tier adapters (strictly rate-limited, opt-in, synthetic data only).
3. **Embeddings:** Local `SentenceTransformers` (`all-MiniLM-L6-v2`) or `fastembed` running directly in-process.
4. **Database:** PostgreSQL + pgvector via Docker Compose for full demo profile; SQLite with relational + FTS / vector fallback for immediate standalone local zero-dependency operation.

---

## 5. Security, Isolation & Audit Integrity

* **Data Classification:** SYNTHETIC, PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED.
* **Tenant Isolation:** Multi-tenancy enforced at the database repository level (`tenant_id` query filtering + transaction context).
* **Audit Trail:** Append-only audit log with SHA-256 hash chaining.
* **Concurrency:** Optimistic concurrency control (`version` column) on human review actions; returns HTTP 409 on stale edits.
* **Injection Defense:** Carrier guides and client uploads are treated as untrusted data. Prompt injection attempts cannot override deterministic matching logic.

---

## 6. Execution Checkpoint & Verification Discipline

* Maintain `artifacts/stakeholder_demo/execution_checkpoint.json` at every step.
* Never report an incomplete task as finished.
* Never weaken test assertions or fabricate evaluation metrics.
* All code changes must pass Ruff, mypy, and Pytest suites before advancing.

---

## 7. Mandatory Technical Stack and Architecture Validation

Before changing code, inspect the existing repository, dependency files, runtime configuration, API routes, LLM integrations, database schema, evaluation code, tests and execution checkpoint.
Preserve working components and existing user changes. Do not rebuild the application from scratch.

### Default Architecture
* **Frontend:** React.js, TypeScript and Vite, retaining compatible existing choices.
* **Backend:** Python, FastAPI and Pydantic.
* **Persistence:** PostgreSQL and pgvector where feasible; a documented SQLite development fallback is acceptable.
* **LLM Inference:** Ollama local API by default (`http://localhost:11434`), without requiring a hosted-provider API key.
* **Retrieval:** Hybrid vector and keyword search with source metadata.
* **Document Processing:** PDF text extraction and OCR only where needed.
* **Workflow:** Explicit, bounded Python orchestration with deterministic business rules.
* **Testing:** Pytest, Vitest, React Testing Library and Playwright where available and feasible.
* **Evaluation:** Deterministic business-rule evaluation plus one compatible RAG/LLM evaluation framework if justified.
* **Observability:** Structured logs, request IDs, execution traces where available, and persisted evaluation results.

### Implementation Rules
* First inventory the existing technology stack and identify genuine gaps.
* Create a technology-gap matrix with columns: existing implementation, proposed change, business justification, cost, compatibility, priority and verification test.
* Reuse working components. Do not add dependencies without a clear requirement.
* Make local Ollama the default inference path. Verify connectivity and installed models before execution.
* Do not assume Ollama needs an API key for local inference. Do not fabricate credentials or require paid hosted inference.
* Keep hosted model providers optional and disabled by default. Never send documents to external services without explicit configuration and authorization.
* Use schema-validated LLM outputs and deterministic Python calculations for financial reconciliation, eligibility and hard exclusions.
* Validate all generated citations against actual retrieved evidence. Abstain when evidence is insufficient.
* Keep frontend and backend API contracts aligned. Execute real integration tests against the running services.
* Persist test results, evaluation datasets and versions, execution logs, evidence manifests and checkpoint updates.
* Report actual measured metrics with numerators, denominators and sample sizes. Separate targets from results.
* Never report an unexecuted test as passed or an unmeasured KPI as achieved.
* Implement authentication, authorization and tenant isolation appropriate to the deployment. Do not claim production security based only on a local demo.
* Avoid unnecessary infrastructure, paid services and redundant frameworks.
* Prioritize working, verifiable Loss Run Analyzer and Carrier Knowledge/Placement flows over adding technologies for appearance.

### Required Final Deliverables
1. Existing-versus-proposed stack inventory.
2. Architecture and data-flow diagrams or equivalent documented representations.
3. Dependency and configuration changes.
4. Frontend/backend/API/LLM integration test results.
5. Extraction, retrieval, grounding, abstention, placement and security evaluation results.
6. Latency and resource measurements where measurable.
7. Known limitations, blocked tests and remaining risks.
8. Updated execution checkpoint and handoff.
9. Final release decision based on verified release gates.

*Do not claim that a technology is implemented merely because it appears in documentation or configuration. Verify its actual use in code and demonstrate it through an appropriate test or execution trace.*
