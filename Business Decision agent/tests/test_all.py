import pytest
from pathlib import Path
from packages.decisionos.ingestion.parser import DocumentParser
from packages.decisionos.analytics.reconciliation import ReconciliationEngine
from packages.decisionos.investigation.engine import InvestigationEngine
from packages.decisionos.recommendation.engine import RecommendationEngine
from packages.decisionos.workflow.approval_service import ApprovalWorkflowService
from packages.decisionos.rag.retrieval import HybridEvidenceRetriever
from packages.decisionos.evaluation.evaluator import SystemEvaluator
from packages.decisionos.models.schemas import ActionStatus

BASE_DIR = Path(__file__).resolve().parents[1]
SNAP1_DIR = BASE_DIR / "data" / "sample_banking_scenario"
SNAP2_DIR = BASE_DIR / "data" / "snapshot_2_followup"


@pytest.fixture(scope="module")
def parsed_bundle():
    parser = DocumentParser()
    return parser.parse_project_bundle(SNAP1_DIR)


@pytest.fixture(scope="module")
def parsed_bundle_s2():
    parser = DocumentParser()
    return parser.parse_project_bundle(SNAP2_DIR)


# ==========================================
# 1. Ingestion Tests
# ==========================================

def test_ingestion_files_parsed(parsed_bundle):
    assert len(parsed_bundle["documents"]) == 5
    assert "project_tracker.xlsx" in parsed_bundle["documents"]
    assert "defect_register.xlsx" in parsed_bundle["documents"]
    assert "test_execution_report.xlsx" in parsed_bundle["documents"]
    assert "dependency_tracker.xlsx" in parsed_bundle["documents"]
    assert "meeting_minutes.docx" in parsed_bundle["documents"]


def test_ingestion_entity_extraction(parsed_bundle):
    assert len(parsed_bundle["tasks"]) == 7
    assert len(parsed_bundle["defects"]) == 5
    assert len(parsed_bundle["dependencies"]) == 4
    assert len(parsed_bundle["evidence_store"]) > 10


def test_evidence_provenance(parsed_bundle):
    for ev_id, ev in parsed_bundle["evidence_store"].items():
        assert ev.filename != ""
        assert ev.sheet_or_section != ""
        assert ev.confidence == 1.0


# ==========================================
# 2. Reconciliation & Math Tests
# ==========================================

def test_deterministic_kpi_calculations(parsed_bundle):
    engine = ReconciliationEngine(reporting_date="2026-10-20", planned_release_date="2026-11-15")
    reconciled = engine.reconcile_project_data(parsed_bundle)
    kpis = reconciled["kpis"]

    # Planned: 500, Executed: 320 -> 64.0%
    assert kpis["total_planned_tests"] == 500
    assert kpis["executed_tests"] == 320
    assert abs(kpis["test_execution_rate_pct"] - 64.0) < 0.01

    # Passed: 250 / 320 -> 78.125%
    assert kpis["passed_tests"] == 250
    assert abs(kpis["test_pass_rate_pct"] - 78.125) < 0.01

    # Failed: 50 / 320 -> 15.625%
    assert kpis["failed_tests"] == 50
    assert abs(kpis["test_failure_rate_pct"] - 15.625) < 0.01

    # Blocked: 20 / 320 -> 6.25%
    assert kpis["blocked_tests"] == 20
    assert abs(kpis["test_blocked_rate_pct"] - 6.25) < 0.01

    # Days remaining: Nov 15 - Oct 20 = 26 days
    assert kpis["days_to_release"] == 26

    # Open critical defects: DEF-101
    assert kpis["open_critical_defects_count"] == 1
    assert kpis["open_high_defects_count"] == 2


def test_progress_discrepancy_detection(parsed_bundle):
    engine = ReconciliationEngine()
    reconciled = engine.reconcile_project_data(parsed_bundle)
    discrepancies = reconciled["discrepancies"]

    assert len(discrepancies) >= 1
    disc = next((d for d in discrepancies if d.metric == "System Testing Progress"), None)
    assert disc is not None
    assert "70" in disc.value_a
    assert "64" in disc.value_b

    assert "DISC-001" == disc.id


# ==========================================
# 3. Investigation & Evidence Graph Tests
# ==========================================

