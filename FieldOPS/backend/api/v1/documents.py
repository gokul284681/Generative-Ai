import os
import uuid
import shutil
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlalchemy.orm import Session

from backend.core.database import get_db
from backend.core.config import settings
from backend.models.document import Document, DocumentChunk, ExtractedField
from backend.schemas.document import DocumentResponse, DocumentUploadResponse
from backend.services.data_intelligence import DataIntelligenceService
from backend.services.synthetic_data_generator import SyntheticDataGenerator
from backend.services.token_cost_service import TokenCostService

router = APIRouter(prefix="/documents", tags=["Data Intelligence & Documents"])

@router.get("", response_model=List[DocumentResponse])
def list_documents(db: Session = Depends(get_db)):
    """Lists all registered documents."""
    return db.query(Document).order_by(Document.created_at.desc()).all()

@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, db: Session = Depends(get_db)):
    """Retrieves document details with extracted fields and confidence scores."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Securely uploads and registers a document with checksum and validation."""
    filename = Path(file.filename).name
    ext = Path(filename).suffix.lower()

    if ext not in DataIntelligenceService.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file extension '{ext}'. Allowed: {list(DataIntelligenceService.ALLOWED_EXTENSIONS)}"
        )

    temp_id = str(uuid.uuid4())
    stored_path = settings.UPLOAD_PATH / f"{temp_id}_{filename}"

    with open(stored_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    valid, msg, checksum, size = DataIntelligenceService.validate_file(stored_path)
    if not valid:
        if stored_path.exists():
            stored_path.unlink()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    raw_text, _ = DataIntelligenceService.extract_text(stored_path)

    doc = Document(
        id=temp_id,
        filename=filename,
        file_type=ext.lstrip("."),
        file_size_bytes=size,
        checksum_sha256=checksum,
        category="unknown",
        status="RECEIVED",
        confidence_score=0.0,
        storage_path=str(stored_path),
        raw_text=raw_text,
        metadata_json={"source": "user_upload"}
    )
    db.add(doc)
    db.commit()

    TokenCostService.record_audit_event(
        db=db,
        action="DOCUMENT_UPLOAD",
        resource_type="Document",
        resource_id=doc.id,
        details={"filename": filename, "checksum": checksum, "size_bytes": size}
    )

    return DocumentUploadResponse(
        document_id=doc.id,
        filename=doc.filename,
        checksum_sha256=doc.checksum_sha256,
        file_size_bytes=doc.file_size_bytes,
        status=doc.status,
        message="Document uploaded, validated, and registered successfully."
    )

@router.post("/generate-synthetic", response_model=List[DocumentResponse])
def generate_synthetic_documents(
    count: int = 12,
    db: Session = Depends(get_db)
):
    """Generates complex realistic synthetic documents with real ReportLab PDFs and edge cases."""
    docs = SyntheticDataGenerator.generate_suite(db=db, count=count)
    TokenCostService.record_audit_event(
        db=db,
        action="SYNTHETIC_DATA_GENERATION",
        resource_type="SyntheticDataset",
        resource_id="suite_v1",
        details={"generated_count": len(docs)}
    )
    return docs

@router.get("/{document_id}/rag-search")
def rag_search_document(
    document_id: str,
    query: str,
    top_k: int = 3,
    db: Session = Depends(get_db)
):
    """Executes hybrid RAG search against document chunks using BM25 + Vector + RRF."""
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    chunks_data = [
        {
            "chunk_index": c.chunk_index,
            "page_number": c.page_number,
            "content": c.content,
            "embedding": c.embedding_vector
        }
        for c in doc.chunks
    ]
    if not chunks_data and doc.raw_text:
        # Generate on the fly if not indexed yet
        chunks_data = DataIntelligenceService.chunk_document(doc.raw_text, [{"page_number": 1, "text": doc.raw_text}])

    results = DataIntelligenceService.hybrid_search(query=query, chunks=chunks_data, top_k=top_k)
    return {
        "document_id": document_id,
        "query": query,
        "top_k": top_k,
        "results": results
    }
