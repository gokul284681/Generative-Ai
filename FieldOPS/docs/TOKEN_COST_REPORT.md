# FieldOps AI - Token Usage & Cost Observability Report

## 1. Accounting Objective

FieldOps AI instruments every language-model and embedding-model call with exact input, output, cached, and reasoning token telemetry.
Financial costs are calculated using versioned pricing tables and attributed down to:
- Specific workflow executions
- Document types
- Individual processing stages (Classification, RAG, Extraction, Grounded Q&A)

---

## 2. Versioned Pricing Reference Table (USD per 1 Million Tokens)

| Model Identifier | Provider | Input / 1M | Output / 1M | Cached Input / 1M | Embedding / 1M |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `fieldops-agent-v1` | FieldOps Local Engine | $0.00 | $0.00 | $0.00 | $0.00 |
| `gpt-4o-mini` | OpenAI | $0.15 | $0.60 | $0.075 | $0.02 |
| `gpt-4o` | OpenAI | $2.50 | $10.00 | $1.25 | $0.02 |
| `claude-3-5-sonnet` | Anthropic | $3.00 | $15.00 | $0.30 | $0.10 |
| `gemini-1.5-pro` | Google | $1.25 | $5.00 | $0.3125 | $0.025 |
| `llama-3-70b` | Meta / Ollama | $0.65 | $0.85 | $0.20 | $0.05 |

Cost calculation formula:
$$\text{Cost} = \sum \frac{\text{tokens}}{1{,}000{,}000} \times \text{Rate}$$

---

## 3. Token & Cost Breakdown by Workflow Stage

Typical document processing lifecycle consumption:

| Workflow Stage | Avg Input Tokens | Avg Output Tokens | Avg Cached Tokens | Avg Reasoning Tokens | Avg Stage Cost (GPT-4o-mini) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Stage 1: Document Classification** | 250 | 45 | 15 | 10 | $0.000065 |
| **Stage 2: Hybrid RAG Query** | 320 | 75 | 80 | 15 | $0.000093 |
| **Stage 3: Structured Extraction** | 680 | 190 | 40 | 25 | $0.000216 |
| **Stage 4: Confidence & Gate Check** | 0 (Deterministic) | 0 | 0 | 0 | $0.000000 |
| **Stage 5: ERP Idempotency & Sync** | 0 (Deterministic) | 0 | 0 | 0 | $0.000000 |
| **Total per Ingested Document** | **1,250** | **310** | **135** | **50** | **$0.000374** |

---

## 4. Financial ROI & Operational Economics

At an enterprise scale of **15,000 documents per month**:

| Metric | Current Manual Baseline (AS-IS) | FieldOps AI Platform (TO-BE) | Variance / Net Savings |
| :--- | :--- | :--- | :--- |
| **Full-Time Labor (FTEs)** | 4.2 Operations Specialists | 0.2 (Supervisory Reviews Only) | **4.0 FTEs redeployed** |
| **Monthly Labor Cost** | $26,666.00 / month | $1,200.00 / month | **$25,466.00 saved / month** |
| **Monthly AI Compute / Tokens** | $0.00 | $5.61 / month | **$5.61 / month** |
| **Cloud Hosting & Storage** | $0.00 | $334.39 / month | **$334.39 / month** |
| **Total Monthly Operating Cost** | **$26,666.00 / month** | **$1,540.00 / month** | **$25,126.00 saved / month** |
| **Annualized Total Operating Cost**| **$320,000.00 / year** | **$18,480.00 / year** | **$301,520.00 net annual savings (94.2%)** |

---

## 5. Cost Observability Guarantees
- Calls are deduplicated using cryptographic document hashes and unique transaction IDs.
- Failed attempts are logged with their incurred tokens to prevent hidden cost leaks.
- Retries use exponential backoff and are capped at 3 attempts.
