# Target Architecture Specification — InsureIQ Platform

**Document Version:** 1.0.0  
**Date:** 2026-10-20  
**Status:** Approved & Implemented  
**Target Quality Level:** Production-Minded Local-First Architecture (9.5+/10)

---

## 1. Architectural Blueprint & System Topology

InsureIQ is structured as a **Zero-Cost, Local-First Modular Monolith** optimized for deterministic insurance calculations, hybrid retrieval-augmented generation (RAG), and strict multi-tenant security isolation.

```mermaid
graph TD
    subgraph Client Tier ["Client Tier (React 18 + Vite + TypeScript)"]
        UI_Dash["Dashboard & KPIs"]
        UI_Sub["Submission Lifecycle"]
        UI_Loss["Loss Run Workspace"]
        UI_Rev["Human Review Queue"]
        UI_RAG["Carrier Intelligence RAG"]
        UI_Place["Placement Studio"]
        UI_Eval["Evaluation Lab"]
        UI_Obs["LLM Observability"]
        UI_Audit["Audit Trail & Hash Lineage"]
        UI_Health["System Health Diagnostics"]
    end

    subgraph APILayer ["API & Application Layer (FastAPI 0.115)"]
        AuthMid["JWT Auth & Tenant Context Middleware"]
        CorrMid["Correlation ID & Logging Middleware"]
        RouterAuth["/v1/auth"]
        RouterClaims["/v1/claims"]
        RouterCarriers["/v1/carriers"]
        RouterPlace["/v1/placement"]
        RouterEval["/v1/evaluations"]
        RouterAudit["/v1/audit"]
        RouterUsage["/v1/llm-usage"]
        RouterHealth["/v1/health"]
    end

    subgraph DomainServices ["Domain & Analytics Services"]
        Parser["Document Parser & OCR"]
        ValEngine["Validation Engine (BR-06)"]
        FinEngine["Deterministic Financial Engine (BR-01)"]
        FactReg["Typed Fact Registry"]
        SummVerifier["Grounded Summary Verifier"]
        AppetiteMatch["Deterministic Placement Matcher (BR-03)"]
    end

    subgraph GenAIOrchestration ["GenAI & Retrieval Orchestration"]
        Gateway["Centralized LLM Gateway"]
        HybridRetriever["Hybrid RAG (BM25 + Dense + RRF)"]
        AbstentionGate["Explicit Abstention Filter"]
        TokenTracker["Token & Cost Accounting Service"]
    end

    subgraph ModelAdapters ["Local-First Provider Adapters ($0.00 Cost)"]
        OllamaAdapter["Local Ollama Adapter (127.0.0.1:11434)"]
        DemoAdapter["Deterministic Demo Provider (In-Process)"]
    end

    subgraph Persistence ["Persistence & Storage Tier"]
        DB[(SQLite WAL / PostgreSQL)]
        FileStore["Artifacts & Synthetic Carrier Guides"]
        AuditChain["SHA-256 Hash Chained Event Log"]
    end

    UI_Dash --> AuthMid
    UI_Sub --> AuthMid
    UI_Loss --> AuthMid
    UI_Rev --> AuthMid
    UI_RAG --> AuthMid
    UI_Place --> AuthMid
    UI_Eval --> AuthMid
    UI_Obs --> AuthMid
    UI_Audit --> AuthMid
    UI_Health --> AuthMid

    AuthMid --> CorrMid
    CorrMid --> RouterAuth
    CorrMid --> RouterClaims
    CorrMid --> RouterCarriers
    CorrMid --> RouterPlace
    CorrMid --> RouterEval
    CorrMid --> RouterAudit
    CorrMid --> RouterUsage
    CorrMid --> RouterHealth

    RouterClaims --> Parser
    Parser --> ValEngine
    ValEngine --> FinEngine
    FinEngine --> FactReg
    FactReg --> Gateway
    Gateway --> SummVerifier

    RouterCarriers --> HybridRetriever
    HybridRetriever --> AbstentionGate
    AbstentionGate --> Gateway

    RouterPlace --> AppetiteMatch
    RouterUsage --> TokenTracker
    Gateway --> TokenTracker

    Gateway --> OllamaAdapter
    Gateway --> DemoAdapter

    RouterClaims --> DB
    RouterCarriers --> FileStore
    RouterAudit --> AuditChain
    TokenTracker --> DB
```

