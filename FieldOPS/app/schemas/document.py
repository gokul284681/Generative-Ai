from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel

class DocumentChunkResponse(BaseModel):
    id: str
    chunk_index: int
    content: str
    page_number: int
    section_heading: Optional[str] = None
    token_count: int

    class Config:
        from_attributes = True

class DocumentResponse(BaseModel):
    id: str
    problem_id: Optional[str] = None
    filename: str
    file_path: str
    file_size_bytes: int
    mime_type: str
    checksum_sha256: str
    document_type: str
    page_count: int
    status: str
    extracted_fields: Optional[Dict[str, Any]] = None
    metadata_json: Optional[Dict[str, Any]] = None
    created_at: datetime
    chunks: List[DocumentChunkResponse] = []

    class Config:
        from_attributes = True

class RAGQueryRequest(BaseModel):
    query: str
    problem_id: Optional[str] = None
    top_k: int = 5
    enable_grounding_check: bool = True

class RAGQueryResult(BaseModel):
    query: str
    answer: str
    retrieved_chunks: List[Dict[str, Any]]
    confidence_score: float
    citations: List[Dict[str, Any]]
    groundedness_verified: bool
    missing_evidence: Optional[str] = None
