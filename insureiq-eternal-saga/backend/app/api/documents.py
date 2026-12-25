from __future__ import annotations

import uuid
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.audit.service import record_audit_event
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import (
    ALLOWED_UPLOAD_EXTENSIONS,
    get_current_user,
    require_roles,
    safe_storage_path,
    sanitize_filename,
)
from app.document_intelligence.processor import (
    classify_document_text,
    compute_sha256,
    process_document_pipeline,
)
from app.models.domain import (
    Document,
    DocumentPage,
    DocumentVersion,
    Evidence,
    ExtractedField,
    Submission,
    Task,
    User,
    Workspace,
)
from app.services.event_bus import event_bus

router = APIRouter(prefix="/documents", tags=["Documents"])
settings = get_settings()


class FieldCorrectionRequest(BaseModel):
    field_value: str
    reason: str = "Human verification correction"


class ClassificationOverrideRequest(BaseModel):
    category_code: str
    reason: str = "Authorized category override"


class BulkActionRequest(BaseModel):
    document_ids: List[str]
    action: str  # reprocess, archive, assign_submission
    submission_id: Optional[str] = None


def _doc_dict(d: Document) -> dict:
    return {
        "id": d.id,
        "tenant_id": d.tenant_id,
        "workspace_id": d.workspace_id,
        "submission_id": d.submission_id,
        "batch_id": d.batch_id,
        "filename": d.filename,
        "original_filename": d.original_filename,
        "mime_type": d.mime_type,
        "file_size_bytes": d.file_size_bytes,
        "sha256_hash": d.sha256_hash,
        "category_code": d.category_code,
        "classification_confidence": d.classification_confidence,
        "classification_rationale": d.classification_rationale,
        "processing_status": d.processing_status,
        "ocr_status": d.ocr_status,
        "extraction_status": d.extraction_status,
        "review_status": d.review_status,
        "page_count": d.page_count,
        "language": d.language,
        "retention_policy": d.retention_policy,
        "metadata": d.metadata_json or {},
        "version_number": d.version_number,
        "is_demo": d.is_demo,
        "created_at": d.created_at.isoformat() if d.created_at else None,
        "updated_at": d.updated_at.isoformat() if d.updated_at else None,
    }


def _resolve_workspace(db: Session, user: User, workspace_id: Optional[str]) -> Workspace:
    if workspace_id:
        ws = db.query(Workspace).filter(Workspace.id == workspace_id, Workspace.tenant_id == user.tenant_id).first()
        if not ws:
            raise HTTPException(status_code=404, detail="Workspace not found in tenant")
        return ws
    ws = db.query(Workspace).filter(Workspace.tenant_id == user.tenant_id).first()
    if not ws:
        raise HTTPException(status_code=400, detail="No workspace configured for tenant")
    return ws