---

## 2. Key Workflow Sequence Diagrams

### 2.1 Loss Run Ingestion, Deterministic Analytics & Grounded Verification

```mermaid
sequenceDiagram
    autonumber
    actor Broker as Broker / Claims Analyst
    participant UI as Loss Run Workspace
    participant API as /v1/claims Router
    participant Engine as Deterministic Analytics
    participant FactReg as Fact Registry
    participant Gateway as LLM Gateway
    participant Verifier as Grounded Verifier
    participant Audit as Audit Repository

    Broker->>UI: Upload Loss Run Document
    UI->>API: POST /v1/claims/upload (Synthetic Data)
    API->>API: Validate MIME, size, synthetic headers
    API->>Engine: Parse claims & compute financials (Decimal)
    Engine->>Engine: Check BR-06: paid + reserved == incurred
    alt Discrepancy Found
        Engine->>UI: Emit Non-Blocking Validation Flag (Discrepancy: $100.00)
    end
    Engine->>FactReg: Register Facts (total_incurred: $1,600.35, frequency: 3)
    API->>Gateway: Request Renewal Summary Narrative
    Gateway->>Gateway: Generate narrative using facts
    Gateway->>Verifier: Pass draft narrative + Fact Registry
    alt Narrative Matches Fact Registry Exactly
        Verifier-->>API: Verified Narrative Approved
    else Narrative Discrepancy Detected
        Verifier-->>API: Reject Hallucinated Figures (Flag for Human Review)
    end
    API->>Audit: Append SHA-256 Audit Event (CLAIMS_UPLOADED)
    API-->>UI: Return Claims, Metrics, Flags, Verified Summary
```

### 2.2 Carrier Appetite Hybrid Retrieval with Source Grounding & Abstention

```mermaid
sequenceDiagram
    autonumber
    actor Underwriter as Senior Underwriter
    participant UI as Carrier Intelligence
    participant API as /v1/carriers Router
    participant RAG as Hybrid Retriever
    participant Gateway as LLM Gateway
    participant Usage as Token Tracker

    Underwriter->>UI: Ask Appetite Question ("What is Northwind Mutual's windstorm deductible?")
    UI->>API: POST /v1/carriers/rag/query
    API->>RAG: Hybrid Search (Dense Vectors + BM25 BM25 + RRF)
    RAG->>RAG: Check candidate relevance threshold (tau >= 0.35)
    alt Evidence Found (e.g., Northwind Guide Page 4)
        RAG-->>Gateway: Supply Context Chunks + Page Citations
        Gateway->>Gateway: Synthesize Answer Grounded in Chunks
        Gateway->>Usage: Record Tokens (provider_reported or locally_counted)
        Gateway-->>API: Grounded Answer + Citations [Northwind Mutual Page 4]
        API-->>UI: Answer with Clickable Evidence Citations
    else Out-of-Scope / No Evidence
        RAG-->>API: Abstain Triggered (Confidence below threshold)
        API-->>UI: Explicit Abstention: "Evidence insufficient to establish answer."
    end
```

### 2.3 Placement Analysis & Human Approval Gate (BR-02 / BR-03)

```mermaid
sequenceDiagram
    autonumber
    actor Broker as Commercial Broker
    actor Underwriter as Underwriting Reviewer
    participant UI as Placement Studio
    participant API as /v1/placement Router
    participant Matcher as Hard Exclusion Matcher
    participant Audit as Audit Lineage

    Broker->>UI: Select Submission Account (Acme Industrial)
    UI->>API: POST /v1/placement/recommendations
    API->>Matcher: Apply Hard Exclusions (Hazardous Materials, Heavy Haul)
    Matcher->>Matcher: Disqualify Ineligible Carriers Deterministically
    Matcher-->>API: Ranked Eligible Carriers (Fit Score, Appetite Alignment)
    API-->>UI: Display Comparison Table (Status: PENDING_HUMAN_APPROVAL)
    Note over UI: BR-03: Agents must never autonomously bind policies
    Underwriter->>UI: Review & Click "Approve Placement Package"
    UI->>API: POST /v1/placement/approve {submission_id, reviewer_id, notes}
    API->>Audit: Append SHA-256 Event (PLACEMENT_APPROVED)
    API-->>UI: Placement Status: APPROVED (Watermark removed)
```

---

