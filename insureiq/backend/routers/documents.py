"""Document Intake, Batch ZIP Upload, Classification, OCR, Extraction & Viewer Streaming."""

from __future__ import annotations

from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ..database import Document, ExtractedField, Submission, User, get_db
from ..services.auth_service import get_current_user
from ..services.event_bus import event_bus
from ..services.processing_service import ingest_file_bytes

router = APIRouter(prefix="/documents", tags=["Documents"])


def _serialize_doc(d: Document, fields: list[ExtractedField] | None = None) -> dict:
    return {
        "id": d.id,
        "submission_id": d.submission_id,
        "filename": d.filename,
        "content_type": d.content_type,
        "file_size": d.file_size,
        "sha256_hash": d.sha256_hash,
        "is_duplicate": d.is_duplicate,
        "duplicate_of_id": d.duplicate_of_id,
        "category": d.category,
        "classification_confidence": d.classification_confidence,
        "processing_status": d.processing_status,
        "page_count": d.page_count,
        "ocr_text": d.ocr_text,
        "created_at": d.created_at.isoformat() if d.created_at else "",
        "extracted_fields": [
            {
                "id": f.id,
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
            for f in (fields if fields is not None else d.extracted_fields)
        ],
    }


@router.get("")
def list_documents(submission_id: str | None = None, category: str | None = None, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    q = db.query(Document)
    if submission_id:
        q = q.filter(Document.submission_id == submission_id)
    if category and category != "all":
        q = q.filter(Document.category == category)
    docs = q.order_by(Document.created_at.desc()).all()
    return [_serialize_doc(d) for d in docs]


@router.post("/upload", status_code=201)
async def upload_document(
    submission_id: str = Form(...),
    files: list[UploadFile] = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Target submission not found")

    event_bus.publish_sync(
        "document_uploaded",
        "Jerry Mouse",
        "searching",
        f"Jerry received {len(files)} file(s) for {sub.submission_number} and started OCR & classification.",
        {"submission_id": submission_id},
    )

    ingested: list[Document] = []
    for f in files:
        raw = await f.read()
        ingested.extend(
            ingest_file_bytes(
                db=db,
                submission=sub,
                filename=f.filename or "upload.bin",
                content_type=f.content_type or "application/octet-stream",
                raw=raw,
                actor_id=user.id,
                actor_name=user.full_name,
            )
        )
    return {"uploaded_count": len(ingested), "documents": [_serialize_doc(d) for d in ingested]}


@router.get("/{document_id}")
def get_document(document_id: str, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return _serialize_doc(doc)


@router.get("/{document_id}/content")
def get_document_content(document_id: str, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    path = Path(doc.storage_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Document binary not found on disk")
    return FileResponse(path, media_type=doc.content_type or "application/pdf", filename=doc.filename)
