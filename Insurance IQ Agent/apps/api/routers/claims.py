import io
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

import pdfplumber
from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status
from sqlalchemy.orm import Session

from apps.api.routers.auth import get_current_user
from packages.analytics.engine import AnalyticsEngine
from packages.core.config import settings
from packages.core.exceptions import (
    OptimisticLockError,
    TenantIsolationError,
)
from packages.core.logging import get_logger
from packages.core.schemas.claims import ReviewActionRequest
from packages.db.models import Job, JobStage, User
from packages.db.repositories.claims_repo import ClaimsRepository
from packages.db.session import get_db
from packages.document_processing.exporter import LossRunExporter
from packages.document_processing.layout_detector import detect_layout
from packages.document_processing.parser import LossRunParser
from packages.summary.verifier import RenewalSummaryVerifier
from packages.validation.engine import ValidationEngine

logger = get_logger("api.claims")
router = APIRouter(prefix="/v1", tags=["Loss Run Analyzer & Review"])


@router.post("/documents/upload", status_code=status.HTTP_201_CREATED)
def upload_document(
    file: UploadFile = File(...),
    layout_id: str = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)

    # 1. Content validation
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename")

    suffix = Path(file.filename).suffix.lower()
    if suffix not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format: {suffix}. Supported: {settings.ALLOWED_EXTENSIONS}",
        )

    # 2. Read bytes with size limit (20MB)
    content = file.file.read()
    if len(content) > settings.MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {settings.MAX_FILE_SIZE_BYTES // (1024 * 1024)}MB",
        )

    # 3. Magic bytes verification
    if suffix == ".pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(
            status_code=400,
            detail="File content does not match PDF format signature",
        )

    # Save to storage directory
    save_filename = f"{uuid.uuid4().hex[:12]}_{file.filename}"
    save_path = settings.STORAGE_DIR / save_filename
    with open(save_path, "wb") as f:
        f.write(content)

    # Detect layout if not specified
    if not layout_id:
        layout_id = detect_layout(save_path, content_bytes=content)

    # Quick PDF page count estimation
    page_count = 1
    if suffix == ".pdf":
        try:
            with pdfplumber.open(io.BytesIO(content)) as doc_pdf:
                page_count = len(doc_pdf.pages)
                if page_count > settings.MAX_PDF_PAGES:
                    save_path.unlink(missing_ok=True)
                    raise HTTPException(
                        status_code=400,
                        detail=f"PDF page count ({page_count}) exceeds maximum allowed limit of {settings.MAX_PDF_PAGES} pages",
                    )
        except HTTPException:
            raise
        except Exception as e:
            logger.warning("could_not_inspect_pdf_pages", error=str(e))

    doc = repo.create_document(
        tenant_id=current_user.tenant_id,
        user_id=current_user.id,
        filename=file.filename,
        file_type=suffix.lstrip("."),
        file_path=str(save_path),
        file_size_bytes=len(content),
        page_count=page_count,
        layout_id=layout_id,
    )

    return {
        "document_id": doc.id,
        "filename": doc.filename,
        "file_type": doc.file_type,
        "page_count": doc.page_count,
        "layout_id": doc.layout_id,
        "status": doc.status,
    }


@router.get("/documents")
def list_documents(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    repo = ClaimsRepository(db)
    docs = repo.list_documents(tenant_id=current_user.tenant_id)
    return [
        {
            "id": d.id,
            "filename": d.filename,
            "file_type": d.file_type,
            "layout_id": d.layout_id,
            "page_count": d.page_count,
            "status": d.status,
            "created_at": d.created_at.isoformat() if d.created_at else None,
        }
        for d in docs
    ]


@router.get("/documents/{document_id}")
def get_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)
    try:
        doc = repo.get_document(document_id, tenant_id=current_user.tenant_id)
    except TenantIsolationError as e:
        raise HTTPException(status_code=403, detail=str(e))

    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    return {
        "id": doc.id,
        "filename": doc.filename,
        "file_type": doc.file_type,
        "layout_id": doc.layout_id,
        "status": doc.status,
        "page_count": doc.page_count,
        "created_at": doc.created_at.isoformat() if doc.created_at else None,
    }


