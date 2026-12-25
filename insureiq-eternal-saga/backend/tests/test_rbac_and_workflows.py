from __future__ import annotations

from fastapi.testclient import TestClient

from app.core.database import Base, engine
from app.main import app


def _login(client: TestClient, email: str) -> dict[str, str]:
    resp = client.post("/api/v1/auth/login", json={"identifier": email, "password": "InsureIQ!2026"})
    assert resp.status_code == 200
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


def test_rbac_workflows_validation_completeness_and_admin():
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as client:
        broker_h = _login(client, "marcus.chen@insureiq.io")
        qc_h = _login(client, "priya.nair@insureiq.io")
        admin_h = _login(client, "rama.admin@insureiq.io")

        # 1. Broker cannot access admin overview (403)
        forbidden_admin = client.get("/api/v1/admin/overview", headers=broker_h)
        assert forbidden_admin.status_code == 403

        # 2. Broker cannot bind underwriting coverage (403)
        subs = client.get("/api/v1/submissions", headers=broker_h).json()["items"]
        sub1 = next(s for s in subs if s["submission_number"] == "SUB-2026-001")
        forbidden_uw = client.post(
            f"/api/v1/underwriting/submissions/{sub1['id']}/decision",
            headers=broker_h,
            json={"decision": "bind", "actor_type": "human", "notes": "Unauthorized"},
        )
        assert forbidden_uw.status_code == 403

        # 3. Cross-document comparison detects Solaris TIV conflict
        sub2 = next(s for s in subs if s["submission_number"] == "SUB-2026-002")
        cmp = client.get(f"/api/v1/submissions/{sub2['id']}/compare", headers=qc_h)
        assert cmp.status_code == 200
        limits_row = next(c for c in cmp.json()["comparisons"] if c["field_key"] == "limits")
        assert limits_row["comparison_status"] == "conflict"

        # 4. Seven Gates of Completeness executes cleanly
        comp = client.get(f"/api/v1/submissions/{sub1['id']}/completeness", headers=qc_h)
        assert comp.status_code == 200
        assert len(comp.json()["gates"]) == 7

        # 5. Workflow versioning, execution & rollback
        wfs = client.get("/api/v1/workflows", headers=admin_h).json()["items"]
        wf = wfs[0]
        v1_id = wf["active_version_id"]
        nodes = wf["versions"][0]["nodes"]
        edges = wf["versions"][0]["edges"]
        pub = client.post(
            f"/api/v1/workflows/{wf['id']}/versions",
            headers=admin_h,
            json={"nodes": nodes, "edges": edges, "change_note": "Test v2"},
        )
        assert pub.status_code == 200
        assert pub.json()["version_number"] >= 2

        rb = client.post(f"/api/v1/workflows/{wf['id']}/rollback/{v1_id}", headers=admin_h)
        assert rb.status_code == 200
        assert rb.json()["active_version_id"] == v1_id

        # 6. Admin model probe reports honest status when Ollama is not running
        probe = client.post(
            "/api/v1/admin/models/test",
            headers=admin_h,
            json={
                "provider": "ollama",
                "base_url": "http://127.0.0.1:11434",
                "model_name": "llama3.2",
                "embedding_model": "nomic-embed-text",
                "timeout_seconds": 2,
            },
        )
        assert probe.status_code == 200
        assert "status" in probe.json()["probe"]

        # 7. CSV Export returns valid text/csv
        csv_resp = client.get("/api/v1/analytics/export.csv", headers=admin_h)
        assert csv_resp.status_code == 200
        assert "Document ID,Filename" in csv_resp.text
