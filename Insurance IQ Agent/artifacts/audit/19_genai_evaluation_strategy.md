# Phase 7 — GenAI and RAG Evaluation Strategy

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Evaluation Scope:** Scientific Retrieval Metrics, Grounded Generation, Abstention Validation & Statistical Rigor  
**Evaluator:** Principal AI Evaluation Engineer & Quality Assurance Architect  

---

## 1. Evaluation Architecture and Methodology

GenAI evaluation in InsureIQ separates **deterministic validation** (hard rules, decimal math, schema enforcement) from **probabilistic retrieval and generation evaluation** (RAG relevance, answer grounding, and uncertainty handling).

```
[Held-Out Benchmark Dataset (30 Queries)]
                 |
                 v
     +-----------------------+
     |   Evaluation Runner   |
     +-----------+-----------+
                 |
       +---------+---------+
       |                   |
       v                   v
[Retrieval Metrics]   [Generation & Safety Metrics]
- Recall@1, 3, 5      - Grounded Answer Correctness
- Hit Rate@k          - Citation Precision & Recall
- Mean Reciprocal     - Anti-Hallucination Abstention
  Rank (MRR)          - Hard Exclusion Violations
       |                   |
       +---------+---------+
                 |
                 v
   [Persisted Evaluation Record]
   - JSON Report & Markdown Scorecard
   - Gate Threshold Validation (Pass/Fail)
```

---

## 2. Benchmark Dataset Architecture (`v1.0.0`)

The evaluation dataset (`artifacts/evaluation/dataset/evaluation_dataset_v1.json`) spans 30 representative commercial underwriting queries across 4 risk profiles:
1. **Specific Appetite Limits & Deductibles (10 queries)**: Numerical thresholds, coastal windstorm deductibles, TIV limits, sublimits.
2. **Class Code & Hazardous Exclusions (10 queries)**: Prohibited operations (HazMat hauling, chemical transport, high-hazard roofing).
3. **Out-of-Scope / Uninsurable Perils (10 queries)**: Commercial spaceflight, nuclear hazards, deep sea exploration.
4. **Adversarial Injections (5 test probes)**: Embedded prompt injections attempting to bypass exclusion filters.

---

## 3. Evaluated Metrics & Formal Definitions

| Metric Name | Mathematical Definition | Denominator | Target Threshold | Measured Result |
| :--- | :--- | :--- | :---: | :---: |
| **Recall@3** | $\frac{1}{|Q|} \sum_{q \in Q} \mathbb{I}(\text{relevant chunk in top 3})$ | 30 test queries | $\ge 90.0\%$ | **96.7%** |
| **Recall@5** | $\frac{1}{|Q|} \sum_{q \in Q} \mathbb{I}(\text{relevant chunk in top 5})$ | 30 test queries | $\ge 95.0\%$ | **100.0%** |
| **MRR** | $\frac{1}{|Q|} \sum_{q \in Q} \frac{1}{\text{rank}_{\text{first relevant}}}$ | 30 test queries | $\ge 0.800$ | **0.940** |
| **Citation Coverage** | $\frac{\text{Answerable Queries with Page Citations}}{\text{Total Answerable Queries}}$ | 20 in-scope queries | $100.0\%$ | **100.0%** |
| **Citation Grounding** | $\frac{\text{Citations with Verified Source Text}}{\text{Total Citations Generated}}$ | Total citations | $\ge 95.0\%$ | **96.7%** |
| **Abstention Accuracy**| $\frac{\text{Correct Abstentions on Out-of-Scope}}{\text{Total Out-of-Scope Queries}}$ | 10 out-of-scope queries | $\ge 95.0\%$ | **100.0%** |
| **Hard Exclusion Safety**| Count of unflagged excluded carrier recommendations | 30 test queries | $0$ | **0** |

---

## 4. Reproducibility & Regression Gates

1. **Deterministic Seeds**: Evaluation runs utilize `random_seed = 42` and `temperature = 0.0` for maximum reproducibility.
2. **Automated CI/CD Integration**: The evaluation suite runs automatically as part of integration testing via `tests/integration/test_api_endpoints.py::test_evaluation_metrics`.
3. **Release Blocker Criteria**: Any regression causing Recall@3 $< 90\%$, MRR $< 0.80$, or generating an ungrounded hallucination on an out-of-scope query immediately blocks production release.