def test_evidence_graph_structure(parsed_bundle):
    engine = InvestigationEngine()
    graph = engine.build_evidence_graph(parsed_bundle)

    assert len(graph.nodes) == 9
    assert len(graph.edges) >= 7

    # Check verified vs inferred edges
    verified_edges = [e for e in graph.edges if e.status.value == "verified"]
    inferred_edges = [e for e in graph.edges if e.status.value == "inferred"]
    assert len(verified_edges) > 0
    assert len(inferred_edges) > 0


def test_hypotheses_and_priority_scores(parsed_bundle):
    engine = InvestigationEngine()
    hypotheses = engine.generate_hypotheses(parsed_bundle)

    assert len(hypotheses) == 4
    # Highest priority should be DEF-101 (Score: 100)
    top_hyp = hypotheses[0]
    assert top_hyp.id == "HYP-001"
    assert top_hyp.priority_score == 100
    assert top_hyp.impact_score == 5
    assert top_hyp.urgency_score == 5
    assert top_hyp.dependency_strength_score == 4


# ==========================================
# 4. Human Approval Workflow Tests
# ==========================================

def test_approval_lifecycle(tmp_path, parsed_bundle):
    db_file = tmp_path / "test_audit.db"
    service = ApprovalWorkflowService(db_path=db_file)
    rec_engine = RecommendationEngine()
    inv_engine = InvestigationEngine()
    investigation = inv_engine.conduct_delay_investigation(parsed_bundle)
    recs = rec_engine.generate_recommendations(parsed_bundle, investigation)

    service.save_recommendations(recs)
    all_recs = service.get_all_recommendations()
    assert len(all_recs) == len(recs)

    # Approve REC-001
    action = service.approve_recommendation("REC-001", approved_by="Delivery Director", comments="Expedite immediately")
    assert action.action_id == "ACT-001"
    assert action.status == ActionStatus.APPROVED

    # Reject REC-002 with reason
    service.reject_recommendation("REC-002", rejected_by="PMO", rejection_reason="Owner already informally agreed")

    # Check audit log
    audit = service.get_audit_trail()
    assert len(audit) >= 2


# ==========================================
# 5. Hybrid RAG & Honest Abstention Tests
# ==========================================

def test_rag_abstention_on_missing_evidence(parsed_bundle):
    retriever = HybridEvidenceRetriever(parsed_bundle["evidence_store"])
    # Query for something explicitly absent in the docs
    res = retriever.answer_investigation_query("Who approved data masking?")
    assert res["abstained"] is True
    assert "NOT identified" in res["answer"]
    assert res["is_grounded"] is True


def test_rag_verified_defect_query(parsed_bundle):
    retriever = HybridEvidenceRetriever(parsed_bundle["evidence_store"])
    res = retriever.answer_investigation_query("What is the critical defect and its impact?")
    assert res["abstained"] is False
    assert "DEF-101" in res["answer"]
    assert "Payment transfer" in res["answer"]
    assert len(res["citations"]) > 0


# ==========================================
# 6. Evaluation Benchmark Suite
# ==========================================

def test_system_evaluator_metrics(parsed_bundle):
    evaluator = SystemEvaluator()
    recon_engine = ReconciliationEngine()
    inv_engine = InvestigationEngine()

    reconciled = recon_engine.reconcile_project_data(parsed_bundle)
    investigation = inv_engine.conduct_delay_investigation(parsed_bundle)

    metrics = evaluator.run_full_evaluation(parsed_bundle, reconciled, investigation)
    assert metrics["extraction_metrics"]["field_precision"] == 1.0
    assert metrics["reconciliation_metrics"]["numeric_reconciliation_accuracy"] == 1.0
    assert metrics["risk_metrics"]["risk_recall"] == 1.0
    assert metrics["rag_and_grounding_metrics"]["hallucination_prevention_rate"] == 1.0
    assert metrics["overall_system_score_pct"] > 95.0


# ==========================================
# 7. Token Tracking & Cost Accounting Tests
# ==========================================

