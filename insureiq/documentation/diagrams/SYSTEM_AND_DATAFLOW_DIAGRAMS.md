# InsureIQ System, Inflow/Outflow & Sequence Diagrams

All diagrams below accurately reflect the implemented InsureIQ codebase (`frontend/`, `backend/`, `character-data/`, and `database/`).

---

## 1. Unified Platform Architecture

```mermaid
flowchart TB
    User["Commercial Insurance User (Underwriter / QC / Broker Ops / Auditor / Admin)"]
    subgraph FE["Unified Next.js 14 Application Shell (Port 3000)"]
        Nav["23 Unified Modules & 24 Routes"]
        CEE["Centralized Character Experience Engine (9 Universes / 12 States)"]
        Store["Zustand Session & Reaction Store + TanStack Query"]
    end
    subgraph BE["Unified FastAPI Backend (Port 8000)"]
        Auth["RBAC Auth (PBKDF2 + HMAC Tokens)"]
        Docs["Document Intake, ZIP Unpack, OCR & BBox Extraction"]
        QC["QC & Exception Engine"]
        UW["Underwriting & Human-Only Approval Gate"]
        Agents["8 Omnitrix-Mapped AI Agents"]
        RAG["Evidence-Grounded RAG (TF-IDF + Local Ollama / Optional Gemini)"]
        WS["WebSocket Event Bus (/ws/events)"]
        Audit["Immutable Audit Trail"]
    end
    subgraph StoreLayer["Data & Asset Layer"]
        DB["SQLite (Local) / PostgreSQL + pgvector (Docker)"]
        Files["Local Storage / MinIO S3"]
        CharReg["Character Registry (331 Characters + 12 Talismans)"]
    end

    User --> Nav
    Nav <--> Store
    CEE <--> WS
    Nav <--> Auth
    Auth --> Docs & QC & UW & Agents & RAG & Audit
    Docs --> Files & DB & WS
    QC --> DB & Audit & WS
    UW --> DB & Audit & WS
    Agents --> DB & Audit & WS
    RAG --> DB & Audit & WS
    CEE --> CharReg
```

---

## 2. Commercial Submission & Document Inflow / Outflow Pipeline

```mermaid
flowchart LR
    In1["INFLOW: Broker Submission Form (Zod Validated)"] --> S1["Create Submission (Sinbad)"]
    In2["INFLOW: Single File or .ZIP Archive"] --> S2["ZIP Unpack & SHA-256 Hash (Tom & Jerry)"]
    S2 --> Dup{"Duplicate Hash?"}
    Dup -- "Yes" --> ExcDup["Create Medium Duplicate Exception"]
    Dup -- "No" --> Cls["Classify: ACORD 125/140, Loss Run, SOV, Inspection"]
    Cls --> OCR["OCR Text & Bounding-Box Field Extraction (Jerry)"]
    OCR --> Val{"Cross-Doc TIV Variance > 8%?"}
    Val -- "Yes" --> ExcTIV["Create High QC Exception (Jade Chan)"]
    Val -- "No" --> Index["Chunk & Index into RAG KnowledgeChunks (Carpet)"]
    ExcDup & ExcTIV --> QCQ["QC Queue & Human Correction (Jackie & Uncle)"]
    Index --> UW["Underwriting Advisory Brief (Iron Man / Marvel)"]
    QCQ --> Gate{"High/Critical Open Exceptions = 0?"}
    Gate -- "No (409 Blocked)" --> QCQ
    Gate -- "Yes" --> Human["Human Underwriter Decision (Captain America)"]
    Human --> Out1["OUTFLOW: Quote / Refer / Decline / Bind + Immutable Audit Log"]
    Out1 --> Out2["OUTFLOW: Analytics KPIs & CSV Reports (Pink Panther)"]
```

---

## 3. Evidence-Grounded RAG & AI Assistant Data Flow

