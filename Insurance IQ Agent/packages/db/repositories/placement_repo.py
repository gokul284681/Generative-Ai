import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from packages.core.exceptions import TenantIsolationError
from packages.core.logging import get_logger
from packages.db.models import (
    CarrierRecommendation,
    RAGChunk,
    Submission,
)
from packages.db.repositories.audit_repo import AuditRepository

logger = get_logger("placement.repo")


class PlacementRepository:
    def __init__(self, db: Session):
        self.db = db
        self.audit = AuditRepository(db)

    def save_rag_chunks(self, chunks: list[dict[str, Any]]) -> int:
        count = 0
        for c in chunks:
            chunk = RAGChunk(
                id=c.get("id") or f"chk-{uuid.uuid4().hex[:12]}",
                carrier_name=c["carrier_name"],
                guide_title=c.get("guide_title", "Underwriting Guidelines"),
                section_name=c.get("section_name", "Appetite"),
                content=c["content"],
                page_number=c.get("page_number", 1),
                metadata_json=c.get("metadata", {}),
                embedding_vector=c.get("embedding"),
            )
            self.db.add(chunk)
            count += 1
        self.db.commit()
        return count

    def get_all_chunks(self) -> list[RAGChunk]:
        return self.db.query(RAGChunk).all()

    def create_submission(
        self,
        tenant_id: str,
        user_id: str,
        client_name: str,
        exposures_dict: dict[str, Any],
    ) -> Submission:
        sub = Submission(
            id=f"sub-{uuid.uuid4().hex[:12]}",
            tenant_id=tenant_id,
            client_name=client_name,
            exposures_json=exposures_dict,
            status="DRAFT",
        )
        self.db.add(sub)
        self.db.commit()
        self.db.refresh(sub)

        self.audit.record_event(
            tenant_id=tenant_id,
            user_id=user_id,
            entity_name="Submission",
            action="CREATE",
            payload={"submission_id": sub.id, "client_name": client_name},
        )
        return sub

    def get_submission(self, submission_id: str, tenant_id: str) -> Submission | None:
        sub = self.db.query(Submission).filter(Submission.id == submission_id).first()
        if not sub:
            return None
        if sub.tenant_id != tenant_id:
            raise TenantIsolationError("Submission belongs to another tenant")
        return sub

    def list_submissions(self, tenant_id: str) -> list[Submission]:
        return (
            self.db.query(Submission)
            .filter(Submission.tenant_id == tenant_id)
            .order_by(Submission.created_at.desc())
            .all()
        )

    def save_recommendations(
        self,
        tenant_id: str,
        submission_id: str,
        recommendations: list[dict[str, Any]],
    ) -> list[CarrierRecommendation]:
        self.get_submission(submission_id, tenant_id)  # verify tenant access

        # Clear existing recommendations for submission
        self.db.query(CarrierRecommendation).filter(
            CarrierRecommendation.submission_id == submission_id,
            CarrierRecommendation.tenant_id == tenant_id,
        ).delete()

        created = []
        for rec in recommendations:
            r = CarrierRecommendation(
                id=f"rec-{uuid.uuid4().hex[:12]}",
                submission_id=submission_id,
                tenant_id=tenant_id,
                carrier_name=rec["carrier_name"],
                status=rec["status"],
                rank=rec.get("rank", 1),
                match_score=float(rec.get("match_score", 0.0)),
                reasons=rec.get("reasons", {}),
                citations=rec.get("citations", []),
            )
            self.db.add(r)
            created.append(r)

        self.db.commit()
        return created

    def approve_submission(self, submission_id: str, tenant_id: str, user_id: str) -> Submission:
        sub = self.get_submission(submission_id, tenant_id)
        if not sub:
            raise ValueError(f"Submission {submission_id} not found")

        sub.status = "APPROVED"
        sub.approved_by = user_id
        sub.approved_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(sub)

        self.audit.record_event(
            tenant_id=tenant_id,
            user_id=user_id,
            entity_name="Submission",
            action="APPROVE",
            payload={"submission_id": sub.id, "approved_by": user_id},
        )
        return sub
