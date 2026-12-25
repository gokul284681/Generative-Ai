from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List

from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session

from app.agents.orchestrator import AGENT_CATALOG
from app.audit.service import record_audit_event
from app.core.config import get_settings
from app.core.security import hash_password
from app.document_intelligence.processor import (
    DOCUMENT_CATEGORIES,
    compute_sha256,
    process_document_pipeline,
)
from app.models.domain import (
    Agent,
    AgentExecution,
    Broker,
    Carrier,
    Document,
    DocumentCategory,
    DocumentVersion,
    EvaluationResult,
    ExceptionRecord,
    Insured,
    KnowledgeChunk,
    KnowledgeSource,
    ModelConfig,
    Notification,
    Policy,
    QCReview,
    Role,
    Submission,
    SystemRuleConfig,
    Team,
    Tenant,
    User,
    Workflow,
    WorkflowVersion,
    Workspace,
)
from app.workflows.engine import RAM_SETU_STAGES, default_edges, execute_workflow_for_document

settings = get_settings()


def _write_sample_pdf(path: Path, title: str, pages_lines: List[List[str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(path), pagesize=letter)
    width, height = letter
    for page_idx, lines in enumerate(pages_lines, start=1):
        c.setFont("Helvetica-Bold", 14)
        c.drawString(48, height - 48, title)
        c.setFont("Helvetica", 10)
        c.drawString(48, height - 66, f"INSUREIQ Commercial Insurance Record | Page {page_idx} of {len(pages_lines)}")
        y = height - 96
        for line in lines:
            c.drawString(48, y, line)
            y -= 18
        c.showPage()
    c.save()


def seed_initial_data(db: Session, force_demo_reset: bool = False) -> None:
    if not force_demo_reset and db.query(Tenant).first() is not None:
        return

    tenant = db.query(Tenant).filter(Tenant.slug == "ayodhya-commercial").first()
    if not tenant:
        tenant = Tenant(
            name="Ayodhya Commercial Risk Holdings",
            slug="ayodhya-commercial",
            settings_json={"human_control_underwriting": True, "default_retention_days": 2555},
        )
        db.add(tenant)
        db.flush()

    ws_prod = db.query(Workspace).filter(Workspace.tenant_id == tenant.id, Workspace.code == "PROD-PROP").first()
    if not ws_prod:
        ws_prod = Workspace(
            tenant_id=tenant.id,
            name="Commercial Property & Casualty",
            code="PROD-PROP",
            description="Primary commercial property, logistics, and manufacturing underwriting workspace.",
            is_demo=False,
        )
        db.add(ws_prod)

    ws_demo = db.query(Workspace).filter(Workspace.tenant_id == tenant.id, Workspace.code == "DEMO-SAGA").first()
    if not ws_demo:
        ws_demo = Workspace(
            tenant_id=tenant.id,
            name="Eternal Saga Demo Sandbox",
            code="DEMO-SAGA",
            description="Clearly labelled demo submissions and commercial sample PDFs.",
            is_demo=True,
        )
        db.add(ws_demo)
    db.flush()

    team = db.query(Team).filter(Team.tenant_id == tenant.id).first()
    if not team:
        team = Team(tenant_id=tenant.id, workspace_id=ws_demo.id, name="Ayodhya Underwriting & QC Guild")
        db.add(team)
        db.flush()

    roles_spec = [
        ("admin", "Full platform governance, model configuration, taxonomy, and demo reset.", ["*"]),
        ("underwriter", "Submission review, coverage analysis, and human-controlled bind/decline decisions.", ["submissions:read", "documents:read", "underwriting:decide", "knowledge:ask"]),
        ("qc_analyst", "Document verification, field correction, duplicate resolution, and QC.", ["documents:read", "fields:correct", "qc:review", "exceptions:resolve"]),
        ("broker_ops", "Submission creation, individual and bulk document upload.", ["submissions:write", "documents:upload", "documents:read"]),
        ("auditor", "Read-only inspection of immutable Akashic audit events and analytics.", ["audit:read", "analytics:read", "documents:read"]),
    ]
    for rname, rdesc, rperms in roles_spec:
        if not db.query(Role).filter(Role.tenant_id == tenant.id, Role.name == rname).first():
            db.add(Role(tenant_id=tenant.id, name=rname, description=rdesc, permissions_json=rperms))

    demo_pw_hash = hash_password("InsureIQ!2026")
    users_spec = [
        ("rama.admin@insureiq.io", "rama_admin", "Rama Governance Admin", "admin", ws_demo.id),
        ("alex.morgan@insureiq.io", "alex_morgan", "Alex Morgan (Senior Underwriter)", "underwriter", ws_demo.id),
        ("priya.nair@insureiq.io", "priya_nair", "Priya Nair (Lead QC Analyst)", "qc_analyst", ws_demo.id),
        ("marcus.chen@insureiq.io", "marcus_chen", "Marcus Chen (Broker Operations)", "broker_ops", ws_demo.id),
        ("elena.rostova@insureiq.io", "elena_rostova", "Elena Rostova (Compliance Auditor)", "auditor", ws_demo.id),
    ]
    user_map = {}
    for email, uname, fname, role, wsid in users_spec:
        u = db.query(User).filter(User.email == email).first()
        if not u:
            u = User(
                tenant_id=tenant.id,
                workspace_id=wsid,
                team_id=team.id,
                email=email,
                username=uname,
                full_name=fname,
                password_hash=demo_pw_hash,
                role_name=role,
                preferences_json={"experience_mode": "epic", "theme": "dark", "quality_profile": "high"},
            )
            db.add(u)
            db.flush()
        user_map[role] = u

    for code, name, _kws in DOCUMENT_CATEGORIES:
        if not db.query(DocumentCategory).filter(DocumentCategory.tenant_id == tenant.id, DocumentCategory.code == code).first():
            db.add(DocumentCategory(tenant_id=tenant.id, code=code, name=name, description=f"Commercial insurance category: {name}"))

    for agent_spec in AGENT_CATALOG:
        if not db.query(Agent).filter(Agent.code == agent_spec["code"]).first():
            db.add(
                Agent(
                    tenant_id=tenant.id,
                    code=agent_spec["code"],
                    name=agent_spec["name"],
                    character_guide=agent_spec["character_guide"],
                    purpose=agent_spec["purpose"],
                    model_name=settings.OLLAMA_MODEL,
                    status="ready",
                )
            )

    if not db.query(ModelConfig).filter(ModelConfig.tenant_id == tenant.id).first():
        db.add(
            ModelConfig(
                tenant_id=tenant.id,
                provider="ollama",
                base_url=settings.OLLAMA_BASE_URL,
                model_name=settings.OLLAMA_MODEL,
                embedding_model=settings.OLLAMA_EMBED_MODEL,
                is_active=True,
                last_status="local_configured",
            )
        )

    # Seed System Rule Configs
    rule_defaults = [
        ("validation_rule", "REQ_INSURED", "Require Named Insured", {"severity": "high"}),
        ("validation_rule", "DATE_ORDER_CHECK", "Expiration After Effective Date", {"severity": "critical"}),
        ("validation_rule", "XDOC_LIMITS_MATCH", "Cross-Document Limit Consistency", {"severity": "high"}),
        ("completeness_gate", "GATE_SIGNATURES", "Applicant Signature / Attestation", {"required": True}),
        ("extraction_schema", "CORE_17", "Commercial Property & Casualty 17-Field Schema", {"fields": 17}),
    ]
    for grp, rcode, rname, rcfg in rule_defaults:
        if not db.query(SystemRuleConfig).filter(SystemRuleConfig.tenant_id == tenant.id, SystemRuleConfig.code == rcode).first():
            db.add(SystemRuleConfig(tenant_id=tenant.id, rule_group=grp, code=rcode, name=rname, config_json=rcfg))

    # Workflow: Ram Setu 13-stage pipeline
    wf = db.query(Workflow).filter(Workflow.tenant_id == tenant.id).first()
    if not wf:
        wf = Workflow(
            tenant_id=tenant.id,
            name="Ram Setu Standard Commercial Intake Bridge",
            description="13-stage commercial insurance intelligence pipeline from Upload through Human Review and Final Status.",
            status="published",
        )
        db.add(wf)
        db.flush()
        wfv = WorkflowVersion(
            workflow_id=wf.id,
            version_number=1,
            nodes_json=RAM_SETU_STAGES,
            edges_json=default_edges(),
            published_by_user_id=user_map["admin"].id,
            change_note="Initial Ram Setu 13-stage bridge blueprint.",
        )
        db.add(wfv)
        db.flush()
        wf.active_version_id = wfv.id
    else:
        wfv = db.query(WorkflowVersion).filter(WorkflowVersion.id == wf.active_version_id).first()

    # Clear demo documents on reset
    if force_demo_reset:
        db.query(Document).filter(Document.tenant_id == tenant.id, Document.is_demo == True).delete()  # noqa: E712
        db.query(Submission).filter(Submission.tenant_id == tenant.id, Submission.is_demo == True).delete()  # noqa: E712
        db.flush()

    if db.query(Submission).filter(Submission.tenant_id == tenant.id).count() == 0:
        broker = Broker(tenant_id=tenant.id, agency_name="Meridian Risk Partners LLC", contact_name="Marcus Chen", contact_email="marcus.chen@insureiq.io", is_demo=True)
        carrier = Carrier(tenant_id=tenant.id, name="Celestial Commercial Assurance Co.", naic_code="10492", am_best_rating="A+")
        ins_apex = Insured(tenant_id=tenant.id, name="Apex ColdChain Logistics Inc.", naics_code="493120", primary_address="450 Harbor Terminal Way, Tacoma, WA 98421", industry="Cold Storage Warehousing", is_demo=True)
        ins_solaris = Insured(tenant_id=tenant.id, name="Solaris Precision Manufacturing Corp.", naics_code="332710", primary_address="8800 Silicon Ridge Blvd, Austin, TX 78758", industry="Precision Aerospace Machining", is_demo=True)
        db.add_all([broker, carrier, ins_apex, ins_solaris])
        db.flush()

        sub1 = Submission(
            tenant_id=tenant.id,
            workspace_id=ws_demo.id,
            submission_number="SUB-2026-001",
            insured_id=ins_apex.id,
            broker_id=broker.id,
            carrier_id=carrier.id,
            insured_name=ins_apex.name,
            line_of_business="Commercial Property & Cold Storage",
            effective_date="2026-07-01",
            expiration_date="2027-07-01",
            total_insured_value=15000000.0,
            status="ready_for_underwriting",
            underwriting_decision="pending_human_review",
            assigned_user_id=user_map["underwriter"].id,
            is_demo=True,
        )
        sub2 = Submission(
            tenant_id=tenant.id,
            workspace_id=ws_demo.id,
            submission_number="SUB-2026-002",
            insured_id=ins_solaris.id,
            broker_id=broker.id,
            carrier_id=carrier.id,
            insured_name=ins_solaris.name,
            line_of_business="Commercial General Liability & Property",
            effective_date="2026-08-01",
            expiration_date="2027-08-01",
            total_insured_value=9000000.0,
            status="exception_review",
            underwriting_decision="pending_human_review",
            assigned_user_id=user_map["underwriter"].id,
            is_demo=True,
        )
        db.add_all([sub1, sub2])
        db.flush()

        db.add(
            Policy(
                tenant_id=tenant.id,
                submission_id=sub1.id,
                policy_number="POL-AC-884210",
                carrier_name=carrier.name,
                effective_date="2026-07-01",
                expiration_date="2027-07-01",
                premium=142500.0,
                limits_json={"building": 12000000, "contents": 3000000},
                deductibles_json={"all_peril": 50000},
                status="quoted",
            )
        )

        demo_dir = settings.storage_root / "demo"
        pdfs_spec = [
            (
                sub1.id,
                "ACORD_125_Apex_ColdChain.pdf",
                "ACORD 125 Commercial Insurance Application",
                [
                    [
                        "Document Type: ACORD 125 Commercial Insurance Application",
                        "Named Insured: Apex ColdChain Logistics Inc.",
                        "Legal Entity: Apex ColdChain Logistics Inc.",
                        "Policy Number: POL-AC-884210",
                        "Mailing Address: 450 Harbor Terminal Way, Tacoma, WA 98421",
                        "Effective Date: 2026-07-01",
                        "Expiration Date: 2027-07-01",
                        "Carrier: Celestial Commercial Assurance Co.",
                        "Broker: Meridian Risk Partners LLC",
                        "Coverage: Commercial Property Special Form",
                        "Total Insured Value: $15,000,000.00",
                        "Deductible: $50,000.00",
                        "Annual Premium: $142,500.00",
                    ],
                    [
                        "Location #1: 450 Harbor Terminal Way, Tacoma, WA 98421",
                        "Property Description: Tilt-up Concrete Refrigerated Warehouse, Year Built 2018",
                        "Operations: NAICS 493120 Refrigerated Cold Storage & Distribution",
                        "Additional Insured: Port of Tacoma Terminal Authority",
                        "Endorsements: CP 00 10 Building & Personal Property, Ammonia Leakage",
                        "Applicant Signature: /s/ Elena Vance, CFO (Signed 2026-06-14)",
                    ],
                ],
            ),
            (
                sub1.id,
                "SOV_Apex_ColdChain.pdf",
                "Statement of Values (SOV) - Apex ColdChain Logistics",
                [
                    [
                        "Document Type: Statement of Values (SOV) Location Schedule",
                        "Named Insured: Apex ColdChain Logistics Inc.",
                        "Policy Number: POL-AC-884210",
                        "Location #1: 450 Harbor Terminal Way, Tacoma, WA 98421",
                        "Building Limit: $15,000,000.00",
                        "Construction: Tilt-up Concrete, 100% Wet + Dry Pipe Sprinklered",
                        "Effective Date: 2026-07-01",
                        "Expiration Date: 2027-07-01",
                    ]
                ],
            ),
            (
                sub1.id,
                "LossRuns_Apex_ColdChain.pdf",
                "5-Year Commercial Loss Run Summary",
                [
                    [
                        "Document Type: Loss Run Claims History Report",
                        "Named Insured: Apex ColdChain Logistics Inc.",
                        "Carrier: Celestial Commercial Assurance Co.",
                        "Valuation Date: 2026-06-01",
                        "Incurred Loss Total (5 Years): $18,400.00 (1 Minor Forklift Door Impact Claim, Closed)",
                        "Paid Loss: $18,400.00 | Open Reserves: $0.00",
                    ]
                ],
            ),
            (
                sub2.id,
                "Application_Solaris_Logistics.pdf",
                "ACORD 140 Commercial Property Application - Solaris",
                [
                    [
                        "Document Type: Commercial Insurance Application (ACORD 140)",
                        "Named Insured: Solaris Precision Manufacturing Corp.",
                        "Policy Number: POL-SL-559102",
                        "Premises Address: 8800 Silicon Ridge Blvd, Austin, TX 78758",
                        "Effective Date: 2026-08-01",
                        "Expiration Date: 2027-08-01",
                        "Broker: Meridian Risk Partners LLC",
                        "Coverage: Commercial Property & Equipment Breakdown",
                        "Total Insured Value: $8,500,000.00",
                        "Deductible: $25,000.00",
                        "Annual Premium: $74,200.00",
                    ]
                ],
            ),
            (
                sub2.id,
                "Policy_Declarations_Solaris.pdf",
                "Commercial Property Policy Declarations - Solaris",
                [
                    [
                        "Document Type: Commercial Property Policy Declarations Page",
                        "Named Insured: Solaris Precision Manufacturing Corp.",
                        "Policy Number: POL-SL-559102",
                        "Carrier: Celestial Commercial Assurance Co.",
                        "Effective Date: 2026-08-01",
                        "Expiration Date: 2027-08-01",
                        "Building Limit: $9,000,000.00",
                        "Deductible: $25,000.00",
                        "Annual Premium: $78,900.00",
                        "Endorsements: Broad Form Machinery & CNC Equipment Coverage",
                    ]
                ],
            ),
        ]

        for sub_id, fname, title, pages_lines in pdfs_spec:
            fpath = demo_dir / fname
            _write_sample_pdf(fpath, title, pages_lines)
            rel_path = f"demo/{fname}"
            doc = Document(
                tenant_id=tenant.id,
                workspace_id=ws_demo.id,
                submission_id=sub_id,
                owner_user_id=user_map["broker_ops"].id,
                filename=fname,
                original_filename=fname,
                mime_type="application/pdf",
                file_size_bytes=fpath.stat().st_size,
                sha256_hash=compute_sha256(fpath),
                storage_path=rel_path,
                is_demo=True,
            )
            db.add(doc)
            db.flush()
            db.add(
                DocumentVersion(
                    document_id=doc.id,
                    version_number=1,
                    sha256_hash=doc.sha256_hash,
                    storage_path=rel_path,
                    uploaded_by_user_id=user_map["broker_ops"].id,
                    change_note="Initial demo document ingestion",
                )
            )
            process_document_pipeline(db, doc, fpath, actor_user_id=user_map["broker_ops"].id, actor_email="marcus.chen@insureiq.io")
            if wfv:
                execute_workflow_for_document(db, tenant_id=tenant.id, workflow=wf, version=wfv, document=doc)

        # Create explicit QC & Exception sample for SUB-2026-002 discrepancy
        solaris_doc = db.query(Document).filter(Document.original_filename == "Policy_Declarations_Solaris.pdf").first()
        if solaris_doc:
            db.add(
                QCReview(
                    tenant_id=tenant.id,
                    document_id=solaris_doc.id,
                    submission_id=sub2.id,
                    assigned_to_user_id=user_map["qc_analyst"].id,
                    sampling_reason="cross_document_limit_variance",
                    discrepancy_count=1,
                    outcome="pending",
                    notes="Application lists $8,500,000 TIV whereas Policy Declarations states $9,000,000 Building Limit.",
                    checklist_json=[
                        {"item": "Insured Name Match", "status": "passed"},
                        {"item": "Policy Period Consistency", "status": "passed"},
                        {"item": "Building Limit vs ACORD 140 TIV", "status": "failed"},
                    ],
                )
            )
            db.add(
                ExceptionRecord(
                    tenant_id=tenant.id,
                    submission_id=sub2.id,
                    document_id=solaris_doc.id,
                    category="cross_document_limit_mismatch",
                    severity="high",
                    title="TIV Limit Discrepancy ($8.5M vs $9.0M) on Solaris Submission",
                    root_cause="ACORD 140 application declares $8,500,000.00 TIV while Policy Declarations lists $9,000,000.00.",
                    status="open",
                    assigned_user_id=user_map["qc_analyst"].id,
                    sla_due_at=datetime.now(timezone.utc) + timedelta(hours=18),
                )
            )

        # Seed Underwriting Guidelines Knowledge Source for Jambavan RAG
        uw_guide = KnowledgeSource(
            tenant_id=tenant.id,
            title="Ayodhya Commercial Property Underwriting Guidelines v2026.1",
            source_type="underwriting_guideline",
        )
        db.add(uw_guide)
        db.flush()
        guide_chunks = [
            (1, "Cold Storage & Refrigerated Warehouses (NAICS 493120): Require 100% wet/dry-pipe sprinkler coverage, ammonia leakage endorsement verification, and minimum $25,000 all-peril deductible for TIV above $10,000,000."),
            (2, "Human Governance Policy: AI systems in INSUREIQ may extract, validate, compare, and recommend risk observations, but AI must NEVER autonomously approve, decline, or bind commercial insurance coverage. Only authorized human underwriters or admins may bind coverage after resolving critical QC exceptions."),
            (3, "Cross-Document Limit Variance Rule: Any variance exceeding 2% between ACORD 125/140 Total Insured Value and Statement of Values or Policy Declarations must trigger a High-severity exception in Lanka and block binding until reconciled."),
        ]
        for pg, txt in guide_chunks:
            db.add(
                KnowledgeChunk(
                    tenant_id=tenant.id,
                    source_id=uw_guide.id,
                    page_number=pg,
                    chunk_index=pg - 1,
                    content=txt,
                )
            )

        # Seed Evaluation Metrics (labelled 'evaluation' / 'demo')
        eval_rows = [
            ("commercial_gold_set_v1", "v1.0.0", "classification_accuracy", 0.94, 50, "evaluation"),
            ("commercial_gold_set_v1", "v1.0.0", "extraction_precision", 0.92, 170, "evaluation"),
            ("commercial_gold_set_v1", "v1.0.0", "extraction_recall", 0.89, 170, "evaluation"),
            ("commercial_gold_set_v1", "v1.0.0", "evidence_grounding_rate", 0.98, 170, "evaluation"),
            ("commercial_gold_set_v1", "v1.0.0", "hallucination_rate", 0.01, 100, "evaluation"),
        ]
        for ds, ver, mname, mval, samp, lbl in eval_rows:
            db.add(
                EvaluationResult(
                    tenant_id=tenant.id,
                    dataset_name=ds,
                    run_version=ver,
                    metric_name=mname,
                    metric_value=mval,
                    sample_size=samp,
                    data_label=lbl,
                )
            )

        # Seed sample notifications & initial audit record
        db.add(
            Notification(
                tenant_id=tenant.id,
                user_id=user_map["underwriter"].id,
                title="Solaris Limit Variance Detected",
                message="Jatayu flagged a $500,000 limit variance on SUB-2026-002 before binding.",
                severity="warning",
                link_route="/exceptions",
            )
        )
        record_audit_event(
            db,
            tenant_id=tenant.id,
            actor_user_id=user_map["admin"].id,
            actor_email="rama.admin@insureiq.io",
            event_type="system.seeded",
            resource_type="workspace",
            resource_id=ws_demo.id,
            action="initialize_demo_kingdom",
            after={"submissions": 2, "demo": True},
        )

    db.commit()
