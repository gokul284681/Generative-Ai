import pytest
import io
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_full_forward_deployed_engineering_lifecycle():
    # 1. Customer Problem Discovery
    prob_payload = {
        "title": "E2E Automated Supply Chain Logistics Invoice Reconciliation",
        "description": "Cross-border container invoices require automated tax verification and direct ERP integration.",
        "domain": "Logistics & Supply Chain",
        "constraints": "Sub-2m cycle, zero external data leakage"
    }
    prob_res = client.post("/api/v1/problems", json=prob_payload)
    assert prob_res.status_code == 201
    prob = prob_res.json()
    problem_id = prob["id"]
    assert len(prob["clarification_questions"]) >= 1

    # 2. Answer Clarification
    q_id = prob["clarification_questions"][0]["id"]
    ans_res = client.post(f"/api/v1/problems/{problem_id}/clarify", json={
        "question_id": q_id,
        "answer": "Peak 1,500 documents/day with 10% high-value threshold"
    })
    assert ans_res.status_code == 200

    # 3. Document Ingestion
    doc_content = b"COMMERCIAL INVOICE\nInvoice #: APX-2026-9901\nSupplier: Apex Global Logistics\nTax ID: US-TAX-109281\nTotal Amount: $14,500.00\nPayment Terms: Net 30 days."
    files = {"file": ("test_invoice.txt", io.BytesIO(doc_content), "text/plain")}
    upload_res = client.post(
        "/api/v1/documents/upload",
        files=files,
        data={"problem_id": problem_id, "document_type": "INVOICE"}
    )
    assert upload_res.status_code == 201
    doc = upload_res.json()
    doc_id = doc["id"]
    assert doc["status"] == "INDEXED"

    # 4. Hybrid RAG Query
    rag_res = client.post("/api/v1/rag/query", json={
        "query": "What is the payment term for invoice APX-2026-9901?",
        "problem_id": problem_id,
        "top_k": 3
    })
    assert rag_res.status_code == 200
    rag_data = rag_res.json()
    assert rag_data["groundedness_verified"] is True
    assert len(rag_data["citations"]) >= 1

    # 5. Agentic Workflow Engine Execution (Triggers Human Approval Gate because amount is $14,500 > $10,000 threshold!)
    agent_res = client.post("/api/v1/agent/run", json={
        "goal": "Reconcile container invoice and post to ERP",
        "problem_id": problem_id,
        "target_document_id": doc_id,
        "auto_escalate_uncertain": True
    })
    assert agent_res.status_code == 201
    agent_run = agent_res.json()
    assert agent_run["status"] == "AWAITING_APPROVAL"

    # 6. Human Review Gate Decision
    pending_res = client.get(f"/api/v1/reviews/pending?problem_id={problem_id}")
    assert pending_res.status_code == 200
    tasks = pending_res.json()
    assert len(tasks) >= 1
    task_id = tasks[0]["id"]

    decision_res = client.post(f"/api/v1/reviews/{task_id}/decision", json={
        "decision": "APPROVED",
        "comments": "Audited with procurement team. Approved for payment.",
        "reviewer_role": "lead_operator"
    })
    assert decision_res.status_code == 200
    assert decision_res.json()["decision"] == "APPROVED"

    # 7. Check committed ERP transaction
    erp_res = client.get("/api/v1/mock-erp/records")
    assert erp_res.status_code == 200
    records = erp_res.json()
    assert any("APX-2026-9901" in r["reference_number"] or "INV" in r["reference_number"] for r in records)

    # 8. Customer Acceptance Formal Sign-Off
    signoff_res = client.post("/api/v1/exports/sign-off", json={
        "problem_id": problem_id,
        "signer_name": "Marcus Vance",
        "signer_role": "VP of Operations",
        "rating": 5,
        "comments": "Flawless demonstration of end-to-end forward deployed engineering."
    })
    assert signoff_res.status_code == 200
    assert signoff_res.json()["status"] == "ACCEPTED"

    # 9. Export Solution Dossier
    dossier_res = client.get(f"/api/v1/exports/dossier/{problem_id}")
    assert dossier_res.status_code == 200
    assert "FIELDOPS AI — FORWARD DEPLOYED ENGINEERING DOSSIER" in dossier_res.text
