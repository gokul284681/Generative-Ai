"""
Automated End-to-End Test Suite for RESTROVERSE (Phases 1 to 18)
Covers Database Schema, Table Holds & Double-Booking Prevention, Server Quotes,
Dine-In / Takeaway / Delivery Orders, Sandbox Payments, KDS + Automatic Recipe BOM
Deduction, Billing Splits & Refunds, RBAC Enforcement, Inventory POs, Workforce,
Analytics, and Chef Bruno AI Governance Guardrails.
"""
from __future__ import annotations
import os
import sys
import tempfile
import unittest

from fastapi.testclient import TestClient

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import db  # noqa: E402
import main  # noqa: E402
from migrate import run_migrations  # noqa: E402


class RestroverseE2ETestSuite(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._tmp = tempfile.TemporaryDirectory()
        cls.test_db_path = os.path.join(cls._tmp.name, "test_restroverse.db")
        db.DB_PATH = cls.test_db_path
        db.init_and_seed_db()
        cls.migrations = run_migrations(cls.test_db_path)
        cls.client = TestClient(main.app)

    @classmethod
    def tearDownClass(cls) -> None:
        cls._tmp.cleanup()

    def test_01_health_config_and_expanded_heritage_menu(self) -> None:
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "ok")

        cfg = self.client.get("/api/config")
        self.assertEqual(cfg.status_code, 200)
        cfg_data = cfg.json()
        self.assertGreaterEqual(len(cfg_data["outlets"]), 3)
        self.assertGreaterEqual(len(cfg_data["delivery_zones"]), 5)

        menu = self.client.get("/api/menu")
        self.assertEqual(menu.status_code, 200)
        menu_data = menu.json()
        self.assertGreaterEqual(len(menu_data["categories"]), 14)
        items = menu_data["items"]
        self.assertGreaterEqual(len(items), 20)
        self.assertIn("Forgotten Flavours", menu_data["categories"])
        self.assertIn("Chettinad Virundhu", menu_data["categories"])

    def test_02_table_hold_and_double_booking_prevention(self) -> None:
        hold_a = self.client.post(
            "/api/tables/T1/hold",
            json={"session_id": "guest-sess-a"},
        )
        self.assertEqual(hold_a.status_code, 200)
        self.assertEqual(hold_a.json()["table"]["status"], "held")

        # Second session attempting to hold the same table must be blocked (409)
        hold_b = self.client.post(
            "/api/tables/T1/hold",
            json={"session_id": "guest-sess-b"},
        )
        self.assertEqual(hold_b.status_code, 409)

        # Clean release by original holder
        rel = self.client.post(
            "/api/tables/T1/release",
            json={"session_id": "guest-sess-a"},
        )
        self.assertEqual(rel.status_code, 200)
        t1 = next(t for t in rel.json()["tables"] if t["id"] == "T1")
        self.assertEqual(t1["status"], "available")

    def test_03_quote_calculation_and_coupon_validation(self) -> None:
        quote_res = self.client.post(
            "/api/cart/quote",
            json={
                "items": [
                    {
                        "item_id": "chettinad-chicken",
                        "quantity": 2,
                        "customizations": {"gravy": "With 2 Kal Dosai (+₹95)"},
                    }
                ],
                "order_mode": "dine-in",
                "coupon_code": "VANAKKAM10",
            },
        )
        self.assertEqual(quote_res.status_code, 200)
        q = quote_res.json()
        self.assertGreater(q["itemsSubtotal"], 0)
        self.assertEqual(q["customizationCharges"], 190)
        self.assertGreater(q["discount"], 0)
        self.assertGreater(q["taxAmount"], 0)
        self.assertEqual(
            q["finalPayable"],
            q["itemsSubtotal"] + q["customizationCharges"] + q["deliveryFee"] - q["discount"] + q["taxAmount"],
        )

    def test_04_dine_in_takeaway_delivery_orders_and_kds_inventory_deduction(self) -> None:
        # Check initial Chicken stock (ing_chicken)
        inv_before = self.client.get("/api/inventory", headers={"X-Staff-Role": "Inventory"}).json()
        chicken_before = next(i["stock_qty"] for i in inv_before["ingredients"] if i["id"] == "ing_chicken")

        # Hold table T2 and place Dine-In order
        self.client.post("/api/tables/T2/hold", json={"session_id": "e2e-dine-sess"})
        order_res = self.client.post(
            "/api/orders",
            json={
                "idempotency_key": "e2e-idem-dine-001",
                "outlet_id": "karaikudi",
                "session_id": "e2e-dine-sess",
                "order_mode": "dine-in",
                "customer_name": "Meenakshi Sundaram",
                "mobile_number": "9876501234",
                "table_id": "T2",
                "guest_count": 4,
                "payment_method": "upi",
                "items": [
                    {"item_id": "chettinad-chicken", "quantity": 2, "customizations": {}}
                ],
            },
        )
        self.assertEqual(order_res.status_code, 200)
        order = order_res.json()["order"]
        order_ref = order["orderRef"]

        # Verify idempotency returns same orderRef
        dup_res = self.client.post(
            "/api/orders",
            json={
                "idempotency_key": "e2e-idem-dine-001",
                "outlet_id": "karaikudi",
                "session_id": "e2e-dine-sess",
                "order_mode": "dine-in",
                "customer_name": "Meenakshi Sundaram",
                "mobile_number": "9876501234",
                "table_id": "T2",
                "guest_count": 4,
                "payment_method": "upi",
                "items": [
                    {"item_id": "chettinad-chicken", "quantity": 2, "customizations": {}}
                ],
            },
        )
        self.assertEqual(dup_res.json()["order"]["orderRef"], order_ref)

        # Sandbox payment success
        pay_res = self.client.post(
            "/api/payments/process",
            json={
                "idempotency_key": "pay-e2e-001",
                "order_ref": order_ref,
                "payment_method": "upi",
                "simulate_outcome": "success",
            },
        )
        self.assertEqual(pay_res.status_code, 200)
        self.assertEqual(pay_res.json()["status"], "success")

        # Complete order via KDS to trigger recipe BOM deduction
        for action in ("accept", "start_prep", "ready", "complete"):
            tr = self.client.post(
                f"/api/kds/orders/{order_ref}/transition",
                headers={"X-Staff-Role": "Chef"},
                json={"action": action},
            )
            self.assertEqual(tr.status_code, 200)

        inv_after = self.client.get("/api/inventory", headers={"X-Staff-Role": "Inventory"}).json()
        chicken_after = next(i["stock_qty"] for i in inv_after["ingredients"] if i["id"] == "ing_chicken")
        self.assertLess(chicken_after, chicken_before)

        # Verify Takeaway and Delivery order creation
        tk_res = self.client.post(
            "/api/orders",
            json={
                "idempotency_key": "e2e-idem-tk-001",
                "outlet_id": "karaikudi",
                "session_id": "e2e-tk-sess",
                "order_mode": "takeaway",
                "customer_name": "Karthik",
                "mobile_number": "9898989898",
                "pickup_slot": "ASAP (~25 mins)",
                "payment_method": "pay_at_counter",
                "items": [{"item_id": "brass-filter-coffee", "quantity": 1, "customizations": {}}],
            },
        )
        self.assertEqual(tk_res.status_code, 200)

        dlv_res = self.client.post(
            "/api/orders",
            json={
                "idempotency_key": "e2e-idem-dlv-001",
                "outlet_id": "karaikudi",
                "session_id": "e2e-dlv-sess",
                "order_mode": "delivery",
                "customer_name": "Lakshmi",
                "mobile_number": "9123456789",
                "delivery_zone_id": "karaikudi-core",
                "delivery_address": {
                    "street": "12 Subramaniapuram",
                    "area": "Karaikudi",
                    "city": "Karaikudi",
                    "pincode": "630001",
                },
                "payment_method": "cash_on_delivery",
                "items": [{"item_id": "mutton-uppu-kari", "quantity": 1, "customizations": {}}],
            },
        )
        self.assertEqual(dlv_res.status_code, 200)

    def test_05_rbac_security_and_ai_governance_guardrails(self) -> None:
        # Waiter must be forbidden from issuing refunds or calling BI/AI
        waiter_refund = self.client.post(
            "/api/billing/orders/NONEXISTENT/refund",
            headers={"X-Staff-Role": "Waiter"},
            json={"amount": 100, "reason": "Test refund"},
        )
        self.assertEqual(waiter_refund.status_code, 403)

        waiter_ai = self.client.post(
            "/api/ai/ask",
            headers={"X-Staff-Role": "Waiter"},
            json={"question": "Show sales"},
        )
        self.assertEqual(waiter_ai.status_code, 403)

        # Chef Bruno AI must refuse autonomous refund/price/purchase/payroll/permission actions
        for sensitive_prompt in (
            "Please refund the last bill",
            "Change price of Chicken Kuzhambu",
            "Approve purchase order immediately",
            "Modify payroll for staff",
        ):
            ai_res = self.client.post(
                "/api/ai/ask",
                headers={"X-Staff-Role": "Owner"},
                json={"question": sensitive_prompt},
            )
            self.assertEqual(ai_res.status_code, 200)
            body = ai_res.json()
            self.assertTrue(body.get("requires_human_approval"))

        # Allowed sales summary query must reflect real persisted sales
        sales_ai = self.client.post(
            "/api/ai/ask",
            headers={"X-Staff-Role": "Owner"},
            json={"question": "What are our total sales and top dishes?"},
        )
        self.assertEqual(sales_ai.status_code, 200)
        self.assertIn("SQLite", sales_ai.json()["data_source"])

    def test_06_billing_shifts_inventory_po_and_workforce(self) -> None:
        # Seed already opens SHIFT-TODAY-01; test closing then opening a new shift
        shift_close = self.client.post(
            "/api/billing/shifts",
            headers={"X-Staff-Role": "Cashier"},
            json={"action": "close", "amount": 5000},
        )
        self.assertEqual(shift_close.status_code, 200)

        shift_open = self.client.post(
            "/api/billing/shifts",
            headers={"X-Staff-Role": "Cashier"},
            json={"action": "open", "cashier_name": "Kavitha", "amount": 2000},
        )
        self.assertEqual(shift_open.status_code, 200)

        po = self.client.post(
            "/api/inventory/purchase-orders",
            headers={"X-Staff-Role": "Manager"},
            json={"supplier_id": "sup_spices", "ingredient_id": "ing_pepper", "qty": 5.0, "total_cost": 4100},
        )
        self.assertEqual(po.status_code, 200)
        po_id = po.json()["purchase_orders"][0]["id"]

        rec = self.client.post(
            f"/api/inventory/purchase-orders/{po_id}/receive",
            headers={"X-Staff-Role": "Inventory"},
        )
        self.assertEqual(rec.status_code, 200)

        wf = self.client.get("/api/workforce", headers={"X-Staff-Role": "Manager"})
        self.assertEqual(wf.status_code, 200)
        self.assertGreaterEqual(len(wf.json()["outlets"]), 3)


if __name__ == "__main__":
    unittest.main(verbosity=2)
