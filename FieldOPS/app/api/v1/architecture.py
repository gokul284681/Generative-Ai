from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.models.architecture import ArchitectureOption, ArchitecturalDecisionRecord
from app.schemas.architecture import ArchitectureOptionResponse, ADRSchema

router = APIRouter(prefix="/problems/{problem_id}/architecture", tags=["Solution Architecture"])

@router.get("", response_model=List[ArchitectureOptionResponse])
def get_architecture_options(problem_id: str, db: Session = Depends(get_db)):
    """
    Module 3: Solution Architecture
    Retrieves architecture options, trade-offs, and component designs.
    """
    options = db.query(ArchitectureOption).filter(ArchitectureOption.problem_id == problem_id).all()
    if not options:
        options = generate_default_architecture(problem_id, db)
    return options

@router.get("/adrs", response_model=List[ADRSchema])
def get_adrs(problem_id: str, db: Session = Depends(get_db)):
    """
    Retrieves Architectural Decision Records (ADRs).
    """
    adrs = db.query(ArchitecturalDecisionRecord).filter(ArchitecturalDecisionRecord.problem_id == problem_id).all()
    if not adrs:
        adrs = generate_default_adrs(problem_id, db)
    return adrs

def generate_default_architecture(problem_id: str, db: Session) -> List[ArchitectureOption]:
    opt1 = ArchitectureOption(
        problem_id=problem_id,
        title="Tier 1: High-Performance Local-First Agentic Edge Platform",
        tier="MVP_LOCAL",
        description="Self-contained local architecture with zero paid cloud dependencies, local hybrid retrieval, deterministic extraction, and built-in mock ERP integration.",
        components_json=["FastAPI Backend", "SQLite / In-Memory Store", "BM25 + Dense Semantic RRF", "Deterministic AI Engine", "Human Review Console"],
        apis_json=["REST OpenAPI 3.0", "Mock ERP Dispatcher API", "JSON Log Streamer"],
        data_stores_json=["SQLite with WAL Mode", "Local File Vault (SHA256 Checksummed)"],
        pros_json=["Zero external API subscription cost", "Complete data privacy and air-gap compliance", "Ultra-low p50 latency (<150ms)", "Instant local reproducibility"],
        cons_json=["Single-node concurrency limits", "Requires vertical scaling for multi-million document repositories"],
        cost_estimate_monthly=0.0,
        latency_sla_ms=180.0,
        is_recommended=True
    )
    opt2 = ArchitectureOption(
        problem_id=problem_id,
        title="Tier 2: Hybrid Cloud Distributed Ingestion & pgvector Cluster",
        tier="HYBRID_CLOUD",
        description="Scalable multi-service cloud architecture utilizing PostgreSQL with pgvector, Celery workers, and Redis queue.",
        components_json=["FastAPI Web Tier", "PostgreSQL + pgvector", "Celery Distributed Workers", "Redis Message Broker", "MinIO / S3 Object Store"],
        apis_json=["REST API v1", "ERP Webhook Consumer", "Prometheus Metrics Exporter"],
        data_stores_json=["PostgreSQL 16 with pgvector", "Redis Cache", "S3 Compatible Object Store"],
        pros_json=["Horizontal worker scaling", "Durable background task retry queue", "Handles >50,000 docs/day"],
        cons_json=["Cloud infrastructure cost (~$380/mo)", "Requires container orchestration (Docker/K8s)"],
        cost_estimate_monthly=380.0,
        latency_sla_ms=450.0,
        is_recommended=False
    )
    db.add(opt1)
    db.add(opt2)
    db.commit()
    return [opt1, opt2]

def generate_default_adrs(problem_id: str, db: Session) -> List[ArchitecturalDecisionRecord]:
    adrs = [
        ArchitecturalDecisionRecord(
            problem_id=problem_id,
            adr_number="ADR-001",
            title="Hybrid RAG with Reciprocal Rank Fusion over Pure Vector Search",
            context="Document retrieval in operations requires exact keyword matching (invoice numbers, tax IDs) alongside semantic topical queries.",
            decision="Implement hybrid retrieval fusing BM25 keyword rankings with Dense Vector similarity using Reciprocal Rank Fusion (RRF, k=60).",
            consequences="Eliminates hallucinations for exact reference numbers while retaining semantic recall. Slightly higher retrieval compute."
        ),
        ArchitecturalDecisionRecord(
            problem_id=problem_id,
            adr_number="ADR-002",
            title="Deterministic Validation Boundaries for Consequential Actions",
            context="Probabilistic LLMs can hallucinate numerical calculations or skip business rule validations.",
            decision="Enforce all tax calculations, totals reconciliation, and threshold checks in deterministic Python/Pydantic code. LLMs are restricted to text parsing and reasoning.",
            consequences="Guaranteed numerical accuracy, mathematical consistency, and predictable security posture."
        ),
        ArchitecturalDecisionRecord(
            problem_id=problem_id,
            adr_number="ADR-003",
            title="Mandatory Human Approval Gate for High-Risk Transactions",
            context="Posting invalid high-value invoices to an enterprise ERP creates material financial liability.",
            decision="Introduce a stateful human review gate: transactions exceeding $10,000 or with low AI confidence (<0.85) halt execution until explicit reviewer sign-off.",
            consequences="Prevents unauthorized or faulty ERP commits. Requires human operator review workflow UI."
        )
    ]
    for a in adrs:
        db.add(a)
    db.commit()
    return adrs
