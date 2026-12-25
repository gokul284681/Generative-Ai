import uuid
import datetime
from typing import Dict, Any, List
from sqlalchemy.orm import Session
from backend.models.problem import ProblemDiscovery, WorkflowAnalysis, SolutionArchitecture

class DiscoveryService:
    @staticmethod
    def initialize_flagship_discovery(db: Session) -> ProblemDiscovery:
        """Seeds the flagship customer problem discovery if not present."""
        existing = db.query(ProblemDiscovery).first()
        if existing:
            return existing

        problem = ProblemDiscovery(
            id=str(uuid.uuid4()),
            title="FieldOps AI: Automated Ingestion & Autonomous ERP Synchronization",
            business_unit="Enterprise Field Operations, Supply Chain & Claims",
            summary=(
                "Operations specialists manually inspect tens of thousands of incoming documents (invoices, "
                "field service work orders, environmental compliance certificates, and loss claims). "
                "They manually verify missing fields, triage document types, correlate line items with purchase orders, "
                "and re-key data into legacy ERP systems. This causes processing backlogs, late payments, and data entry errors."
            ),
            users_affected="45 Field Operations Specialists, 8 Senior Reviewers, and 12 Vendor Managers",
            business_impact=(
                "- $320,000 / year in manual re-keying and triage operational expenditure.\n"
                "- 48-hour average turnaround time causing contractor payment delays and SLA penalties.\n"
                "- 3.8% human data entry error rate in ERP billing records requiring costly accounting reconciliations."
            ),
            annual_operational_cost=320000.0,
            current_turnaround_hours=48.0,
            manual_error_rate=0.038,
            target_sla_minutes=3.0,
            target_accuracy=0.98,
            constraints=[
                "Zero direct unauthorized writes to production ERP without auditable validation.",
                "Mandatory human review escalation for any document with confidence < 85% or missing key identifiers.",
                "Full cryptographic traceability (SHA-256) and complete audit trail for every action.",
                "Sub-second RAG retrieval latency on historical knowledge base.",
                "Air-gapped and local-first execution compatibility."
            ],
            success_criteria=[
                "Reduce average processing turnaround time from 48 hours to under 3 minutes (99% reduction).",
                "Achieve >= 95% straight-through processing (STP) rate on clean documents.",
                "Zero undetected missing mandatory fields entered into ERP.",
                "Full transparent token and operational cost observability per document.",
                "Complete reproducible evaluation suite with Recall@K >= 0.90 and MRR >= 0.85."
            ],
            created_at=datetime.datetime.utcnow()
        )
        db.add(problem)
        db.commit()
        db.refresh(problem)

        # Seed Module 2: Workflow Analysis (AS-IS vs TO-BE)
        as_is_steps = [
            {"step_id": "ASIS-1", "name": "Document Receipt", "role": "Vendor / Field", "duration_minutes": 15, "is_manual": False, "failure_risk": "Low", "description": "Vendor uploads or emails PDF/CSV/Image."},
            {"step_id": "ASIS-2", "name": "Manual Inbox Triage", "role": "Operations Specialist", "duration_minutes": 45, "is_manual": True, "failure_risk": "Medium", "description": "Staff reads document to identify document type and urgency."},
            {"step_id": "ASIS-3", "name": "Missing Field Inspection", "role": "Operations Specialist", "duration_minutes": 60, "is_manual": True, "failure_risk": "High", "description": "Specialist manually checks for tax, vendor ID, due date, totals."},
            {"step_id": "ASIS-4", "name": "Email Clarification Loop", "role": "Operations & Vendor", "duration_minutes": 1440, "is_manual": True, "failure_risk": "Critical", "description": "If data is missing, emails are exchanged taking 24-48 hours."},
            {"step_id": "ASIS-5", "name": "ERP Manual Keying", "role": "Operations Specialist", "duration_minutes": 30, "is_manual": True, "failure_risk": "High", "description": "Manual copy-paste into internal ERP/billing screens."},
            {"step_id": "ASIS-6", "name": "Supervisory Approval", "role": "Senior Reviewer", "duration_minutes": 120, "is_manual": True, "failure_risk": "Medium", "description": "Random sampling or manual batch approval."}
        ]

        to_be_steps = [
            {"step_id": "TOBE-1", "name": "Multi-Format Ingestion", "role": "FieldOps Ingestion Service", "duration_minutes": 0.05, "is_manual": False, "failure_risk": "Zero", "description": "Cryptographic validation, SHA-256 hash, virus/security scan."},
            {"step_id": "TOBE-2", "name": "Docling & OCR Extraction", "role": "AI Parsing Pipeline", "duration_minutes": 0.20, "is_manual": False, "failure_risk": "Low", "description": "Extracts text, preserves page numbers and coordinates."},
            {"step_id": "TOBE-3", "name": "Hybrid RAG & Policy Grounding", "role": "Hybrid Search Engine", "duration_minutes": 0.10, "is_manual": False, "failure_risk": "Low", "description": "Combines BM25 and vector search using Reciprocal Rank Fusion."},
            {"step_id": "TOBE-4", "name": "Structured Output & Confidence Scoring", "role": "LLM Orchestrator", "duration_minutes": 0.35, "is_manual": False, "failure_risk": "Low", "description": "Extracts typed schema, computes field-level confidence & citations."},
            {"step_id": "TOBE-5", "name": "Configurable Human Approval Gate", "role": "Human-in-the-Loop Reviewer", "duration_minutes": 1.50, "is_manual": True, "failure_risk": "Low", "description": "Escalates ONLY low-confidence (<85%) or missing fields."},
            {"step_id": "TOBE-6", "name": "Idempotent ERP Sync Gateway", "role": "Integration Engine", "duration_minutes": 0.15, "is_manual": False, "failure_risk": "Low", "description": "Automatic write to ERP with idempotency keys and retry policies."},
            {"step_id": "TOBE-7", "name": "Telemetry & Observability", "role": "Audit Engine", "duration_minutes": 0.05, "is_manual": False, "failure_risk": "Zero", "description": "Real-time logging of token metrics, costs, latency, and audit trail."}
        ]

        bottlenecks = [
            {"bottleneck_id": "BN-1", "stage": "Email Clarification Loop", "cause": "Unstructured back-and-forth when vendor omits required IDs", "mitigation": "Automated missing-field detection and instant structured vendor query."},
            {"bottleneck_id": "BN-2", "stage": "ERP Manual Keying", "cause": "High volume of repetitive re-typing across 14 disparate fields", "mitigation": "Idempotent RESTful ERP sync with strict Pydantic payload validation."},
            {"bottleneck_id": "BN-3", "stage": "Manual Classification", "cause": "Staff opening every attachment to route to correct queue", "mitigation": "Instant semantic document classification using hybrid embedding matching."}
        ]

        failure_points = [
            {"failure_id": "FP-1", "risk": "Silent Transcription Error", "impact": "Overpayment or wrong account debit", "control": "Deterministic checksums & confidence scoring threshold."},
            {"failure_id": "FP-2", "risk": "Duplicate Submission", "impact": "Double payment of invoices", "control": "SHA-256 content deduplication and ERP idempotency keys."},
            {"failure_id": "FP-3", "risk": "Hallucinated Fields", "impact": "Corrupted ERP database", "control": "Verbatim citation validation requiring exact page text coordinates."}
        ]

        analysis = WorkflowAnalysis(
            id=str(uuid.uuid4()),
            problem_id=problem.id,
            as_is_workflow=as_is_steps,
            to_be_workflow=to_be_steps,
            bottlenecks=bottlenecks,
            failure_points=failure_points,
            manual_touchpoints=5,
            automated_touchpoints=7,
            created_at=datetime.datetime.utcnow()
        )
        db.add(analysis)

        # Seed Module 3: Solution Architecture
        options = [
            {
                "option_id": "OPT-A",
                "name": "Direct LLM Wrapper (Chatbot Pattern)",
                "pattern": "Single Prompt + Unbounded Model Calls",
                "pros": ["Quickest to prototype", "Low initial code"],
                "cons": ["Zero auditability", "High hallucination risk", "Unbounded cost", "No human approval gates", "Fails ERP security"],
                "estimated_cost_per_month": 1250.0,
                "complexity_score": 2,
                "scalability_rating": "Poor"
            },
            {
                "option_id": "OPT-B",
                "name": "Distributed Microservices Architecture",
                "pattern": "Kafka / RabbitMQ + 7 Separate Microservices",
                "pros": ["High theoretical throughput", "Independent scaling"],
                "cons": ["Excessive operational overhead", "Complex deployment", "Hard to debug failure recovery", "High infra cost"],
                "estimated_cost_per_month": 4800.0,
                "complexity_score": 9,
                "scalability_rating": "High"
            },
            {
                "option_id": "OPT-C",
                "name": "Forward-Deployed Agentic AI Platform (FieldOps AI Baseline)",
                "pattern": "Modular FastAPI + LangGraph State Engine + Hybrid RAG + Human Gates + Mock ERP",
                "pros": [
                    "Deterministic state transitions with zero runaway loops",
                    "Configurable human approval gate for consequential actions",
                    "Hybrid RAG (BM25 + Vector + RRF) with grounded citations",
                    "Precise token and dollar cost tracking per execution",
                    "Runs both local-first (Ollama/Mock) and enterprise cloud"
                ],
                "cons": ["Requires rigorous schema contracts and evaluation golden datasets"],
                "estimated_cost_per_month": 340.0,
                "complexity_score": 5,
                "scalability_rating": "Enterprise-Ready"
            }
        ]

        components = [
            {"name": "Ingestion & Security Gate", "tech": "FastAPI + Pydantic + SHA256", "role": "Validates MIME, checks size, calculates checksum, sanitizes paths"},
            {"name": "Hybrid RAG Engine", "tech": "BM25 + Dense Embeddings + RRF", "role": "Retrieves policy context and historical metadata without hallucinations"},
            {"name": "Agentic State Engine", "tech": "LangGraph-inspired State Machine", "role": "Coordinates deterministic transitions, retries, and tool execution"},
            {"name": "Human Approval Console", "tech": "React + RBAC + Audit Logger", "role": "Allows reviewers to approve, override, or reject uncertain extractions"},
            {"name": "Idempotent ERP Gateway", "tech": "FastAPI + Mock ERP Core", "role": "Executes atomic writes to system of record with idempotency guarantees"},
            {"name": "Token & Cost Observability", "tech": "Custom Telemetry + Pricing Matrix", "role": "Tracks input/output/cached tokens and costs per stage"}
        ]

        tradeoffs = [
            {"dimension": "Accuracy vs Speed", "decision": "Prioritize accuracy through hybrid retrieval & approval gates over raw sub-second speed."},
            {"dimension": "Multi-Agent vs State Engine", "decision": "Use deterministic LangGraph-style state transitions instead of unconstrained multi-agent chatter."},
            {"dimension": "Cloud vs Local First", "decision": "Provide dual-engine support: deterministic local provider for offline testing + cloud LLM connectors."}
        ]

        data_stores = [
            {"name": "Relational System of Record", "tech": "PostgreSQL / SQLite", "purpose": "Executions, documents, extracted fields, review tasks, audit logs"},
            {"name": "Vector Store & Full-Text", "tech": "pgvector / In-Memory Dense Matrix + BM25", "purpose": "Document chunk embeddings and semantic search"},
            {"name": "Telemetry & Incident Store", "tech": "ModelCallRecords + IncidentLogs", "purpose": "Token usage, cost accounting, and RCA logs"}
        ]

        deployment_spec = {
            "containerization": "Docker & Docker Compose",
            "ports": {"frontend": 5173, "backend": 8000},
            "environment_variables": [
                "DATABASE_URL", "SECRET_KEY", "DEFAULT_MODEL_PROVIDER", "CONFIDENCE_APPROVAL_THRESHOLD"
            ],
            "health_checks": ["/api/v1/health", "/api/v1/health/ready"]
        }

        architecture = SolutionArchitecture(
            id=str(uuid.uuid4()),
            problem_id=problem.id,
            title="FieldOps AI Reference Enterprise Architecture",
            architecture_options=options,
            selected_option="OPT-C",
            components=components,
            tradeoffs=tradeoffs,
            data_stores=data_stores,
            deployment_spec=deployment_spec,
            created_at=datetime.datetime.utcnow()
        )
        db.add(architecture)
        db.commit()
        db.refresh(problem)
        return problem
