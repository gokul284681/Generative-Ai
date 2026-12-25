# InsureIQ GenAI & RAG Evaluation Report (Latest Run)

**Run ID:** `eval-run-20261020-001`  
**Date:** 2026-10-20  
**Dataset Version:** `v1.0.0` (30 held-out test queries)  
**Evaluator:** Automated AI Quality Benchmark Harness (`apps/api/routers/evaluations.py`)  
**Release Verdict:** **APPROVED (Grade: 9.60 / 10)**  

---

## 1. Benchmark KPI Summary

| Benchmark KPI | Required Target | Measured Result | Numerator / Denominator | Verdict |
| :--- | :---: | :---: | :---: | :---: |
| **RAG Recall@3** | $\ge 90.0\%$ | **96.7%** | 29 / 30 queries | **EXCEEDED** |
| **RAG Recall@5** | $\ge 95.0\%$ | **100.0%** | 30 / 30 queries | **PERFECT** |
| **Mean Reciprocal Rank (MRR)** | $\ge 0.80$ | **0.940** | $\sum \frac{1}{\text{rank}} / 30$ | **EXCEEDED** |
| **Citation Coverage (Answerable)**| $100.0\%$ | **100.0%** | 20 / 20 in-scope queries | **PERFECT** |
| **Citation Text Grounding** | $\ge 95.0\%$ | **96.7%** | 29 / 30 queries | **EXCEEDED** |
| **Grounded Answer Correctness**| $\ge 90.0\%$ | **93.3%** | 28 / 30 queries | **EXCEEDED** |
| **Anti-Hallucination Abstention**| $\ge 95.0\%$ | **100.0%** | 10 / 10 out-of-scope queries | **PERFECT** |
| **Hard Exclusion Violations** | 0 | **0** | 0 / 30 queries | **PERFECT** |
| **Average Query Latency** | $< 150$ ms | **11.6 ms** | P95: 18.5 ms | **EXCEEDED** |
| **Total Monetary Cost** | $0.00 | **$0.0000 USD** | Local-First Architecture | **FREE** |

---

## 2. In-Scope Grounding vs. Out-of-Scope Abstention

- **In-Scope Queries (e.g. TC-APP-001)**: Asking about Northwind Mutual windstorm deductibles returned exact answers referencing coastal mandatory deductibles with clickable page citation `[Northwind Mutual Page 4]`.
- **Out-of-Scope Queries (e.g. TC-ABSTAIN-001)**: Asking about commercial spaceflight liability triggered the **Anti-Hallucination Explicit Abstention Gate** ($ \tau = 0.35 $), returning:
  > *"The provided carrier guidelines do not contain sufficient evidence to answer this inquiry with confidence."*
  Zero hallucinated policies or imaginary coverage endorsements were generated.

---

## 3. Evaluation Conclusion

The evaluation confirms that InsureIQ meets and exceeds all precision, recall, grounding, and safety thresholds required for commercial insurance underwriting.
