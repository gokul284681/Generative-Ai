import os
import hashlib
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pypdf import PdfReader

from app.core.config import settings
from app.core.database import get_db
from app.core.security import sanitize_filename, scan_for_prompt_injection
from app.core.logging import logger
from app.models.document import Document, DocumentChunk, IngestionJob
from app.models.audit import AuditEvent
from app.schemas.document import DocumentResponse, DocumentChunkResponse
from app.services.rag.chunker import chunk_text
from app.services.ai.provider import get_ai_provider

router = APIRouter(prefix="/documents", tags=["Data Intelligence"])

ai_provider = get_ai_provider()

def extract_text_from_file(file_path: str, ext: str) -> str:
    """Extracts raw text content across supported document formats."""
    text_content = ""
    try:
        if ext == ".pdf":
            reader = PdfReader(file_path)
            for i, page in enumerate(reader.pages, start=1):
                page_text = page.extract_text() or ""
                text_content += f"\n--- Page {i} ---\n" + page_text
        elif ext == ".csv":
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text_content = f.read()
        elif ext == ".docx":
            import docx
            doc = docx.Document(file_path)
            text_content = "\n".join([p.text for p in doc.paragraphs if p.text])
        else: # .txt, .json
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text_content = f.read()
    except Exception as e:
        logger.error(f"Error parsing file {file_path}: {str(e)}")
        text_content = f"[Extracted from filename: {os.path.basename(file_path)}]"
    
    return text_content.strip()

@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    problem_id: Optional[str] = Form(None),
    document_type: Optional[str] = Form("INVOICE"),
    db: Session = Depends(get_db)
):
    """
    Module 4: Data Intelligence
    Uploads, validates, parses, chunks, and indexes documents (PDF, CSV, JSON, TXT, DOCX).
    """
    clean_filename = sanitize_filename(file.filename or "uploaded_doc")
    ext = os.path.splitext(clean_filename)[1].lower()

    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{ext}'. Allowed: {', '.join(settings.ALLOWED_EXTENSIONS)}"
        )

    # Read content and compute SHA256 checksum
    content_bytes = await file.read()
    if len(content_bytes) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size ({settings.MAX_UPLOAD_SIZE_BYTES / (1024*1024)} MB)"
        )

    checksum = hashlib.sha256(content_bytes).hexdigest()

    # Save to upload directory
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    dest_path = os.path.join(settings.UPLOAD_DIR, f"{checksum[:10]}_{clean_filename}")
    with open(dest_path, "wb") as f:
        f.write(content_bytes)

    # Extract text
    raw_text = extract_text_from_file(dest_path, ext)

    # Security Scan for prompt injection
    sec_scan = scan_for_prompt_injection(raw_text)

    # Create document record
    doc = Document(
        problem_id=problem_id,
        filename=clean_filename,
        file_path=dest_path,
        file_size_bytes=len(content_bytes),
        mime_type=file.content_type or "application/octet-stream",
        checksum_sha256=checksum,
        document_type=document_type or "INVOICE",
        status="PARSING",
        metadata_json={
            "security_scan": sec_scan,
            "raw_text_preview": raw_text[:300]
        }
    )
    db.add(doc)
    db.flush()

    # Create ingestion job
    job = IngestionJob(
        document_id=doc.id,
        status="PROCESSING",
        stage="CHUNKING"
    )
    db.add(job)

    # Chunk and embed
    chunks_data = chunk_text(raw_text)
    doc_chunks = []
    for c_info in chunks_data:
        emb = ai_provider.get_embedding(c_info["content"])
        chunk = DocumentChunk(
            document_id=doc.id,
            chunk_index=c_info["chunk_index"],
            content=c_info["content"],
            page_number=c_info["page_number"],
            section_heading=c_info["section_heading"],
            token_count=c_info["token_count"],
            embedding_json=emb
        )
        doc_chunks.append(chunk)
        db.add(chunk)

    doc.status = "INDEXED"
    job.status = "COMPLETED"
    job.stage = "DONE"

    # Audit event
    audit = AuditEvent(
        actor="operator",
        role="operator",
        action="UPLOAD_DOCUMENT",
        resource_type="DOCUMENT",
        resource_id=doc.id,
        details_json={"filename": doc.filename, "size_bytes": doc.file_size_bytes, "chunks_count": len(doc_chunks)}
    )
    db.add(audit)

    db.commit()
    db.refresh(doc)
    return doc

@router.get("", response_model=List[DocumentResponse])
def list_documents(problem_id: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Document)
    if problem_id:
        query = query.filter(Document.problem_id == problem_id)
    return query.order_by(Document.created_at.desc()).all()

@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc
