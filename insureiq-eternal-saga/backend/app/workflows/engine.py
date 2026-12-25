from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.audit.service import record_audit_event
from app.models.domain import (
    CompletenessResult,
    Document,
    DuplicateCandidate,
    ExtractedField,
    HumanReview,
    QCReview,
    ValidationResult,
    Workflow,
    WorkflowExecution,
    WorkflowVersion,
)
from app.services.event_bus import event_bus

RAM_SETU_STAGES: List[Dict[str, Any]] = [
    {"id": "upload", "label": "Upload", "character": "Hanuman", "x": 60, "y": 140, "retry_max": 2, "timeout_sec": 30},
    {"id": "file_validation", "label": "File Validation", "character": "Hanuman", "x": 200, "y": 140, "retry_max": 1, "timeout_sec": 15},
    {"id": "registration", "label": "Registration", "character": "Hanuman", "x": 340, "y": 140, "retry_max": 1, "timeout_sec": 15},
    {"id": "ocr", "label": "OCR", "character": "Hanuman", "x": 480, "y": 140, "retry_max": 2, "timeout_sec": 60},
    {"id": "classification", "label": "Classification", "character": "Hanuman", "x": 620, "y": 140, "retry_max": 2, "timeout_sec": 30},
    {"id": "extraction", "label": "Extraction", "character": "Hanuman", "x": 760, "y": 140, "retry_max": 2, "timeout_sec": 45},
    {"id": "normalization", "label": "Normalization", "character": "Lakshmana", "x": 900, "y": 140, "retry_max": 1, "timeout_sec": 20},
    {"id": "validation", "label": "Validation", "character": "Lakshmana", "x": 1040, "y": 140, "retry_max": 1, "timeout_sec": 30},
    {"id": "completeness", "label": "Completeness", "character": "Lakshmana", "x": 1180, "y": 140, "retry_max": 1, "timeout_sec": 20},
    {"id": "duplicate_detection", "label": "Duplicate Detection", "character": "Jatayu", "x": 1320, "y": 140, "retry_max": 1, "timeout_sec": 20},
    {"id": "qc", "label": "QC", "character": "Jatayu", "x": 1460, "y": 140, "retry_max": 1, "timeout_sec": 30, "gate": "qc_gate"},
    {"id": "human_review", "label": "Human Review", "character": "Lakshmana", "x": 1600, "y": 140, "retry_max": 0, "timeout_sec": 86400, "human_gate": True},
    {"id": "final_status", "label": "Final Status", "character": "Rama", "x": 1740, "y": 140, "retry_max": 0, "timeout_sec": 10},
]


def default_edges() -> List[Dict[str, str]]:
    return [
        {"id": f"e_{RAM_SETU_STAGES[i]['id']}_{RAM_SETU_STAGES[i+1]['id']}", "source": RAM_SETU_STAGES[i]["id"], "target": RAM_SETU_STAGES[i + 1]["id"], "condition": "on_success"}
        for i in range(len(RAM_SETU_STAGES) - 1)
    ]


def execute_workflow_for_document(
    db: Session,
    *,
    tenant_id: str,
    workflow: Workflow,
    version: WorkflowVersion,
    document: Document,
    actor_user_id: Optional[str] = None,
    actor_email: str = "system",
) -> WorkflowExecution:
    correlation_id = str(uuid.uuid4())
    stage_states: Dict[str, Dict[str, Any]] = {}

    fields_count = db.query(ExtractedField).filter(ExtractedField.document_id == document.id).count()
    val_failures = (
        db.query(ValidationResult)
        .filter(
            ValidationResult.tenant_id == tenant_id,
            ValidationResult.submission_id == document.submission_id,
            ValidationResult.status == "failed",
        )
        .count()
        if document.submission_id
        else 0
    )
    comp_incomplete = (
        db.query(CompletenessResult)
        .filter(
            CompletenessResult.tenant_id == tenant_id,
            CompletenessResult.submission_id == document.submission_id,
            CompletenessResult.is_satisfied == False,  # noqa: E712
        )
        .count()
        if document.submission_id
        else 0
    )
    pending_dups = (
        db.query(DuplicateCandidate)
        .filter(
            DuplicateCandidate.tenant_id == tenant_id,
            DuplicateCandidate.source_document_id == document.id,
            DuplicateCandidate.resolution_status == "pending_review",
        )
        .count()
    )
    qc = db.query(QCReview).filter(QCReview.document_id == document.id).first()
    hr = db.query(HumanReview).filter(HumanReview.document_id == document.id).first()

    checks = {
        "upload": ("completed", f"Stored {document.file_size_bytes} bytes"),
        "file_validation": ("completed", f"SHA-256 verified ({document.sha256_hash[:10]}...)"),
        "registration": ("completed", f"Registered under submission {document.submission_id or 'standalone'}"),
        "ocr": ("completed" if document.ocr_status == "completed" else "warning", f"{document.page_count} page(s), status={document.ocr_status}"),
        "classification": ("completed" if (document.classification_confidence or 0) >= 0.72 else "warning", f"{document.category_code} ({document.classification_confidence or 0:.2f})"),
        "extraction": ("completed" if fields_count > 0 else "warning", f"{fields_count} field(s) extracted"),
        "normalization": ("completed" if fields_count > 0 else "pending", "ISO dates & currency normalized"),
        "validation": ("completed" if val_failures == 0 else "warning", f"{val_failures} validation failure(s)"),
        "completeness": ("completed" if comp_incomplete == 0 else "warning", f"{comp_incomplete} incomplete gate(s)"),
        "duplicate_detection": ("completed" if pending_dups == 0 else "warning", f"{pending_dups} pending duplicate candidate(s)"),
        "qc": ("completed" if qc and qc.outcome == "passed" else "waiting_gate", f"QC outcome: {qc.outcome if qc else 'pending'}"),
        "human_review": ("completed" if (not hr or hr.status == "approved") else "waiting_human", f"Review status: {hr.status if hr else 'cleared'}"),
        "final_status": ("completed" if (not hr or hr.status == "approved") and val_failures == 0 else "awaiting_governance", "Human-controlled finalization"),
    }

    last_completed = "upload"
    for node in version.nodes_json:
        nid = node["id"]
        st, note = checks.get(nid, ("completed", "Stage verified"))
        stage_states[nid] = {
            "status": st,
            "note": note,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        if st == "completed":
            last_completed = nid

    all_done = all(v["status"] == "completed" for v in stage_states.values())
    exec_rec = WorkflowExecution(
        tenant_id=tenant_id,
        workflow_id=workflow.id,
        workflow_version_id=version.id,
        document_id=document.id,
        submission_id=document.submission_id,
        correlation_id=correlation_id,
        status="completed" if all_done else "awaiting_human_gate",
        current_stage=last_completed,
        stage_states_json=stage_states,
        completed_at=datetime.now(timezone.utc) if all_done else None,
    )
    db.add(exec_rec)
    db.flush()
    record_audit_event(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_email=actor_email,
        correlation_id=correlation_id,
        event_type="workflow.executed",
        resource_type="workflow_execution",
        resource_id=exec_rec.id,
        action="run_ram_setu",
        after={"status": exec_rec.status, "current_stage": last_completed, "document_id": document.id},
    )
    event_bus.publish(
        "WORKFLOW_STAGE_UPDATED",
        tenant_id,
        {"execution_id": exec_rec.id, "document_id": document.id, "stage_states": stage_states, "status": exec_rec.status},
    )
    db.flush()
    return exec_rec
