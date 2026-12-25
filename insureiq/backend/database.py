"""Unified SQLAlchemy database models and session dependency."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Generator

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker, Session

from .config import settings


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, future=True)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    role = Column(String(64), nullable=False)  # underwriter, qc_analyst, broker_ops, auditor, admin
    department = Column(String(128), nullable=False)
    password_hash = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    preferences_json = Column(Text, default="{}", nullable=False)
    xp = Column(Integer, default=0, nullable=False)
    level = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(String(64), primary_key=True)
    submission_number = Column(String(64), unique=True, nullable=False, index=True)
    insured_name = Column(String(255), nullable=False)
    insured_industry = Column(String(128), nullable=False)
    insured_fein = Column(String(32), default="")
    insured_address = Column(Text, default="")
    broker_name = Column(String(255), nullable=False)
    broker_agency = Column(String(255), nullable=False)
    broker_email = Column(String(255), default="")
    line_of_business = Column(String(128), nullable=False)
    effective_date = Column(String(32), nullable=False)
    expiration_date = Column(String(32), nullable=False)
    tiv_amount = Column(Float, default=0.0, nullable=False)
    requested_limit = Column(Float, default=0.0, nullable=False)
    premium_estimate = Column(Float, default=0.0, nullable=False)
    status = Column(String(64), default="intake", nullable=False)
    stage = Column(String(64), default="Intake & Triage", nullable=False)
    assigned_owner = Column(String(255), default="Unassigned")
    sla_due_at = Column(String(64), default="")
    sla_status = Column(String(32), default="on_track", nullable=False)
    risk_score = Column(Float, default=0.0, nullable=False)
    ai_summary = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    documents = relationship("Document", back_populates="submission", cascade="all, delete-orphan")


class Document(Base):
    __tablename__ = "documents"

    id = Column(String(64), primary_key=True)
    submission_id = Column(String(64), ForeignKey("submissions.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    content_type = Column(String(128), nullable=False)
    file_size = Column(Integer, default=0, nullable=False)
    sha256_hash = Column(String(64), nullable=False, index=True)
    is_duplicate = Column(Boolean, default=False, nullable=False)
    duplicate_of_id = Column(String(64), nullable=True)
    category = Column(String(128), nullable=False)
    classification_confidence = Column(Float, default=0.0, nullable=False)
    processing_status = Column(String(64), default="processed", nullable=False)
    page_count = Column(Integer, default=1, nullable=False)
    storage_path = Column(Text, nullable=False)
    ocr_text = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    submission = relationship("Submission", back_populates="documents")
    extracted_fields = relationship("ExtractedField", back_populates="document", cascade="all, delete-orphan")


class ExtractedField(Base):
    __tablename__ = "extracted_fields"

    id = Column(String(64), primary_key=True)
    document_id = Column(String(64), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False, index=True)
    submission_id = Column(String(64), nullable=False, index=True)
    field_name = Column(String(128), nullable=False)
    field_label = Column(String(255), nullable=False)
    field_value = Column(Text, nullable=False)
    confidence = Column(Float, default=0.9, nullable=False)
    page_number = Column(Integer, default=1, nullable=False)
    bbox_x = Column(Float, default=0.08, nullable=False)
    bbox_y = Column(Float, default=0.15, nullable=False)
    bbox_w = Column(Float, default=0.35, nullable=False)
    bbox_h = Column(Float, default=0.045, nullable=False)
    validation_status = Column(String(32), default="valid", nullable=False)  # valid, warning, discrepancy
    validation_note = Column(Text, default="")
    qc_status = Column(String(32), default="pending", nullable=False)  # pending, verified, corrected
    corrected_value = Column(Text, nullable=True)
    corrected_by = Column(String(255), nullable=True)

    document = relationship("Document", back_populates="extracted_fields")


class ExceptionItem(Base):
    __tablename__ = "exceptions"

    id = Column(String(64), primary_key=True)
    submission_id = Column(String(64), nullable=False, index=True)
    document_id = Column(String(64), nullable=True)
    title = Column(String(255), nullable=False)
    severity = Column(String(32), default="medium", nullable=False)
    category = Column(String(64), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(32), default="open", nullable=False)  # open, investigating, resolved
    assigned_to = Column(String(255), default="Jade Chan (QC Queue)")
    resolution_notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)


class UnderwritingDecision(Base):
    __tablename__ = "underwriting_decisions"

    id = Column(String(64), primary_key=True)
    submission_id = Column(String(64), nullable=False, index=True)
    decision = Column(String(64), nullable=False)  # approved_to_quote, referred, declined, bound
    rationale = Column(Text, nullable=False)
    conditions = Column(Text, default="")
    decided_by_user_id = Column(String(64), nullable=False)
    decided_by_name = Column(String(255), nullable=False)
    ai_advisory_only = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AIAgentRecord(Base):
    __tablename__ = "ai_agents"

    id = Column(String(64), primary_key=True)
    name = Column(String(128), nullable=False)
    role_type = Column(String(64), nullable=False)
    assigned_alien = Column(String(128), nullable=False)
    alien_id = Column(String(64), nullable=False)
    supervisor_character = Column(String(128), nullable=False)
    model_provider = Column(String(64), default="ollama", nullable=False)
    model_name = Column(String(128), default="llama3.1:8b", nullable=False)
    status = Column(String(32), default="ready", nullable=False)
    description = Column(Text, nullable=False)
    confidence_threshold = Column(Float, default=0.82, nullable=False)
    human_approval_required = Column(Boolean, default=True, nullable=False)
    total_runs = Column(Integer, default=0, nullable=False)
    avg_latency_ms = Column(Integer, default=420, nullable=False)


class AgentRun(Base):
    __tablename__ = "agent_runs"

    id = Column(String(64), primary_key=True)
    agent_id = Column(String(64), nullable=False, index=True)
    submission_id = Column(String(64), nullable=True)
    triggered_by = Column(String(255), nullable=False)
    status = Column(String(32), default="completed", nullable=False)
    input_summary = Column(Text, nullable=False)
    output_summary = Column(Text, nullable=False)
    steps_json = Column(Text, default="[]", nullable=False)
    latency_ms = Column(Integer, default=350, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class WorkflowDefinition(Base):
    __tablename__ = "workflows"

    id = Column(String(64), primary_key=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(32), default="active", nullable=False)
    sla_hours = Column(Integer, default=24, nullable=False)
    nodes_json = Column(Text, default="[]", nullable=False)
    edges_json = Column(Text, default="[]", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class KnowledgeChunk(Base):
    __tablename__ = "knowledge_chunks"

    id = Column(String(64), primary_key=True)
    submission_id = Column(String(64), nullable=True, index=True)
    document_id = Column(String(64), nullable=True, index=True)
    source_title = Column(String(255), nullable=False)
    page_number = Column(Integer, default=1, nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(64), default="submission_evidence", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class NotificationItem(Base):
    __tablename__ = "notifications"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), nullable=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    severity = Column(String(32), default="info", nullable=False)
    character_name = Column(String(128), default="Donald Duck", nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    link_route = Column(String(255), default="/dashboard", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class LearningMission(Base):
    __tablename__ = "learning_missions"

    id = Column(String(64), primary_key=True)
    title = Column(String(255), nullable=False)
    category = Column(String(64), nullable=False)
    reward_principle = Column(String(128), nullable=False)  # Accuracy, Quality, Collaboration, Learning, Compliance
    xp_reward = Column(Integer, default=100, nullable=False)
    assigned_character = Column(String(128), nullable=False)
    description = Column(Text, nullable=False)
    quiz_question = Column(Text, nullable=False)
    quiz_options_json = Column(Text, default="[]", nullable=False)
    correct_option_index = Column(Integer, default=0, nullable=False)
    completed_by_json = Column(Text, default="[]", nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(64), primary_key=True)
    actor_id = Column(String(64), nullable=False)
    actor_name = Column(String(255), nullable=False)
    actor_type = Column(String(32), default="human", nullable=False)  # human, ai_agent, system
    action = Column(String(128), nullable=False)
    resource_type = Column(String(64), nullable=False)
    resource_id = Column(String(64), nullable=False)
    details_json = Column(Text, default="{}", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class CharacterMappingOverride(Base):
    __tablename__ = "character_mapping_overrides"

    screen_id = Column(String(64), primary_key=True)
    franchise = Column(String(128), nullable=False)
    primary_characters_json = Column(Text, nullable=False)
    placement = Column(String(64), nullable=False)
    updated_by = Column(String(255), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