async def _ingest_single_file(
    db: Session,
    user: User,
    upload: UploadFile,
    *,
    submission_id: Optional[str],
    workspace_id: Optional[str],
    batch_id: Optional[str] = None,
    notes: str = "",
) -> dict:
    event_bus.publish("DOCUMENT_UPLOAD_STARTED", user.tenant_id, {"filename": upload.filename})
    ws = _resolve_workspace(db, user, workspace_id)

    clean_name = sanitize_filename(upload.filename or "upload.bin")
    ext = Path(clean_name).suffix.lower()
    event_bus.publish("DOCUMENT_VALIDATION_STARTED", user.tenant_id, {"filename": clean_name})

    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        event_bus.publish("DOCUMENT_VALIDATION_FAILED", user.tenant_id, {"filename": clean_name, "reason": f"Unsupported file extension {ext}"})
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Allowed: {', '.join(sorted(ALLOWED_UPLOAD_EXTENSIONS))}",
        )

    raw_bytes = await upload.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(raw_bytes) == 0:
        event_bus.publish("DOCUMENT_VALIDATION_FAILED", user.tenant_id, {"filename": clean_name, "reason": "Empty file"})
        raise HTTPException(status_code=400, detail="Uploaded file is empty (0 bytes).")
    if len(raw_bytes) > max_bytes:
        event_bus.publish("DOCUMENT_VALIDATION_FAILED", user.tenant_id, {"filename": clean_name, "reason": "Exceeds size limit"})
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.MAX_UPLOAD_SIZE_MB}MB upload limit.")

    if submission_id:
        sub = db.query(Submission).filter(Submission.id == submission_id, Submission.tenant_id == user.tenant_id).first()
        if not sub:
            raise HTTPException(status_code=404, detail="Associated submission not found in tenant.")

    doc_uuid = str(uuid.uuid4())
    rel_path = f"uploads/{user.tenant_id}/{doc_uuid}_{clean_name}"
    target_path = safe_storage_path(rel_path)
    target_path.parent.mkdir(parents=True, exist_ok=True)
    target_path.write_bytes(raw_bytes)

    digest = compute_sha256(target_path)
    existing_dup = (
        db.query(Document)
        .filter(Document.tenant_id == user.tenant_id, Document.sha256_hash == digest)
        .first()
    )

    doc = Document(
        id=doc_uuid,
        tenant_id=user.tenant_id,
        workspace_id=ws.id,
        submission_id=submission_id,
        batch_id=batch_id,
        owner_user_id=user.id,
        filename=clean_name,
        original_filename=upload.filename or clean_name,
        mime_type=upload.content_type or "application/octet-stream",
        file_size_bytes=len(raw_bytes),
        sha256_hash=digest,
        storage_path=rel_path,
        metadata_json={"notes": notes, "uploaded_by": user.email},
        is_demo=ws.is_demo,
    )
    db.add(doc)
    db.flush()

    db.add(
        DocumentVersion(
            document_id=doc.id,
            version_number=1,
            sha256_hash=digest,
            storage_path=rel_path,
            uploaded_by_user_id=user.id,
            change_note=notes or "Initial upload",
        )
    )
    event_bus.publish("DOCUMENT_STORED", user.tenant_id, {"document_id": doc.id, "filename": clean_name})
    event_bus.publish("PROCESSING_JOB_QUEUED", user.tenant_id, {"document_id": doc.id})

    process_document_pipeline(db, doc, target_path, actor_user_id=user.id, actor_email=user.email)
    return {
        "document": _doc_dict(doc),
        "duplicate_warning": bool(existing_dup),
        "duplicate_of": existing_dup.original_filename if existing_dup else None,
    }


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_single_document(
    file: UploadFile = File(...),
    submission_id: Optional[str] = Form(None),
    workspace_id: Optional[str] = Form(None),
    notes: str = Form(""),
    current_user: User = Depends(require_roles("admin", "broker_ops", "underwriter", "qc_analyst")),
    db: Session = Depends(get_db),
):
    result = await _ingest_single_file(
        db,
        current_user,
        file,
        submission_id=submission_id or None,
        workspace_id=workspace_id or None,
        notes=notes,
    )
    db.commit()
    return result


@router.post("/bulk-upload", status_code=status.HTTP_201_CREATED)
async def upload_bulk_documents(
    files: List[UploadFile] = File(...),
    submission_id: Optional[str] = Form(None),
    workspace_id: Optional[str] = Form(None),
    current_user: User = Depends(require_roles("admin", "broker_ops", "underwriter", "qc_analyst")),
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(status_code=400, detail="At least one file is required for bulk upload.")

    batch_id = f"BATCH-{uuid.uuid4().hex[:8].upper()}"
    results = []
    succeeded = 0
    failed = 0

    for idx, upload in enumerate(files, start=1):
        task = Task(
            tenant_id=current_user.tenant_id,
            batch_id=batch_id,
            task_type="bulk_document_ingest",
            status="running",
            progress_pct=25,
            station_index=idx,
        )
        db.add(task)
        db.flush()
        try:
            res = await _ingest_single_file(
                db,
                current_user,
                upload,
                submission_id=submission_id or None,
                workspace_id=workspace_id or None,
                batch_id=batch_id,
            )
            task.document_id = res["document"]["id"]
            task.status = "completed"
            task.progress_pct = 100
            task.result_json = {"filename": upload.filename, "category": res["document"]["category_code"]}
            succeeded += 1
            results.append({"station": idx, "task_id": task.id, "filename": upload.filename, "status": "completed", "document": res["document"]})
        except HTTPException as exc:
            task.status = "failed"
            task.progress_pct = 0
            task.error_message = str(exc.detail)
            failed += 1
            results.append({"station": idx, "task_id": task.id, "filename": upload.filename, "status": "failed", "error": str(exc.detail)})
        except Exception as exc:
            task.status = "failed"
            task.progress_pct = 0
            task.error_message = str(exc)
            failed += 1
            results.append({"station": idx, "task_id": task.id, "filename": upload.filename, "status": "failed", "error": str(exc)})

    batch_status = "completed" if failed == 0 else ("failed" if succeeded == 0 else "partial_success")
    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="document.bulk_upload",
        resource_type="batch",
        resource_id=batch_id,
        action="bulk_ingest",
        after={"status": batch_status, "succeeded": succeeded, "failed": failed},
    )
    db.commit()
    return {
        "batch_id": batch_id,
        "status": batch_status,
        "total": len(files),
        "succeeded": succeeded,
        "failed": failed,
        "items": results,
    }


@router.get("/tasks")
def list_tasks(
    batch_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Task).filter(Task.tenant_id == current_user.tenant_id)
    if batch_id:
        q = q.filter(Task.batch_id == batch_id)
    rows = q.order_by(Task.created_at.desc()).limit(100).all()
    return {
        "items": [
            {
                "id": t.id,
                "batch_id": t.batch_id,
                "document_id": t.document_id,
                "task_type": t.task_type,
                "status": t.status,
                "progress_pct": t.progress_pct,
                "station_index": t.station_index,
                "error_message": t.error_message,
                "result": t.result_json or {},
                "created_at": t.created_at.isoformat() if t.created_at else None,
            }
            for t in rows
        ]
    }


@router.post("/tasks/{task_id}/cancel")
def cancel_task(
    task_id: str,
    current_user: User = Depends(require_roles("admin", "broker_ops", "qc_analyst")),
    db: Session = Depends(get_db),
):
    task = db.query(Task).filter(Task.id == task_id, Task.tenant_id == current_user.tenant_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.status == "completed":
        return {"id": task.id, "status": task.status, "message": "Task already completed."}
    task.status = "cancelled"
    db.commit()
    return {"id": task.id, "status": "cancelled"}


@router.post("/tasks/{task_id}/retry")
def retry_task(
    task_id: str,
    current_user: User = Depends(require_roles("admin", "broker_ops", "qc_analyst")),
    db: Session = Depends(get_db),
):
    task = db.query(Task).filter(Task.id == task_id, Task.tenant_id == current_user.tenant_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if not task.document_id:
        raise HTTPException(status_code=400, detail="Cannot retry a failed intake task without a stored file; please re-upload the invalid file.")
    doc = db.query(Document).filter(Document.id == task.document_id, Document.tenant_id == current_user.tenant_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    fpath = safe_storage_path(doc.storage_path)
    process_document_pipeline(db, doc, fpath, actor_user_id=current_user.id, actor_email=current_user.email)
    task.status = "completed"
    task.progress_pct = 100
    task.error_message = ""
    db.commit()
    return {"id": task.id, "status": "completed", "document": _doc_dict(doc)}


@router.get("")
def list_documents(
    search: str = "",
    category: str = "",
    status_filter: str = Query("", alias="status"),
    submission_id: str = "",
    workspace_id: str = "",
    sort_by: str = "created_at",
    sort_dir: str = "desc",
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Document).filter(Document.tenant_id == current_user.tenant_id)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(Document.original_filename.ilike(like) | Document.category_code.ilike(like))
    if category:
        q = q.filter(Document.category_code == category)
    if status_filter:
        q = q.filter(Document.processing_status == status_filter)
    if submission_id:
        q = q.filter(Document.submission_id == submission_id)
    if workspace_id:
        q = q.filter(Document.workspace_id == workspace_id)

    sort_col = getattr(Document, sort_by, Document.created_at)
    q = q.order_by(sort_col.asc() if sort_dir == "asc" else sort_col.desc())

    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": [_doc_dict(d) for d in items],
    }


@router.post("/bulk-action")
def bulk_document_action(
    payload: BulkActionRequest,
    current_user: User = Depends(require_roles("admin", "broker_ops", "qc_analyst", "underwriter")),
    db: Session = Depends(get_db),
):
    docs = (
        db.query(Document)
        .filter(Document.tenant_id == current_user.tenant_id, Document.id.in_(payload.document_ids))
        .all()
    )
    processed = 0
    for d in docs:
        if payload.action == "reprocess":
            fpath = safe_storage_path(d.storage_path)
            if fpath.exists():
                process_document_pipeline(db, d, fpath, actor_user_id=current_user.id, actor_email=current_user.email)
                processed += 1
        elif payload.action == "assign_submission" and payload.submission_id:
            d.submission_id = payload.submission_id
            processed += 1
    db.commit()
    return {"action": payload.action, "updated_count": processed}


@router.get("/{document_id}")
def get_document_detail(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.tenant_id == current_user.tenant_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    pages = db.query(DocumentPage).filter(DocumentPage.document_id == doc.id).order_by(DocumentPage.page_number).all()
    fields = db.query(ExtractedField).filter(ExtractedField.document_id == doc.id).order_by(ExtractedField.source_page).all()
    versions = db.query(DocumentVersion).filter(DocumentVersion.document_id == doc.id).order_by(DocumentVersion.version_number.desc()).all()
    evidences = db.query(Evidence).filter(Evidence.document_id == doc.id).all()

    return {
        "document": _doc_dict(doc),
        "pages": [
            {
                "id": p.id,
                "page_number": p.page_number,
                "ocr_text": p.ocr_text,
                "ocr_confidence": p.ocr_confidence,
                "ocr_engine": p.ocr_engine,
                "quality_flag": p.quality_flag,
                "width_px": p.width_px,
                "height_px": p.height_px,
                "spans": p.spans_json or [],
            }
            for p in pages
        ],
        "fields": [
            {
                "id": f.id,
                "field_key": f.field_key,
                "field_label": f.field_label,
                "field_value": f.field_value,
                "normalized_value": f.normalized_value,
                "field_type": f.field_type,
                "confidence": f.confidence,
                "source_page": f.source_page,
                "bbox": f.bbox_json,
                "evidence_text": f.evidence_text,
                "validation_status": f.validation_status,
                "review_status": f.review_status,
                "history": f.history_json or [],
            }
            for f in fields
        ],
        "versions": [
            {
                "version_number": v.version_number,
                "sha256_hash": v.sha256_hash,
                "change_note": v.change_note,
                "created_at": v.created_at.isoformat() if v.created_at else None,
            }
            for v in versions
        ],
        "evidences": [
            {"id": e.id, "page_number": e.page_number, "snippet": e.snippet, "bbox": e.bbox_json}
            for e in evidences
        ],
    }


@router.get("/{document_id}/file")
def download_document_file(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.tenant_id == current_user.tenant_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    target = safe_storage_path(doc.storage_path)
    if not target.exists():
        raise HTTPException(status_code=404, detail="Stored file artifact missing")
    return FileResponse(path=str(target), media_type=doc.mime_type, filename=doc.original_filename)


@router.patch("/{document_id}/fields/{field_id}")
def correct_extracted_field(
    document_id: str,
    field_id: str,
    payload: FieldCorrectionRequest,
    current_user: User = Depends(require_roles("admin", "qc_analyst", "underwriter")),
    db: Session = Depends(get_db),
):
    field = (
        db.query(ExtractedField)
        .filter(
            ExtractedField.id == field_id,
            ExtractedField.document_id == document_id,
            ExtractedField.tenant_id == current_user.tenant_id,
        )
        .first()
    )
    if not field:
        raise HTTPException(status_code=404, detail="Extracted field not found")

    prev_val = field.field_value
    history = list(field.history_json or [])
    history.append({
        "previous_value": prev_val,
        "new_value": payload.field_value,
        "reviewer": current_user.email,
        "reason": payload.reason,
    })
    field.field_value = payload.field_value
    field.normalized_value = payload.field_value.strip()
    field.review_status = "human_corrected"
    field.validation_status = "valid"
    field.corrected_by_user_id = current_user.id
    field.history_json = history

    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="field.corrected",
        resource_type="extracted_field",
        resource_id=field.id,
        action="correct_field",
        before={"field_key": field.field_key, "value": prev_val},
        after={"field_key": field.field_key, "value": payload.field_value, "reason": payload.reason},
        evidence_ref=field.evidence_text,
    )
    db.commit()
    return {
        "id": field.id,
        "field_value": field.field_value,
        "normalized_value": field.normalized_value,
        "review_status": field.review_status,
        "history": field.history_json,
    }


@router.post("/{document_id}/classify")
def run_or_override_classification(
    document_id: str,
    payload: Optional[ClassificationOverrideRequest] = None,
    current_user: User = Depends(require_roles("admin", "qc_analyst", "underwriter", "broker_ops")),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.tenant_id == current_user.tenant_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    prev = {"category_code": doc.category_code, "confidence": doc.classification_confidence}
    if payload and payload.category_code:
        doc.category_code = payload.category_code
        doc.classification_confidence = 1.0
        doc.classification_rationale = f"Human override by {current_user.email}: {payload.reason}"
        doc.review_status = "classified_verified"
    else:
        pages = db.query(DocumentPage).filter(DocumentPage.document_id == doc.id).all()
        full_text = "\n".join(p.ocr_text for p in pages)
        code, conf, rationale = classify_document_text(full_text, doc.original_filename)
        doc.category_code = code
        doc.classification_confidence = conf
        doc.classification_rationale = rationale

    record_audit_event(
        db,
        tenant_id=current_user.tenant_id,
        actor_user_id=current_user.id,
        actor_email=current_user.email,
        event_type="document.classified",
        resource_type="document",
        resource_id=doc.id,
        action="classify",
        before=prev,
        after={"category_code": doc.category_code, "confidence": doc.classification_confidence},
    )
    db.commit()
    return {"document": _doc_dict(doc)}


@router.post("/{document_id}/reprocess")
def reprocess_document(
    document_id: str,
    current_user: User = Depends(require_roles("admin", "qc_analyst", "underwriter", "broker_ops")),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.tenant_id == current_user.tenant_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    fpath = safe_storage_path(doc.storage_path)
    if not fpath.exists():
        raise HTTPException(status_code=404, detail="Document binary not found")
    process_document_pipeline(db, doc, fpath, actor_user_id=current_user.id, actor_email=current_user.email)
    db.commit()
    return {"document": _doc_dict(doc)}