def test_token_and_cost_accounting(tmp_path):
    from packages.decisionos.observability.token_tracker import TokenTracker
    from packages.decisionos.observability.cost_accounting import CostAccountingService
    
    db_file = tmp_path / "test_tracker.db"
    tracker = TokenTracker(db_path=db_file)
    
    # Record a test call with prompt and response text
    event = tracker.record_call(
        request_id="REQ-TEST-001",
        workflow_stage="rag_retrieval",
        prompt_text="Explain why testing is delayed and which defects are blocking progress.",
        response_text="Testing is delayed due to DEF-101 and resource reallocation in Sprint 24.",
        provider="local-deterministic",
        model="decisionos-reasoner-v1",
        duration_ms=45.0
    )
    
    assert event.input_tokens > 0
    assert event.output_tokens > 0
    assert event.total_tokens == event.input_tokens + event.output_tokens
    
    summary = tracker.get_usage_summary()
    assert summary["total_model_calls"] == 1
    assert summary["total_input_tokens"] == event.input_tokens
    assert summary["total_output_tokens"] == event.output_tokens
    assert summary["total_tokens"] == event.total_tokens
    
    # Test Cost Accounting
    cost_service = CostAccountingService(token_tracker=tracker)
    costs = cost_service.get_comparative_cost_analysis()
    
    # In local tier, cost is $0.00
    local_tier = next(c for c in costs["comparative_simulation"] if c["model_key"] == "local-deterministic")
    assert local_tier["total_cost_usd"] == 0.0
    
    # For paid tier simulation
    gpt_tier = next(c for c in costs["comparative_simulation"] if c["model_key"] == "gpt-4o-mini")
    assert gpt_tier["total_cost_usd"] >= 0.0


# ==========================================
# 8. Golden Benchmark Evaluation Tests
# ==========================================

def test_golden_benchmark_evaluation(parsed_bundle):
    from packages.decisionos.rag.retrieval import HybridEvidenceRetriever
    from packages.decisionos.evaluation.golden_benchmark import GoldenBenchmarkEvaluator
    
    retriever = HybridEvidenceRetriever(parsed_bundle["evidence_store"])
    runner = GoldenBenchmarkEvaluator(retriever=retriever)
    results = runner.run_benchmark()
    
    assert results["total_test_cases"] == 8
    assert results["metrics"]["honest_abstention_accuracy"] >= 0.85
    assert results["metrics"]["answer_faithfulness"] >= 0.90
    assert results["latency_measurements"]["p50_ms"] >= 0.0
    assert results["overall_quality_score_pct"] >= 80.0


# ==========================================
# 9. Security & Input Sanitization Tests
# ==========================================

def test_security_sanitization():
    from packages.decisionos.security.security_service import SecurityService, UserRole
    
    sec = SecurityService()
    
    # Test formula injection protection
    assert sec.sanitize_formula_injection("=SUM(A1:A10)") == "'=SUM(A1:A10)"
    assert sec.sanitize_formula_injection("@cmd|' /C calc'!A0") == "'@cmd|' /C calc'!A0"
    assert sec.sanitize_formula_injection("+cmd|' /C calc'!A0") == "'+cmd|' /C calc'!A0"
    assert sec.sanitize_formula_injection("-2+3*4") == "'-2+3*4"
    assert sec.sanitize_formula_injection("Normal String") == "Normal String"
    
    # Test path traversal prevention
    clean_name = sec.sanitize_filename("../../../etc/passwd")
    assert "/" not in clean_name and ".." not in clean_name
    
    # Test upload validation
    invalid_ext = sec.validate_upload("malicious.exe", file_size_bytes=100)
    assert invalid_ext["valid"] is False
    
    oversized = sec.validate_upload("data.xlsx", file_size_bytes=30 * 1024 * 1024)
    assert oversized["valid"] is False
    
    valid = sec.validate_upload("report.xlsx", file_size_bytes=1024)
    assert valid["valid"] is True
    
    # RBAC checks
    assert sec.check_permission(UserRole.VIEWER, "read_overview") is True
    assert sec.check_permission(UserRole.VIEWER, "approve_action") is False
    assert sec.check_permission(UserRole.DELIVERY_DIRECTOR, "approve_action") is True


# ==========================================
# 10. Backup & Restore Integrity Tests
# ==========================================

