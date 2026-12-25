# FIELDOPS AI — REST API SPECIFICATION (V1)

Base URL: `/api/v1`  
Interactive Swagger Docs: `http://localhost:8000/docs`  
OpenAPI Specification: `http://localhost:8000/openapi.json`

## Endpoints Overview

### 1. Customer Problem Discovery
- `POST /api/v1/problems`: Create business problem statement, auto-generate clarification questions & baseline metrics.
- `GET /api/v1/problems`: List all captured customer problems.
- `GET /api/v1/problems/{id}`: Retrieve problem details, baseline metrics, and clarification questions.
- `POST /api/v1/problems/{id}/clarify`: Record targeted clarification answer.

### 2. Business Workflow Studio
- `GET /api/v1/problems/{id}/workflows`: Get AS-IS and TO-BE workflows, steps, and bottlenecks.
- `POST /api/v1/problems/{id}/workflows/generate`: Refresh workflow comparison and Mermaid diagrams.

### 3. Solution Architecture
- `GET /api/v1/problems/{id}/architecture`: Retrieve architecture options, SLA latency, and cost estimates.
- `GET /api/v1/problems/{id}/architecture/adrs`: List Architectural Decision Records (ADRs).

### 4. Data Intelligence
- `POST /api/v1/documents/upload`: Upload, validate, parse, chunk, and embed documents (PDF, CSV, JSON, TXT, DOCX).
- `GET /api/v1/documents`: List indexed documents with checksums and status.
- `GET /api/v1/documents/{id}`: Get document details and chunk breakdown.

### 5. Hybrid Retrieval & Evidence Grounding
- `POST /api/v1/rag/query`: Execute hybrid RAG search (BM25 + vector RRF), synthesize grounded response, and provide citations.

### 6. Agentic Workflow Engine
- `POST /api/v1/agent/run`: Trigger autonomous agent execution on target document/problem.
- `GET /api/v1/agent/runs`: List agent runs.
- `GET /api/v1/agent/runs/{id}`: Retrieve step-by-step state transitions and tool outputs.

### 7. Human Approval Gates
- `GET /api/v1/reviews/pending`: List review tasks awaiting human approval.
- `POST /api/v1/reviews/{task_id}/decision`: Record decision (`APPROVED`, `REJECTED`, `CHANGES_REQUESTED`), resume workflow, and dispatch to ERP.

### 8. System Integration & Mock ERP
- `GET /api/v1/mock-erp/records`: List synchronized records committed to ERP.
- `POST /api/v1/mock-erp/records`: Post validated transaction.
- `POST /api/v1/mock-erp/simulate-failure`: Configure downstream simulation (`TIMEOUT`, `500_INTERNAL`, `SCHEMA_MISMATCH`, `NONE`).
- `GET /api/v1/mock-erp/spec`: OpenAPI 3.0 contract definition.

### 9. Engineering Diagnostics & RCA
- `GET /api/v1/diagnostics/incidents`: Retrieve logged engineering incidents.
- `POST /api/v1/diagnostics/analyze`: Ingest error stack trace and generate Root Cause Analysis (RCA).
- `POST /api/v1/diagnostics/incidents/{id}/resolve`: Mark incident resolved.

### 10. AI Quality Evaluation
- `POST /api/v1/evaluations/run`: Run golden benchmark evaluation suite.
- `GET /api/v1/evaluations/history`: Retrieve evaluation scorecard history.

### 11. Token Metrics & Cost Observability
- `GET /api/v1/telemetry/summary`: Total tokens, costs, model breakdown, and stage breakdown.
- `GET /api/v1/telemetry/calls`: List individual model invocations.

### 12. Customer Acceptance & Documentation
- `GET /api/v1/exports/dossier/{problem_id}`: Export full Forward Deployed Engineering Dossier in Markdown.
- `GET /api/v1/exports/audit-trail`: List immutable compliance audit logs.
- `POST /api/v1/exports/sign-off`: Record executive sign-off and stakeholder rating.
