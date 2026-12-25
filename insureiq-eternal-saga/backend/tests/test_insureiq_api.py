from __future__ import annotations

import io
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from fastapi.testclient import TestClient

from app.core.database import Base, engine
from app.main import app


def _make_pdf_bytes(lines: list[str]) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    y = 740
    for line in lines:
        c.drawString(48, y, line)
        y -= 18
    c.showPage()
    c.save()
    return buf.getvalue()


def test_health_and_auth_and_end_to_end_flows():
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as client:
        # 1. Health check
        h = client.get("/health")
        assert h.status_code == 200
        assert h.json()["status"] == "ok"

        # 2. Invalid login rejected cleanly
        bad = client.post("/api/v1/auth/login", json={"identifier": "alex.morgan@insureiq.io", "password": "wrong"})
        assert bad.status_code == 401

        # 3. Valid underwriter login
        login = client.post("/api/v1/auth/login", json={"identifier": "alex.morgan@insureiq.io", "password": "InsureIQ!2026"})
        assert login.status_code == 200
        token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 4. Dashboard KPIs & destinations
        dash = client.get("/api/v1/analytics/dashboard", headers=headers)
        assert dash.status_code == 200
        assert dash.json()["kpis"]["total_documents"] >= 5

        dests = client.get("/api/v1/platform/destinations", headers=headers)
        assert dests.status_code == 200
        assert len(dests.json()["items"]) == 24

        # 5. Upload PDF -> OCR -> Classification -> Extraction -> Knowledge Search
        pdf_bytes = _make_pdf_bytes([
            "ACORD 125 Commercial Insurance Application",
            "Named Insured: Himalaya Hydro Logistics Ltd.",
            "Policy Number: POL-HH-909100",
            "Effective Date: 2026-09-01",
            "Expiration Date: 2027-09-01",
            "Total Insured Value: $12,000,000.00",
            "Annual Premium: $95,000.00",
            "Applicant Signature: /s/ R. Verma",
        ])
        up = client.post(
            "/api/v1/documents/upload",
            headers=headers,
            files={"file": ("Himalaya_ACORD_125.pdf", pdf_bytes, "application/pdf")},
        )
        assert up.status_code == 201
        doc_id = up.json()["document"]["id"]
        assert up.json()["document"]["category_code"] == "applications"

        # 6. Inspect extracted fields & correct one with audit log
        detail = client.get(f"/api/v1/documents/{doc_id}", headers=headers)
        assert detail.status_code == 200
        fields = detail.json()["fields"]
        assert len(fields) >= 4
        first_field_id = fields[0]["id"]
        corr = client.patch(
            f"/api/v1/documents/{doc_id}/fields/{first_field_id}",
            headers=headers,
            json={"field_value": "Himalaya Hydro Logistics Private Ltd.", "reason": "Legal name verified"},
        )
        assert corr.status_code == 200
        assert corr.json()["review_status"] == "human_corrected"

        # 7. Bulk upload partial success (1 valid + 1 disallowed extension)
        bulk = client.post(
            "/api/v1/documents/bulk-upload",
            headers=headers,
            files=[
                ("files", ("Note.txt", b"Loss Run Claims History: $0 incurred.", "text/plain")),
                ("files", ("Malicious.exe", b"MZ", "application/octet-stream")),
            ],
        )
        assert bulk.status_code == 201
        assert bulk.json()["status"] == "partial_success"
        assert bulk.json()["succeeded"] == 1
        assert bulk.json()["failed"] == 1

        # 8. RAG knowledge query with verified citation + negative query
        rag_hit = client.post("/api/v1/knowledge/ask", headers=headers, json={"query": "Himalaya Hydro Logistics"})
        assert rag_hit.status_code == 200
        assert rag_hit.json()["evidence_found"] is True
        assert len(rag_hit.json()["citations"]) >= 1

        rag_miss = client.post("/api/v1/knowledge/ask", headers=headers, json={"query": "zzzznonexistentterm999"})
        assert rag_miss.status_code == 200
        assert rag_miss.json()["evidence_found"] is False

        # 9. Human-only underwriting guardrail blocks AI actor & blocks bind on open high exception
        subs = client.get("/api/v1/submissions", headers=headers).json()["items"]
        solaris = next(s for s in subs if s["submission_number"] == "SUB-2026-002")
        ai_bind = client.post(
            f"/api/v1/underwriting/submissions/{solaris['id']}/decision",
            headers=headers,
            json={"decision": "bind", "actor_type": "ai_agent", "notes": "Auto"},
        )
        assert ai_bind.status_code == 403

        blocked_bind = client.post(
            f"/api/v1/underwriting/submissions/{solaris['id']}/decision",
            headers=headers,
            json={"decision": "bind", "actor_type": "human", "notes": "Try bind with open exception"},
        )
        assert blocked_bind.status_code == 409

        # 10. Agent execution & Audit trail
        ag = client.post("/api/v1/agents/underwriting_assistance/execute", headers=headers, json={"submission_id": solaris["id"]})
        assert ag.status_code == 200
        assert ag.json()["execution"]["output"]["human_control_preserved"] is True

        aud = client.get("/api/v1/audit/events", headers=headers)
        assert aud.status_code == 200
        assert len(aud.json()["items"]) >= 3
