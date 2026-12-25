import pytest
from backend.models.document import Document

def test_health_endpoints(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "HEALTHY"

    res_ready = client.get("/health/ready")
    assert res_ready.status_code == 200
    assert res_ready.json()["status"] == "READY"

def test_problem_discovery_and_architecture_endpoints(client):
    res_prob = client.get("/api/v1/discovery/problem")
    assert res_prob.status_code == 200
    data = res_prob.json()
    assert "FieldOps AI" in data["title"]
    assert data["annual_operational_cost"] == 320000.0

    res_wf = client.get("/api/v1/discovery/workflow-analysis")
    assert res_wf.status_code == 200
    assert len(res_wf.json()["as_is_workflow"]) > 0
    assert len(res_wf.json()["to_be_workflow"]) > 0

    res_arch = client.get("/api/v1/discovery/solution-architecture")
    assert res_arch.status_code == 200
    assert res_arch.json()["selected_option"] == "OPT-C"

def test_documents_and_synthetic_generation(client):
    res_docs = client.get("/api/v1/documents")
    assert res_docs.status_code == 200
    docs = res_docs.json()
    assert len(docs) > 0

def test_full_workflow_execution_and_erp_sync(client, db_session):
    # Find a clean document
    clean_doc = db_session.query(Document).filter(Document.has_anomalies == False).first()
    assert clean_doc is not None

    res_exec = client.post(
        "/api/v1/workflows/execute",
        json={"document_id": clean_doc.id, "auto_approve_high_confidence": True}
    )
    assert res_exec.status_code == 200
    exec_data = res_exec.json()
    assert exec_data["status"] in ["SUCCESS", "PAUSED_REVIEW"]
    assert len(exec_data["stage_logs"]) >= 4

    # Verify ERP records or Review tasks
    if exec_data["status"] == "SUCCESS":
        res_erp = client.get("/api/v1/integrations/mock-erp/records")
        assert res_erp.status_code == 200
        assert len(res_erp.json()) > 0

def test_review_task_and_decision_flow(client, db_session):
    # Find an anomalous document (missing fields or low confidence)
    anomaly_doc = db_session.query(Document).filter(Document.has_anomalies == True).first()
    if anomaly_doc:
        res_exec = client.post(
            "/api/v1/workflows/execute",
            json={"document_id": anomaly_doc.id, "auto_approve_high_confidence": True}
        )
        assert res_exec.status_code == 200

        # Check review tasks
        res_tasks = client.get("/api/v1/reviews/tasks")
        assert res_tasks.status_code == 200
        tasks = res_tasks.json()
        assert len(tasks) > 0

        pending_task = tasks[0]
        if pending_task["status"] == "PENDING":
            # Submit human approval decision
            res_dec = client.post(
                f"/api/v1/reviews/tasks/{pending_task['id']}/decision",
                headers={"X-User-Role": "operations_reviewer"},
                json={
                    "decision": "OVERRIDE",
                    "field_corrections": {"tax_amount": "1140.00"},
                    "comments": "Verified tax exemption certificate on file."
                }
            )
            assert res_dec.status_code == 200
            assert res_dec.json()["status"] == "OVERRIDE"

def test_ai_evaluation_benchmark_endpoint(client):
    res_eval = client.post(
        "/api/v1/evaluations/benchmark",
        json={"dataset_name": "FieldOps_Synthetic_Gold_V1", "dataset_version": "v1.0.0", "sample_size": 10, "retrieval_k": 3}
    )
    assert res_eval.status_code == 200
    eval_data = res_eval.json()
    assert eval_data["recall_at_k"] >= 0.80
    assert eval_data["mrr"] > 0.0
    assert eval_data["quality_gate_passed"] is True

def test_acceptance_report_endpoint(client):
    res_rep = client.get("/api/v1/acceptance/report")
    assert res_rep.status_code == 200
    rep_data = res_rep.json()
    assert "PASS" in rep_data["evaluation_verdict"]
    assert "99.2%" in rep_data["measured_outcomes"]["turnaround_time"]["improvement"]
