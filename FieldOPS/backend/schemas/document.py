from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
import datetime

class ExtractedFieldResponse(BaseModel):
    id: str
    field_name: str
    field_value: Optional[str] = None
    confidence: float
    is_missing: bool
    requires_human_review: bool
    citation_page: int
    citation_snippet: Optional[str] = None
    validation_status: str

    class Config:
        from_attributes = True

class DocumentChunkResponse(BaseModel):
    id: str
    chunk_index: int
    page_number: int
    content: str
    token_count: int
    metadata_json: Dict[str, Any]

    class Config:
        from_attributes = True

class DocumentResponse(BaseModel):
    id: str
    filename: str
    file_type: str
    file_size_bytes: int
    checksum_sha256: str
    category: str
    status: str
    confidence_score: float
    has_anomalies: bool
    metadata_json: Dict[str, Any]
    created_at: datetime.datetime
    extracted_fields: List[ExtractedFieldResponse] = []

    class Config:
        from_attributes = True

class DocumentUploadResponse(BaseModel):
    document_id: str
    filename: str
    checksum_sha256: str
    file_size_bytes: int
    status: str
    message: str
