"""Quality Control, Field Verification, and Exception Management routes."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import ExceptionItem, ExtractedField, User, get_db
from ..services.audit_service import record_audit
from ..services.auth_service import get_current_user
from ..services.event_bus import event_bus

router = APIRouter(prefix="/qc", tags=["Quality Control"])


class FieldQCUpdate(BaseModel):
    qc_status: str  # verified, corrected
    corrected_value: str | None = None
    validation_note: str | None = None


class ExceptionCreate(BaseModel):
    submission_id: str
    document_id: str | None = None
    title: str
    severity: str = "medium"
    category: str = "manual_qc_flag"
    description: str


class ExceptionResolve(BaseModel):
    status: str  # investigating, resolved
    resolution_notes: str


@router.get("/queue")
def get_qc_queue(submission_id: str | None = None, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(ExtractedField)
    if submission_id:
        q = q.filter(ExtractedField.submission_id == submission_id)
    fields = q.all()
    return [
        {
            "id": f.id,
            "document_id": f.document_id,
            "submission_id": f.submission_id,
            "field_name": f.field_name,
            "field_label": f.field_label,
            "field_value": f.field_value,
            "confidence": f.confidence,
            "page_number": f.page_number,
            "bbox": {"x": f.bbox_x, "y": f.bbox_y, "w": f.bbox_w, "h": f.bbox_h},
            "validation_status": f.validation_status,
            "validation_note": f.validation_note,
            "qc_status": f.qc_status,
            "corrected_value": f.corrected_value,
            "corrected_by": f.corrected_by,
        }
        for f in fields
    ]


@router.patch("/fields/{field_id}")
def update_field_qc(field_id: str, body: FieldQCUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    fld = db.query(ExtractedField).filter(ExtractedField.id == field_id).first()
    if not fld:
        raise HTTPException(status_code=404, detail="Extracted field not found")

    fld.qc_status = body.qc_status
    if body.corrected_value is not None:
        fld.corrected_value = body.corrected_value
        fld.field_value = body.corrected_value
        fld.corrected_by = user.full_name
        fld.validation_status = "valid"
    if body.validation_note is not None:
        fld.validation_note = body.validation_note
    if body.qc_status == "verified":
        fld.validation_status = "valid"
    db.commit()

    record_audit(
        db, user.id, user.full_name, f"qc_field_{body.qc_status}", "extracted_field", fld.id,
        {"field_name": fld.field_name, "value": fld.field_value},
    )
    event_bus.publish_sync(
        "evidence_verified",
        "Uncle",
        "success",
        f"Uncle confirmed evidence verification for {fld.field_label}.",
        {"field_id": fld.id},
    )
    return {"id": fld.id, "qc_status": fld.qc_status, "field_value": fld.field_value, "corrected_by": fld.corrected_by}


@router.get("/exceptions")
def list_exceptions(status: str | None = None, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(ExceptionItem)
    if status and status != "all":
        q = q.filter(ExceptionItem.status == status)
    rows = q.order_by(ExceptionItem.created_at.desc()).all()
    return [
        {
            "id": e.id,
            "submission_id": e.submission_id,
            "document_id": e.document_id,
            "title": e.title,
            "severity": e.severity,
            "category": e.category,
            "description": e.description,
            "status": e.status,
            "assigned_to": e.assigned_to,
            "resolution_notes": e.resolution_notes,
            "created_at": e.created_at.isoformat() if e.created_at else "",
            "resolved_at": e.resolved_at.isoformat() if e.resolved_at else None,
        }
        for e in rows
    ]


@router.post("/exceptions", status_code=201)
def create_exception(body: ExceptionCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exc = ExceptionItem(
        id=f"exc_{uuid.uuid4().hex[:12]}",
        submission_id=body.submission_id,
        document_id=body.document_id,
        title=body.title,
        severity=body.severity,
        category=body.category,
        description=body.description,
        status="open",
        assigned_to="Jade Chan (QC Queue)",
    )
    db.add(exc)
    db.commit()
    record_audit(db, user.id, user.full_name, "exception_created", "exception", exc.id, {"title": exc.title})
    event_bus.publish_sync(
        "qc_exception_detected",
        "Jackie Chan",
        "searching",
        f"Jackie & Jade opened QC investigation: {exc.title}",
        {"exception_id": exc.id},
    )
    return {"id": exc.id, "status": exc.status}


@router.patch("/exceptions/{exception_id}")
def resolve_exception(exception_id: str, body: ExceptionResolve, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exc = db.query(ExceptionItem).filter(ExceptionItem.id == exception_id).first()
    if not exc:
        raise HTTPException(status_code=404, detail="Exception not found")
    exc.status = body.status
    exc.resolution_notes = body.resolution_notes
    if body.status == "resolved":
        exc.resolved_at = datetime.now(timezone.utc)
    db.commit()
    record_audit(db, user.id, user.full_name, f"exception_{body.status}", "exception", exc.id, {"notes": body.resolution_notes})
    event_bus.publish_sync(
        "evidence_verified",
        "Uncle",
        "success",
        f"Exception '{exc.title}' updated to {body.status}.",
        {"exception_id": exc.id},
    )
    return {"id": exc.id, "status": exc.status, "resolution_notes": exc.resolution_notes}
