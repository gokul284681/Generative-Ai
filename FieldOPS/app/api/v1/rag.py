from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.document import RAGQueryRequest, RAGQueryResult
from app.services.rag.retriever import hybrid_retriever
from app.core.security import scan_for_prompt_injection

router = APIRouter(prefix="/rag", tags=["Hybrid Retrieval & Grounding"])

@router.post("/query", response_model=RAGQueryResult)
def query_rag(request: RAGQueryRequest, db: Session = Depends(get_db)):
    """
    Module 5: Hybrid RAG Query
    Fuses BM25 and vector search with RRF, checks grounding, and provides source citations.
    """
    # Security check on query
    sec_scan = scan_for_prompt_injection(request.query)
    if not sec_scan["is_safe"]:
        return RAGQueryResult(
            query=request.query,
            answer="Security Warning: Malicious prompt injection or adversarial pattern detected in query. Processing halted.",
            retrieved_chunks=[],
            confidence_score=0.0,
            citations=[],
            groundedness_verified=False,
            missing_evidence="Query violated prompt safety constraints."
        )

    result = hybrid_retriever.query_with_grounding(
        db=db,
        query=request.query,
        problem_id=request.problem_id,
        top_k=request.top_k
    )
    return RAGQueryResult(**result)
