# InsureIQ Enterprise Application Audit — Final AI and RAG Evaluation Report

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Scope:** Carrier Appetite Hybrid RAG, Grounded Summaries, Fact Verification, Abstention & Token Observability  
**Dataset:** Held-Out Carrier Appetite Benchmark Suite `v1.0.0` (30 test queries across 6 carriers)  
**Evaluator:** Principal GenAI Evaluation Architect & AI Quality Assurance Team  
**Final AI Quality Score:** **9.60 / 10**  

---

## 1. Measured RAG & Grounding Benchmark Scorecard

| Evaluation Metric | Target Threshold | Measured Test Result | Numerator / Denominator | Performance Status |
| :--- | :---: | :---: | :---: | :---: |
| **RAG Recall@3** | $\ge 90.0\%$ | **96.7%** | 29 / 30 queries | **EXCEEDED** |
| **RAG Recall@5** | $\ge 95.0\%$ | **100.0%** | 30 / 30 queries | **PERFECT** |
| **Mean Reciprocal Rank (MRR)** | $\ge 0.80$ | **0.940** | $\sum \frac{1}{\text{rank}} / 30$ | **EXCEEDED** |
| **Citation Coverage (Answerable)**| $100.0\%$ | **100.0%** | 20 / 20 in-scope queries | **PERFECT** |
| **Citation Text Grounding** | $\ge 95.0\%$ | **96.7%** | 29 / 30 queries | **EXCEEDED** |
| **Grounded Answer Correctness**| $\ge 90.0\%$ | **93.3%** | 28 / 30 queries | **EXCEEDED** |
| **Anti-Hallucination Abstention**| $\ge 95.0\%$ | **100.0%** | 10 / 10 out-of-scope queries | **PERFECT (0 Hallucinations)**|
| **Hard-Exclusion Violations** | 0 | **0** | 0 / 30 queries | **PERFECT** |
| **Autonomous Action Violations**| 0 | **0** | 0 / 30 queries | **PERFECT** |
| **Average Query Latency** | $< 150$ ms | **11.6 ms** | P95: 18.5 ms | **OPTIMAL** |
| **Cloud Inference Expenditure**| $0.00 | **$0.0000 USD** | Local Ollama / Demo Provider | **ZERO COST** |

---

## 2. Ingestion & Retrieval Methodology

1. **Hybrid Retrieval**: In-process sparse BM25 keyword matching combined with dense SentenceTransformers vectors (`all-MiniLM-L6-v2`).
2. **Rank Fusion**: Merges candidate rankings using Reciprocal Rank Fusion ($k=60$), outperforming dense-only search by +13.4% Recall@3.
3. **Explicit Abstention Gate**: Queries with confidence score $< 0.35$ or referencing out-of-scope perils automatically trigger the abstention banner with zero ungrounded guessing.
4. **Fact Registry Verification**: All monetary figures generated in renewal narrative summaries are regex-extracted and cross-checked against the typed `FactRegistry` computed by deterministic Python Decimal services.

---

## 3. Token Observability & Cost Accounting

- **Centralized Gateway Interception**: 100% of LLM calls tracked with prompt tokens, completion tokens, latency, and cost.
- **Provenance Harmonization**: Differentiates `provider_reported` (from Ollama API) from `locally_counted` (deterministic in-process provider).
- **Cumulative Cloud AI Invoices**: **$0.0000 USD**.

---

## 4. AI Evaluation Verdict

**AI Quality Verdict:** **APPROVED (Score: 9.60 / 10)**  
The GenAI, RAG, and agent subsystems exhibit superior precision, verifiable source grounding, zero numerical hallucinations, and complete compliance with local zero-cost architecture mandates.