```mermaid
sequenceDiagram
    actor U as Underwriter / Analyst
    participant UI as InsureIQ AI Assistant (Aladdin UI)
    participant API as FastAPI /api/v1/rag/query
    participant WS as WebSocket Event Bus
    participant RAG as RAG Retriever (KnowledgeChunks)
    participant LLM as Local Ollama (or Deterministic Fallback)
    participant AUD as AuditLog DB

    U->>UI: Submit commercial insurance question
    UI->>API: POST /rag/query (query, submission_id)
    API->>WS: Publish ai_question_submitted (Genie: thinking)
    API->>RAG: Tokenize & cosine-rank KnowledgeChunks
    RAG-->>API: Top-k passages with source_title, page_number, relevance_score
    alt No matching passages
        API-->>UI: Refuse fabrication + low-confidence uncertainty notice
    else Evidence retrieved
        API->>WS: Publish evidence_retrieved (Carpet: discovering)
        API->>LLM: Synthesize strictly from cited sources (advisory only)
        LLM-->>API: Grounded answer text
        API->>AUD: Record rag_assistant_query audit event
        API-->>UI: Answer + Citations + Confidence + Uncertainty Note
    end
```

---

## 4. Centralized Character Experience Engine State Machine

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Welcome : user_logged_in (Mickey Mouse)
    Idle --> Processing : batch_upload_started / agent_activated / workflow_integration_started
    Idle --> Searching : classification_started / qc_exception_detected
    Idle --> Thinking : risk_analysis_started / ai_question_submitted
    Searching --> Discovering : document_uploaded / evidence_retrieved
    Processing --> Celebration : extraction_completed / learning_mission_completed / submission_milestone_reached
    Processing --> Warning : validation_failed
    Searching --> Success : evidence_verified
    Processing --> Error : pipeline_or_upload_error
    Idle --> Assistance : screen_changed / agent_configured
    Welcome --> Idle : timeout_or_next_action
    Celebration --> Idle : timeout_or_next_action
    Success --> Idle : timeout_or_next_action
    Warning --> Assistance : user_inspects_issue
    Idle --> Inactive : reduced_motion_or_minimized
```

---

## 5. Human-in-the-Loop Underwriting Governance Gate

```mermaid
flowchart TD
    AI["AI Agents (Ben 10) & Marvel Risk Brief"] -->|"Advisory Summary Only (ai_advisory_only = true)"| Gate["POST /underwriting/decide"]
    RoleCheck{"Actor Role in ['underwriter', 'admin']?"}
    Gate --> RoleCheck
    RoleCheck -- "No (broker_ops / qc_analyst / auditor)" --> HTTP403["403 Forbidden (RBAC Enforced)"]
    RoleCheck -- "Yes (Authenticated Human)" --> ExcCheck{"Decision in ['approved_to_quote', 'bound'] AND High/Critical Open Exceptions > 0?"}
    ExcCheck -- "Yes" --> HTTP409["409 Conflict: Resolve QC Exceptions First"]
    ExcCheck -- "No" --> Persist["Save UnderwritingDecision + Update Submission + Record AuditLog"]
    Persist --> Notify["Emit submission_milestone_reached (Captain America)"]
```

---

## 6. Unified Database Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ AUDIT_LOGS : performs
    SUBMISSIONS ||--o{ DOCUMENTS : contains
    SUBMISSIONS ||--o{ EXCEPTIONS : triggers
    SUBMISSIONS ||--o{ UNDERWRITING_DECISIONS : receives
    DOCUMENTS ||--o{ EXTRACTED_FIELDS : yields
    DOCUMENTS ||--o{ KNOWLEDGE_CHUNKS : indexes
    AI_AGENTS ||--o{ AGENT_RUNS : executes
    SUBMISSIONS ||--o{ AGENT_RUNS : targets

    USERS {
        string id PK
        string email
        string role
        int xp
        int level
    }
    SUBMISSIONS {
        string id PK
        string submission_number
        string insured_name
        float tiv_amount
        string status
        string sla_status
    }
    DOCUMENTS {
        string id PK
        string submission_id FK
        string filename
        string sha256_hash
        bool is_duplicate
        string category
    }
    EXTRACTED_FIELDS {
        string id PK
        string document_id FK
        string field_name
        string field_value
        float confidence
        float bbox_x
        float bbox_y
        string qc_status
    }
```
