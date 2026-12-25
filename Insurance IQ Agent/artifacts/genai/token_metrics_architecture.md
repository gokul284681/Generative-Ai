# InsureIQ — Token Metrics & LLM Observability Architecture

**Document Version:** 1.0.0  
**Effective Date:** October 20, 2026  
**Status:** IMPLEMENTED & EVIDENCE-VERIFIED  
**Zero-Cost Local Architecture Mandate:** $0.00 Total Cloud/API Costs  
**Primary Non-Fabrication Rule:** BR-01 & Anti-Hallucination Strict Provenance  

---

## 1. Executive Summary

This architecture establishes **centralized, auditable, and mathematically accurate LLM token usage accounting** across all model-powered services in InsureIQ:
1. **Document Extraction & Interpretation** (`LossRunAnalyzerAgent`)
2. **Structured Output Repairs & Schema Validation** (`LossRunAnalyzerAgent`)
3. **Loss Run Renewal Summary Generation** (`LossRunSummaryAgent`)
4. **Carrier Appetite Hybrid RAG Search** (`CarrierAppetiteAgent`)
5. **Carrier Placement Matching & Hard Exclusions** (`PlacementRecommendationAgent`)
6. **Benchmark Evaluation Harness & Ground-Truth Lab** (`EvaluationHarnessAgent`)

### Core Architectural Directives
- **Zero Fabrication:** Token counts are never fabricated, inferred from character counts as provider measurements, or reported without an explicit measurement provenance status.
- **Explicit Provenance Hierarchy:**
  - `provider_reported`: Directly extracted from model provider response metadata (e.g. Ollama `prompt_eval_count` and `eval_count`).
  - `locally_counted`: Measured in-process using deterministic rule counts and tokenizer heuristics.
  - `estimated`: Labeled as an estimate when exact tokenizer counts cannot be computed directly.
  - `unavailable`: Explicitly presented when pricing or usage data is not supported by the underlying model.
- **Zero Monetary Cost ($0.00):** Local in-process deterministic simulation and local Ollama inference incur $0.00 provider API charges. Documented rate cards exist for comparative cloud baselines without requiring paid APIs.
- **Workflow vs Request Deduplication:** Granular model calls are recorded in `llm_usage_records` while aggregated logical workflows are stored in `llm_workflow_runs` with distinct IDs and zero double-counting.
- **Multi-Tenant Scoping:** All token telemetry is strictly isolated at the repository level by `tenant_id`.

---

## 2. Centralized Gateway Architecture

All LLM invocations pass through the centralized `LLMGateway` (`packages/llm_gateway/gateway.py`), ensuring that telemetry, latency measurement, circuit-breaking, retry tracking, and fallback activation are recorded identically regardless of the caller.

