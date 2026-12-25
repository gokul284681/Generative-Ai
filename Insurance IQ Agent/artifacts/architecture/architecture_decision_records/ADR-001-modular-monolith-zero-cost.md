# ADR-001: Adoption of Modular Monolith with Zero-Cost Local-First Architecture

**Status:** Accepted  
**Date:** 2026-10-20  
**Deciders:** Principal Software Architect, Senior Backend Engineer, Lead DevOps Engineer

---

## 1. Context and Problem Statement
Enterprise insurance software architectures often become bloated by prematurely introducing microservices, distributed message brokers (Kafka/RabbitMQ), distributed caching layers (Redis), and paid cloud-managed LLMs (OpenAI, Anthropic). This creates high operational fragility, expensive cloud bills, complex local setups, and non-deterministic behavior during evaluation. 

InsureIQ requires an architecture that can be executed completely locally on a developer workstation ($0.00 infrastructure cost) while preserving strict domain separation, deterministic financial calculations, and production-grade software engineering patterns.

---

## 2. Decision
We adopt a **Modular Monolith** architecture implemented in Python (FastAPI 0.115) and React (TypeScript + Vite):
- The system is organized into discrete packages (`document_processing`, `validation`, `analytics`, `summary`, `llm_gateway`, `db`) with strict import boundaries.
- Persistence uses an in-process SQLite engine in Write-Ahead Logging (WAL) mode with relational schemas fully compatible with PostgreSQL.
- Local inference uses Ollama (`127.0.0.1:11434`) as primary local LLM with in-process deterministic simulation (`DeterministicDemoProvider`) as zero-dependency fallback.

---

## 3. Alternatives Considered
1. **Microservices Architecture (Docker Swarm / Kubernetes)**:
   - *Rejected*: Prohibitive RAM overhead on developer machines, complex networking failure modes, slow integration testing, high operational maintenance.
2. **Serverless Cloud Architecture (AWS Lambda / DynamoDB / Bedrock)**:
   - *Rejected*: Violates zero-cost and local-first requirements; introduces mandatory external cloud vendor lock-in.
3. **Monolithic Spaghetti (Single Django / Flask App with Global State)**:
   - *Rejected*: Lacks domain boundary enforcement, difficult to isolate domain services and test in isolation.

---

## 4. Advantages
- **Zero Cost**: Monetary cost is exactly $0.00. No external API keys or cloud accounts needed.
- **Fast Startup & Testing**: Entire 48-test test suite executes in ~20 seconds locally without network calls.
- **Developer Simplicity**: Standard `uv run uvicorn` and `npm run dev` commands start the complete platform.
- **Transactional Consistency**: Relational database transactions across claims, corrections, and audit events without distributed transaction complexity (2PC/Sagas).

---

## 5. Disadvantages
- High write concurrency is constrained by SQLite single-writer semantics (mitigated by WAL mode and 5000ms busy timeout).
- Background jobs are executed synchronously or via bounded local task abstractions rather than distributed workers.

---

## 6. Security Implications
- Attack surface is dramatically reduced: no exposed microservice RPC ports or external broker credentials.
- All inter-module communication is in-memory within the trusted kernel boundary.
- Tenant isolation is strictly enforced at the repository SQL query layer.

---

## 7. Operational Implications
- Maintenance overhead is minimal: single database file (`insureiq.db`), no Docker daemon required for development.
- Migration to production PostgreSQL is streamlined due to standard SQLAlchemy declarative models.

---

## 8. Reversibility
High. Because domain services are decoupled into cohesive packages (`packages/*`) with typed interfaces, individual modules can be extracted into standalone services if horizontal scale demands it in the future.

---

## 9. Verification Criteria
- `uv run pytest -v` passes 100% locally with no internet connection.
- Total cloud API expenditure is confirmed at $0.0000.
- Application boots and serves API requests in under 2 seconds.
