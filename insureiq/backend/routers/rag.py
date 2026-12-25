"""InsureIQ AI Assistant & Evidence-Grounded RAG routes."""

from __future__ import annotations

from pydantic import BaseModel
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import KnowledgeChunk, User, get_db
from ..services.audit_service import record_audit
from ..services.auth_service import get_current_user
from ..services.rag_service import answer_with_rag, retrieve_evidence

router = APIRouter(prefix="/rag", tags=["InsureIQ AI Assistant & RAG"])


class RagQueryRequest(BaseModel):
    query: str
    submission_id: str | None = None


@router.post("/query")
async def query_assistant(body: RagQueryRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = await answer_with_rag(db, body.query, submission_id=body.submission_id)
    record_audit(
        db,
        user.id,
        user.full_name,
        "rag_assistant_query",
        "knowledge_base",
        body.submission_id or "global",
        {"query": body.query[:120], "citations": len(result["citations"])},
    )
    return result


@router.get("/evidence")
def search_evidence(q: str, submission_id: str | None = None, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"query": q, "results": retrieve_evidence(db, q, submission_id=submission_id, top_k=8)}


@router.get("/chunks")
def list_knowledge_chunks(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    rows = db.query(KnowledgeChunk).order_by(KnowledgeChunk.created_at.desc()).limit(50).all()
    return [
        {
            "id": c.id,
            "submission_id": c.submission_id,
            "document_id": c.document_id,
            "source_title": c.source_title,
            "page_number": c.page_number,
            "category": c.category,
            "content": c.content,
        }
        for c in rows
    ]
