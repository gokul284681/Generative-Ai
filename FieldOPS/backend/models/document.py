import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, Text, DateTime, JSON, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from backend.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Document(Base):
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False) # pdf, csv, json, txt
    file_size_bytes = Column(Integer, nullable=False)
    checksum_sha256 = Column(String(64), nullable=False)
    category = Column(String(100), default="unknown") # invoice, service_order, compliance, claim
    status = Column(String(50), default="RECEIVED") # RECEIVED, PARSED, INDEXED, EXTRACTED, REVIEW_REQUIRED, APPROVED, SYNCED, FAILED
    confidence_score = Column(Float, default=0.0)
    storage_path = Column(String(500), nullable=False)
    raw_text = Column(Text, nullable=True)
    metadata_json = Column(JSON, default=dict)
    has_anomalies = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")
    extracted_fields = relationship("ExtractedField", back_populates="document", cascade="all, delete-orphan")

class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    chunk_index = Column(Integer, nullable=False)
    page_number = Column(Integer, default=1)
    content = Column(Text, nullable=False)
    embedding_vector = Column(JSON, nullable=True) # list of floats
    token_count = Column(Integer, default=0)
    metadata_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    document = relationship("Document", back_populates="chunks")

class ExtractedField(Base):
    __tablename__ = "extracted_fields"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    field_name = Column(String(100), nullable=False)
    field_value = Column(Text, nullable=True)
    confidence = Column(Float, default=1.0)
    is_missing = Column(Boolean, default=False)
    requires_human_review = Column(Boolean, default=False)
    citation_page = Column(Integer, default=1)
    citation_snippet = Column(Text, nullable=True)
    validation_status = Column(String(50), default="VALID") # VALID, SUSPICIOUS, MISSING, CORRECTED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    document = relationship("Document", back_populates="extracted_fields")