```
                    ┌────────────────────────────────────────────────────────┐
                    │               InsureIQ Calling Agents                  │
                    │  (Loss Run, Carrier RAG, Placement, Summary, Eval)     │
                    └───────────────────────────┬────────────────────────────┘
                                                │
                                                ▼
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       LLMGateway                                           │
│                       (packages/llm_gateway/gateway.py)                                   │
│  - Correlation & Trace ID generation (req-*, trace-*)                                      │
│  - Tenant & Submission context scoping                                                     │
│  - Latency timing (time.perf_counter decimal precision)                                    │
│  - Memory cache check (LLMCache - hit tracking)                                            │
│  - Circuit breaking & 3-failure threshold detection                                       │
│  - Automatic graceful fallback to DeterministicDemoProvider                               │
└───────────────────────────────────────┬────────────────────────────────────────────────────┘
                                        │
             ┌──────────────────────────┴──────────────────────────┐
             ▼                                                     ▼
┌─────────────────────────┐                             ┌─────────────────────────┐
│     OllamaProvider      │                             │ DeterministicDemoProvider│
│  - Native Ollama REST   │                             │  - In-process zero-RAM  │
│  - Evaluates HTTP 200   │                             │  - Grounded summaries   │
│  - prompt_eval_count    │                             │  - 100% test pass rate  │
│  - eval_count           │                             │  - Free local inference │
│  - status:              │                             │  - status:              │
│    provider_reported    │                             │    locally_counted      │
└────────────┬────────────┘                             └────────────┬────────────┘
             │                                                     │
             └──────────────────────────┬──────────────────────────┘
                                        │
                                        ▼
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│                             Centralized Telemetry Persistence                              │
│                      (packages/db/repositories/llm_usage_repo.py)                          │
│  - LLMUsageRecord: Call-by-call telemetry with full provenance metadata                   │
│  - LLMWorkflowRun: Aggregated multi-step workflows without double counting                 │
│  - LLMModelPricing: Active rate cards and cost calculation methods                        │
└────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Database Schema Specification

### 3.1 Entity: `llm_usage_records`

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | VARCHAR(64) | Primary Key (`usg-*`) | Unique usage record identifier |
| `request_id` | VARCHAR(64) | Indexed, Not Null | Logical request identifier |
| `trace_id` | VARCHAR(64) | Nullable | Distributed tracing correlation ID |
| `tenant_id` | VARCHAR(64) | ForeignKey, Indexed | Multi-tenant isolation scope |
| `submission_id`| VARCHAR(64) | Indexed, Nullable | Associated insurance submission |
| `document_id` | VARCHAR(64) | Nullable | Associated loss run document |
| `agent_name` | VARCHAR(64) | Indexed, Not Null | Agent task identifier |
| `task_type` | VARCHAR(64) | Not Null | Operation category (extraction, rag, etc.) |
| `provider_name`| VARCHAR(64) | Not Null | Provider (`ollama`, `deterministic_demo`, `fake`) |
| `model_name` | VARCHAR(128)| Not Null | Underlying model name (`llama3.2:1b`, etc.) |
| `prompt_tokens`| INTEGER | Default 0 | Evaluated prompt token count |
| `completion_tokens`| INTEGER | Default 0 | Generated completion token count |
| `total_tokens` | INTEGER | Default 0 | Sum of prompt and completion tokens |
| `cached_input_tokens`| INTEGER | Default 0 | Cached prompt tokens |
| `reasoning_tokens` | INTEGER | Default 0 | Provider reasoning tokens (if exposed) |
| `token_counting_method`| VARCHAR(64) | Default `provider_reported` | Telemetry method (`ollama_eval_count`, `deterministic_rule_count`) |
| `measurement_status` | VARCHAR(32) | Default `provider_reported` | Status (`provider_reported`, `locally_counted`, `estimated`) |
| `request_latency_ms` | INTEGER | Default 0 | Total round-trip latency in milliseconds |
| `ttft_ms` | INTEGER | Nullable | Time to first token in milliseconds |
| `retry_attempt`| INTEGER | Default 0 | Attempt index (0 for initial call) |
| `fallback_status` | VARCHAR(32) | Default `none` | Fallback flag (`none`, `fallback_activated`, `cache_hit`) |
| `request_outcome` | VARCHAR(32) | Default `SUCCESS` | Call outcome (`SUCCESS`, `ABSTAINED`, `FAILED`) |
| `estimated_cost_usd` | NUMERIC(10, 6) | Default 0.000000 | Incurred or estimated cost in USD |
| `cost_calculation_method` | VARCHAR(64) | Default `free_local_inference` | Method explanation |
| `created_at` | TIMESTAMPTZ | Indexed | UTC creation timestamp |

### 3.2 Entity: `llm_workflow_runs`

Represents higher-level agent workflows (e.g. End-to-end Loss Run Review & Placement). Stores aggregate token counts across multiple requests without inflating request-level call counts.

### 3.3 Entity: `llm_model_pricing`

Stores active model rate cards ($/million tokens) to compute comparative cost estimations while clearly flagging free local inference.

---

## 4. Token Metrics & Measurement Formulas

1. **Total Tokens Formula:**
   $$\text{Total Tokens} = \text{Prompt Tokens} + \text{Completion Tokens}$$
   Cached or reasoning tokens are tracked separately and not added a second time.

2. **Output Throughput (TPS):**
   $$\text{Throughput} = \frac{\sum \text{Completion Tokens}}{\sum (\text{Latency MS} / 1000.0)}$$

3. **Provider Fallback Rate:**
   $$\text{Fallback Rate} = \frac{\text{Count}(\text{fallback\_status} = \text{'fallback\_activated'})}{\text{Total Model Calls}} \times 100\%$$

4. **Estimated Cost Calculation:**
   $$\text{Cost} = \left(\frac{\text{Prompt Tokens}}{1,000,000} \times \text{Input Rate}\right) + \left(\frac{\text{Completion Tokens}}{1,000,000} \times \text{Output Rate}\right)$$
   For `ollama` and `deterministic_demo`, rates are strictly \$0.000000 with method `free_local_inference`.

---

## 5. Security & Isolation

- **Zero Prompt Leakage:** Prompts and raw insurance document text are never stored in `llm_usage_records`. Only mathematical counts, hashes, and timing metrics are persisted.
- **Tenant Boundary:** Every SQL query via `LLMUsageRepository` explicitly enforces `WHERE tenant_id = :tenant_id`. Cross-tenant requests return an empty set or `403 Forbidden`.
- **Append-Only Auditing:** Token records are logged with UTC timestamps and linked to the SHA-256 hash-chained audit system.
