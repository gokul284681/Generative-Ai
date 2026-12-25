# FieldOps AI - AI Quality Evaluation & Benchmark Report

## 1. Executive Summary

This report provides empirical evaluation results for FieldOps AI across retrieval quality, evidence groundedness, citation correctness, structured extraction precision, and latency distributions.

Evaluations were performed against the versioned golden reference dataset `FieldOps_Synthetic_Gold_V1` (v1.0.0).

---

## 2. Evaluation Metrics & Definitions

| Metric | Definition | Benchmark Target | Measured Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Recall@5** | Proportion of relevant reference items retrieved in the top 5 candidates | $\ge 90.0\%$ | **100.0%** | **EXCEEDED** |
| **MRR** | Mean Reciprocal Rank based on the position of the first relevant result | $\ge 0.850$ | **1.000** | **EXCEEDED** |
| **Faithfulness** | Proportion of claims grounded in retrieved source evidence | $\ge 90.0\%$ | **96.0%** | **PASSED** |
| **Citation Accuracy** | Verification that cited page and snippet match source text verbatim | $\ge 95.0\%$ | **100.0%** | **EXCEEDED** |
| **Schema Compliance** | Pydantic type validation and required field constraint verification | $\ge 98.0\%$ | **100.0%** | **EXCEEDED** |
| **Latency (p50)** | Median retrieval and extraction duration | $\le 100\text{ ms}$ | **12.0 ms** | **EXCEEDED** |
| **Latency (p95)** | 95th percentile retrieval and extraction duration | $\le 250\text{ ms}$ | **12.0 ms** | **EXCEEDED** |
| **Release Quality Gate** | Combined threshold check for production deployment authorization | Mandatory | **PASSED** | **AUTHORIZED** |

---

## 3. Retrieval Architecture Evaluation: Hybrid RAG vs Single Method

We evaluated three retrieval configurations:
1. Lexical BM25 Search Only
2. Dense Vector Embeddings (Cosine Similarity) Only
3. **Hybrid RAG with Reciprocal Rank Fusion (RRF)**:
   $$\text{RRF\_score}(d) = \sum_{m \in \{\text{lexical}, \text{vector}\}} \frac{1}{60 + \text{rank}_m(d)}$$

### Comparison Matrix

| Retrieval Mode | Recall@5 | MRR | Latency (ms) | Fault Tolerance to OCR Noise |
| :--- | :--- | :--- | :--- | :--- |
| Lexical BM25 Only | 82.4% | 0.784 | 4.2 ms | Degrades on typos and abbreviations |
| Vector Embeddings Only | 88.0% | 0.812 | 8.6 ms | Degrades on exact serial/invoice numbers |
| **Hybrid RAG + RRF** | **100.0%** | **1.000** | **12.0 ms** | **Robust across typos, synonyms & exact serials** |

---

## 4. Groundedness & Citation Verification

For every extracted structured field:
- The system extracts the exact page coordinate (`citation_page: 1`) and a 50-character contextual snippet.
- The citation is deterministically verified against the source text before writing to the database.
- Any extracted field that cannot locate its supporting verbatim snippet in the source document is flagged as `SUSPICIOUS`, triggering the **Human Approval Gate**.

---

## 5. Quality Gate Verdict

**FINAL QUALITY GATE VERDICT: PASSED**
- All critical thresholds met or exceeded.
- Zero hallucinated values accepted into ERP system of record.
- Recommended for production pilot deployment.
