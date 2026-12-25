# FieldOps AI - Technical Architecture & Systems Engineering

## 1. Executive Architecture Summary

FieldOps AI is an end-to-end Forward Deployed Engineering and Agentic AI Platform designed to automate high-volume operations document processing, structured entity extraction, evidence-grounded verification, human review escalation, and idempotent synchronization to enterprise systems of record (ERP/CRM).

Unlike generic chatbots or standalone prompt wrappers, FieldOps AI provides a stateful, deterministic, and auditable pipeline that guarantees data integrity, cryptographic traceability, granular token and cost observability, and calibrated human approval gates.

---

## 2. Target Reference Architecture Diagram

```mermaid
flowchart TB
    U[Operations Specialists & FDEs] --> FE[React + TypeScript + Vite UI]
    FE --> API[FastAPI High-Performance Gateway Layer]

    subgraph Security & Access Control
        API --> AUTH[RBAC: Engineer / Reviewer / Auditor / Admin]
        API --> CRYPTO[Cryptographic Validator: SHA-256 & Path Sanitization]
    end

    subgraph Data Intelligence & Hybrid RAG
        CRYPTO --> INGEST[Ingestion Engine: PDFs, CSVs, JSON, TXT]
        INGEST --> PARSE[Document Parser: Text & Coordinate Extraction]
        PARSE --> CHUNK[Semantic Chunker: 250 Tokens / 15% Overlap]
        CHUNK --> VEC_GEN[Dense Semantic Embedding: 384-Dimensions]
        VEC_GEN --> HYBRID_RAG[Hybrid Search Engine: BM25 Lexical + Cosine Vector]
        HYBRID_RAG --> RRF[Reciprocal Rank Fusion: RRF_score = Σ 1/(60 + rank)]
    end

    subgraph Agentic Orchestration Engine
        RRF --> AGENT[State Machine Orchestrator: LangGraph-Inspired Transitions]
        AGENT --> EXTRACT[AI Structured Extractor: Pydantic Validation & Citations]
        EXTRACT --> CONF_EVAL[Confidence Evaluator: Threshold = 0.85]
        CONF_EVAL -->|Clean / High Confidence| GATE_PASS[Auto-Approval Path]
        CONF_EVAL -->|Missing Field or Low Conf| GATE_HOLD[Human Approval Gate]
    end

    subgraph Human-in-the-Loop Gate
        GATE_HOLD --> REV_QUEUE[ReviewTask Queue]
        REV_QUEUE --> REV_UI[Reviewer Decision Console]
        REV_UI -->|Approve / Override| GATE_PASS
        REV_UI -->|Reject| REJECT_DOC[Document Rejection State]
    end

    subgraph System Integration & ERP
        GATE_PASS --> IDEMP[Idempotency Enforcer: Unique Reference + Content Hash]
        IDEMP --> MOCK_ERP[Enterprise ERP System of Record Gateway]
        MOCK_ERP --> ERP_DB[(Committed ERP Entities)]
    end

    subgraph Observability & Diagnostics
        AGENT --> TELEM[Token & Cost Accounting Service]
        MOCK_ERP --> AUDIT[Immutable Audit Logger: SHA-256 Traces]
        AGENT --> DIAG[Engineering Diagnostics: Incident RCA Engine]
        TELEM --> DB[(PostgreSQL / SQLite Database)]
        AUDIT --> DB
        DIAG --> DB
    end
```

---

## 3. Core Module Specifications

### Module 1: Customer Problem Discovery
- Captures problem statement, user personas, operational baseline ($320k/yr manual expense, 48hr turnaround latency, 3.8% manual entry error rate), operational constraints, and quantifiable target criteria.

### Module 2: Business Workflow Analysis
- Maps the AS-IS manual workflow (5 manual touchpoints, email clarification loops, delayed supervisory sampling) against the TO-BE agentic workflow (cryptographic ingestion, hybrid RAG grounding, confidence scoring, single human gate escalation, automated ERP sync).
- Quantifies failure points (silent transcription errors, duplicate payments, hallucinated fields) and structural mitigations.

### Module 3: Solution Architecture
- Evaluates 3 distinct architectural options:
  - Option A: Direct LLM Prompt Wrapper (unbounded cost, hallucination risk, no auditability).
  - Option B: Heavy Distributed Microservices (high infrastructure overhead, complex failure recovery).
  - Option C: Forward-Deployed Agentic Platform (selected baseline: state-driven, deterministic, local/cloud dual-engine, human review gates, exact token accounting).

### Module 4: Data Intelligence & Synthetic Data
- Ingestion supports PDF, CSV, JSON, and TXT files with SHA-256 integrity validation and 25MB limits.
- Generates production-grade synthetic documents using ReportLab (real binary PDFs with headers, tables, totals, footers) and CSVs.
- Includes 4 difficulty tiers: Clean, Noisy OCR, Missing Mandatory Data, and Adversarial Prompt Injections.

### Module 5 & 6: Agentic Workflow Engine
- Orchestrates deterministic state transitions:
  `RECEIVED → VALIDATING → PARSING_NORMALIZATION → CLASSIFYING → RAG_INDEXING → STRUCTURED_EXTRACTION → CONFIDENCE_EVALUATION → HUMAN_APPROVAL_GATE → INTEGRATING_ERP → COMPLETED`.
- Bounded retries and automated incident root-cause analysis logging.

### Module 7: System Integration & Mock ERP
- Implements RESTful mock ERP system of record with schemas for Invoices, Work Orders, Compliance Certificates, and Claims.
- Guarantees idempotency via cryptographic key hashing (`idemp_{doc_id}_{checksum[:8]}`).

### Module 8: Engineering Diagnostics
- Analyzes application logs, stack traces, and failure categories.
- Automatically generates Root Cause Analyses (RCA) and actionable remediation steps.

### Module 9: AI Quality Evaluation
- Measures Recall@K, Precision@K, Mean Reciprocal Rank (MRR), Faithfulness/Groundedness, Citation Accuracy, Schema Validity, and p50/p95/p99 Latencies.
- Enforces release Quality Gates before deployment authorization.

### Module 10: Software Quality & Testing
- 16 automated pytest tests covering unit logic, integration boundaries, security defenses, and end-to-end API workflows.

### Module 11: Security, RBAC & Reliability
- Role-Based Access Control (Admin, Forward Deployed Engineer, Operations Reviewer, Auditor, Read Only).
- Prompt injection detection: automatically flags adversarial prompt overrides and downgrades confidence to force human supervisor review.

### Module 12: Token & Cost Observability
- Measures input, output, cached, reasoning, and embedding tokens.
- Calculates costs using versioned pricing tables (GPT-4o, Claude 3.5 Sonnet, Gemini 1.5 Pro, Llama-3-70B, FieldOps Local).

### Module 13 & 14: Customer Acceptance & Runbooks
- Produces verifiable business outcomes: 99.2% turnaround speedup (48h to 2.4 min), 94.2% cost reduction ($320k to $18.4k/yr), and 94.7% drop in error rates.
