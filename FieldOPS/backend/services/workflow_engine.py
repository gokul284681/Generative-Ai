import time
import uuid
import datetime
from pathlib import Path
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session

from backend.models.document import Document, DocumentChunk, ExtractedField
from backend.models.workflow import WorkflowExecution, WorkflowStageLog
from backend.models.review import ReviewTask
from backend.services.data_intelligence import DataIntelligenceService
from backend.services.ai_provider import ai_engine
from backend.services.token_cost_service import TokenCostService
from backend.services.system_integration import SystemIntegrationService
from backend.core.config import settings

class WorkflowEngine:
    @staticmethod
    def execute_workflow(
        db: Session,
        document_id: str,
        execution_id: Optional[str] = None,
        auto_approve_high_confidence: bool = True
    ) -> WorkflowExecution:
        doc = db.query(Document).filter(Document.id == document_id).first()
        if not doc:
            raise ValueError(f"Document with id {document_id} not found.")

        # Create or fetch execution
        if not execution_id:
            execution = WorkflowExecution(
                id=str(uuid.uuid4()),
                document_id=document_id,
                current_state="RECEIVED",
                status="RUNNING",
                started_at=datetime.datetime.utcnow()
            )
            db.add(execution)
            db.commit()
            db.refresh(execution)
        else:
            execution = db.query(WorkflowExecution).filter(WorkflowExecution.id == execution_id).first()
            if not execution:
                raise ValueError(f"Execution {execution_id} not found.")

        t_start = time.time()
        file_path = Path(doc.storage_path)

        try:
            # Stage 1: VALIDATING
            WorkflowEngine._run_stage(
                db, execution, "VALIDATING",
                tool="file_validator",
                func=lambda: WorkflowEngine._stage_validate(file_path, doc)
            )

            # Stage 2: PARSING & NORMALIZATION
            parsed_text, pages = WorkflowEngine._run_stage(
                db, execution, "PARSING_NORMALIZATION",
                tool="doc_parser",
                func=lambda: DataIntelligenceService.extract_text(file_path)
            )
            doc.raw_text = parsed_text

            # Stage 3: CLASSIFYING
            category, class_conf, class_telem = ai_engine.classify_document(parsed_text)
            doc.category = category
            TokenCostService.record_model_call(
                db=db,
                request_id=str(uuid.uuid4()),
                execution_id=execution.id,
                workflow_stage="CLASSIFYING",
                provider=class_telem["provider"],
                model=class_telem["model"],
                input_tokens=class_telem["input_tokens"],
                output_tokens=class_telem["output_tokens"],
                duration_ms=class_telem["duration_ms"],
                cached_input_tokens=class_telem.get("cached_tokens", 0),
                reasoning_tokens=class_telem.get("reasoning_tokens", 0),
                operation_type="classification"
            )

            # Stage 4: SEMANTIC CHUNKING & RAG INDEXING
            chunks_data = WorkflowEngine._run_stage(
                db, execution, "RAG_INDEXING",
                tool="semantic_chunker",
                func=lambda: DataIntelligenceService.chunk_document(parsed_text, pages)
            )
            # Persist chunks if not already stored
            if not doc.chunks:
                for c in chunks_data:
                    chunk_obj = DocumentChunk(
                        id=str(uuid.uuid4()),
                        document_id=doc.id,
                        chunk_index=c["chunk_index"],
                        page_number=c["page_number"],
                        content=c["content"],
                        token_count=c["token_count"],
                        embedding_vector=c["embedding"],
                        metadata_json={"file_name": doc.filename}
                    )
                    db.add(chunk_obj)
                db.commit()

            # Stage 5: STRUCTURED EXTRACTION
            extracted_fields, ext_telem = ai_engine.extract_fields(parsed_text, doc.category)
            TokenCostService.record_model_call(
                db=db,
                request_id=str(uuid.uuid4()),
                execution_id=execution.id,
                workflow_stage="STRUCTURED_EXTRACTION",
                provider=ext_telem["provider"],
                model=ext_telem["model"],
                input_tokens=ext_telem["input_tokens"],
                output_tokens=ext_telem["output_tokens"],
                duration_ms=ext_telem["duration_ms"],
                cached_input_tokens=ext_telem.get("cached_tokens", 0),
                reasoning_tokens=ext_telem.get("reasoning_tokens", 0),
                operation_type="structured_extraction"
            )

            # Persist extracted fields
            # Clear previous if re-running
            db.query(ExtractedField).filter(ExtractedField.document_id == doc.id).delete()
            db.commit()

            has_missing = False
            has_low_conf = False
            field_dict = {}

            for f in extracted_fields:
                is_missing = f["is_missing"]
                req_review = f["requires_human_review"]
                if is_missing:
                    has_missing = True
                if req_review:
                    has_low_conf = True

                field_dict[f["field_name"]] = f["field_value"]

                field_obj = ExtractedField(
                    id=str(uuid.uuid4()),
                    document_id=doc.id,
                    field_name=f["field_name"],
                    field_value=f["field_value"],
                    confidence=f["confidence"],
                    is_missing=is_missing,
                    requires_human_review=req_review,
                    citation_page=f["citation_page"],
                    citation_snippet=f["citation_snippet"],
                    validation_status=f["validation_status"]
                )
                db.add(field_obj)
            db.commit()

            # Stage 6: CONFIDENCE & REVIEW EVALUATION
            overall_confidence = sum(f["confidence"] for f in extracted_fields) / max(1, len(extracted_fields))
            doc.confidence_score = round(overall_confidence, 4)
            needs_review = has_missing or has_low_conf or (overall_confidence < settings.CONFIDENCE_APPROVAL_THRESHOLD)

            # Stage 7: HUMAN APPROVAL GATE
            if needs_review:
                execution.current_state = "PENDING_HUMAN_REVIEW"
                execution.status = "PAUSED_REVIEW"
                doc.status = "REVIEW_REQUIRED"

                trigger_reason = []
                if has_missing:
                    trigger_reason.append("Missing mandatory fields")
                if has_low_conf:
                    trigger_reason.append(f"Confidence below threshold ({round(overall_confidence, 2)} < {settings.CONFIDENCE_APPROVAL_THRESHOLD})")
                
                reason_str = ", ".join(trigger_reason) or "Human verification required"

                review_task = ReviewTask(
                    id=str(uuid.uuid4()),
                    execution_id=execution.id,
                    document_id=doc.id,
                    trigger_reason=reason_str,
                    status="PENDING",
                    assigned_role="operations_reviewer",
                    proposed_payload=field_dict
                )
                db.add(review_task)
                db.commit()

                WorkflowEngine._log_stage_event(
                    db, execution, "APPROVAL_GATE", "ESCALATED",
                    {"proposed_payload": field_dict},
                    {"review_task_id": review_task.id, "reason": reason_str},
                    tool="human_approval_gate", duration_ms=25.0
                )
                return execution

            # If clean & auto-approved -> Proceed to System Integration (ERP Sync)
            execution.current_state = "INTEGRATING_ERP"
            ext_ref = field_dict.get("invoice_number") or field_dict.get("order_id") or field_dict.get("certificate_id") or field_dict.get("claim_id") or f"REF-{doc.id[:8]}"
            idemp_key = f"idemp_{doc.id}_{doc.checksum_sha256[:8]}"

            success, resp_payload, status_code = SystemIntegrationService.sync_to_mock_erp(
                db=db,
                execution_id=execution.id,
                document_id=doc.id,
                entity_type=doc.category,
                external_reference=ext_ref,
                payload=field_dict,
                idempotency_key=idemp_key
            )

            WorkflowEngine._log_stage_event(
                db, execution, "INTEGRATING_ERP", "SUCCESS" if success else "FAILED",
                {"external_reference": ext_ref, "idempotency_key": idemp_key},
                resp_payload, tool="mock_erp_sync", duration_ms=45.0
            )

            # Complete Execution
            execution.current_state = "COMPLETED"
            execution.status = "SUCCESS"
            doc.status = "SYNCED"

        except Exception as e:
            execution.current_state = "FAILED"
            execution.status = "FAILED"
            execution.error_message = str(e)
            doc.status = "FAILED"
            WorkflowEngine._log_stage_event(
                db, execution, "ERROR_RECOVERY", "FAILED",
                {}, {"error": str(e)}, tool="exception_handler", duration_ms=10.0
            )
        finally:
            execution.completed_at = datetime.datetime.utcnow()
            execution.duration_ms = round((time.time() - t_start) * 1000, 2)
            # Recompute total tokens and costs for this execution
            telem_summary = TokenCostService.get_summary(db)
            execution.total_tokens = telem_summary["total_tokens"]
            execution.total_cost_usd = telem_summary["total_cost_usd"]
            db.commit()
            db.refresh(execution)

        return execution

    @staticmethod
    def resume_after_review(
        db: Session,
        review_task_id: str,
        decision: str, # APPROVE, REJECT, OVERRIDE
        corrections: Dict[str, Any],
        reviewer_id: str,
        reviewer_role: str,
        comments: Optional[str] = None
    ) -> WorkflowExecution:
        task = db.query(ReviewTask).filter(ReviewTask.id == review_task_id).first()
        if not task:
            raise ValueError(f"ReviewTask {review_task_id} not found.")

        execution = db.query(WorkflowExecution).filter(WorkflowExecution.id == task.execution_id).first()
        doc = db.query(Document).filter(Document.id == task.document_id).first()

        task.status = decision
        task.resolved_at = datetime.datetime.utcnow()

        if decision == "REJECT":
            execution.current_state = "COMPLETED"
            execution.status = "REJECTED_BY_REVIEWER"
            doc.status = "REJECTED"
            db.commit()
            return execution

        # APPROVE or OVERRIDE
        final_payload = dict(task.proposed_payload)
        if decision == "OVERRIDE" and corrections:
            final_payload.update(corrections)
            # Update ExtractedField values in DB
            for k, v in corrections.items():
                ef = db.query(ExtractedField).filter(
                    ExtractedField.document_id == doc.id,
                    ExtractedField.field_name == k
                ).first()
                if ef:
                    ef.field_value = str(v)
                    ef.confidence = 1.0
                    ef.is_missing = False
                    ef.validation_status = "CORRECTED"

        # Proceed to ERP Sync
        execution.current_state = "INTEGRATING_ERP"
        ext_ref = final_payload.get("invoice_number") or final_payload.get("order_id") or final_payload.get("certificate_id") or final_payload.get("claim_id") or f"REF-{doc.id[:8]}"
        idemp_key = f"idemp_{doc.id}_{doc.checksum_sha256[:8]}_reviewed"

        success, resp_payload, status_code = SystemIntegrationService.sync_to_mock_erp(
            db=db,
            execution_id=execution.id,
            document_id=doc.id,
            entity_type=doc.category,
            external_reference=ext_ref,
            payload=final_payload,
            idempotency_key=idemp_key
        )

        WorkflowEngine._log_stage_event(
            db, execution, "POST_REVIEW_ERP_SYNC", "SUCCESS" if success else "FAILED",
            {"reviewed_payload": final_payload, "reviewer": reviewer_id},
            resp_payload, tool="mock_erp_sync", duration_ms=45.0
        )

        execution.current_state = "COMPLETED"
        execution.status = "SUCCESS"
        doc.status = "SYNCED"
        execution.completed_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(execution)
        return execution

    @staticmethod
    def _run_stage(db: Session, execution: WorkflowExecution, stage_name: str, tool: str, func):
        t0 = time.time()
        execution.current_state = stage_name
        db.commit()
        res = func()
        duration = round((time.time() - t0) * 1000, 2)
        WorkflowEngine._log_stage_event(db, execution, stage_name, "SUCCESS", {}, {}, tool=tool, duration_ms=duration)
        return res

    @staticmethod
    def _stage_validate(file_path: Path, doc: Document):
        valid, msg, checksum, size = DataIntelligenceService.validate_file(file_path)
        if not valid:
            raise ValueError(msg)
        doc.checksum_sha256 = checksum
        doc.file_size_bytes = size

    @staticmethod
    def _log_stage_event(
        db: Session,
        execution: WorkflowExecution,
        stage_name: str,
        status: str,
        in_payload: Dict[str, Any],
        out_payload: Dict[str, Any],
        tool: str,
        duration_ms: float
    ):
        stage_log = WorkflowStageLog(
            id=str(uuid.uuid4()),
            execution_id=execution.id,
            stage_name=stage_name,
            status=status,
            input_payload=in_payload,
            output_payload=out_payload,
            tool_invoked=tool,
            duration_ms=duration_ms,
            timestamp=datetime.datetime.utcnow()
        )
        db.add(stage_log)
        db.commit()
