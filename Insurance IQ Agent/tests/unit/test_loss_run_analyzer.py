from decimal import Decimal
from pathlib import Path

from fastapi.testclient import TestClient

from packages.analytics.engine import AnalyticsEngine
from packages.document_processing.exporter import LossRunExporter
from packages.summary.verifier import RenewalSummaryVerifier
from packages.validation.engine import ValidationEngine


def test_worked_example_discrepancy():
    """
    Non-negotiable spec test:
    Paid: 1200.25 USD
    Outstanding: 300.10 USD
    Calculated: 1500.35 USD
    Reported incurred: 1600.35 USD
    Difference: 100.00 USD
    Expected behavior: create a discrepancy, preserve the reported value, blocking flag.
    """
    engine = ValidationEngine()
    test_claim = {
        "claim_number": "CLM-WORKED-001",
        "date_of_loss": "05/12/2023",
        "paid": Decimal("1200.25"),
        "reserved": Decimal("300.10"),
        "total_incurred": Decimal("1600.35"),
        "status": "Closed",
    }
    flags = engine.validate_claims([test_claim], document_id="doc-test-worked")

    assert len(flags) == 1
    flag = flags[0]
    assert flag["rule_code"] == "BR-VAL-03"
    assert flag["severity"] == "BLOCKING"
    assert flag["observed_value"] == "1600.35"
    assert "Discrepancy: $100.00" in flag["explanation"]
    assert "paid ($1200.25) + reserved ($300.10) = $1500.35" in flag["expected_condition"]


def test_validation_duplicate_claims():
    engine = ValidationEngine()
    claims = [
        {"claim_number": "CLM-DUP-100", "date_of_loss": "01/01/2023", "paid": Decimal("100"), "reserved": Decimal("0"), "total_incurred": Decimal("100")},
        {"claim_number": "CLM-DUP-100", "date_of_loss": "02/02/2023", "paid": Decimal("200"), "reserved": Decimal("0"), "total_incurred": Decimal("200")},
    ]
    flags = engine.validate_claims(claims, document_id="doc-test-dup")
    dup_flags = [f for f in flags if f["rule_code"] == "BR-VAL-01"]
    assert len(dup_flags) == 1
    assert dup_flags[0]["severity"] == "BLOCKING"
    assert "Duplicate claim number CLM-DUP-100 detected 2 times" in dup_flags[0]["explanation"]


def test_deterministic_analytics_decimal_precision():
    engine = AnalyticsEngine()
    claims = [
        {"claim_number": "CLM-001", "paid": Decimal("10.01"), "reserved": Decimal("20.02"), "total_incurred": Decimal("30.03"), "policy_year": 2023, "status": "Closed"},
        {"claim_number": "CLM-002", "paid": Decimal("50000.00"), "reserved": Decimal("10000.00"), "total_incurred": Decimal("60000.00"), "policy_year": 2024, "status": "Open"},
    ]
    analytics, facts = engine.calculate_analytics(claims, tenant_id="tenant-1", document_id="doc-test")

    assert analytics["total_claims"] == 2
    assert analytics["open_claims"] == 1
    assert analytics["closed_claims"] == 1
    assert analytics["total_paid"] == 50010.01
    assert analytics["total_reserved"] == 10020.02
    assert analytics["total_incurred"] == 60030.03
    assert analytics["average_severity"] == 30015.02
    assert analytics["large_loss_count"] == 1
    assert analytics["large_loss_total"] == 60000.00

    # Verify typed ComputedFact list
    fact_metrics = {f["metric_name"]: f["numeric_value"] for f in facts}
    assert fact_metrics["total_incurred"] == Decimal("60030.03")
    assert fact_metrics["large_loss_count"] == Decimal("1")
    assert fact_metrics["policy_year_2024_incurred"] == Decimal("60000.00")


def test_renewal_summary_grounded_verifier():
    verifier = RenewalSummaryVerifier()
    analytics = {
        "total_claims": 2,
        "open_claims": 1,
        "closed_claims": 1,
        "total_paid": 50010.01,
        "total_reserved": 10020.02,
        "total_incurred": 60030.03,
        "average_severity": 30015.02,
        "large_loss_count": 1,
        "large_loss_total": 60000.00,
    }
    facts = [
        {"computed_fact_id": "f1", "metric_name": "total_incurred", "numeric_value": Decimal("60030.03")},
        {"computed_fact_id": "f2", "metric_name": "total_paid", "numeric_value": Decimal("50010.01")},
        {"computed_fact_id": "f3", "metric_name": "total_reserved", "numeric_value": Decimal("10020.02")},
        {"computed_fact_id": "f4", "metric_name": "average_severity", "numeric_value": Decimal("30015.02")},
        {"computed_fact_id": "f5", "metric_name": "large_loss_total", "numeric_value": Decimal("60000.00")},
    ]

    result = verifier.generate_and_verify_summary("doc-test", analytics, facts)
    assert result["verification_status"] == "PASSED"
    assert len(result["unsupported_numbers"]) == 0
    assert len(result["cited_fact_ids"]) > 0


