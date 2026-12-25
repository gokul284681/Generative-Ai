"""Seed script for InsureIQ enterprise database and sample commercial insurance documents."""

from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session

from .config import settings
from .database import (
    AIAgentRecord,
    AuditLog,
    Document,
    ExceptionItem,
    ExtractedField,
    KnowledgeChunk,
    LearningMission,
    NotificationItem,
    Submission,
    UnderwritingDecision,
    User,
    WorkflowDefinition,
)
from .services.auth_service import hash_password


def _generate_sample_pdf(path: Path, title: str, lines: list[str]) -> bytes:
    path.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(path), pagesize=letter)
    c.setFont("Helvetica-Bold", 15)
    c.drawString(52, 742, title)
    c.setFont("Helvetica", 10)
    y = 710
    for line in lines:
        c.drawString(52, y, line)
        y -= 24
    c.showPage()
    c.save()
    return path.read_bytes()


def seed_database(db: Session) -> None:
    if db.query(User).first() is not None:
        return

    # 1. Users across RBAC roles
    users = [
        User(
            id="usr_uw_01",
            email="alex.morgan@insureiq.io",
            full_name="Alex Morgan",
            role="underwriter",
            department="Commercial Property & Specialty",
            password_hash=hash_password("InsureIQ!2026"),
            xp=1450,
            level=6,
            preferences_json=json.dumps({"theme": "dark", "reduced_motion": False, "character_companions": True}),
        ),
        User(
            id="usr_qc_01",
            email="priya.nair@insureiq.io",
            full_name="Priya Nair",
            role="qc_analyst",
            department="Document Intelligence & QC",
            password_hash=hash_password("InsureIQ!2026"),
            xp=1180,
            level=5,
            preferences_json=json.dumps({"theme": "dark", "reduced_motion": False, "character_companions": True}),
        ),
        User(
            id="usr_ops_01",
            email="marcus.chen@insureiq.io",
            full_name="Marcus Chen",
            role="broker_ops",
            department="Submission Intake & Broker Relations",
            password_hash=hash_password("InsureIQ!2026"),
            xp=820,
            level=4,
            preferences_json=json.dumps({"theme": "light", "reduced_motion": False, "character_companions": True}),
        ),
        User(
            id="usr_aud_01",
            email="elena.rostova@insureiq.io",
            full_name="Elena Rostova",
            role="auditor",
            department="Compliance & Audit Governance",
            password_hash=hash_password("InsureIQ!2026"),
            xp=960,
            level=4,
            preferences_json=json.dumps({"theme": "dark", "reduced_motion": True, "character_companions": True}),
        ),
        User(
            id="usr_adm_01",
            email="admin@insureiq.io",
            full_name="Jordan Vance",
            role="admin",
            department="Enterprise Platform Administration",
            password_hash=hash_password("InsureIQ!2026"),
            xp=2100,
            level=8,
            preferences_json=json.dumps({"theme": "dark", "reduced_motion": False, "character_companions": True}),
        ),
    ]
    db.add_all(users)

    # 2. Commercial Insurance Submissions
    submissions = [
        Submission(
            id="sub_001",
            submission_number="SUB-2026-1042",
            insured_name="Apex Cold-Chain Logistics LLC",
            insured_industry="Refrigerated Warehousing & Distribution",
            insured_fein="84-3920144",
            insured_address="1400 Harbor Industrial Pkwy, Savannah, GA 31408",
            broker_name="Clara Vance",
            broker_agency="Meridian Commercial Risk Partners",
            broker_email="cvance@meridianrisk.com",
            line_of_business="Commercial Property",
            effective_date="2026-07-01",
            expiration_date="2027-07-01",
            tiv_amount=24500000.0,
            requested_limit=15000000.0,
            premium_estimate=186400.0,
            status="qc_review",
            stage="Quality Control & Evidence Audit",
            assigned_owner="Alex Morgan",
            sla_due_at="2026-12-08T18:00:00Z",
            sla_status="at_risk",
            risk_score=64.5,
            ai_summary="Multi-site cold-storage property schedule ($24.5M TIV). SOV shows $25.8M vs ACORD $24.5M — flagged for QC reconciliation before underwriting sign-off.",
        ),
        Submission(
            id="sub_002",
            submission_number="SUB-2026-1048",
            insured_name="Pacific Precision Robotics Inc.",
            insured_industry="Industrial Automation Manufacturing",
            insured_fein="91-7741209",
            insured_address="4200 Silicon Way, San Jose, CA 95134",
            broker_name="David Ortiz",
            broker_agency="Aegis Global Brokerage",
            broker_email="dortiz@aegisbroker.com",
            line_of_business="Commercial General Liability & Tech E&O",
            effective_date="2026-08-01",
            expiration_date="2027-08-01",
            tiv_amount=12800000.0,
            requested_limit=10000000.0,
            premium_estimate=142000.0,
            status="underwriting",
            stage="Underwriting Review",
            assigned_owner="Alex Morgan",
            sla_due_at="2026-12-10T17:00:00Z",
            sla_status="on_track",
            risk_score=48.0,
            ai_summary="Clean 5-year loss run ($18,400 total incurred across 2 minor claims). NFPA-13 sprinkler verified at 100% coverage. Ready for human underwriter decision.",
        ),
        Submission(
            id="sub_003",
            submission_number="SUB-2026-1051",
            insured_name="Beacon BioPharma Labs Corp.",
            insured_industry="Pharmaceutical R&D Facilities",
            insured_fein="52-6104482",
            insured_address="880 Kendall Square, Cambridge, MA 02139",
            broker_name="Hannah Sterling",
            broker_agency="Beacon Hill Insurance Advisors",
            broker_email="hsterling@bhia.com",
            line_of_business="Commercial Package (Property + Inland Marine)",
            effective_date="2026-09-01",
            expiration_date="2027-09-01",
            tiv_amount=41200000.0,
            requested_limit=25000000.0,
            premium_estimate=319500.0,
            status="approved_to_quote",
            stage="Approval & Quote Governance",
            assigned_owner="Alex Morgan",
            sla_due_at="2026-12-09T12:00:00Z",
            sla_status="on_track",
            risk_score=39.2,
            ai_summary="Strong engineering controls, dual backup generators, zero open fire protection impairments. Approved to quote by human underwriter.",
        ),
        Submission(
            id="sub_004",
            submission_number="SUB-2026-1055",
            insured_name="Summit Ridge Timber & Milling Co.",
            insured_industry="Lumber Processing & Sawmills",
            insured_fein="77-1190833",
            insured_address="910 Cascade Hwy, Eugene, OR 97401",
            broker_name="Clara Vance",
            broker_agency="Meridian Commercial Risk Partners",
            broker_email="cvance@meridianrisk.com",
            line_of_business="Commercial Property",
            effective_date="2026-07-15",
            expiration_date="2027-07-15",
            tiv_amount=9400000.0,
            requested_limit=9400000.0,
            premium_estimate=164000.0,
            status="intake",
            stage="Document Intake & Extraction",
            assigned_owner="Marcus Chen",
            sla_due_at="2026-12-07T16:00:00Z",
            sla_status="breached",
            risk_score=78.5,
            ai_summary="High-hazard woodworking occupancy. Awaiting updated dust-collection inspection report and signed ACORD 140.",
        ),
    ]
    db.add_all(submissions)

    # 3. Documents + Generated Real PDFs + Extracted Fields with Bounding Boxes
    doc1_path = settings.storage_dir / "sub_001" / "doc_001_ACORD_125_Apex_ColdChain.pdf"
    doc1_bytes = _generate_sample_pdf(
        doc1_path,
        "ACORD 125 - COMMERCIAL INSURANCE APPLICATION",
        [
            "Submission: SUB-2026-1042 | Effective Date: 2026-07-01 to 2027-07-01",
            "Named Insured: Apex Cold-Chain Logistics LLC (FEIN: 84-3920144)",
            "Producing Agency: Meridian Commercial Risk Partners (Clara Vance)",
            "Line of Business: Commercial Property | Requested Limit: $15,000,000",
            "Total Insured Value (TIV): $24,500,000.00 across 3 Savannah GA facilities",
            "Fire Protection: 100% Wet-Pipe Sprinklered (NFPA-13 Central Station Alarm)",
            "Prior 5-Year Incurred Losses: $142,500.00 (2 ammonia valve claims closed)",
        ],
    )
    doc2_path = settings.storage_dir / "sub_001" / "doc_002_SOV_Apex_ColdChain.pdf"
    doc2_bytes = _generate_sample_pdf(
        doc2_path,
        "STATEMENT OF VALUES (SOV) - APEX COLD-CHAIN LOGISTICS",
        [
            "Location #1: 1400 Harbor Industrial Pkwy - Building: $14,200,000 | Contents: $3,600,000",
            "Location #2: 1420 Harbor Industrial Pkwy - Building: $4,800,000 | Contents: $1,200,000",
            "Location #3: 220 Port Logistics Blvd - Building: $1,500,000 | BI: $500,000",
            "Schedule Total Insured Value (TIV): $25,800,000.00",
            "Construction: Tilt-up Concrete / Non-Combustible (2019)",
            "Sprinkler Status: 100% Automatic Sprinkler + Dry-System Freezer Zones",
        ],
    )
    doc3_path = settings.storage_dir / "sub_002" / "doc_003_LossRuns_Pacific_Robotics.pdf"
    doc3_bytes = _generate_sample_pdf(
        doc3_path,
        "5-YEAR COMMERCIAL LOSS RUN SUMMARY - PACIFIC PRECISION ROBOTICS",
        [
            "Named Insured: Pacific Precision Robotics Inc. | Valuation Date: 2026-06-01",
            "Claim #GL-2023-091: Minor loading dock scrape - Paid: $11,200 | Reserve: $0 (Closed)",
            "Claim #GL-2024-412: Calibration sensor transit damage - Paid: $7,200 | Reserve: $0 (Closed)",
            "Total 5-Year Incurred Losses: $18,400.00 | Loss Ratio: 12.9%",
            "Producer: Aegis Global Brokerage (David Ortiz)",
        ],
    )

    docs = [
        Document(
            id="doc_001",
            submission_id="sub_001",
            filename="ACORD_125_Apex_ColdChain.pdf",
            content_type="application/pdf",
            file_size=len(doc1_bytes),
            sha256_hash=hashlib.sha256(doc1_bytes).hexdigest(),
            is_duplicate=False,
            category="ACORD 125 Commercial Application",
            classification_confidence=0.97,
            processing_status="extracted",
            page_count=1,
            storage_path=str(doc1_path),
            ocr_text="ACORD 125 Commercial Insurance Application. Named Insured: Apex Cold-Chain Logistics LLC. Effective Date: 2026-07-01. Total Insured Value (TIV): $24,500,000.00. Fire Protection: 100% Wet-Pipe Sprinklered NFPA-13. Prior 5-Year Incurred Losses: $142,500.00.",
        ),
        Document(
            id="doc_002",
            submission_id="sub_001",
            filename="SOV_Apex_ColdChain.pdf",
            content_type="application/pdf",
            file_size=len(doc2_bytes),
            sha256_hash=hashlib.sha256(doc2_bytes).hexdigest(),
            is_duplicate=False,
            category="Statement of Values (SOV)",
            classification_confidence=0.95,
            processing_status="discrepancy_flagged",
            page_count=1,
            storage_path=str(doc2_path),
            ocr_text="Statement of Values (SOV) Apex Cold-Chain Logistics. Location #1 Building $14,200,000 Contents $3,600,000. Location #2 $6,000,000. Location #3 $2,000,000. Schedule Total Insured Value (TIV): $25,800,000.00. Construction: Tilt-up Concrete 2019.",
        ),
        Document(
            id="doc_003",
            submission_id="sub_002",
            filename="LossRuns_Pacific_Robotics.pdf",
            content_type="application/pdf",
            file_size=len(doc3_bytes),
            sha256_hash=hashlib.sha256(doc3_bytes).hexdigest(),
            is_duplicate=False,
            category="Loss Run History",
            classification_confidence=0.98,
            processing_status="verified",
            page_count=1,
            storage_path=str(doc3_path),
            ocr_text="5-Year Commercial Loss Run Summary Pacific Precision Robotics Inc. Claim #GL-2023-091 $11,200 Closed. Claim #GL-2024-412 $7,200 Closed. Total 5-Year Incurred Losses: $18,400.00. Loss Ratio: 12.9%.",
        ),
    ]
    db.add_all(docs)

    fields = [
        ExtractedField(
            id="fld_001", document_id="doc_001", submission_id="sub_001",
            field_name="insured_name", field_label="Named Insured", field_value="Apex Cold-Chain Logistics LLC",
            confidence=0.98, page_number=1, bbox_x=0.07, bbox_y=0.145, bbox_w=0.45, bbox_h=0.04,
            validation_status="valid", validation_note="Exact match with submission header.", qc_status="verified",
        ),
        ExtractedField(
            id="fld_002", document_id="doc_001", submission_id="sub_001",
            field_name="effective_date", field_label="Effective Date", field_value="2026-07-01",
            confidence=0.97, page_number=1, bbox_x=0.07, bbox_y=0.105, bbox_w=0.38, bbox_h=0.038,
            validation_status="valid", validation_note="Matches proposed policy term.", qc_status="verified",
        ),
        ExtractedField(
            id="fld_003", document_id="doc_001", submission_id="sub_001",
            field_name="tiv_amount", field_label="ACORD 125 Stated TIV", field_value="$24,500,000.00",
            confidence=0.95, page_number=1, bbox_x=0.07, bbox_y=0.25, bbox_w=0.42, bbox_h=0.04,
            validation_status="discrepancy", validation_note="Differs by $1,300,000 from SOV Schedule ($25,800,000.00).", qc_status="pending",
        ),
        ExtractedField(
            id="fld_004", document_id="doc_001", submission_id="sub_001",
            field_name="sprinkler_status", field_label="Fire Protection / Sprinkler", field_value="100% Wet-Pipe Sprinklered (NFPA-13)",
            confidence=0.93, page_number=1, bbox_x=0.07, bbox_y=0.295, bbox_w=0.52, bbox_h=0.04,
            validation_status="valid", validation_note="Meets commercial cold-storage protection standard.", qc_status="verified",
        ),
        ExtractedField(
            id="fld_005", document_id="doc_001", submission_id="sub_001",
            field_name="incurred_losses", field_label="5-Year Incurred Losses", field_value="$142,500.00",
            confidence=0.89, page_number=1, bbox_x=0.07, bbox_y=0.335, bbox_w=0.44, bbox_h=0.04,
            validation_status="warning", validation_note="Ammonia valve claims require engineering loss-control confirmation.", qc_status="pending",
        ),
        ExtractedField(
            id="fld_006", document_id="doc_002", submission_id="sub_001",
            field_name="tiv_amount", field_label="SOV Schedule Total TIV", field_value="$25,800,000.00",
            confidence=0.96, page_number=1, bbox_x=0.07, bbox_y=0.215, bbox_w=0.44, bbox_h=0.04,
            validation_status="discrepancy", validation_note="Location #3 ($2,000,000) omitted from ACORD 125 summary.", qc_status="pending",
        ),
        ExtractedField(
            id="fld_007", document_id="doc_003", submission_id="sub_002",
            field_name="incurred_losses", field_label="5-Year Incurred Losses", field_value="$18,400.00",
            confidence=0.98, page_number=1, bbox_x=0.07, bbox_y=0.215, bbox_w=0.42, bbox_h=0.04,
            validation_status="valid", validation_note="All claims closed with $0 open reserve.", qc_status="verified",
        ),
    ]
    db.add_all(fields)

    # 4. Exceptions
    exceptions = [
        ExceptionItem(
            id="exc_001",
            submission_id="sub_001",
            document_id="doc_002",
            title="SOV vs ACORD 125 TIV Mismatch ($1.3M Variance)",
            severity="high",
            category="cross_document_validation",
            description="ACORD 125 declares $24,500,000 TIV whereas SOV schedule sums to $25,800,000 across 3 locations (Location #3 Port Logistics Blvd omitted on ACORD).",
            status="open",
            assigned_to="Priya Nair (Jade Chan QC Queue)",
        ),
        ExceptionItem(
            id="exc_002",
            submission_id="sub_004",
            document_id=None,
            title="Missing Dust-Collection Inspection & Signed ACORD 140",
            severity="critical",
            category="completeness_check",
            description="Sawmill occupancy requires current NFPA-664 dust-collection inspection before underwriting evaluation.",
            status="open",
            assigned_to="Marcus Chen",
        ),
    ]
    db.add_all(exceptions)

    # 5. Human-Authorized Approval Decision (sub_003)
    db.add(
        UnderwritingDecision(
            id="dec_001",
            submission_id="sub_003",
            decision="approved_to_quote",
            rationale="Strong sprinklered R&D facility protection, low loss history, verified SOV.",
            conditions="Subject to quarterly backup-generator test log verification.",
            decided_by_user_id="usr_uw_01",
            decided_by_name="Alex Morgan",
            ai_advisory_only=True,
        )
    )

    # 6. Eight Required AI Agents (Mapped to Ben 10 Omnitrix Aliens)
    agents = [
        AIAgentRecord(
            id="agt_intake", name="Intake Agent", role_type="intake",
            assigned_alien="Upchuck", alien_id="ben_alien_016", supervisor_character="Ben Tennyson",
            description="Ingests single uploads and ZIP archives, computes SHA-256 checksums, and flags duplicate files.",
            total_runs=42, avg_latency_ms=210,
        ),
        AIAgentRecord(
            id="agt_classify", name="Classification Agent", role_type="classification",
            assigned_alien="Eye Guy", alien_id="ben_alien_021", supervisor_character="Gwen Tennyson",
            description="Classifies ACORD 125/140 applications, Loss Runs, SOV schedules, and inspection reports.",
            total_runs=39, avg_latency_ms=280,
        ),
        AIAgentRecord(
            id="agt_extract", name="Extraction Agent", role_type="extraction",
            assigned_alien="Grey Matter", alien_id="ben_alien_005", supervisor_character="Gwen Tennyson",
            description="Extracts structured commercial insurance fields with page numbers and bounding-box coordinates.",
            total_runs=38, avg_latency_ms=490,
        ),
        AIAgentRecord(
            id="agt_validate", name="Validation Agent", role_type="validation",
            assigned_alien="Cannonbolt", alien_id="ben_alien_011", supervisor_character="Rook Blonko",
            description="Runs cross-document numeric and date consistency rules across ACORD forms and SOV schedules.",
            total_runs=35, avg_latency_ms=310,
        ),
        AIAgentRecord(
            id="agt_complete", name="Completeness Agent", role_type="completeness",
            assigned_alien="Brainstorm", alien_id="ben_alien_029", supervisor_character="Gwen Tennyson",
            description="Checks mandatory document checklists by line of business and flags missing underwriting artifacts.",
            total_runs=31, avg_latency_ms=245,
        ),
        AIAgentRecord(
            id="agt_qc", name="QC Assistance Agent", role_type="qc_assistance",
            assigned_alien="Ghostfreak", alien_id="ben_alien_010", supervisor_character="Grandpa Max (Max Tennyson)",
            description="Triages low-confidence fields and discrepancies for human QC analysts (Jackie & Jade Chan).",
            total_runs=27, avg_latency_ms=340,
        ),
        AIAgentRecord(
            id="agt_uw", name="Underwriting Assistance Agent", role_type="underwriting_assistance",
            assigned_alien="Alien X", alien_id="ben_alien_032", supervisor_character="Ben Tennyson",
            description="Synthesizes advisory risk briefs and exposure metrics; strictly prohibited from autonomous binding.",
            total_runs=24, avg_latency_ms=610,
        ),
        AIAgentRecord(
            id="agt_orch", name="Workflow Orchestration Agent", role_type="orchestration",
            assigned_alien="Clockwork", alien_id="ben_alien_045", supervisor_character="Kevin Levin",
            description="Coordinates end-to-end submission SLA transitions, agent handoffs, and audit events.",
            total_runs=46, avg_latency_ms=195,
        ),
    ]
    db.add_all(agents)

    # 7. Default Workflow Definition
    db.add(
        WorkflowDefinition(
            id="wf_commercial_core",
            name="Commercial Property & Casualty End-to-End Pipeline",
            description="Intake -> Classification -> Extraction -> Cross-Doc Validation -> QC Review -> Underwriting Advisory -> Human Approval",
            status="active",
            sla_hours=48,
            nodes_json=json.dumps([
                {"id": "n1", "label": "Document Intake", "agent": "Intake Agent (Upchuck)", "character": "Tom & Jerry", "status": "completed"},
                {"id": "n2", "label": "OCR & Classification", "agent": "Classification Agent (Eye Guy)", "character": "Jerry Mouse", "status": "completed"},
                {"id": "n3", "label": "Field Extraction & Validation", "agent": "Extraction & Validation (Grey Matter / Cannonbolt)", "character": "Tom Cat", "status": "active"},
                {"id": "n4", "label": "QC & Exception Resolution", "agent": "QC Assistance (Ghostfreak)", "character": "Jackie & Jade Chan", "status": "active"},
                {"id": "n5", "label": "Underwriting Intelligence", "agent": "Underwriting Assistance (Alien X)", "character": "Iron Man", "status": "pending"},
                {"id": "n6", "label": "Human Underwriter Approval", "agent": "Human Governance Gate", "character": "Captain America", "status": "pending"},
            ]),
            edges_json=json.dumps([
                {"from": "n1", "to": "n2"}, {"from": "n2", "to": "n3"},
                {"from": "n3", "to": "n4"}, {"from": "n4", "to": "n5"}, {"from": "n5", "to": "n6"},
            ]),
        )
    )

    # 8. Knowledge Chunks for Evidence-Grounded RAG
    chunks = [
        KnowledgeChunk(
            id="chk_seed_01", submission_id="sub_001", document_id="doc_001",
            source_title="ACORD_125_Apex_ColdChain.pdf (ACORD 125)", page_number=1,
            content="Named Insured: Apex Cold-Chain Logistics LLC (FEIN 84-3920144). Effective 2026-07-01. Total Insured Value stated on ACORD 125 is $24,500,000.00 across Savannah GA cold-storage facilities with 100% NFPA-13 wet-pipe sprinklers and $142,500 in 5-year closed ammonia valve losses.",
        ),
        KnowledgeChunk(
            id="chk_seed_02", submission_id="sub_001", document_id="doc_002",
            source_title="SOV_Apex_ColdChain.pdf (Statement of Values)", page_number=1,
            content="Statement of Values lists three locations totaling $25,800,000.00: Location #1 1400 Harbor Industrial Pkwy ($17.8M), Location #2 1420 Harbor Industrial Pkwy ($6.0M), and Location #3 220 Port Logistics Blvd ($2.0M including $500k BI). Tilt-up non-combustible 2019 construction.",
        ),
        KnowledgeChunk(
            id="chk_seed_03", submission_id="sub_002", document_id="doc_003",
            source_title="LossRuns_Pacific_Robotics.pdf (Loss Run History)", page_number=1,
            content="Pacific Precision Robotics Inc. 5-year loss run valued 2026-06-01 shows 2 closed claims totaling $18,400.00 incurred ($11,200 loading dock scrape in 2023; $7,200 sensor transit damage in 2024) with $0 open reserves and 12.9% loss ratio.",
        ),
        KnowledgeChunk(
            id="chk_seed_04", submission_id=None, document_id=None,
            source_title="InsureIQ Commercial Underwriting Governance Policy v4.2", page_number=3,
            category="underwriting_guideline",
            content="Mandatory Governance Rule 4.2: Any variance exceeding 5% between an ACORD 125/140 stated TIV and a Statement of Values schedule must trigger a high-severity QC Exception prior to quoting. Furthermore, AI assistants and Omnitrix agents operate strictly in advisory capacity and must never autonomously approve, decline, or bind coverage.",
        ),
        KnowledgeChunk(
            id="chk_seed_05", submission_id=None, document_id=None,
            source_title="InsureIQ Wood & High-Hazard Property Guidelines", page_number=11,
            category="underwriting_guideline",
            content="Sawmill and lumber processing risks (SIC 2421) require a verified NFPA-664 combustible dust-collection inspection report dated within 12 months plus signed ACORD 140 property supplements before underwriting authority may issue terms.",
        ),
    ]
    db.add_all(chunks)

    # 9. Notifications
    db.add_all([
        NotificationItem(
            id="not_001",
            title="High-Severity TIV Discrepancy Flagged",
            message="SUB-2026-1042 (Apex Cold-Chain) has a $1.3M variance between ACORD 125 and SOV Schedule.",
            severity="warning",
            character_name="Donald Duck",
            link_route="/exceptions",
        ),
        NotificationItem(
            id="not_002",
            title="SLA Breach Alert: Summit Ridge Timber",
            message="SUB-2026-1055 exceeded 24h intake SLA awaiting NFPA-664 inspection document.",
            severity="error",
            character_name="Proteus",
            link_route="/submissions",
        ),
        NotificationItem(
            id="not_003",
            title="Submission Ready for Human Underwriter Review",
            message="SUB-2026-1048 (Pacific Precision Robotics) passed QC with 98% extraction confidence.",
            severity="success",
            character_name="Captain America (Steve Rogers)",
            link_route="/approvals",
        ),
    ])

    # 10. Gamification Learning Missions (Never rewards unsafe speed!)
    db.add_all([
        LearningMission(
            id="mis_001",
            title="Cross-Document TIV Reconciliation Drill",
            category="Quality & Accuracy",
            reward_principle="Accuracy",
            xp_reward=150,
            assigned_character="Eevee",
            description="Identify why ACORD 125 and SOV schedules diverge and enforce InsureIQ Governance Rule 4.2.",
            quiz_question="When an SOV schedule exceeds the ACORD 125 TIV by >5%, what is the required InsureIQ action?",
            quiz_options_json=json.dumps([
                "Auto-bind at the lower ACORD figure to maintain speed",
                "Open a QC discrepancy exception and verify the omitted location with the broker",
                "Overwrite the SOV without logging an audit record",
            ]),
            correct_option_index=1,
        ),
        LearningMission(
            id="mis_002",
            title="Evidence-Grounded AI Governance",
            category="Compliance & AI Ethics",
            reward_principle="Compliance",
            xp_reward=180,
            assigned_character="Bulbasaur",
            description="Master human-in-the-loop accountability and zero-fabrication RAG verification.",
            quiz_question="Can an InsureIQ AI Agent autonomously bind a low-risk commercial property submission?",
            quiz_options_json=json.dumps([
                "Yes, if the risk score is below 40",
                "No — AI provides evidence-grounded advice only; an authorized human must decide",
                "Only during batch overnight runs",
            ]),
            correct_option_index=1,
        ),
        LearningMission(
            id="mis_003",
            title="High-Hazard Woodworking Completeness Check",
            category="Underwriting & Collaboration",
            reward_principle="Collaboration",
            xp_reward=140,
            assigned_character="Lucario",
            description="Collaborate across intake and engineering teams on sawmill submissions.",
            quiz_question="Which inspection standard is mandatory before quoting a sawmill risk?",
            quiz_options_json=json.dumps([
                "NFPA-664 Combustible Dust Collection Inspection",
                "Marine Hull Ultrasonic Survey",
                "Cyber SOC-2 Type I Attestation",
            ]),
            correct_option_index=0,
        ),
    ])

    # 11. Initial Audit Trail
    db.add_all([
        AuditLog(
            id="aud_001", actor_id="usr_ops_01", actor_name="Marcus Chen", actor_type="human",
            action="submission_created", resource_type="submission", resource_id="sub_001",
            details_json=json.dumps({"submission_number": "SUB-2026-1042", "tiv": 24500000}),
        ),
        AuditLog(
            id="aud_002", actor_id="agt_validate", actor_name="Validation Agent (Cannonbolt)", actor_type="ai_agent",
            action="discrepancy_flagged", resource_type="exception", resource_id="exc_001",
            details_json=json.dumps({"variance": 1300000, "advisory_only": True}),
        ),
        AuditLog(
            id="aud_003", actor_id="usr_uw_01", actor_name="Alex Morgan", actor_type="human",
            action="underwriting_decision_approved_to_quote", resource_type="submission", resource_id="sub_003",
            details_json=json.dumps({"decision": "approved_to_quote", "human_authorized": True}),
        ),
    ])

    db.commit()