## 3. Module Boundaries & Responsibilities

| Subsystem / Module | Path in Repo | Single Responsibility | Prohibited Actions |
| :--- | :--- | :--- | :--- |
| **Document Processing** | `packages/document_processing/` | Parsing CSV/Excel/PDF loss runs, bounding box & page tracking | No mathematical reconciliation or persistence |
| **Validation Engine** | `packages/validation/` | Field validation, duplicate detection, accounting consistency (BR-06) | No automatic data mutation or silent overwrites |
| **Analytics Engine** | `packages/analytics/` | Deterministic financial analytics using Python `Decimal` (BR-01) | No LLM-based calculations or floating-point approximations |
| **Summary Verifier** | `packages/summary/` | Verifying generated narratives against typed `FactRegistry` | No hallucinated narrative approval without mathematical proof |
| **LLM Gateway** | `packages/llm_gateway/` | Centralized model routing, token counting, timeout & fallback | No direct database persistence without repository abstraction |
| **Carrier Retrieval** | `apps/api/routers/carriers.py` | Hybrid RAG search, RRF merging, abstention enforcement | No ungrounded response generation without citations |
| **Placement Matcher**| `apps/api/routers/placement.py`| Hard exclusion checks, carrier ranking, human approval gate (BR-03)| No autonomous binding or quote issuance |
| **Audit & Security** | `packages/db/repositories/audit_repo.py`| Cryptographic append-only event logging with SHA-256 hashing | No mutation or deletion of existing audit blocks |
| **Token Observability**| `apps/api/routers/llm_usage.py`| Request & workflow token metrics, cost catalog, provenance tags| No fabrication of token numbers or costs |

---

## 4. Multi-Tenant Security & Isolation Model

Multi-tenancy is enforced at three distinct defensive boundaries:

1. **Authentication Token Boundary**:
   - Every issued JWT token encapsulates a signed `tenant_id` claim alongside the user `role`.
   - Token signature is verified on every authenticated request via FastAPI dependencies (`get_current_user`).
2. **Repository Query Filter Boundary**:
   - All database queries explicitly filter by `tenant_id`:
     ```python
     stmt = select(Claim).where(Claim.tenant_id == current_user.tenant_id)
     ```
   - Cross-tenant data leakage is physically impossible without violating SQL predicates.
3. **Audit Lineage Isolation**:
   - Audit event chains are partitioned by `tenant_id`.
   - Each tenant maintains its own independent SHA-256 genesis block and verifiable hash sequence.

---

## 5. Observability, Logging & Error Taxonomy

The platform standardizes on typed JSON error structures and correlation tracing:

```json
{
  "error_code": "RESOURCE_NOT_FOUND",
  "message": "Submission account with ID 'sub-999' was not found.",
  "request_id": "req-1792489201-abc",
  "context": {
    "entity": "Submission",
    "tenant_id": "tenant-1"
  }
}
```

Standardized Error Codes:
- `VALIDATION_ERROR` (HTTP 422): Schema or business rule violation.
- `UNAUTHORIZED` (HTTP 401): Missing or expired JWT credentials.
- `FORBIDDEN` (HTTP 403): Role lacks permission for target resource.
- `RESOURCE_NOT_FOUND` (HTTP 404): Entity does not exist within tenant scope.
- `CONFLICT` (HTTP 409): Optimistic concurrency control failure or stale version edit.
- `PROVIDER_UNAVAILABLE` (HTTP 503): External/local inference service unreachable (triggers graceful fallback).

---

## 6. Local-First Zero-Cost Deployment Architecture

The entire platform runs locally with zero external network dependencies and $0.00 infrastructure cost:

- **Backend**:
  - Python 3.12 managed via `uv` or standard virtual environment.
  - Command: `uv run uvicorn apps.api.main:app --host 127.0.0.1 --port 8000`
- **Frontend**:
  - React 18 / TypeScript / Vite.
  - Command: `npm run dev` (Serving at `http://127.0.0.1:5173`)
- **LLM Gateway**:
  - Automatically probes local Ollama (`http://localhost:11434`).
  - Seamlessly engages in-process `DeterministicDemoProvider` when Ollama is offline or uninstalled.
- **Persistence**:
  - Self-contained SQLite database with WAL journaling (`insureiq.db`).
  - Full relational migration scripts matching PostgreSQL/pgvector production schemas.
