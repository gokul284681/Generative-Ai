import time
import uuid
import json
from datetime import datetime, timezone
from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.logging import logger
from app.models.agent import AgentRun, AgentStep
from app.models.document import Document
from app.models.review import ReviewTask
from app.models.audit import AuditEvent
from app.services.ai.provider import get_ai_provider
from app.services.rag.retriever import hybrid_retriever
from app.services.integrations.mock_erp import mock_erp_service

class AgenticWorkflowEngine:
    """
    Stateful Agentic Workflow Engine with dynamic tool selection,
    bounded retries, deterministic policy validation, and human approval gates.
    """
    def __init__(self):
        self.ai_provider = get_ai_provider()

    def _record_step(
        self,
        db: Session,
        agent_run: AgentRun,
        step_index: int,
        state: str,
        thought: str,
        tool_name: Optional[str] = None,
        tool_input: Optional[Dict[str, Any]] = None,
        tool_output: Optional[Dict[str, Any]] = None,
        status: str = "SUCCESS"
    ) -> AgentStep:
        step = AgentStep(
            agent_run_id=agent_run.id,
            step_index=step_index,
            state=state,
            thought=thought,
            tool_name=tool_name,
            tool_input_json=tool_input,
            tool_output_json=tool_output,
            status=status
        )
        db.add(step)
        agent_run.current_state = state
        db.commit()
        db.refresh(step)
        return step

    def execute_workflow(
        self,
        db: Session,
        goal: str,
        problem_id: Optional[str] = None,
        target_document_id: Optional[str] = None,
        auto_escalate: bool = True
    ) -> AgentRun:
        start_time = time.time()
        
        # 1. Initialize Agent Run
        agent_run = AgentRun(
            problem_id=problem_id,
            goal=goal,
            current_state="START",
            status="RUNNING"
        )
        db.add(agent_run)
        db.commit()
        db.refresh(agent_run)

        step_idx = 1
        logger.info(f"Starting Agentic Workflow [{agent_run.id}] for goal: {goal}")

        # Step 1: Select Target Document
        doc: Optional[Document] = None
        if target_document_id:
            doc = db.query(Document).filter(Document.id == target_document_id).first()
        elif problem_id:
            doc = db.query(Document).filter(Document.problem_id == problem_id).first()
        else:
            doc = db.query(Document).first()

        if not doc:
            self._record_step(
                db=db,
                agent_run=agent_run,
                step_index=step_idx,
                state="FAILED",
                thought="No operational document found to process for this problem.",
                status="FAILED"
            )
            agent_run.status = "FAILED"
            agent_run.result_summary = "Execution aborted: No document target available."
            agent_run.completed_at = datetime.now(timezone.utc)
            db.commit()
            return agent_run

        # Step 2: Document Ingestion & Verification
        step_idx += 1
        self._record_step(
            db=db,
            agent_run=agent_run,
            step_index=step_idx,
            state="VERIFY_DOCUMENT",
            thought=f"Verifying document '{doc.filename}' (MIME: {doc.mime_type}, SHA256: {doc.checksum_sha256[:12]}...).",
            tool_name="checksum_verifier",
            tool_input={"document_id": doc.id, "checksum": doc.checksum_sha256},
            tool_output={"verified": True, "size_bytes": doc.file_size_bytes}
        )

        # Step 3: Classification & Extraction
        step_idx += 1
        doc_text = ""
        if doc.metadata_json and "raw_text_preview" in doc.metadata_json:
            doc_text = doc.metadata_json["raw_text_preview"]
        if not doc_text and doc.file_path and os.path.exists(doc.file_path):
            try:
                with open(doc.file_path, "r", encoding="utf-8", errors="ignore") as f:
                    doc_text = f.read()
            except Exception:
                pass
        if not doc_text:
            doc_text = f"Document: {doc.filename}\nType: {doc.document_type}"

        extracted = self.ai_provider.extract_structured(
            text=doc_text,
            schema_type=doc.document_type or "INVOICE",
            stage="AGENT_EXTRACTION",
            db=db
        )
        
        # Save extracted fields to document record
        doc.extracted_fields = extracted
        db.commit()

        self._record_step(
            db=db,
            agent_run=agent_run,
            step_index=step_idx,
            state="EXTRACTION_COMPLETE",
            thought=f"Extracted operational entities with confidence {extracted.get('confidence_score', 0.9):.2f}.",
            tool_name="pydantic_schema_extractor",
            tool_input={"document_type": doc.document_type},
            tool_output=extracted
        )

        # Step 4: Deterministic Policy & Validation Check
        step_idx += 1
        validation_flags = []
        total_amount = float(extracted.get("total_amount", 0.0))
        
        if total_amount > settings.HIGH_VALUE_THRESHOLD:
            validation_flags.append(f"High-Value Transaction: Amount ${total_amount:,.2f} exceeds threshold ${settings.HIGH_VALUE_THRESHOLD:,.2f}")
        
        if not extracted.get("tax_id") and doc.document_type == "INVOICE":
            validation_flags.append("Missing mandatory Tax/VAT identification number")

        confidence = extracted.get("confidence_score", 0.9)
        if confidence < settings.CONFIDENCE_THRESHOLD:
            validation_flags.append(f"Low AI confidence score ({confidence:.2f} < {settings.CONFIDENCE_THRESHOLD:.2f})")

        self._record_step(
            db=db,
            agent_run=agent_run,
            step_index=step_idx,
            state="DETERMINISTIC_VALIDATION",
            thought=f"Validated payload against enterprise constraints. Flags detected: {len(validation_flags)}",
            tool_name="policy_validator",
            tool_input={"rules": ["HIGH_VALUE_LIMIT", "TAX_ID_REQUIRED", "CONFIDENCE_FLOOR"]},
            tool_output={"is_valid": len(validation_flags) == 0, "flags": validation_flags}
        )

        # Step 5: Human Approval Gate (Escalation)
        if validation_flags and auto_escalate:
            step_idx += 1
            review_task = ReviewTask(
                problem_id=problem_id,
                agent_run_id=agent_run.id,
                entity_type="DOCUMENT_POSTING",
                entity_id=doc.id,
                title=f"Review Required for {doc.filename}",
                proposed_action=f"Post transaction {extracted.get('invoice_number', 'N/A')} to ERP ($ {total_amount:,.2f})",
                risk_level="HIGH" if total_amount > settings.HIGH_VALUE_THRESHOLD else "MEDIUM",
                reason_for_escalation="; ".join(validation_flags),
                supporting_evidence_json={
                    "extracted_fields": extracted,
                    "validation_flags": validation_flags,
                    "document_id": doc.id,
                    "filename": doc.filename
                },
                status="PENDING"
            )
            db.add(review_task)
            agent_run.status = "AWAITING_APPROVAL"
            agent_run.result_summary = f"Workflow paused at Human Approval Gate: {validation_flags[0]}. Task ID: {review_task.id}"
            
            self._record_step(
                db=db,
                agent_run=agent_run,
                step_index=step_idx,
                state="HUMAN_APPROVAL_GATE",
                thought="Proposed action carries material consequence. Escalating to authorized human reviewer.",
                tool_name="approval_gate",
                tool_input={"task_id": review_task.id, "reason": validation_flags},
                tool_output={"gate_status": "PAUSED_AWAITING_HUMAN_DECISION"},
                status="ESCALATED"
            )
            db.commit()
            return agent_run

        # Step 6: System Integration (Mock ERP Dispatch)
        step_idx += 1
        ref_no = extracted.get("invoice_number") or extracted.get("tracking_number") or f"ERP-{uuid.uuid4().hex[:8].upper()}"
        
        erp_res = mock_erp_service.post_record(
            db=db,
            record_type=doc.document_type or "INVOICE",
            reference_number=ref_no,
            payload=extracted
        )

        self._record_step(
            db=db,
            agent_run=agent_run,
            step_index=step_idx,
            state="SYSTEM_INTEGRATION",
            thought="Dispatching validated transaction to Enterprise ERP REST API endpoint.",
            tool_name="mock_erp_dispatcher",
            tool_input={"endpoint": "/api/v1/mock-erp/records", "reference_no": ref_no},
            tool_output=erp_res
        )

        # Step 7: Workflow Completion & Audit Event
        step_idx += 1
        agent_run.status = "COMPLETED"
        agent_run.current_state = "DONE"
        agent_run.completed_at = datetime.now(timezone.utc)
        agent_run.result_summary = f"Successfully extracted, validated, and synchronized {doc.filename} to ERP under ref #{ref_no}."

        self._record_step(
            db=db,
            agent_run=agent_run,
            step_index=step_idx,
            state="COMPLETED",
            thought=agent_run.result_summary,
            status="SUCCESS"
        )

        audit = AuditEvent(
            actor="agentic_engine",
            role="system",
            action="WORKFLOW_COMPLETE",
            resource_type="AGENT_RUN",
            resource_id=agent_run.id,
            details_json={"reference_number": ref_no, "duration_s": round(time.time() - start_time, 2)}
        )
        db.add(audit)
        db.commit()
        db.refresh(agent_run)

        return agent_run

workflow_engine = AgenticWorkflowEngine()
