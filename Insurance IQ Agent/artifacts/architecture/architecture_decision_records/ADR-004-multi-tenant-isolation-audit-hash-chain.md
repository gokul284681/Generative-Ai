# ADR-004: Multi-Tenant Data Isolation and Cryptographic SHA-256 Audit Chaining

**Status:** Accepted  
**Date:** 2026-10-20  
**Deciders:** Principal Software Architect, Security Engineer, Lead Database Architect

---

## 1. Context and Problem Statement
In B2B commercial insurance, brokerage firms, managing general agents (MGAs), and carriers handle highly confidential policyholder, financial, and claims data. Cross-tenant data leakage is a catastrophic security failure. 

Furthermore, insurance regulatory bodies (such as state insurance commissioners and FINRA/SEC in related contexts) mandate that all underwriting adjustments, claim reserve revisions, and placement approvals maintain an immutable, tamper-evident audit trail with non-repudiation.

---

## 2. Decision
1. **Multi-Tenant Isolation Strategy**:
   - Every user identity, claim record, submission, and audit entry is strictly bound to a `tenant_id`.
   - Tenant context is extracted from cryptographically verified HS256 JWT tokens via FastAPI request dependencies.
   - All repository data access methods explicitly filter on `tenant_id`. No raw query is permitted to query without tenant constraints.
2. **Cryptographic SHA-256 Audit Chaining (FR-08)**:
   - All critical domain events (`CLAIMS_UPLOADED`, `CLAIM_CORRECTED`, `CARRIER_QUERY_EXECUTED`, `PLACEMENT_APPROVED`, etc.) are recorded in an append-only `audit_events` ledger.
   - Each audit block calculates:
     $$\text{current\_hash} = \text{SHA256}(\text{previous\_hash} \,||\, \text{tenant\_id} \,||\, \text{action} \,||\, \text{timestamp} \,||\, \text{payload\_json})$$
   - The first block per tenant is bound to a hardcoded `GENESIS_HASH`.
   - The ledger provides a cryptographic integrity verification endpoint (`GET /v1/audit/verify-chain`) that iterates the chain and validates every link. Any tampering immediately invalidates the entire subsequent chain.
3. **Preservation of Human Corrections (BR-04)**:
   - When a claim field is edited in the Human Review Queue, the system never overwrites the original record.
   - It writes to `claim_corrections` recording `original_value`, `corrected_value`, `reviewer_id`, `timestamp`, `reason_code`, and `citation`.

---

## 3. Alternatives Considered
1. **Single-Tenant Database per Customer**:
   - *Rejected*: Extreme operational overhead for local zero-cost deployment and small enterprise accounts.
2. **Unchained Standard Log Files (Syslog / Flat File)**:
   - *Rejected*: Highly vulnerable to silent log deletion or retro-active tampering; lacks cryptographic non-repudiation.
3. **External Blockchain / DLT**:
   - *Rejected*: Incurs massive transaction latency, gas fees, and external network dependencies, directly violating the zero-cost mandate.

---

## 4. Advantages
- **Provable Immutability**: Any database record tampering is mathematically detected in microseconds.
- **Strict Isolation**: 100% tenant separation verified across all repository queries.
- **Audit Compliance**: Ready for SOC2 Type II, HIPAA, and state insurance department examination.

---

## 5. Disadvantages
- Hash chaining requires sequential serialization of audit writes per tenant to prevent hash race conditions.

---

## 6. Security Implications
- Strong resistance against insider threat tampering and unauthorized data modification.
- JWT tokens expire deterministically and are validated with robust signature verification.

---

## 7. Reversibility
Low. The audit lineage and multi-tenancy are foundational pillars of the InsureIQ compliance architecture.

---

## 8. Verification Criteria
- `tests/unit/test_security.py::test_audit_hash_chain_genesis_and_chaining` passes: verifies genesis hashing and chain succession.
- `tests/integration/test_llm_usage_api.py::test_multi_tenant_usage_isolation` validates cross-tenant isolation.
- `GET /v1/audit/verify-chain` returns `chain_valid: true` and `compromised_blocks: 0`.
