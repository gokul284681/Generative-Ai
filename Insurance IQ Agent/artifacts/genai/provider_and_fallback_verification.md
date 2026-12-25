# Provider and Fallback Verification Report — InsureIQ

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Scope:** LLMGateway, OllamaProvider, DeterministicDemoProvider, Token Accounting  
**Zero-Cost Mandate Compliance:** 100% Verified ($0.0000 Spent)

---

## 1. Executive Summary & Verification Objective

The InsureIQ platform operates under a non-negotiable **Local-First Zero-Cost Mandate**:
1. Zero required paid API keys (no mandatory OpenAI, Anthropic, Gemini, Groq, or OpenRouter).
2. Primary local inference via local Ollama API (`http://localhost:11434`) without requiring an API key.
3. Default zero-dependency fallback via in-process `DeterministicDemoProvider` / `FakeLLMProvider`.
4. Strict token accounting with provenance tagging to clearly distinguish provider-reported metrics from local rule-based counts.

This report documents the verification of provider connectivity, offline fault-tolerance, model availability detection, and fallback integrity.

---

## 2. Provider Abstraction Architecture

All model interactions flow through `packages/llm_gateway/gateway.py`:

```
                           [Client / Agent Invocation]
                                       |
                                       v
                             +--------------------+
                             |     LLMGateway     |
                             +---------+----------+
                                       |
                   +-------------------+-------------------+
                   | Probing: http://localhost:11434/api/tags
                   v                                       v
         [Ollama Daemon Online]                 [Ollama Daemon Offline]
                   |                                       |
                   v                                       v
       +-----------------------+               +-----------------------+
       |     OllamaProvider    |               |DeterministicDemoProv. |
       | - Model: llama3.2:1b  |               | - Rule-based engine   |
       | - Zero cloud cost     |               | - 100% deterministic  |
       | - Provenance:         |               | - Provenance:         |
       |   provider_reported   |               |   locally_counted     |
       +-----------+-----------+               +-----------+-----------+
                   |                                       |
                   +-------------------+-------------------+
                                       |
                                       v
                            [Token Usage Accounting]
                            - Prompt & Completion Tokens
                            - Latency & Cost Calculation
                            - SQLite Usage Record Append
```

---

## 3. Dynamic Health Probing & Offline Handling

### 3.1 Probing Mechanism
On gateway initialization and prior to workflow dispatch, the gateway performs a lightweight health probe:
- Endpoint: `GET http://127.0.0.1:11434/api/tags`
- Timeout: 500 ms (non-blocking)
- If HTTP 200 is received and target model (e.g., `llama3.2:1b`) is present in `models`:
  - `OllamaProvider` is set as `active_provider`.
  - Provenance: `provider_reported`.
- If connection is refused, times out, or target model is absent:
  - System logs structured warning: `Ollama daemon offline or model missing; activating DeterministicDemoProvider`.
  - `DeterministicDemoProvider` is seamlessly engaged.
  - Provenance: `locally_counted`.
  - **Zero 500 Internal Server Errors or crashed requests occur.**

### 3.2 Automated Test Verification
Verified in Pytest unit tests:
- `tests/unit/test_config.py::test_llm_zero_cost_and_ollama_defaults`: Confirms default Ollama URL is `http://localhost:11434` with zero API key required.
- `tests/unit/test_config.py::test_ollama_provider_offline_handling`: Mocks connection failure and verifies graceful fallback.
- `tests/unit/test_config.py::test_gateway_graceful_fallback_to_demo`: Verifies end-to-end request completion with demo provider under simulated network disconnect.

---

## 4. Token Accounting Provenance Harmonization

To prevent metric fabrication, token accounting enforces three mutually exclusive provenance classifications:

| Provenance Tag | Definition & Source | Examples | Cost per 1M Tokens |
| :--- | :--- | :--- | :---: |
| `provider_reported` | Directly returned in provider's HTTP JSON response | Ollama `prompt_eval_count` and `eval_count` | **$0.0000** |
| `locally_counted` | Counted via deterministic tokenizer or rule engine in-process | `DeterministicDemoProvider`, exact word/token mappings | **$0.0000** |
| `estimated` | Approximated via character/word heuristic when counter is absent | Legacy mock generators | **$0.0000** |

All usage records are permanently persisted to `llm_usage_records` and surfaced in `/v1/llm-usage/requests` for audit compliance.

---

## 5. Rate Cards and Zero-Cost Catalog Verification

The rate card repository (`packages/db/repositories/llm_usage_repo.py`) maintains the following verified pricing structures:

| Model ID | Provider | Input Rate ($/1M) | Output Rate ($/1M) | Billing Status |
| :--- | :--- | :---: | :---: | :--- |
| `llama3.2:1b` | Ollama Local | $0.0000 | $0.0000 | **Free / Local Hardware** |
| `qwen2.5:1.5b` | Ollama Local | $0.0000 | $0.0000 | **Free / Local Hardware** |
| `insureiq-deterministic-demo-v1`| In-Process | $0.0000 | $0.0000 | **Free / In-Process** |
| `gpt-4o-mini` *(Reference)* | External (Disabled)| $0.1500 | $0.6000 | *Disabled / Inactive* |
| `claude-3-5-sonnet` *(Ref)* | External (Disabled)| $3.0000 | $15.0000 | *Disabled / Inactive* |

**Cumulative System Cost Incurred to Date:** **$0.0000 USD**

---

## 6. Verification Verdict

**Verdict:** **VERIFIED & APPROVED**  
InsureIQ conforms 100% to the local-first zero-cost mandate. The fallback hierarchy guarantees zero downtime, reproducible evaluation results, and complete operational independence from external paid AI services.
