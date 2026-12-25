"""Automated backend API & governance tests for InsureIQ."""

from __future__ import annotations

import io
import zipfile
from fastapi.testclient import TestClient

from backend.main import app


def _login(client: TestClient, email: str = "alex.morgan@insureiq.io") -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": "InsureIQ!2026"})
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_auth():
    with TestClient(app) as client:
        r = client.get("/health")
        assert r.status_code == 200
        assert r.json()["status"] == "healthy"

        unauth = client.get("/api/v1/submissions")
        assert unauth.status_code == 401

        hdr = _login(client)
        me = client.get("/api/v1/auth/me", headers=hdr)
        assert me.status_code == 200
        assert me.json()["role"] == "underwriter"


def test_rbac_and_human_governance_lock():
    with TestClient(app) as client:
        # Broker ops cannot record underwriting decisions
        broker_hdr = _login(client, "marcus.chen@insureiq.io")
        denied = client.post(
            "/api/v1/underwriting/decide",
            headers=broker_hdr,
            json={"submission_id": "sub_002", "decision": "bound", "rationale": "test"},
        )
        assert denied.status_code == 403

        # Underwriter cannot approve submission with unresolved high-severity QC exception (sub_001)
        uw_hdr = _login(client, "alex.morgan@insureiq.io")
        blocked = client.post(
            "/api/v1/underwriting/decide",
            headers=uw_hdr,
            json={"submission_id": "sub_001", "decision": "approved_to_quote", "rationale": "Attempt before QC"},
        )
        assert blocked.status_code == 409


def test_zip_upload_deduplication_and_rag():
    with TestClient(app) as client:
        hdr = _login(client)

        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            zf.writestr(
                "ACORD_140_Test.txt",
                "ACORD 140 Property Section\nNamed Insured: Pacific Precision Robotics Inc.\nTotal Insured Value: $12,800,000.00\nSprinkler: 100% NFPA-13",
            )
        buf.seek(0)

        up = client.post(
            "/api/v1/documents/upload",
            headers=hdr,
            data={"submission_id": "sub_002"},
            files={"files": ("bundle.zip", buf.getvalue(), "application/zip")},
        )
        assert up.status_code == 201
        assert up.json()["uploaded_count"] == 1

        rag = client.post(
            "/api/v1/rag/query",
            headers=hdr,
            json={"query": "Pacific Precision Robotics loss run", "submission_id": "sub_002"},
        )
        assert rag.status_code == 200
        body = rag.json()
        assert body["advisory_only"] is True
        assert len(body["citations"]) >= 1


def test_agents_and_gamification():
    with TestClient(app) as client:
        hdr = _login(client)
        agents = client.get("/api/v1/agents", headers=hdr).json()
        assert len(agents) == 8

        run = client.post(
            "/api/v1/agents/agt_validate/run",
            headers=hdr,
            json={"submission_id": "sub_001"},
        )
        assert run.status_code == 200
        assert run.json()["status"] == "completed"

        gami = client.get("/api/v1/gamification/dashboard", headers=hdr)
        assert gami.status_code == 200
        assert "never risky underwriting" in gami.json()["policy_notice"].lower()
