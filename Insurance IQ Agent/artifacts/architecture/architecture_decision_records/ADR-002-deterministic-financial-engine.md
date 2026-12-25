# ADR-002: Deterministic Financial Arithmetic and Grounded Fact Verification

**Status:** Accepted  
**Date:** 2026-10-20  
**Deciders:** Principal Software Architect, Insurance Domain Specialist, Lead Backend Engineer

---

## 1. Context and Problem Statement
LLMs are probabilistic token generators susceptible to numerical hallucinations, floating-point rounding errors, and inconsistency. In commercial insurance underwriting and claims administration, financial metrics (paid claims, reserves, total incurred, loss ratios, frequency, severity) must be exact to the cent. Even minor arithmetic discrepancies ($100.00 discrepancy in a $1,500.00 claim) can result in severe coverage mispricing or statutory compliance penalties.

---

## 2. Decision
1. **BR-01 Enforcement**: All financial calculations are implemented exclusively in deterministic Python code utilizing the `decimal.Decimal` module with explicit rounding rules (`ROUND_HALF_UP`).
2. **BR-06 Accounting Rule**: The accounting equality `paid + reserved == total_incurred` is strictly evaluated. If a discrepancy occurs (e.g. Due to salvage, subrogation, or reporting error), the system generates an explicit non-blocking validation flag. Under no circumstance does the system silently adjust numbers.
3. **Fact Registry & Verification Gate**:
   - Deterministic metrics are compiled into a strongly-typed `FactRegistry` containing `computed_fact_id`, `metric_name`, `numeric_value`, and contributing `claim_ids`.
   - Any LLM-generated narrative or renewal summary is passed through `GroundedSummaryVerifier`. The verifier regex-extracts all monetary figures from the narrative and cross-checks them against the `FactRegistry`. Any discrepancy causes narrative rejection or a blocking human review flag.
4. **Prohibition**: LLMs are strictly prohibited from generating, modifying, or determining authoritative financial totals.

---

## 3. Alternatives Considered
1. **LLM Function Calling / Code Interpreter**:
   - *Rejected*: Non-deterministic code generation; introduces latency and runtime code execution safety risks.
2. **Standard IEEE 754 Binary Floating-Point (`float`)**:
   - *Rejected*: Inherent representation errors in base-2 binary floating point (e.g., `0.1 + 0.2 != 0.3`) unacceptable in financial ledgers.
3. **Silent Automated Rebalancing**:
   - *Rejected*: Masking source document errors obscures fraudulent or corrupt loss runs.

---

## 4. Advantages
- **Mathematical Exactness**: 100% precision on all monetary metrics to 2 decimal places.
- **Traceability**: Every computed total maintains lineage to source claim IDs and page citations.
- **Audit Compliance**: Clean separation between deterministic facts and probabilistic explanations.

---

## 5. Disadvantages
- Narrative generation requires an extra verification step (`GroundedSummaryVerifier`), slightly increasing summary compilation time (~5ms).

---

## 6. Security & Audit Implications
- Prevents prompt injection attacks from manipulating loss ratios or claim totals.
- All detected discrepancies are preserved in audit logs for regulatory review.

---

## 7. Reversibility
Low. Deterministic financial calculations are a non-negotiable core principle of the InsureIQ domain model.

---

## 8. Verification Criteria
- `tests/unit/test_loss_run_analyzer.py::test_worked_example_discrepancy` passes: detects $100.00 discrepancy without silent coercion.
- `test_deterministic_analytics_decimal_precision` validates decimal rounding across 10,000 synthetic transactions.
- Zero floating-point arithmetic used in `packages/analytics/engine.py`.
