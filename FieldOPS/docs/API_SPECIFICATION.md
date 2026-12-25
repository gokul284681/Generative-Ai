# FieldOps AI - REST API Specifications & Contracts

## Base URL
`/api/v1`

---

## 1. Problem Discovery & Solution Architecture
### `GET /api/v1/discovery/problem`
Returns the customer problem discovery framing, users affected, annual operational costs, current turnaround hours, error rate, target SLA, constraints, and success criteria.

### `GET /api/v1/discovery/workflow-analysis`
Returns the comparative AS-IS manual workflow versus TO-BE agentic workflow mapping, bottleneck analysis, and failure point mitigations.

### `GET /api/v1/discovery/solution-architecture`
Returns the 3 evaluated architecture candidates, component specifications, trade-off matrix, and deployment topology.

---

## 2. Document Intelligence & Synthetic Data
### `GET /api/v1/documents`
Lists all registered documents with classification status, checksums, and confidence scores.

### `GET /api/v1/documents/{document_id}`
Returns granular document metadata, raw extracted text, semantic chunks, and extracted Pydantic schema fields with confidence and citation snippets.

### `POST /api/v1/documents/upload`
Uploads a file (`multipart/form-data`).
- Validates extension (`.pdf`, `.csv`, `.json`, `.txt`), enforces 25MB limit, computes SHA-256 hash.

### `POST /api/v1/documents/generate-synthetic?count=6`
Generates a suite of realistic synthetic documents using ReportLab (PDFs) and CSVs with clean, missing data, and adversarial prompt injection scenarios.

### `GET /api/v1/documents/{document_id}/rag-search?query=...&top_k=3`
Executes hybrid search (BM25 lexical + dense vector embeddings + Reciprocal Rank Fusion) and returns ranked chunks.

---

## 3. Agentic Workflow Engine
### `POST /api/v1/workflows/execute`
Request Body:
```json
{
  "document_id": "string",
  "auto_approve_high_confidence": true,
  "confidence_threshold": 0.85
}
```
Executes the state machine:
`VALIDATING → PARSING_NORMALIZATION → CLASSIFYING → RAG_INDEXING → STRUCTURED_EXTRACTION → CONFIDENCE_EVALUATION → HUMAN_APPROVAL_GATE → INTEGRATING_ERP → COMPLETED`.

### `GET /api/v1/workflows/executions`
Lists all workflow executions with duration, status, and token metrics.

### `GET /api/v1/workflows/executions/{execution_id}`
Returns complete execution state, stage-by-stage event logs, tool calls, and payload outputs.

---

## 4. Human Approval Gates
### `GET /api/v1/reviews/tasks`
Lists all escalated review tasks with trigger reasons (missing fields or low confidence).

### `POST /api/v1/reviews/tasks/{task_id}/decision`
Request Body:
```json
{
  "decision": "APPROVE | REJECT | OVERRIDE",
  "field_corrections": {
    "tax_amount": "1140.00"
  },
  "comments": "Verified tax certificate on file."
}
```
Records the human decision in the audit trail, updates schema fields, and resumes the workflow to ERP sync.

---

## 5. System Integration & Mock ERP
### `POST /api/v1/integrations/mock-erp/sync`
Request Body:
```json
{
  "execution_id": "string",
  "document_id": "string",
  "entity_type": "INVOICE",
  "external_reference": "INV-2026-9041",
  "idempotency_key": "idemp_inv_9041_v1",
  "payload": { ... }
}
```
- First call commits record (HTTP 201).
- Subsequent calls with identical idempotency key return `ALREADY_COMMITTED` (HTTP 200) without duplicating data.

### `GET /api/v1/integrations/mock-erp/records`
Lists committed ERP system-of-record entities.

### `GET /api/v1/integrations/events`
Lists all HTTP sync integration payloads, status codes, and latency metrics.

---

## 6. Token Observability & Cost Accounting
### `GET /api/v1/telemetry/summary`
Returns aggregate statistics: total calls, total input/output/cached/reasoning tokens, total USD cost, cost by stage, cost by model provider, and average latency.

### `GET /api/v1/telemetry/model-calls`
Granular log of every model invocation with input tokens, output tokens, cost, duration, and error category.

### `GET /api/v1/telemetry/audit-events`
Immutable security and compliance audit trail.

---

## 7. AI Quality Evaluation
### `POST /api/v1/evaluations/benchmark`
Runs evaluation suite on golden dataset:
- Returns: `recall_at_k`, `mrr`, `faithfulness`, `citation_accuracy`, `schema_validity`, `p50_latency_ms`, `p95_latency_ms`, `quality_gate_passed`.

---

## 8. Diagnostics & Customer Acceptance
### `GET /api/v1/diagnostics/health`
System health, database connectivity, and storage status.

### `GET /api/v1/diagnostics/incidents`
Logged operational incidents with stack traces and Root Cause Analyses.

### `GET /api/v1/acceptance/report`
Executive customer acceptance report with measured business outcomes and SLA improvement metrics.
