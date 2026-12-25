# ADR-005: Centralized LLM Observability, Token Accounting, and Provenance Tagging

**Status:** Accepted  
**Date:** 2026-10-20  
**Deciders:** Principal Software Architect, GenAI Architect, Site Reliability Engineer

---

## 1. Context and Problem Statement
Production GenAI platforms frequently suffer from "black box" token consumption and hidden cost escalation. Teams often lack visibility into prompt vs completion token breakdowns, latency spikes across agent workflows, model pricing disparities, and the distinction between actual provider-reported metrics vs fallback estimations. In a zero-cost local architecture, it is essential to trace exact token usage across document parsing, RAG query synthesis, and evaluation runs without fabricating metrics.

---

## 2. Decision
1. **Centralized Gateway Interception**:
   - All model invocations across the application (Loss Run Analyzer, Carrier Intelligence RAG, Placement, Evaluation) must pass through `LLMGateway`.
   - Direct, unmonitored calls to provider APIs or local endpoints are strictly prohibited.
2. **Standardized Token Accounting & Provenance**:
   - Every inference response is mapped into a normalized contract: `prompt_tokens`, `completion_tokens`, `total_tokens`, `duration_ms`, `model`, `provider`, and `provenance`.
   - Provenance tag indicates source truth:
     - `provider_reported`: Directly returned by local Ollama API (`prompt_eval_count`, `eval_count`).
     - `locally_counted`: Computed via exact deterministic tokenizer/rule counters for in-process providers.
     - `estimated`: Derived via character/word heuristic when no direct counter is available.
3. **Multi-Model Cost Catalog**:
   - `LLMModelPricing` maintains a tenant-aware rate card catalog.
   - Local Ollama models (`llama3.2:1b`, `qwen2.5:1.5b`) and `deterministic-demo` are cataloged at $0.0000 per 1M tokens, enforcing the zero-cost mandate.
   - Reference pricing for hosted models is cataloged for ROI and cost-avoidance reporting.
4. **No Double-Counting in Workflows**:
   - `LLMWorkflowRun` records aggregate workflow sessions without duplicating request-level token records.
5. **Interactive Observability**:
   - Expose token analytics via `/v1/llm-usage/` and an interactive UI dashboard (`TokenObservabilityView.tsx`) with KPI cards, rate card inspector, and granular request logs.

---

## 3. Alternatives Considered
1. **Third-Party SaaS Observability (LangSmith / Helicone / Arize)**:
   - *Rejected*: Violates zero-cost mandate; requires sending internal insurance prompts to external third-party cloud servers.
2. **Rough Character Count Heuristic**:
   - *Rejected*: Character heuristics deviate significantly from BPE tokenization; fabricating token counts impairs scientific evaluation.
3. **Log-File Grepping**:
   - *Rejected*: Lacks structured aggregation, latency percentiles, and live UI visibility.

---

## 4. Advantages
- **Complete Transparency**: Full visibility into prompt vs completion tokens, model latency, and cost per workflow.
- **Scientific AI Evaluation**: Enables measuring token efficiency (e.g., tokens per query, tokens per verified claim).
- **Audit Lineage**: Every LLM call is bound to a tenant, user, workflow, and timestamp.

---

## 5. Disadvantages
- Adds minimal overhead (~0.5ms) per inference call to persist usage records to SQLite.

---

## 6. Security Implications
- Usage logs store token counts, latency, and sanitized metadata, preventing confidential insurance text from leaking into raw observability logs.

---

## 7. Reversibility
High. The token tracking service is decoupled via `LLMUsageRepository` and can be pointed to external analytics sinks if desired.

---

## 8. Verification Criteria
- `tests/unit/test_token_accounting.py` passes all 6 tests validating token harmonization, workflow aggregation, and gateway tracking.
- `tests/integration/test_llm_usage_api.py` passes all 8 integration tests.
- UI screen `TokenObservabilityView` renders live metrics, charts, and rate cards.