def test_backup_and_restore_integrity(tmp_path):
    from packages.decisionos.storage.backup import BackupService
    import sqlite3
    
    # Create a dummy sqlite db in tmp_path
    db_file = tmp_path / "decisionos_audit.db"
    conn = sqlite3.connect(db_file)
    conn.execute("CREATE TABLE test_table (id INTEGER PRIMARY KEY, note TEXT);")
    conn.execute("INSERT INTO test_table (note) VALUES ('backup_test');")
    conn.commit()
    conn.close()
    
    svc = BackupService(base_dir=tmp_path, db_path=db_file)
    backup_record = svc.create_atomic_backup()
    
    assert backup_record["status"] == "Verified"
    assert Path(backup_record["backup_path"]).exists()
    assert backup_record["sha256"] != ""
    
    # Test restore
    restore_dir = tmp_path / "restore_test"
    restore_res = svc.test_restore_integrity(Path(backup_record["backup_path"]), restore_dir)
    assert restore_res["success"] is True
    assert "test_table" in restore_res["restored_tables"]


# ==========================================
# 11. Synthetic Data Generation & Realism Tests
# ==========================================

def test_synthetic_data_generation_reproducibility(tmp_path):
    from packages.decisionos.ingestion.synthetic_generator import SyntheticDataGenerator, SyntheticScenarioProfile
    
    synth_dir = tmp_path / "synth_dev"
    gen = SyntheticDataGenerator(seed=123)
    res = gen.generate_bundle(synth_dir, profile=SyntheticScenarioProfile.DEVELOPMENT)

    assert res["status"] == "success"
    assert (synth_dir / "project_tracker.xlsx").exists()
    assert (synth_dir / "defect_register.xlsx").exists()
    assert (synth_dir / "test_execution_report.xlsx").exists()
    assert (synth_dir / "dependency_tracker.xlsx").exists()
    assert (synth_dir / "meeting_minutes.docx").exists()
    assert (synth_dir / "synthetic_metadata.json").exists()

    # Verify deterministic reproducibility with same seed
    meta = res["metadata"]
    assert meta["seed"] == 123
    assert meta["entity_counts"]["tasks"] == 8
    assert meta["entity_counts"]["defects"] == 6


def test_synthetic_statistical_validation(tmp_path):
    from packages.decisionos.ingestion.synthetic_generator import SyntheticDataGenerator, SyntheticScenarioProfile
    
    synth_dir = tmp_path / "synth_val"
    gen = SyntheticDataGenerator(seed=999)
    gen.generate_bundle(synth_dir, profile=SyntheticScenarioProfile.FUNCTIONAL_TESTING)

    report = gen.validate_dataset(synth_dir)
    assert report["valid"] is True
    assert report["overall_realism_score_pct"] >= 90.0
    assert report["referential_integrity"]["is_referentially_sound"] is True
    assert report["mathematical_reconciliation"]["executed_sum_matches"] is True
    assert report["mathematical_reconciliation"]["planned_sum_matches"] is True
    assert report["privacy_and_isolation"]["is_synthetic_verified"] is True


def test_backend_api_integration():
    from fastapi.testclient import TestClient
    from apps.backend.main import app
    
    client = TestClient(app)
    
    # 1. Health endpoint
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["status"] == "healthy"
    
    # 2. Overview endpoint
    ov = client.get("/api/project/overview?snapshot=1")
    assert ov.status_code == 200
    assert ov.json()["kpis"]["health_score"] > 0
    
    # 3. Observability endpoints
    tok = client.get("/api/observability/tokens")
    assert tok.status_code == 200
    assert "total_model_calls" in tok.json()
    
    costs = client.get("/api/observability/costs")
    assert costs.status_code == 200
    assert "comparative_simulation" in costs.json()
    
    latency = client.get("/api/observability/latency")
    assert latency.status_code == 200
    assert latency.json()["p50_ms"] >= 0
    
    # 4. Security audit endpoint
    sec = client.get("/api/security/audit")
    assert sec.status_code == 200
    assert sec.json()["formula_injection_protection"] is True
    assert "roles_supported" in sec.json()
    
    # 5. Synthetic profiles & validation
    prof = client.get("/api/synthetic/profiles")
    assert prof.status_code == 200
    assert "functional_testing" in prof.json()["profiles"]
    
    val = client.post("/api/synthetic/validate", json={"snapshot": 1})
    assert val.status_code == 200
    assert val.json()["valid"] is True
    assert val.json()["overall_realism_score_pct"] > 85.0
    
    # 6. Executive brief export
    brief_exp = client.get("/api/brief/export?format=markdown")
    assert brief_exp.status_code == 200
    assert "Executive Decision Brief" in brief_exp.text