def test_exporter_csv_xlsx_pdf():
    exporter = LossRunExporter()
    claims = [
        {
            "claim_number": "CLM-2024-001",
            "policy_year": 2024,
            "date_of_loss": "01/15/2024",
            "cause": "Water pipe leak",
            "status": "Closed",
            "paid": Decimal("1500.00"),
            "reserved": Decimal("0.00"),
            "total_incurred": Decimal("1500.00"),
            "line_of_business": "Commercial Property",
        }
    ]
    analytics = {
        "total_claims": 1,
        "open_claims": 0,
        "closed_claims": 1,
        "total_paid": 1500.00,
        "total_reserved": 0.00,
        "total_incurred": 1500.00,
        "average_severity": 1500.00,
        "large_loss_count": 0,
        "large_loss_total": 0.00,
    }

    # CSV
    csv_out = exporter.export_csv(claims)
    assert "CLM-2024-001" in csv_out
    assert "1500.00" in csv_out

    # XLSX
    xlsx_bytes = exporter.export_xlsx(claims, analytics)
    assert len(xlsx_bytes) > 1000

    # PDF with draft watermark
    pdf_bytes = exporter.export_pdf(claims, analytics, is_finalized=False)
    assert len(pdf_bytes) > 1000
    assert pdf_bytes.startswith(b"%PDF")


def test_full_loss_run_e2e_pipeline(client: TestClient, priya_headers: dict):
    """
    Tests the complete end-to-end backend lifecycle for Gate A:
    Upload -> Process -> Validation Discrepancy -> Blocking Finalize -> Human Review OCC -> Recalculation -> Finalize -> Export.
    """
    headers = priya_headers

    # 2. Upload synthetic loss run LR_L1_01.pdf
    pdf_path = Path("data/synthetic/loss_runs/LR_L1_01.pdf")
    with open(pdf_path, "rb") as f:
        upload_resp = client.post(
            "/v1/documents/upload",
            files={"file": ("LR_L1_01.pdf", f, "application/pdf")},
            data={"layout_id": "L1"},
            headers=headers,
        )
    assert upload_resp.status_code == 201
    doc_id = upload_resp.json()["document_id"]
    assert upload_resp.json()["status"] == "UPLOADED"

    # 3. Process document through full pipeline
    proc_resp = client.post(f"/v1/documents/{doc_id}/process", headers=headers)
    assert proc_resp.status_code == 200
    proc_data = proc_resp.json()
    assert proc_data["claims_count"] > 0
    assert proc_data["flags_count"] > 0
    assert proc_data["blocking_flags_count"] > 0
    assert proc_data["status"] == "FLAGGED"

    # 4. Check extracted claims have source evidence
    claims_resp = client.get(f"/v1/documents/{doc_id}/claims", headers=headers)
    assert claims_resp.status_code == 200
    claims = claims_resp.json()
    assert len(claims) == proc_data["claims_count"]
    first_claim = claims[0]
    assert first_claim["source_page"] == 1
    assert first_claim["source_region"] is not None
    assert "x0" in first_claim["source_region"]

    # 5. Check validation flags contain seeded math discrepancy (BR-VAL-03)
    flags_resp = client.get(f"/v1/documents/{doc_id}/flags", headers=headers)
    assert flags_resp.status_code == 200
    flags = flags_resp.json()
    blocking_flags = [f for f in flags if f["severity"] == "BLOCKING"]
    assert len(blocking_flags) > 0

    # 6. BR-02: Finalization must fail while blocking flag is unresolved
    fin_blocked = client.post(f"/v1/documents/{doc_id}/finalize", headers=headers)
    assert fin_blocked.status_code == 400
    assert "unresolved blocking validation flags" in fin_blocked.json()["detail"]

    # 7. OCC Test: Concurrent modification on review action triggers HTTP 409
    target_flag = blocking_flags[0]
    stale_review = client.post(
        "/v1/review/action",
        json={
            "flag_id": target_flag["flag_id"],
            "action": "EDIT",
            "corrected_value": "4700.00",
            "reason": "Corrected total incurred to match paid + reserve",
            "version": 999,  # Stale version!
        },
        headers=headers,
    )
    assert stale_review.status_code == 409

    # 8. Human Review: Resolve all blocking flags with valid version
    for bf in blocking_flags:
        # Refresh flag state
        f_refresh = client.get(f"/v1/documents/{doc_id}/flags", headers=headers).json()
        curr_f = next(f for f in f_refresh if f["flag_id"] == bf["flag_id"])
        
        corrected = "4700.00" if curr_f["field"] == "total_incurred" else curr_f["observed_value"] + "-FIXED"
        act_resp = client.post(
            "/v1/review/action",
            json={
                "flag_id": curr_f["flag_id"],
                "action": "EDIT",
                "corrected_value": corrected,
                "reason": "Auditable human correction verified by broker",
                "version": curr_f["version"],
            },
            headers=headers,
        )
        assert act_resp.status_code == 200
        assert act_resp.json()["resolution_status"] == "EDITED"

    # 9. Now that blocking flags are resolved, finalization succeeds!
    fin_ok = client.post(f"/v1/documents/{doc_id}/finalize", headers=headers)
    assert fin_ok.status_code == 200
    assert fin_ok.json()["status"] == "FINALIZED"

    # 10. Verify exports
    csv_resp = client.get(f"/v1/documents/{doc_id}/export/csv", headers=headers)
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]

    xlsx_resp = client.get(f"/v1/documents/{doc_id}/export/xlsx", headers=headers)
    assert xlsx_resp.status_code == 200

    pdf_resp = client.get(f"/v1/documents/{doc_id}/export/pdf", headers=headers)
    assert pdf_resp.status_code == 200
    assert "application/pdf" in pdf_resp.headers["content-type"]
