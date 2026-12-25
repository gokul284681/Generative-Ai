import pytest
from backend.services.system_integration import SystemIntegrationService

def test_mock_erp_sync_and_idempotency(db_session):
    idemp_key = "idemp_test_invoice_9901"
    payload = {
        "invoice_number": "INV-9901",
        "vendor_name": "Apex Industrial Services LLC",
        "total_amount": 14250.0,
        "due_date": "2026-11-20"
    }

    # 1. First sync - should succeed with status COMMITTED (201)
    success, res1, status_code = SystemIntegrationService.sync_to_mock_erp(
        db=db_session,
        execution_id="exec_test_01",
        document_id="doc_test_01",
        entity_type="INVOICE",
        external_reference="INV-9901",
        payload=payload,
        idempotency_key=idemp_key
    )
    assert success
    assert status_code == 201
    assert res1["status"] == "COMMITTED"
    assert "erp_transaction_id" in res1

    # 2. Duplicate sync with same idempotency key - must return ALREADY_COMMITTED (200) without creating duplicate
    success2, res2, status_code2 = SystemIntegrationService.sync_to_mock_erp(
        db=db_session,
        execution_id="exec_test_01",
        document_id="doc_test_01",
        entity_type="INVOICE",
        external_reference="INV-9901",
        payload=payload,
        idempotency_key=idemp_key
    )
    assert success2
    assert status_code2 == 200
    assert res2["status"] == "ALREADY_COMMITTED"
    assert res2["erp_transaction_id"] == res1["erp_transaction_id"]
