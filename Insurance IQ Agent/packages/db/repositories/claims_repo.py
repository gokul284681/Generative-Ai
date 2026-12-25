import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy.orm import Session

from packages.core.exceptions import OptimisticLockError, TenantIsolationError
from packages.core.logging import get_logger
from packages.db.models import (
    ComputedFactModel,
    Document,
    NormalizedClaimModel,
    ReviewAction,
    ValidationFlagModel,
)
from packages.db.repositories.audit_repo import AuditRepository

logger = get_logger("claims.repo")


class ClaimsRepository:
    def __init__(self, db: Session):
        self.db = db
        self.audit = AuditRepository(db)

    def create_document(
        self,
        tenant_id: str,
        user_id: str,
        filename: str,
        file_type: str,
        file_path: str,
        file_size_bytes: int,
        page_count: int = 1,
        layout_id: str | None = None,
    ) -> Document:
        doc = Document(
            id=f"doc-{uuid.uuid4().hex[:12]}",
            tenant_id=tenant_id,
            filename=filename,
            file_type=file_type,
            file_path=file_path,
            file_size_bytes=file_size_bytes,
            page_count=page_count,
            layout_id=layout_id,
            status="UPLOADED",
            created_by=user_id,
        )
        self.db.add(doc)
        self.db.commit()
        self.db.refresh(doc)

        self.audit.record_event(
            tenant_id=tenant_id,
            user_id=user_id,
            entity_name="Document",
            action="UPLOAD",
            payload={"document_id": doc.id, "filename": filename, "file_type": file_type},
        )
        return doc

    def get_document(self, document_id: str, tenant_id: str) -> Document | None:
        doc = self.db.query(Document).filter(Document.id == document_id).first()
        if not doc:
            return None
        if doc.tenant_id != tenant_id:
            raise TenantIsolationError("Document does not belong to the current tenant")
        return doc

    def list_documents(self, tenant_id: str) -> list[Document]:
        return (
            self.db.query(Document)
            .filter(Document.tenant_id == tenant_id)
            .order_by(Document.created_at.desc())
            .all()
        )

    def save_normalized_claims(
        self, tenant_id: str, document_id: str, claims: list[dict[str, Any]]
    ) -> list[NormalizedClaimModel]:
        created_records = []
        for claim_dict in claims:
            record = NormalizedClaimModel(
                id=f"clm-{uuid.uuid4().hex[:12]}",
                tenant_id=tenant_id,
                document_id=document_id,
                claim_number=claim_dict["claim_number"],
                date_of_loss=str(claim_dict["date_of_loss"]),
                cause=claim_dict.get("cause", "Unspecified"),
                status=claim_dict.get("status", "Closed"),
                paid=Decimal(str(claim_dict.get("paid", "0.00"))),
                reserved=Decimal(str(claim_dict.get("reserved", "0.00"))),
                total_incurred=Decimal(str(claim_dict.get("total_incurred", "0.00"))),
                line_of_business=claim_dict.get("line_of_business", "General Liability"),
                policy_year=int(claim_dict.get("policy_year", 2024)),
                source_page=claim_dict.get("source_page", 1),
                source_region=claim_dict.get("source_region"),
                extraction_method=claim_dict.get("extraction_method", "native_pdf"),
                confidence=claim_dict.get("confidence", 1.0),
                validation_status=claim_dict.get("validation_status", "VALID"),
                version=1,
            )
            self.db.add(record)
            created_records.append(record)

        self.db.commit()
        return created_records

    def get_claims_for_document(
        self, document_id: str, tenant_id: str
    ) -> list[NormalizedClaimModel]:
        self.get_document(document_id, tenant_id)  # Enforce tenant isolation
        return (
            self.db.query(NormalizedClaimModel)
            .filter(
                NormalizedClaimModel.document_id == document_id,
                NormalizedClaimModel.tenant_id == tenant_id,
            )
            .order_by(NormalizedClaimModel.policy_year.desc(), NormalizedClaimModel.claim_number)
            .all()
        )

    def save_validation_flags(
        self, tenant_id: str, document_id: str, flags: list[dict[str, Any]]
    ) -> list[ValidationFlagModel]:
        records = []
        for f in flags:
            record = ValidationFlagModel(
                id=f.get("flag_id") or f"flag-{uuid.uuid4().hex[:12]}",
                tenant_id=tenant_id,
                document_id=document_id,
                claim_number=f["claim_number"],
                rule_code=f["rule_code"],
                severity=f["severity"],
                field=f["field"],
                observed_value=str(f.get("observed_value")),
                expected_condition=f["expected_condition"],
                explanation=f["explanation"],
                resolution_status="PENDING",
                version=1,
            )
            self.db.add(record)
            records.append(record)
        self.db.commit()
        return records

    def get_flags_for_document(self, document_id: str, tenant_id: str) -> list[ValidationFlagModel]:
        self.get_document(document_id, tenant_id)
        return (
            self.db.query(ValidationFlagModel)
            .filter(
                ValidationFlagModel.document_id == document_id,
                ValidationFlagModel.tenant_id == tenant_id,
            )
            .all()
        )

    def apply_review_action(
        self,
        flag_id: str,
        tenant_id: str,
        user_id: str,
        action: str,
        reason: str,
        expected_version: int,
        corrected_value: Any = None,
    ) -> ValidationFlagModel:
        """
        Apply human review decision with Optimistic Concurrency Control (OCC).
        Raises OptimisticLockError if expected_version does not match database state.
        """
        flag = (
            self.db.query(ValidationFlagModel)
            .filter(ValidationFlagModel.id == flag_id, ValidationFlagModel.tenant_id == tenant_id)
            .first()
        )
        if not flag:
            raise ValueError(f"Validation flag {flag_id} not found")

        # Check optimistic lock
        if flag.version != expected_version:
            logger.warning(
                "optimistic_lock_conflict",
                flag_id=flag_id,
                expected=expected_version,
                actual=flag.version,
            )
            raise OptimisticLockError(
                f"Flag {flag_id} was modified concurrently. Current version is {flag.version}, provided {expected_version}."
            )

        original_val = flag.observed_value
        flag.resolution_status = (
            "APPROVED"
            if action == "APPROVE"
            else "EDITED"
            if action == "EDIT"
            else "REJECTED"
            if action == "REJECT"
            else "PENDING"
        )
        flag.resolved_by = user_id
        flag.resolved_at = datetime.now(timezone.utc)
        flag.version += 1  # Increment version on modification

        # Record human review action
        review_record = ReviewAction(
            id=f"act-{uuid.uuid4().hex[:12]}",
            tenant_id=tenant_id,
            task_id=flag.id,
            flag_id=flag.id,
            action=action,
            original_value=str(original_val),
            corrected_value=str(corrected_value) if corrected_value is not None else None,
            reason=reason,
            reviewer_id=user_id,
        )
        self.db.add(review_record)

        # Update claim record if corrected value provided
        if corrected_value is not None and flag.claim_number:
            claim = (
                self.db.query(NormalizedClaimModel)
                .filter(
                    NormalizedClaimModel.document_id == flag.document_id,
                    NormalizedClaimModel.tenant_id == tenant_id,
                    NormalizedClaimModel.claim_number == flag.claim_number,
                )
                .first()
            )
            if claim:
                if flag.field == "total_incurred":
                    claim.total_incurred = Decimal(str(corrected_value))
                elif flag.field == "paid":
                    claim.paid = Decimal(str(corrected_value))
                elif flag.field == "reserved":
                    claim.reserved = Decimal(str(corrected_value))
                elif flag.field == "claim_number":
                    claim.claim_number = str(corrected_value)
                claim.validation_status = "RESOLVED"
                claim.version += 1

        # Audit event
        self.audit.record_event(
            tenant_id=tenant_id,
            user_id=user_id,
            entity_name="ValidationFlag",
            action=f"REVIEW_{action}",
            payload={
                "flag_id": flag.id,
                "rule_code": flag.rule_code,
                "action": action,
                "original_value": original_val,
                "corrected_value": corrected_value,
                "reason": reason,
                "new_version": flag.version,
            },
        )

        self.db.commit()
        self.db.refresh(flag)
        return flag

    def save_computed_facts(
        self, tenant_id: str, document_id: str, facts: list[dict[str, Any]]
    ) -> list[ComputedFactModel]:
        # Clear existing facts for document to maintain idempotency
        self.db.query(ComputedFactModel).filter(
            ComputedFactModel.document_id == document_id,
            ComputedFactModel.tenant_id == tenant_id,
        ).delete()

        records = []
        for f in facts:
            fact_rec = ComputedFactModel(
                id=f.get("computed_fact_id") or f"fact-{uuid.uuid4().hex[:12]}",
                tenant_id=tenant_id,
                document_id=document_id,
                metric_name=f["metric_name"],
                numeric_value=Decimal(str(f["numeric_value"])),
                unit=f.get("unit", "USD"),
                currency=f.get("currency", "USD"),
                policy_period=f.get("policy_period"),
                calculation_formula=f["calculation_formula"],
                contributing_claim_ids=f.get("contributing_claim_ids", []),
                code_version=f.get("code_version", "v1.0"),
            )
            self.db.add(fact_rec)
            records.append(fact_rec)

        self.db.commit()
        return records

    def get_computed_facts(self, document_id: str, tenant_id: str) -> list[ComputedFactModel]:
        return (
            self.db.query(ComputedFactModel)
            .filter(
                ComputedFactModel.document_id == document_id,
                ComputedFactModel.tenant_id == tenant_id,
            )
            .all()
        )
