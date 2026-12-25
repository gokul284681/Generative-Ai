# InsureIQ — Token Metrics & LLM Observability Test Results

**Date of Verification:** October 20, 2026  
**Execution Environment:** Windows, Python 3.12.10, Node.js, SQLite (WAL mode)  
**Total Tests Executed:** 48  
**Total Tests Passed:** 48 (100.0%)  
**Tests Failed:** 0  
**Linter Status (Ruff):** Clean (0 errors)  
**TypeScript Build Status (Vite):** Clean (0 errors)  
**Live UI Browser Verification:** Verified & Recorded  

---

## 1. Test Suite Summary

```text
============================= test session starts =============================
platform win32 -- Python 3.12.10, pytest-9.1.1, pluggy-1.7.0
rootdir: C:\Users\Admin\Desktop\Insurance IQ Agent
configfile: pyproject.toml
testpaths: tests
plugins: anyio-4.15.1, asyncio-1.4.0, cov-7.1.0
collected 48 items

tests/integration/test_api_auth.py ................                       [ 16%]
tests/integration/test_api_endpoints.py ..........                        [ 33%]
tests/integration/test_llm_usage_api.py .........                         [ 52%]
tests/unit/test_config.py .....                                           [ 62%]
tests/unit/test_loss_run_analyzer.py ......                               [ 75%]
tests/unit/test_security.py .....                                         [ 85%]
tests/unit/test_synthetic_data.py .                                       [ 87%]
tests/unit/test_token_accounting.py ......                                [100%]

======================= 48 passed, 1 warning in 18.63s ========================
```

---

## 2. Token Accounting Unit Test Details (`tests/unit/test_token_accounting.py`)

| Test Function | Target Validation | Result |
|---|---|---|
| `test_llm_response_token_harmonization` | Prompt and completion tokens harmonize with `tokens_in`/`tokens_out` without double-counting | **PASSED** |
| `test_deterministic_provider_token_metrics` | `DeterministicDemoProvider` outputs `locally_counted`, `deterministic_rule_count`, and $0.00 cost | **PASSED** |
| `test_fake_provider_token_metrics` | `FakeLLMProvider` generates deterministic counts with proper provenance | **PASSED** |
| `test_repository_usage_recording_and_summary` | `LLMUsageRepository` stores records, retries, and computes summary aggregates with decimal precision | **PASSED** |
| `test_workflow_aggregation_without_double_counting` | `record_workflow` tracks multi-step workflows without double-counting underlying call counts | **PASSED** |
| `test_gateway_centralized_generation_tracking` | `LLMGateway.generate` centrally persists telemetry to DB on execution | **PASSED** |

---

## 3. Token Metrics API Integration Test Details (`tests/integration/test_llm_usage_api.py`)

| Test Function | Target Validation | Result |
|---|---|---|
| `test_usage_summary_unauthorized` | Verifies `401 Unauthorized` when JWT is omitted | **PASSED** |
| `test_seed_baseline_and_retrieve_summary` | Verifies seeding baseline records and retrieving aggregate summary KPIs | **PASSED** |
| `test_get_usage_requests_pagination_and_filters` | Verifies granular request telemetry log retrieval, pagination, and fields | **PASSED** |
| `test_get_agent_and_model_usage` | Verifies agent-level and model-level grouping queries | **PASSED** |
| `test_get_pricing_rate_cards` | Verifies configured model rate cards and calculation methods | **PASSED** |
| `test_multi_tenant_usage_isolation` | Verifies strict tenant boundary: tenant-2 user cannot see tenant-1 records | **PASSED** |
| `test_carrier_rag_returns_token_metrics` | Verifies Carrier RAG returns measured query, context, and output tokens | **PASSED** |
| `test_carrier_rag_abstention_returns_token_metrics` | Verifies RAG out-of-scope abstention records early-exit token accounting | **PASSED** |
| `test_evaluation_metrics_includes_token_efficiency` | Verifies Evaluation Lab suite returns `TokenEfficiencySummary` | **PASSED** |

---

## 4. Static Code Quality & Linter Verification

### 4.1 Ruff Python Linter
```powershell
uv run ruff check .
All checks passed!
```
- **Files Inspected:** 28 Python source and test files.
- **Errors Detected:** 0.

### 4.2 TypeScript & Vite Production Build
```powershell
npm.cmd run build

> insureiq-ui@0.1.0 build
> tsc && vite build

vite v5.4.21 building for production...
transforming...
✓ 1586 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   1.04 kB │ gzip:  0.58 kB
dist/assets/index-DRAg4jSn.css    9.86 kB │ gzip:  3.18 kB
dist/assets/index-BWvOZyfQ.js   324.77 kB │ gzip: 81.12 kB
✓ built in 3.60s
```
- **TypeScript Errors:** 0.
- **Bundle Production Assets:** Verified generated in `apps/ui/dist/`.

---

## 5. Live UI Browser Verification Summary

The browser subagent executed automated end-to-end user journeys against `http://127.0.0.1:5173`:
1. **Navigation:** Navigated via Sidebar to the new **LLM Observability** view under *Assurance & Governance*.
2. **KPI Cards:** Verified live cards displaying Total Tokens, Model Calls, Avg Tokens/Call, Throughput (TPS), Fallback Rate, and Estimated Cost ($0.00).
3. **Lineage Banner:** Verified provenance notice and status breakdown badges (`locally_counted`, `provider_reported`).
4. **Rate Cards Modal:** Verified interactive rate cards matrix modal displaying active model rates and sources.
5. **Request Inspector:** Opened detailed modal on telemetry records, verifying display of Request ID, In/Out tokens, Latency, TTFT, and counting method.
6. **Evaluation Lab:** Verified the **Benchmark Token Efficiency & Model Latency Lineage** card in the Evaluation Lab view.
7. **Session Recording:** Stored at `artifacts/stakeholder_demo/token_observability_demo_1792491163916.webp`.
