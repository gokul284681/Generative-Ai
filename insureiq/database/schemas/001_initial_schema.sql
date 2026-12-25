-- InsureIQ Enterprise PostgreSQL + pgvector Schema
-- Compatible with PostgreSQL 16+ and pgvector extension

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(64) NOT NULL CHECK (role IN ('underwriter', 'qc_analyst', 'broker_ops', 'auditor', 'admin')),
    department VARCHAR(128) NOT NULL,
    password_hash TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS submissions (
    id VARCHAR(64) PRIMARY KEY,
    submission_number VARCHAR(64) UNIQUE NOT NULL,
    insured_name VARCHAR(255) NOT NULL,
    insured_industry VARCHAR(128) NOT NULL,
    insured_fein VARCHAR(32),
    insured_address TEXT,
    broker_name VARCHAR(255) NOT NULL,
    broker_agency VARCHAR(255) NOT NULL,
    broker_email VARCHAR(255),
    line_of_business VARCHAR(128) NOT NULL,
    effective_date DATE NOT NULL,
    expiration_date DATE NOT NULL,
    tiv_amount NUMERIC(16, 2) NOT NULL DEFAULT 0,
    requested_limit NUMERIC(16, 2) NOT NULL DEFAULT 0,
    premium_estimate NUMERIC(16, 2) NOT NULL DEFAULT 0,
    status VARCHAR(64) NOT NULL,
    stage VARCHAR(64) NOT NULL,
    assigned_owner_id VARCHAR(64),
    sla_due_at TIMESTAMPTZ,
    sla_status VARCHAR(32) NOT NULL DEFAULT 'on_track',
    risk_score NUMERIC(5, 2) DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documents (
    id VARCHAR(64) PRIMARY KEY,
    submission_id VARCHAR(64) REFERENCES submissions(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(128) NOT NULL,
    file_size BIGINT NOT NULL,
    sha256_hash VARCHAR(64) NOT NULL,
    is_duplicate BOOLEAN NOT NULL DEFAULT FALSE,
    duplicate_of_id VARCHAR(64),
    category VARCHAR(128) NOT NULL,
    classification_confidence NUMERIC(5, 4) NOT NULL DEFAULT 0,
    processing_status VARCHAR(64) NOT NULL,
    page_count INTEGER NOT NULL DEFAULT 1,
    storage_path TEXT NOT NULL,
    ocr_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS extracted_fields (
    id VARCHAR(64) PRIMARY KEY,
    document_id VARCHAR(64) REFERENCES documents(id) ON DELETE CASCADE,
    submission_id VARCHAR(64) REFERENCES submissions(id) ON DELETE CASCADE,
    field_name VARCHAR(128) NOT NULL,
    field_label VARCHAR(255) NOT NULL,
    field_value TEXT NOT NULL,
    confidence NUMERIC(5, 4) NOT NULL,
    page_number INTEGER NOT NULL DEFAULT 1,
    bbox_x NUMERIC(6, 4) NOT NULL DEFAULT 0.1,
    bbox_y NUMERIC(6, 4) NOT NULL DEFAULT 0.1,
    bbox_w NUMERIC(6, 4) NOT NULL DEFAULT 0.3,
    bbox_h NUMERIC(6, 4) NOT NULL DEFAULT 0.05,
    validation_status VARCHAR(32) NOT NULL DEFAULT 'valid',
    validation_note TEXT,
    qc_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    corrected_value TEXT,
    corrected_by VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS exceptions (
    id VARCHAR(64) PRIMARY KEY,
    submission_id VARCHAR(64) REFERENCES submissions(id) ON DELETE CASCADE,
    document_id VARCHAR(64),
    title VARCHAR(255) NOT NULL,
    severity VARCHAR(32) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    category VARCHAR(64) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'open',
    assigned_to VARCHAR(255),
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS underwriting_decisions (
    id VARCHAR(64) PRIMARY KEY,
    submission_id VARCHAR(64) REFERENCES submissions(id) ON DELETE CASCADE,
    decision VARCHAR(64) NOT NULL CHECK (decision IN ('approved_to_quote', 'referred', 'declined', 'bound')),
    rationale TEXT NOT NULL,
    conditions TEXT,
    decided_by_user_id VARCHAR(64) NOT NULL,
    decided_by_name VARCHAR(255) NOT NULL,
    ai_advisory_only BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
    id VARCHAR(64) PRIMARY KEY,
    submission_id VARCHAR(64),
    document_id VARCHAR(64),
    source_title VARCHAR(255) NOT NULL,
    page_number INTEGER NOT NULL DEFAULT 1,
    content TEXT NOT NULL,
    embedding vector(384),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(255) NOT NULL,
    actor_type VARCHAR(32) NOT NULL DEFAULT 'human',
    action VARCHAR(128) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(64) NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
