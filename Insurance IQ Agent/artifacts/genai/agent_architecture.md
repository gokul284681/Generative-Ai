# GenAI Agent Architecture & Orchestration Specification — InsureIQ

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**System:** InsureIQ Multi-Agent Orchestration & Deterministic Verification Layer  
**Target Quality Level:** Grounded, Auditable, Zero-Cost Agentic System (Target: 9.5+/10)

---

## 1. Core Architectural Principles

1. **Deterministic Primacy**: All financial arithmetic, statutory thresholds, hard appetite exclusions, and authorization decisions are computed by deterministic Python services. LLMs are strictly prohibited from generating authoritative numbers or bypassing business gates.
2. **Controlled Task Routing**: Requests are routed using explicit, typed task contracts rather than unconstrained, open-ended agent loops.
3. **Evidence-Grounded Generation**: Every AI response must cite specific document IDs, chunk IDs, and page numbers.
4. **Explicit Abstention**: When evidence is missing or confidence is below threshold ($\tau = 0.35$), the agent must explicitly state that it cannot answer.
5. **Human-in-the-Loop Governance (BR-02 / BR-03)**: Agents generate proposals and draft packages; final approval and binding are reserved exclusively for human reviewers.

---

## 2. Multi-Agent System Topology

```
+-------------------------------------------------------------------------+
|                         AGENT ORCHESTRATION LAYER                       |
+------------------------------------+------------------------------------+
                                     |
         +---------------------------+---------------------------+
         |                           |                           |
         v                           v                           v
+------------------+       +-------------------+       +------------------+
| LOSS RUN SUMMARY |       | CARRIER APPETITE  |       | PLACEMENT FIT    |
| AGENT            |       | RAG AGENT         |       | EXPLAINER AGENT  |
| - Typed Fact Reg |       | - Hybrid RAG      |       | - Hard Exclusions|
| - Num Verifier   |       | - Page Citations  |       | - Risk Fit Rank  |
| - Discrepancy    |       | - Abstention Gate |       | - Human Approval |
+--------+---------+       +---------+---------+       +--------+---------+
         |                           |                          |
         +---------------------------+--------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|                  CENTRALIZED LLM GATEWAY (LLMGateway)                   |
|  - Provider Health Probing (Ollama @ 127.0.0.1:11434)                   |
|  - Automatic Fallback to In-Process DeterministicDemoProvider            |
|  - Token & Latency Accounting (Provider-Reported / Locally-Counted)     |
|  - Structured Output JSON Validation                                    |
+-------------------------------------------------------------------------+
```

---

## 3. Specialized Task Agents

### 3.1 Loss Run Summary Agent
- **Role**: Interprets loss run claim records and generates renewal summaries for underwriters.
- **Workflow**:
  1. Ingests structured claims from `packages/document_processing/`.
  2. Submits claims to `packages/analytics/engine.py` for deterministic metric calculation (`total_incurred`, `loss_ratio`, `frequency`, `severity`).
  3. Populates typed `FactRegistry` containing `(computed_fact_id, metric_name, numeric_value, claim_ids)`.
  4. Invokes LLM via `LLMGateway` with strict system prompt constrained to the `FactRegistry`.
  5. Passes draft narrative to `GroundedSummaryVerifier`. If the narrative mentions any monetary figure not present in the `FactRegistry`, the draft is rejected or flagged for human review.

### 3.2 Carrier Appetite RAG Agent
- **Role**: Answers underwriting appetite inquiries across 6 synthetic carrier appetite guides.
- **Workflow**:
  1. Receives user query and optional `carrier_id` filter.
  2. Executes hybrid retrieval combining dense vector similarity with sparse BM25 scoring.
  3. Fuses rankings using Reciprocal Rank Fusion ($k=60$).
  4. Checks top candidate confidence score against threshold $\tau = 0.35$.
  5. If confidence $<\tau$ or query is unanswerable, triggers **Explicit Abstention Gate**:
     > *"The carrier guidelines do not contain sufficient evidence to answer this inquiry with confidence."*
  6. If confidence $\ge \tau$, synthesizes concise answer with verifiable page citations (e.g. `[Northwind Mutual Page 4]`).

### 3.3 Placement Fit Explainer Agent
- **Role**: Compares eligible carriers for a commercial risk submission and drafts underwriting rationale.
- **Workflow**:
  1. Applies deterministic hard exclusions (e.g. Hazardous Materials hauling, fleet size $> 100$).
  2. Disqualifies ineligible carriers with explicit statutory or guideline reason codes.
  3. Ranks eligible carriers by appetite alignment score.
  4. Drafts comparative rationale explaining why the top carrier is recommended.
  5. Attaches watermark: `"DRAFT — PENDING HUMAN APPROVAL"` (enforcing BR-02 and BR-03).

---

## 4. Agent Result Contract

Every agent response conforms to a standardized, schema-validated Pydantic contract:

```json
{
  "task_type": "carrier_appetite_rag",
  "status": "completed",
  "answer": "Northwind Mutual requires a $5,000 minimum windstorm deductible for coastal locations.",
  "evidence": [
    {
      "carrier_name": "Northwind Mutual",
      "guide_id": "guide-northwind-001",
      "page_number": 4,
      "section": "Property Deductible Schedule",
      "excerpt": "Coastal commercial properties are subject to a mandatory 2% or $5,000 minimum windstorm/hail deductible."
    }
  ],
  "citations": ["Northwind Mutual Page 4"],
  "confidence_score": 0.94,
  "requires_human_review": false,
  "provider": "ollama",
  "model": "llama3.2:1b",
  "fallback_used": false,
  "tokens": {
    "prompt_tokens": 312,
    "completion_tokens": 48,
    "total_tokens": 360,
    "provenance": "provider_reported",
    "cost_usd": "0.0000"
  },
  "duration_ms": 342.5
}
```

---

## 5. Structured Output Validation & Safe Repair Strategy

1. **Schema Validation**: Output JSON is parsed against the task's Pydantic schema.
2. **Bounded Repair**: If parsing fails due to trailing markdown formatting, the gateway strips code blocks and retries validation (maximum 1 bounded retry).
3. **Safe Rejection**: If the output remains invalid, the gateway returns a typed failure response with `requires_human_review: true` rather than guessing.
4. **Prohibition of Silent Coercion**: Invalid dates, claim IDs, or monetary numbers are never coerced into plausible defaults.

---

## 6. Tool Access Control and Security Boundaries

1. **Tool Whitelist**: Agents have access only to registered, read-only tools:
   - `lookup_fact_registry(metric_name)`
   - `search_carrier_chunks(query, carrier_id)`
   - `get_carrier_metadata(carrier_id)`
2. **Prohibited Capabilities**:
   - No filesystem write permissions.
   - No arbitrary SQL query execution.
   - No external outbound HTTP connections.
   - No capability to bind insurance policies or adjust reserves autonomously.
