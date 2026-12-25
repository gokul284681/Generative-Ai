# Test Execution Summary Report

**Execution Timestamp:** 2026-10-20 17:50:59 UTC  
**Environment:** Python 3.12.10 / Windows 11 / uv 0.13.1 / pytest 9.1.1  
**Execution Command:** `uv run pytest -v`  
**Execution Verdict:** **100% PASSED (48 / 48 Tests Passing)**  

---

## 1. Test Results by Module

```
tests/integration/test_api_auth.py::test_system_health                      PASSED [  2%]
tests/integration/test_api_auth.py::test_database_health                    PASSED [  4%]
tests/integration/test_api_auth.py::test_llm_gateway_health                 PASSED [  6%]
tests/integration/test_api_auth.py::test_login_successful                   PASSED [  8%]
tests/integration/test_api_auth.py::test_login_invalid_password             PASSED [ 10%]
tests/integration/test_api_auth.py::test_get_current_user_profile           PASSED [ 12%]
tests/integration/test_api_auth.py::test_get_profile_unauthorized           PASSED [ 14%]
tests/integration/test_api_auth.py::test_demo_switch_user                   PASSED [ 16%]
tests/integration/test_api_endpoints.py::test_carrier_guides_list           PASSED [ 18%]
tests/integration/test_api_endpoints.py::test_carrier_rag_grounded_query   PASSED [ 20%]
tests/integration/test_api_endpoints.py::test_carrier_rag_explicit_abstention_example_b PASSED [ 22%]
tests/integration/test_api_endpoints.py::test_placement_submissions_list   PASSED [ 25%]
tests/integration/test_api_endpoints.py::test_placement_hard_exclusion_enforcement PASSED [ 27%]
tests/integration/test_api_endpoints.py::test_placement_human_approval_gate PASSED [ 29%]
tests/integration/test_api_endpoints.py::test_evaluation_metrics            PASSED [ 31%]
tests/integration/test_api_endpoints.py::test_llm_gateway_health_endpoint   PASSED [ 33%]
tests/integration/test_llm_usage_api.py::test_usage_summary_unauthorized    PASSED [ 35%]
tests/integration/test_llm_usage_api.py::test_seed_baseline_and_retrieve_summary PASSED [ 37%]
tests/integration/test_llm_usage_api.py::test_get_usage_requests_pagination_and_filters PASSED [ 39%]
tests/integration/test_llm_usage_api.py::test_get_agent_and_model_usage     PASSED [ 41%]
tests/integration/test_llm_usage_api.py::test_get_pricing_rate_cards        PASSED [ 43%]
tests/integration/test_llm_usage_api.py::test_multi_tenant_usage_isolation   PASSED [ 45%]
tests/integration/test_llm_usage_api.py::test_carrier_rag_returns_token_metrics PASSED [ 47%]
tests/integration/test_llm_usage_api.py::test_carrier_rag_abstention_returns_token_metrics PASSED [ 50%]
tests/integration/test_llm_usage_api.py::test_evaluation_metrics_includes_token_efficiency PASSED [ 52%]
tests/unit/test_config.py::test_settings_defaults                           PASSED [ 54%]
tests/unit/test_config.py::test_storage_directories_exist                   PASSED [ 56%]
tests/unit/test_config.py::test_llm_zero_cost_and_ollama_defaults           PASSED [ 58%]
tests/unit/test_config.py::test_ollama_provider_offline_handling            PASSED [ 60%]
tests/unit/test_config.py::test_gateway_graceful_fallback_to_demo           PASSED [ 62%]
tests/unit/test_loss_run_analyzer.py::test_worked_example_discrepancy       PASSED [ 64%]
tests/unit/test_loss_run_analyzer.py::test_validation_duplicate_claims      PASSED [ 66%]
tests/unit/test_loss_run_analyzer.py::test_deterministic_analytics_decimal_precision PASSED [ 68%]
tests/unit/test_loss_run_analyzer.py::test_renewal_summary_grounded_verifier PASSED [ 70%]
tests/unit/test_loss_run_analyzer.py::test_exporter_csv_xlsx_pdf            PASSED [ 72%]
tests/unit/test_loss_run_analyzer.py::test_full_loss_run_e2e_pipeline       PASSED [ 75%]
tests/unit/test_security.py::test_password_hashing                          PASSED [ 77%]
tests/unit/test_security.py::test_jwt_token_lifecycle                       PASSED [ 79%]
tests/unit/test_security.py::test_jwt_expired_token                         PASSED [ 81%]
tests/unit/test_security.py::test_jwt_invalid_token                         PASSED [ 83%]
tests/unit/test_security.py::test_audit_hash_chain_genesis_and_chaining     PASSED [ 85%]
tests/unit/test_synthetic_data.py::test_synthetic_data_full_generation      PASSED [ 87%]
tests/unit/test_token_accounting.py::test_llm_response_token_harmonization   PASSED [ 89%]
tests/unit/test_token_accounting.py::test_deterministic_provider_token_metrics PASSED [ 91%]
tests/unit/test_token_accounting.py::test_fake_provider_token_metrics       PASSED [ 93%]
tests/unit/test_token_accounting.py::test_repository_usage_recording_and_summary PASSED [ 95%]
tests/unit/test_token_accounting.py::test_workflow_aggregation_without_double_counting PASSED [ 97%]
tests/unit/test_token_accounting.py::test_gateway_centralized_generation_tracking PASSED [100%]
```

---

## 2. Summary Statistics
- **Total Tests Executed:** 48
- **Passed:** 48
- **Failed:** 0
- **Duration:** 21.41 seconds
- **Pass Rate:** **100.0%**