@router.post("/documents/{document_id}/process")
def process_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Executes the full Loss Run Analyzer pipeline:
    Extract → Validate → Normalize → Deterministic Analytics → Fact Registry → Grounded Summary.
    """
    repo = ClaimsRepository(db)
    doc = repo.get_document(document_id, tenant_id=current_user.tenant_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    # 1. Initialize Job tracking
    job = Job(
        id=f"job-{uuid.uuid4().hex[:12]}",
        tenant_id=current_user.tenant_id,
        document_id=doc.id,
        job_type="loss_run_analyzer",
        status="RUNNING",
        started_at=datetime.now(timezone.utc),
    )
    db.add(job)
    doc.status = "PROCESSING"
    db.commit()

    stages = ["EXTRACTION", "NORMALIZATION", "VALIDATION", "ANALYTICS", "SUMMARY"]
    for s_name in stages:
        stage = JobStage(
            id=f"stg-{uuid.uuid4().hex[:12]}",
            job_id=job.id,
            stage_name=s_name,
            status="IN_PROGRESS" if s_name == "EXTRACTION" else "PENDING",
        )
        db.add(stage)
    db.commit()

    try:
        # Step 1: Layout Detection and Extraction
        if not doc.layout_id:
            doc.layout_id = detect_layout(doc.file_path)

        parser = LossRunParser()
        raw_claims = parser.parse(doc.file_path, document_id=doc.id, layout_id=doc.layout_id)

        # Step 2: Normalization and Database Persistence
        saved_claims = repo.save_normalized_claims(
            tenant_id=current_user.tenant_id,
            document_id=doc.id,
            claims=raw_claims,
        )

        # Step 3: Deterministic Validation Engine (BR-VAL-01 .. BR-VAL-06)
        validator = ValidationEngine()
        flags = validator.validate_claims(raw_claims, document_id=doc.id)
        saved_flags = repo.save_validation_flags(
            tenant_id=current_user.tenant_id,
            document_id=doc.id,
            flags=flags,
        )

        # Step 4: Deterministic Analytics & Fact Registry (BR-01)
        analytics_engine = AnalyticsEngine()
        analytics, facts = analytics_engine.calculate_analytics(
            claims=raw_claims,
            tenant_id=current_user.tenant_id,
            document_id=doc.id,
        )
        repo.save_computed_facts(
            tenant_id=current_user.tenant_id,
            document_id=doc.id,
            facts=facts,
        )

        # Step 5: Grounded Renewal Summary Verifier
        summary_verifier = RenewalSummaryVerifier()
        summary = summary_verifier.generate_and_verify_summary(
            document_id=doc.id,
            analytics=analytics,
            facts=facts,
        )

        # Finalize job and document state
        has_blocking = any(f["severity"] == "BLOCKING" for f in flags)
        doc.status = "FLAGGED" if has_blocking else "PROCESSED"
        job.status = "COMPLETED"
        job.completed_at = datetime.now(timezone.utc)
        db.commit()

        return {
            "document_id": doc.id,
            "status": doc.status,
            "claims_count": len(saved_claims),
            "flags_count": len(saved_flags),
            "blocking_flags_count": sum(1 for f in flags if f["severity"] == "BLOCKING"),
            "analytics": analytics,
            "summary": summary,
        }

    except Exception as e:
        logger.error("processing_failed", document_id=doc.id, error=str(e))
        doc.status = "FAILED"
        job.status = "FAILED"
        job.error_message = str(e)
        job.completed_at = datetime.now(timezone.utc)
        db.commit()
        raise HTTPException(status_code=500, detail=f"Document processing failed: {str(e)}")


@router.get("/documents/{document_id}/claims")
def get_document_claims(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)
    try:
        claims = repo.get_claims_for_document(document_id, tenant_id=current_user.tenant_id)
    except TenantIsolationError as e:
        raise HTTPException(status_code=403, detail=str(e))

    return [
        {
            "id": c.id,
            "claim_number": c.claim_number,
            "date_of_loss": c.date_of_loss,
            "cause": c.cause,
            "status": c.status,
            "paid": float(c.paid),
            "reserved": float(c.reserved),
            "total_incurred": float(c.total_incurred),
            "line_of_business": c.line_of_business,
            "policy_year": c.policy_year,
            "source_page": c.source_page,
            "source_region": c.source_region,
            "extraction_method": c.extraction_method,
            "confidence": c.confidence,
            "validation_status": c.validation_status,
            "version": c.version,
        }
        for c in claims
    ]


@router.get("/documents/{document_id}/flags")
def get_document_flags(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)
    try:
        flags = repo.get_flags_for_document(document_id, tenant_id=current_user.tenant_id)
    except TenantIsolationError as e:
        raise HTTPException(status_code=403, detail=str(e))

    return [
        {
            "flag_id": f.id,
            "claim_number": f.claim_number,
            "rule_code": f.rule_code,
            "severity": f.severity,
            "field": f.field,
            "observed_value": f.observed_value,
            "expected_condition": f.expected_condition,
            "explanation": f.explanation,
            "resolution_status": f.resolution_status,
            "resolved_by": f.resolved_by,
            "resolved_at": f.resolved_at.isoformat() if f.resolved_at else None,
            "version": f.version,
        }
        for f in flags
    ]


@router.get("/documents/{document_id}/analytics")
def get_document_analytics(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)
    claims = repo.get_claims_for_document(document_id, tenant_id=current_user.tenant_id)
    if not claims:
        raise HTTPException(status_code=404, detail="No claims found for document")

    claims_data = [
        {
            "claim_number": c.claim_number,
            "paid": Decimal(str(c.paid)),
            "reserved": Decimal(str(c.reserved)),
            "total_incurred": Decimal(str(c.total_incurred)),
            "policy_year": c.policy_year,
            "status": c.status,
        }
        for c in claims
    ]
    analytics_engine = AnalyticsEngine()
    analytics, facts = analytics_engine.calculate_analytics(
        claims=claims_data,
        tenant_id=current_user.tenant_id,
        document_id=document_id,
    )
    return {
        "analytics": analytics,
        "facts": [
            {
                "computed_fact_id": f["computed_fact_id"],
                "metric_name": f["metric_name"],
                "numeric_value": float(f["numeric_value"]),
                "unit": f["unit"],
                "currency": f["currency"],
                "calculation_formula": f["calculation_formula"],
            }
            for f in facts
        ],
    }


@router.post("/documents/{document_id}/summary")
def get_document_summary(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)
    claims = repo.get_claims_for_document(document_id, tenant_id=current_user.tenant_id)
    if not claims:
        raise HTTPException(status_code=404, detail="No claims found for document")

    claims_data = [
        {
            "claim_number": c.claim_number,
            "paid": Decimal(str(c.paid)),
            "reserved": Decimal(str(c.reserved)),
            "total_incurred": Decimal(str(c.total_incurred)),
            "policy_year": c.policy_year,
            "status": c.status,
        }
        for c in claims
    ]
    analytics_engine = AnalyticsEngine()
    analytics, facts = analytics_engine.calculate_analytics(
        claims=claims_data,
        tenant_id=current_user.tenant_id,
        document_id=document_id,
    )

    verifier = RenewalSummaryVerifier()
    return verifier.generate_and_verify_summary(document_id, analytics, facts)


@router.post("/review/action")
def apply_review_action(
    req: ReviewActionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)
    try:
        updated_flag = repo.apply_review_action(
            flag_id=req.flag_id,
            tenant_id=current_user.tenant_id,
            user_id=current_user.id,
            action=req.action,
            reason=req.reason,
            expected_version=req.version,
            corrected_value=req.corrected_value,
        )

        # Recalculate deterministic analytics and facts after human correction
        claims = repo.get_claims_for_document(updated_flag.document_id, tenant_id=current_user.tenant_id)
        claims_data = [
            {
                "claim_number": c.claim_number,
                "paid": Decimal(str(c.paid)),
                "reserved": Decimal(str(c.reserved)),
                "total_incurred": Decimal(str(c.total_incurred)),
                "policy_year": c.policy_year,
                "status": c.status,
            }
            for c in claims
        ]
        analytics_engine = AnalyticsEngine()
        analytics, facts = analytics_engine.calculate_analytics(
            claims=claims_data,
            tenant_id=current_user.tenant_id,
            document_id=updated_flag.document_id,
        )
        repo.save_computed_facts(
            tenant_id=current_user.tenant_id,
            document_id=updated_flag.document_id,
            facts=facts,
        )

        return {
            "status": "SUCCESS",
            "flag_id": updated_flag.id,
            "resolution_status": updated_flag.resolution_status,
            "new_version": updated_flag.version,
            "recalculated_analytics": analytics,
        }
    except OptimisticLockError as e:
        # HTTP 409 Conflict as mandated by spec BR-04 / Section 7
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/documents/{document_id}/finalize")
def finalize_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)
    flags = repo.get_flags_for_document(document_id, tenant_id=current_user.tenant_id)

    # BR-02: Review before finalization
    unresolved_blocking = [
        f for f in flags if f.severity == "BLOCKING" and f.resolution_status == "PENDING"
    ]
    if unresolved_blocking:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot finalize document: {len(unresolved_blocking)} unresolved blocking validation flags exist",
        )

    doc = repo.get_document(document_id, tenant_id=current_user.tenant_id)
    if doc:
        doc.status = "FINALIZED"
        db.commit()

    return {"status": "FINALIZED", "document_id": document_id}


@router.get("/documents/{document_id}/export/{export_format}")
def export_document(
    document_id: str,
    export_format: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = ClaimsRepository(db)
    doc = repo.get_document(document_id, tenant_id=current_user.tenant_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    claims = repo.get_claims_for_document(document_id, tenant_id=current_user.tenant_id)
    claims_data = [
        {
            "claim_number": c.claim_number,
            "paid": Decimal(str(c.paid)),
            "reserved": Decimal(str(c.reserved)),
            "total_incurred": Decimal(str(c.total_incurred)),
            "policy_year": c.policy_year,
            "date_of_loss": c.date_of_loss,
            "cause": c.cause,
            "status": c.status,
            "line_of_business": c.line_of_business,
            "extraction_method": c.extraction_method,
            "confidence": c.confidence,
        }
        for c in claims
    ]

    analytics_engine = AnalyticsEngine()
    analytics, _ = analytics_engine.calculate_analytics(
        claims=claims_data,
        tenant_id=current_user.tenant_id,
        document_id=document_id,
    )

    exporter = LossRunExporter()
    is_finalized = doc.status == "FINALIZED"
    base_name = Path(doc.filename).stem

    fmt = export_format.lower()
    if fmt == "csv":
        content = exporter.export_csv(claims_data)
        return Response(
            content=content,
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{base_name}_export.csv"'},
        )
    elif fmt in ["xlsx", "excel"]:
        content = exporter.export_xlsx(claims_data, analytics)
        return Response(
            content=content,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{base_name}_export.xlsx"'},
        )
    elif fmt == "pdf":
        content = exporter.export_pdf(
            claims=claims_data,
            analytics=analytics,
            is_finalized=is_finalized,
            document_filename=doc.filename,
        )
        return Response(
            content=content,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{base_name}_package.pdf"'},
        )
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported export format: {export_format}. Use csv, xlsx, or pdf.")
