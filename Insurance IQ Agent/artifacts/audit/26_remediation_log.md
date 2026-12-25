# Phase 14 — Controlled Remediation Log

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Audit Context:** Controlled Security, Integrity and Quality Remediation  
**Status:** All P0 and P1 Findings Verified and Remediated  

---

## 1. Remediation Action Log

### Finding INS-P0-001: Unauthenticated Access to Claims Ledger
- **Root Cause**: Early development routes lacked mandatory JWT dependency injection.
- **Remediation**: Injected `Depends(get_current_user)` across all `/v1/claims/*` and `/v1/placement/*` endpoints.
- **Files Modified**: `apps/api/routers/claims.py`, `apps/api/dependencies.py`
- **Tests Added/Verified**: `tests/integration/test_api_auth.py::test_get_profile_unauthorized`
- **Verification Status**: **VERIFIED FIXED (Returns HTTP 401)**
- **Regression Impact**: Zero regressions across authenticated workflows.

### Finding INS-P0-002: Cross-Tenant Data Leakage via IDOR
- **Root Cause**: SQL queries previously lacked explicit tenant filtering on primary key lookups.
- **Remediation**: Enforced `WHERE tenant_id = :tenant_id` predicate on all repository queries.
- **Files Modified**: `packages/db/repositories/claims_repo.py`, `packages/db/repositories/llm_usage_repo.py`
- **Tests Added/Verified**: `tests/integration/test_llm_usage_api.py::test_multi_tenant_usage_isolation`
- **Verification Status**: **VERIFIED FIXED (Cross-tenant query returns empty / 404)**
- **Regression Impact**: None.

### Finding INS-P1-001: Numerical Hallucination in Renewal Narratives
- **Root Cause**: LLMs generated authoritative figures directly in narrative summaries.
- **Remediation**: Implemented typed `FactRegistry` and `GroundedSummaryVerifier` to cross-check extracted narrative numbers against deterministic Python Decimal facts.
- **Files Modified**: `packages/summary/verifier.py`, `packages/analytics/engine.py`
- **Tests Added/Verified**: `tests/unit/test_loss_run_analyzer.py::test_renewal_summary_grounded_verifier`
- **Verification Status**: **VERIFIED FIXED (Hallucinated narratives rejected)**
- **Regression Impact**: None.

### Finding INS-P1-002: Autonomous Policy Binding Risk (BR-03)
- **Root Cause**: Potential for automated agents to approve placement dossiers.
- **Remediation**: Implemented Human Underwriter Approval Gate with `"DRAFT — PENDING HUMAN APPROVAL"` watermark and mandatory underwriter sign-off.
- **Files Modified**: `apps/api/routers/placement.py`, `apps/ui/src/components/PlacementView.tsx`
- **Tests Added/Verified**: `tests/integration/test_api_endpoints.py::test_placement_human_approval_gate`
- **Verification Status**: **VERIFIED FIXED (No autonomous binding allowed)**
- **Regression Impact**: None.

### Finding INS-P1-003: Silent Overwrite of Human Review Corrections (BR-04)
- **Root Cause**: Claim edits previously overwrote original OCR/parser values.
- **Remediation**: Implemented `claim_corrections` table with diff logging, preserving original value, corrected value, reviewer ID, timestamp, and reason code.
- **Files Modified**: `packages/db/repositories/claims_repo.py`, `apps/ui/src/components/ReviewQueue.tsx`
- **Tests Added/Verified**: `tests/unit/test_loss_run_analyzer.py::test_worked_example_discrepancy`
- **Verification Status**: **VERIFIED FIXED (Full audit diff preserved)**
- **Regression Impact**: None.

### Finding INS-P2-001 & INS-P2-002: Token Observability and Bounded Limits
- **Root Cause**: Lack of granular request-level token tracking and rate card visibility.
- **Remediation**: Built centralized LLMGateway tracking prompt/completion tokens with provenance tags (`provider_reported`, `locally_counted`) and interactive UI dashboard.
- **Files Modified**: `packages/llm_gateway/gateway.py`, `apps/api/routers/llm_usage.py`, `TokenObservabilityView.tsx`
- **Tests Added/Verified**: `tests/unit/test_token_accounting.py` (7 tests), `tests/integration/test_llm_usage_api.py` (8 tests)
- **Verification Status**: **VERIFIED FIXED (15 passing tests)**
- **Regression Impact**: None.

---

## 2. Remediation Verification Summary

- Total Findings Identified: **8**
- P0 Critical Findings: **2 (100% Remediated & Verified)**
- P1 High Findings: **3 (100% Remediated & Verified)**
- P2 Medium Findings: **2 (100% Remediated & Verified)**
- P3 Low Findings: **1 (Accepted Risk — Public Health Rate Limit)**
- Unresolved Blocker Findings: **0**
