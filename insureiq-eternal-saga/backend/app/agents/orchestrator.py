from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.audit.service import record_audit_event
from app.models.domain import Agent, AgentExecution, Document, ExtractedField, Submission
from app.agents.providers import ai_router

AGENT_CATALOG: List[Dict[str, Any]] = [
    {"code": "intake", "name": "Intake Agent", "character_guide": "Hanuman", "purpose": "Receives incoming commercial submissions, verifies metadata, and registers intake packets."},
    {"code": "file_validation", "name": "File Validation Agent", "character_guide": "Hanuman", "purpose": "Validates file extensions, MIME headers, byte size bounds, and SHA-256 digests."},
    {"code": "classification", "name": "Classification Agent", "character_guide": "Hanuman", "purpose": "Categorizes commercial insurance documents across 12 taxonomy classes with evidence."},
    {"code": "ocr", "name": "OCR Agent", "character_guide": "Hanuman", "purpose": "Extracts page-level text layers, line bounding boxes, and quality metrics."},
    {"code": "extraction", "name": "Extraction Agent", "character_guide": "Hanuman", "purpose": "Extracts 17 structured insurance fields linked to exact source pages and coordinates."},
    {"code": "normalization", "name": "Normalization Agent", "character_guide": "Lakshmana", "purpose": "Standardizes ISO dates, currency magnitudes, and legal entity identifiers."},
    {"code": "validation", "name": "Validation Agent", "character_guide": "Lakshmana", "purpose": "Evaluates required fields, date logic, ranges, and cross-document consistency."},
    {"code": "completeness", "name": "Completeness Agent", "character_guide": "Lakshmana", "purpose": "Checks the Seven Gates of Completeness for submission underwriting readiness."},
    {"code": "duplicate_detection", "name": "Duplicate Detection Agent", "character_guide": "Jatayu", "purpose": "Identifies exact SHA-256 and near-duplicate records without auto-deleting data."},
    {"code": "qc_assistance", "name": "QC Assistance Agent", "character_guide": "Jatayu", "purpose": "Samples documents and flags field discrepancies for human quality analysts."},
    {"code": "underwriting_assistance", "name": "Underwriting Assistance Agent", "character_guide": "Rama", "purpose": "Synthesizes submission risk indicators and missing items (advisory only; never binds)."},
    {"code": "workflow_orchestration", "name": "Workflow Orchestration Agent", "character_guide": "Ram Setu", "purpose": "Coordinates the 13-stage Ram Setu pipeline with bounded retries and gates."},
    {"code": "knowledge_retrieval", "name": "Knowledge Retrieval Agent", "character_guide": "Jambavan", "purpose": "Performs permission-aware RAG retrieval with verifiable page citations."},
]


async def execute_agent(
    db: Session,
    *,
    tenant_id: str,
    agent: Agent,
    input_payload: Dict[str, Any],
    actor_user_id: Optional[str] = None,
    actor_email: str = "system",
    depth: int = 0,
) -> AgentExecution:
    if depth >= agent.max_depth:
        raise ValueError(f"Agent execution depth limit ({agent.max_depth}) exceeded; escalating to human review.")

    started = time.perf_counter()
    correlation_id = str(uuid.uuid4())
    doc_id = input_payload.get("document_id")
    sub_id = input_payload.get("submission_id")

    execution = AgentExecution(
        tenant_id=tenant_id,
        agent_id=agent.id,
        agent_code=agent.code,
        document_id=doc_id,
        submission_id=sub_id,
        correlation_id=correlation_id,
        status="running",
        input_json=input_payload,
        logs_json=[f"[{datetime.now(timezone.utc).isoformat()}] Agent '{agent.code}' started (depth={depth})."],
    )
    db.add(execution)
    db.flush()

    evidence: List[Dict[str, Any]] = []
    output: Dict[str, Any] = {"advisory_only": True, "human_control_preserved": True}

    doc = db.query(Document).filter(Document.tenant_id == tenant_id, Document.id == doc_id).first() if doc_id else None
    sub = db.query(Submission).filter(Submission.tenant_id == tenant_id, Submission.id == sub_id).first() if sub_id else None

    prompt_summary = f"Analyze commercial insurance {agent.code} context for submission={sub.submission_number if sub else 'N/A'} document={doc.original_filename if doc else 'N/A'}."
    llm_res = await ai_router.generate(prompt_summary, model=agent.model_name, timeout_seconds=min(agent.timeout_seconds, 6))

    execution.provider_used = llm_res.provider
    execution.model_used = llm_res.model
    execution.token_count = llm_res.token_count

    if doc:
        fields = db.query(ExtractedField).filter(ExtractedField.document_id == doc.id).all()
        evidence = [
            {"document_id": doc.id, "page": f.source_page, "field": f.field_key, "snippet": f.evidence_text}
            for f in fields[:6]
        ]
        output.update({
            "document_id": doc.id,
            "filename": doc.original_filename,
            "category": doc.category_code,
            "classification_confidence": doc.classification_confidence,
            "extracted_field_count": len(fields),
        })
    if sub:
        output.update({
            "submission_id": sub.id,
            "submission_number": sub.submission_number,
            "insured_name": sub.insured_name,
            "completeness_score": sub.completeness_score,
            "underwriting_decision": sub.underwriting_decision,
            "ai_note": "AI provides risk observations only. Underwriting approval/bind requires human authority.",
        })
    if llm_res.text:
        output["llm_synthesis"] = llm_res.text[:1200]
    else:
        output["deterministic_summary"] = (
            f"Executed {agent.name} via deterministic evidence engine ({llm_res.error or 'local rule pipeline'})."
        )

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    execution.status = "completed"
    execution.output_json = output
    execution.evidence_json = evidence
    execution.duration_ms = elapsed_ms
    execution.completed_at = datetime.now(timezone.utc)
    execution.logs_json = [
        *execution.logs_json,
        f"Provider={execution.provider_used}, Model={execution.model_used}, EvidenceItems={len(evidence)}, Duration={elapsed_ms}ms",
    ]

    record_audit_event(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_email=actor_email,
        correlation_id=correlation_id,
        event_type="agent.executed",
        resource_type="agent_execution",
        resource_id=execution.id,
        action=f"execute:{agent.code}",
        after={"status": execution.status, "provider": execution.provider_used, "duration_ms": elapsed_ms},
    )
    db.flush()
    return execution
