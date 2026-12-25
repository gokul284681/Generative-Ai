# InsureIQ — Token Usage API Validation & Endpoint Specification

**API Version:** v1.0.0  
**Base Route:** `/v1/llm/usage`  
**Security Model:** OAuth2 Bearer JWT Token with Multi-Tenant Scoping  
**Test Suite:** `tests/integration/test_llm_usage_api.py` (9/9 Passed)  
**Status:** VALIDATED & DEPLOYED  

---

## 1. Endpoint Inventory & Verification Status

| Method | Endpoint | Description | Auth Required | Tenant Scoped | Validation Result |
|---|---|---|---|---|---|
| `GET` | `/v1/llm/usage/summary` | Aggregate token counts, throughput, latency, reliability | Yes (`get_current_user`) | Yes (`current_user.tenant_id`) | **200 OK — Verified** |
| `GET` | `/v1/llm/usage/requests` | Paginated granular call telemetry with filters | Yes (`get_current_user`) | Yes (`current_user.tenant_id`) | **200 OK — Verified** |
| `GET` | `/v1/llm/usage/agents` | Token consumption grouped by agent / task | Yes (`get_current_user`) | Yes (`current_user.tenant_id`) | **200 OK — Verified** |
| `GET` | `/v1/llm/usage/models` | Invocations and latency grouped by provider and model | Yes (`get_current_user`) | Yes (`current_user.tenant_id`) | **200 OK — Verified** |
| `GET` | `/v1/llm/usage/pricing` | Active rate cards and cost calculation methods | Yes (`get_current_user`) | Global (`is_active=True`) | **200 OK — Verified** |
| `POST`| `/v1/llm/usage/seed-baseline` | Seed authentic baseline records for initial demo | Yes (`get_current_user`) | Yes (`current_user.tenant_id`) | **200 OK — Verified** |

---

## 2. API Contract & Payload Schema Validations

### 2.1 Summary Endpoint: `GET /v1/llm/usage/summary`

#### Request Parameters
- `time_range_hours` (optional, integer: 1 to 720): Query window filter.
- `agent_name` (optional, string): Filter by calling agent.

#### Sample Response Body (`200 OK`)
```json
{
  "tenant_id": "tenant-1",
  "total_prompt_tokens": 1365,
  "total_completion_tokens": 1292,
  "total_tokens": 2657,
  "total_cached_tokens": 0,
  "total_reasoning_tokens": 0,
  "total_calls": 17,
  "total_workflows": 0,
  "average_tokens_per_call": 156.3,
  "total_estimated_cost_usd": 0.0,
  "fallback_count": 3,
  "fallback_rate": 17.6,
  "error_count": 7,
  "error_rate": 41.2,
  "average_latency_ms": 466.1,
  "output_throughput_tps": 162.84,
  "measurement_status_breakdown": {
    "locally_counted": 17
  },
  "pricing_notice": "Zero monetary cost ($0.00). In-process local inference active."
}
```

---

### 2.2 Requests Telemetry: `GET /v1/llm/usage/requests`

#### Query Parameters
- `limit` (default: 50, range: 1 to 200)
- `offset` (default: 0)
- `agent_name` (optional string filter)
- `provider_name` (optional string filter)
- `model_name` (optional string filter)
- `outcome` (optional filter: `SUCCESS`, `ABSTAINED`, `FAILED`)

#### Sample Response Record
```json
{
  "id": "usg-a72061f09c6f",
  "request_id": "req-rag-501ba266",
  "trace_id": null,
  "tenant_id": "tenant-1",
  "submission_id": null,
  "document_id": null,
  "agent_name": "CarrierAppetiteAgent",
  "task_type": "carrier_rag_query",
  "provider_name": "deterministic_demo",
  "model_name": "insureiq-hybrid-rag-v1",
  "provider_request_id": null,
  "prompt_tokens": 17,
  "completion_tokens": 36,
  "total_tokens": 53,
  "cached_input_tokens": 0,
  "reasoning_tokens": 0,
  "token_counting_method": "character_heuristic",
  "measurement_status": "locally_counted",
  "request_latency_ms": 1,
  "ttft_ms": 1,
  "retry_attempt": 0,
  "fallback_status": "none",
  "request_outcome": "ABSTAINED",
  "estimated_cost_usd": 0.0,
  "cost_calculation_method": "free_local_inference",
  "created_at": "2026-10-20T10:03:48.182092+00:00"
}
```

---

### 2.3 Pricing Matrix: `GET /v1/llm/usage/pricing`

#### Sample Response Body
```json
[
  {
    "id": "price-ollama-llama32",
    "provider_name": "ollama",
    "model_name": "llama3.2:1b",
    "input_price_per_1k": 0.0,
    "output_price_per_1k": 0.0,
    "currency": "USD",
    "pricing_source": "Local Ollama Engine",
    "effective_version": "2026-10-20",
    "calculation_method": "free_local_inference",
    "is_active": true
  },
  {
    "id": "price-demo-deterministic",
    "provider_name": "deterministic_demo",
    "model_name": "insureiq-deterministic-demo-v1",
    "input_price_per_1k": 0.0,
    "output_price_per_1k": 0.0,
    "currency": "USD",
    "pricing_source": "In-Process Grounded Engine",
    "effective_version": "2026-10-20",
    "calculation_method": "free_local_inference",
    "is_active": true
  },
  {
    "id": "price-ref-gpt4o-mini",
    "provider_name": "openai",
    "model_name": "gpt-4o-mini",
    "input_price_per_1k": 0.00015,
    "output_price_per_1k": 0.0006,
    "currency": "USD",
    "pricing_source": "Cloud Reference Baseline (Not Required)",
    "effective_version": "2026-10-20",
    "calculation_method": "provider_rate_card",
    "is_active": true
  }
]
```

---

## 3. Security & Multi-Tenant Verification

The integration test suite verified the following critical security properties:

1. **Unauthenticated Access Blocked:**
   `GET /v1/llm/usage/summary` without an `Authorization: Bearer <token>` header returns `HTTP 401 Unauthorized` (`test_usage_summary_unauthorized`).
2. **Cross-Tenant Isolation Guaranteed:**
   Records generated under `tenant-1` (Priya Sharma) are completely invisible to queries made with a JWT for `tenant-2` (Priya Tenant 2). Queries filter by `tenant_id` at the database level (`test_multi_tenant_usage_isolation`).
3. **No Prompt or Data Leakage:**
   The usage telemetry schema contains zero sensitive client exposures, loss amounts, claimant names, or raw prompts. Only normalized token counts and operational metadata are returned.
4. **Graceful Degradation:**
   If the token usage database write encounters any transient SQLite or connection conflict, the parent generation request is preserved and continues without error.
