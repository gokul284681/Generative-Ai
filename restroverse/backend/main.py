"""
RESTROVERSE Complete 18-Phase FastAPI Backend:
- Phases 1-10: Mansion Config, 14-Category Chettinad Menu, Real-Time Table Holds,
  Server-Side Cart Quotes, Idempotent Guest Orders, Sandbox Payment Gateway, Live Tracking
- Phases 11-14: Kitchen Display System (KDS), Staff POS, Table Management, Billing & Cashier Shifts
- Phases 15-18: Menu/Pricing Admin, Inventory & Recipe Consumption, Workforce & Multi-Outlet,
  Executive Analytics & Chef Bruno Intelligence Assistant
"""

from __future__ import annotations
import json
import time
import uuid
from typing import Any, Dict, List, Optional, Set
from fastapi import FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from data import (
    COUPON_OFFERS,
    DELIVERY_ZONES,
    IS_DEVELOPMENT_DATA,
    MANSION_ZONES,
    MENU_CATEGORIES,
    PAYMENT_METHODS,
)
from db import get_conn, init_and_seed_db, iso_now

HOLD_TTL_SECONDS = 600
GST_RATE = 0.05

init_and_seed_db()

app = FastAPI(title="RESTROVERSE Complete 18-Phase Chettinad Ecosystem API", version="3.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_idempotency_orders: Dict[str, str] = {}
_idempotency_payments: Dict[str, Dict[str, Any]] = {}
_ws_table_clients: Set[WebSocket] = set()
_ws_ops_clients: Set[WebSocket] = set()
_ws_order_clients: Dict[str, Set[WebSocket]] = {}


# ---------------------------------------------------------------------------
# Pydantic Schemas
# ---------------------------------------------------------------------------
class HoldRequest(BaseModel):
    session_id: str


class QuoteItemIn(BaseModel):
    item_id: str
    quantity: int = Field(ge=1, le=50)
    customizations: Dict[str, str] = {}
    special_instructions: Optional[str] = None


class QuoteRequest(BaseModel):
    order_mode: Optional[str] = "dine-in"
    delivery_zone_id: Optional[str] = None
    coupon_code: Optional[str] = None
    items: List[QuoteItemIn]


class OrderCreateRequest(BaseModel):
    idempotency_key: str
    session_id: str
    order_mode: str
    customer_name: str = Field(min_length=2)
    mobile_number: str = Field(min_length=7)
    table_id: Optional[str] = None
    guest_count: Optional[int] = 2
    pickup_slot: Optional[str] = None
    delivery_zone_id: Optional[str] = None
    delivery_address: Optional[Dict[str, Any]] = None
    coupon_code: Optional[str] = None
    items: List[QuoteItemIn]
    payment_method: str
    outlet_id: str = "karaikudi"


class PaymentProcessRequest(BaseModel):
    idempotency_key: str
    order_ref: str
    payment_method: str
    simulate_outcome: str = "success"


class FeedbackRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = ""


class StaffLoginRequest(BaseModel):
    employee_id: str
    pin_code: str


class KitchenTransitionRequest(BaseModel):
    action: str  # accept | reject | start_prep | pause | quality_check | ready | complete | cancel
    reason: Optional[str] = None
    priority: Optional[str] = None


class KitchenItemStatusRequest(BaseModel):
    item_status: str  # new | preparing | ready


class TableOpRequest(BaseModel):
    action: str  # seat | clean | mark_available | reserve | out_of_service | assign_waiter | transfer | merge | split
    waiter: Optional[str] = None
    target_table_id: Optional[str] = None
    order_ref: Optional[str] = None


class SplitPaymentRequest(BaseModel):
    amount: int = Field(gt=0)
    method: str


class RefundRequest(BaseModel):
    amount: int = Field(gt=0)
    reason: str = Field(min_length=3)


class ShiftOpRequest(BaseModel):
    action: str  # open | cash_in | cash_out | close
    cashier_name: Optional[str] = None
    amount: Optional[int] = 0


class MenuUpsertRequest(BaseModel):
    id: Optional[str] = None
    tamilName: str
    name: str
    categories: List[str]
    regionalOrigin: str
    heritageClassification: str
    description: str
    culturalNote: str = ""
    prepMethod: str = ""
    servingSuggestion: str = ""
    ingredients: List[str] = []
    portion: str = "1 Serving"
    price: int = Field(gt=0)
    isVeg: bool = True
    spiceLevel: str = "Medium"
    prepTime: int = 18
    available: bool = True
    seasonalOnly: bool = False
    stationId: str = "st_main"
    image: str = "/images/menu/traditional-meal.png"


class StockMovementRequest(BaseModel):
    ingredient_id: str
    delta_qty: float
    movement_type: str  # receipt | wastage | adjustment | transfer
    note: str = ""
    to_outlet: Optional[str] = None


class PurchaseOrderRequest(BaseModel):
    supplier_id: str
    ingredient_id: str
    qty: float = Field(gt=0)
    total_cost: int = Field(gt=0)


class AIQuestionRequest(BaseModel):
    question: str
    outlet_id: str = "karaikudi"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _require_role(role_header: Optional[str], allowed: Set[str]) -> str:
    role = (role_header or "Owner").strip()
    if role not in allowed:
        raise HTTPException(status_code=403, detail=f"Role '{role}' lacks permission for this action")
    return role


def _audit(conn, actor: str, role: str, action: str, entity: str, details: str):
    conn.execute(
        "INSERT INTO audit_logs (actor, role, action, entity, details, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        (actor, role, action, entity, details, iso_now()),
    )


def _get_tables_list(conn) -> List[Dict[str, Any]]:
    now = time.time()
    rows = conn.execute("SELECT * FROM restaurant_tables ORDER BY id").fetchall()
    out = []
    for r in rows:
        d = dict(r)
        if d["status"] == "held" and (d.get("hold_expires_at") or 0) <= now:
            conn.execute(
                "UPDATE restaurant_tables SET status = 'available', held_by = NULL, hold_expires_at = NULL WHERE id = ?",
                (d["id"],),
            )
            d["status"] = "available"
            d["held_by"] = None
            d["hold_expires_at"] = None
        # Attach default 2D coordinates from seed pattern
        idx = int(d["id"].replace("T", "")) if d["id"].startswith("T") else 1
        d["position"] = [(-3.0 if idx % 2 else 3.0), -4.0 - (idx // 2) * 1.5]
        out.append(d)
    return out


def _get_menu_items(conn, include_unavailable: bool = True) -> List[Dict[str, Any]]:
    sql = "SELECT * FROM menu_items"
    if not include_unavailable:
        sql += " WHERE available = 1"
    rows = conn.execute(sql).fetchall()
    items = []
    for r in rows:
        payload = json.loads(r["payload_json"])
        payload["price"] = r["price"]
        payload["available"] = bool(r["available"])
        payload["seasonalOnly"] = bool(r["seasonal_only"])
        payload["stationId"] = r["station_id"]
        items.append(payload)
    return items


def _build_stages(order_mode: str, current_idx: int = 1, history_rows: Optional[List[Any]] = None) -> List[Dict[str, Any]]:
    now = iso_now()
    base = [
        ("received", "Order Received", "ஆர்டர் பெறப்பட்டது"),
        ("accepted", "Order Accepted by Kitchen", "சமையலறை ஏற்றுக்கொண்டது"),
        ("prep_started", "Chettinad Spice Roasting & Prep", "மசாலா தயாரிப்பு தொடங்கியது"),
        ("cooking", "Fresh Preparation in Progress", "சமையல் நடைபெறுகிறது"),
        ("quality_check", "Chef Bruno Quality & Plating Check", "தர பரிசோதனை"),
    ]
    if order_mode == "dine-in":
        base.extend([
            ("ready", "Ready for Banana-Leaf Service", "பரிமாற தயார்"),
            ("served", "Served at Your Table", "மேசையில் பரிமாறப்பட்டது"),
        ])
    elif order_mode == "takeaway":
        base.extend([
            ("ready", "Ready at Teak Takeaway Counter", "கவுண்டரில் தயார்"),
            ("collected", "Collected by Guest", "பெறப்பட்டது"),
        ])
    else:
        base.extend([
            ("ready", "Packed & Dispatched from Mansion", "புறப்பட்டது"),
            ("delivered", "Delivered to Doorstep", "வழங்கப்பட்டது"),
        ])

    hist_map = {r["stage_key"]: r["created_at"] for r in (history_rows or [])}
    stages = []
    for idx, (k, lbl, tlbl) in enumerate(base):
        done = idx <= current_idx
        stages.append({
            "key": k,
            "label": lbl,
            "tamilLabel": tlbl,
            "completed": done,
            "timestamp": hist_map.get(k) or (now if done else None),
            "isConfirmedOperationalEvent": done,
        })
    return stages


def _serialize_order(conn, order_ref: str) -> Dict[str, Any]:
    row = conn.execute("SELECT * FROM orders WHERE order_ref = ?", (order_ref,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Order not found")
    o = dict(row)
    items_rows = conn.execute("SELECT * FROM order_items WHERE order_ref = ?", (order_ref,)).fetchall()
    hist_rows = conn.execute("SELECT * FROM order_status_history WHERE order_ref = ? ORDER BY id", (order_ref,)).fetchall()
    pay_rows = conn.execute("SELECT * FROM payments WHERE order_ref = ? ORDER BY id", (order_ref,)).fetchall()

    items_out = []
    for ir in items_rows:
        items_out.append({
            "id": ir["id"],
            "itemId": ir["item_id"],
            "name": ir["name"],
            "tamilName": ir["tamil_name"],
            "stationId": ir["station_id"],
            "quantity": ir["quantity"],
            "unitPrice": ir["unit_price"],
            "lineTotal": ir["line_total"],
            "customizations": json.loads(ir["customizations_json"]),
            "specialInstructions": ir["special_instructions"],
            "itemStatus": ir["item_status"],
        })

    paid_total = sum(p["amount"] for p in pay_rows if p["status"] == "successful" and not p["is_refund"])
    refunded_total = sum(p["amount"] for p in pay_rows if p["is_refund"])

    return {
        "orderRef": o["order_ref"],
        "outletId": o["outlet_id"],
        "sessionId": o["session_id"],
        "orderMode": o["order_mode"],
        "customerName": o["customer_name"],
        "mobileNumber": o["mobile_number"],
        "tableId": o["table_id"],
        "tableNumber": o["table_number"],
        "guestCount": o["guest_count"],
        "pickupSlot": o["pickup_slot"],
        "deliveryAddress": json.loads(o["delivery_address_json"]) if o["delivery_address_json"] else None,
        "items": items_out,
        "quote": json.loads(o["quote_json"]),
        "paymentMethod": o["payment_method"],
        "paymentStatus": o["payment_status"],
        "transactionRef": o["transaction_ref"],
        "kitchenStatus": o["kitchen_status"],
        "rejectionReason": o["rejection_reason"],
        "pauseReason": o["pause_reason"],
        "priority": o["priority"],
        "currentStageIndex": o["current_stage_index"],
        "stages": _build_stages(o["order_mode"], o["current_stage_index"], hist_rows),
        "payments": [dict(p) for p in pay_rows],
        "paidAmount": paid_total,
        "refundedAmount": refunded_total,
        "createdAt": o["created_at"],
        "feedback": json.loads(o["feedback_json"]) if o["feedback_json"] else None,
    }


def _compute_quote(conn, req: QuoteRequest) -> Dict[str, Any]:
    menu_map = {m["id"]: m for m in _get_menu_items(conn, include_unavailable=True)}
    items_sub = 0
    custom_charges = 0
    max_prep = 10
    resolved_items: List[Dict[str, Any]] = []

    for entry in req.items:
        dish = menu_map.get(entry.item_id)
        if not dish:
            raise HTTPException(status_code=400, detail=f"Unknown dish ID: {entry.item_id}")
        if not dish.get("available", True):
            raise HTTPException(status_code=400, detail=f"{dish['name']} is currently unavailable / seasonal")

        extra = 0
        for val in entry.customizations.values():
            if "+₹" in val:
                try:
                    num = int("".join(ch for ch in val.split("+₹")[1] if ch.isdigit()))
                    extra += num
                except ValueError:
                    pass

        base_total = dish["price"] * entry.quantity
        extra_total = extra * entry.quantity
        items_sub += base_total
        custom_charges += extra_total
        max_prep = max(max_prep, dish["prepTime"])
        resolved_items.append({
            "itemId": dish["id"],
            "name": dish["name"],
            "tamilName": dish["tamilName"],
            "stationId": dish.get("stationId", "st_main"),
            "quantity": entry.quantity,
            "unitPrice": dish["price"] + extra,
            "lineTotal": base_total + extra_total,
            "customizations": entry.customizations,
            "specialInstructions": entry.special_instructions,
        })

    gross_sub = items_sub + custom_charges
    discount = 0
    applied_coupon: Optional[str] = None
    if req.coupon_code:
        code = req.coupon_code.strip().upper()
        offer = next((c for c in COUPON_OFFERS if c["code"] == code), None)
        if offer and gross_sub >= offer["minSubtotal"]:
            applied_coupon = code
            if offer["discountType"] == "percent":
                raw = round(gross_sub * (offer["value"] / 100.0))
                discount = min(raw, offer.get("maxDiscount", raw))
            else:
                discount = offer["value"]

    taxable = max(0, gross_sub - discount)
    tax_amount = round(taxable * GST_RATE)

    delivery_fee = 0
    min_order_req = 0
    min_order_met = True
    if req.order_mode == "delivery":
        zone = next((z for z in DELIVERY_ZONES if z["id"] == req.delivery_zone_id), None)
        if not zone or not zone["serviceable"]:
            min_order_met = False
        else:
            delivery_fee = zone["delivery_fee"]
            min_order_req = zone["min_order"]
            min_order_met = gross_sub >= min_order_req

    return {
        "itemsSubtotal": items_sub,
        "customizationCharges": custom_charges,
        "discount": discount,
        "appliedCoupon": applied_coupon,
        "taxAmount": tax_amount,
        "deliveryFee": delivery_fee,
        "finalPayable": taxable + tax_amount + delivery_fee,
        "estimatedPrepMinutes": max_prep + (10 if req.order_mode == "delivery" else 0),
        "minimumOrderMet": min_order_met,
        "minimumOrderRequired": min_order_req,
        "source": "backend",
        "resolvedItems": resolved_items,
    }


def _deduct_recipe_inventory(conn, order_ref: str, outlet_id: str) -> None:
    """Phase 16: Deduct configured recipe ingredients once when kitchen completes prep."""
    already = conn.execute(
        "SELECT COUNT(*) FROM stock_ledger WHERE reference = ? AND movement_type = 'order_consumption'",
        (order_ref,),
    ).fetchone()[0]
    if already > 0:
        return
    items = conn.execute("SELECT item_id, quantity FROM order_items WHERE order_ref = ?", (order_ref,)).fetchall()
    for it in items:
        recs = conn.execute("SELECT * FROM recipes WHERE menu_item_id = ?", (it["item_id"],)).fetchall()
        for r in recs:
            used = round(r["qty_per_serving"] * (1.0 + r["wastage_pct"]) * it["quantity"], 3)
            conn.execute(
                "UPDATE ingredients SET stock_qty = MAX(0, ROUND(stock_qty - ?, 3)) WHERE id = ?",
                (used, r["ingredient_id"]),
            )
            conn.execute(
                """INSERT INTO stock_ledger (outlet_id, ingredient_id, delta_qty, movement_type, reference, note, created_at)
                   VALUES (?, ?, ?, 'order_consumption', ?, ?, ?)""",
                (outlet_id, r["ingredient_id"], -used, order_ref, f"Recipe consumption for {it['item_id']} x{it['quantity']}", iso_now()),
            )


async def _broadcast_tables(tables: List[Dict[str, Any]]) -> None:
    payload = {"type": "tables_update", "tables": tables}
    for ws in list(_ws_table_clients):
        try:
            await ws.send_json(payload)
        except Exception:
            _ws_table_clients.discard(ws)


async def _broadcast_order(order: Dict[str, Any]) -> None:
    ref = order["orderRef"]
    for ws in list(_ws_order_clients.get(ref, set())):
        try:
            await ws.send_json({"type": "order_update", "order": order})
        except Exception:
            _ws_order_clients.get(ref, set()).discard(ws)
    for ws in list(_ws_ops_clients):
        try:
            await ws.send_json({"type": "ops_order_update", "order": order})
        except Exception:
            _ws_ops_clients.discard(ws)


# ---------------------------------------------------------------------------
# Customer Routes (Phases 1 - 10)
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    return {"status": "ok", "database": "sqlite_persisted", "is_development_data": IS_DEVELOPMENT_DATA}


@app.get("/api/config")
def get_config():
    with get_conn() as conn:
        outlets = [dict(r) for r in conn.execute("SELECT * FROM outlets").fetchall()]
        stations = [dict(r) for r in conn.execute("SELECT * FROM kitchen_stations").fetchall()]
    return {
        "brand": "RESTROVERSE",
        "theme": "Authentic Chettinad Heritage",
        "is_development_data": IS_DEVELOPMENT_DATA,
        "mansion_zones": MANSION_ZONES,
        "delivery_zones": DELIVERY_ZONES,
        "coupons": COUPON_OFFERS,
        "payment_methods": PAYMENT_METHODS,
        "outlets": outlets,
        "kitchen_stations": stations,
        "takeaway_prep_minutes": 25,
    }


@app.get("/api/menu")
def get_menu(include_unavailable: bool = False):
    with get_conn() as conn:
        items = _get_menu_items(conn, include_unavailable=include_unavailable)
    return {"is_development_data": IS_DEVELOPMENT_DATA, "categories": MENU_CATEGORIES, "items": items}


@app.get("/api/tables")
async def get_tables():
    with get_conn() as conn:
        tables = _get_tables_list(conn)
    return {"tables": tables, "hold_ttl_seconds": HOLD_TTL_SECONDS, "is_development_data": IS_DEVELOPMENT_DATA}


@app.post("/api/tables/{table_id}/hold")
async def hold_table(table_id: str, body: HoldRequest):
    with get_conn() as conn:
        tables = _get_tables_list(conn)
        target = next((t for t in tables if t["id"] == table_id), None)
        if not target:
            raise HTTPException(status_code=404, detail="Table not found")
        if target["status"] in ("occupied", "reserved", "cleaning", "out_of_service"):
            raise HTTPException(status_code=409, detail=f"Table {target['number']} is {target['status']}")
        if target["status"] == "held" and target.get("held_by") != body.session_id:
            raise HTTPException(status_code=409, detail=f"Table {target['number']} is held by another guest")

        conn.execute(
            "UPDATE restaurant_tables SET status = 'available', held_by = NULL, hold_expires_at = NULL WHERE status = 'held' AND held_by = ?",
            (body.session_id,),
        )
        expires = time.time() + HOLD_TTL_SECONDS
        conn.execute(
            "UPDATE restaurant_tables SET status = 'held', held_by = ?, hold_expires_at = ? WHERE id = ?",
            (body.session_id, expires, table_id),
        )
        tables = _get_tables_list(conn)
    await _broadcast_tables(tables)
    return {"table": next(t for t in tables if t["id"] == table_id), "hold_ttl_seconds": HOLD_TTL_SECONDS}


@app.post("/api/tables/{table_id}/release")
async def release_table(table_id: str, body: HoldRequest):
    with get_conn() as conn:
        conn.execute(
            "UPDATE restaurant_tables SET status = 'available', held_by = NULL, hold_expires_at = NULL WHERE id = ? AND status = 'held' AND held_by = ?",
            (table_id, body.session_id),
        )
        tables = _get_tables_list(conn)
    await _broadcast_tables(tables)
    return {"tables": tables}


@app.post("/api/cart/quote")
def quote_cart(req: QuoteRequest):
    with get_conn() as conn:
        q = _compute_quote(conn, req)
    q.pop("resolvedItems", None)
    return q


@app.post("/api/orders")
async def create_order(req: OrderCreateRequest):
    with get_conn() as conn:
        if req.idempotency_key in _idempotency_orders:
            return {"order": _serialize_order(conn, _idempotency_orders[req.idempotency_key])}

        if not req.items:
            raise HTTPException(status_code=400, detail="Order must include at least one item")

        q = _compute_quote(
            conn,
            QuoteRequest(
                order_mode=req.order_mode,
                delivery_zone_id=req.delivery_zone_id,
                coupon_code=req.coupon_code,
                items=req.items,
            ),
        )
        if req.order_mode == "delivery" and not q["minimumOrderMet"]:
            raise HTTPException(status_code=400, detail="Delivery minimum order not met or unserviceable zone")

        resolved_items = q.pop("resolvedItems")
        order_ref = f"RV-CH-{uuid.uuid4().hex[:6].upper()}"
        table_number = None
        if req.order_mode == "dine-in" and req.table_id:
            tbl = conn.execute("SELECT * FROM restaurant_tables WHERE id = ?", (req.table_id,)).fetchone()
            if tbl:
                table_number = tbl["number"]
                conn.execute(
                    "UPDATE restaurant_tables SET status = 'occupied', active_order_ref = ?, seated_at = ?, held_by = NULL, hold_expires_at = NULL WHERE id = ?",
                    (order_ref, iso_now(), req.table_id),
                )

        is_offline = req.payment_method in ("pay_at_table", "pay_at_counter", "cash_on_delivery")
        pay_status = "pay_on_arrival" if is_offline else "pending"
        now = iso_now()

        conn.execute(
            """INSERT INTO orders
               (order_ref, outlet_id, session_id, order_mode, customer_name, mobile_number,
                table_id, table_number, guest_count, pickup_slot, delivery_address_json,
                quote_json, payment_method, payment_status, current_stage_index, kitchen_status, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'new', ?)""",
            (
                order_ref,
                req.outlet_id,
                req.session_id,
                req.order_mode,
                req.customer_name.strip(),
                req.mobile_number.strip(),
                req.table_id,
                table_number,
                req.guest_count,
                req.pickup_slot,
                json.dumps(req.delivery_address) if req.delivery_address else None,
                json.dumps(q),
                req.payment_method,
                pay_status,
                now,
            ),
        )

        for it in resolved_items:
            conn.execute(
                """INSERT INTO order_items
                   (order_ref, item_id, name, tamil_name, station_id, quantity, unit_price, line_total, customizations_json, special_instructions, item_status)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')""",
                (
                    order_ref,
                    it["itemId"],
                    it["name"],
                    it["tamilName"],
                    it["stationId"],
                    it["quantity"],
                    it["unitPrice"],
                    it["lineTotal"],
                    json.dumps(it["customizations"]),
                    it["specialInstructions"],
                ),
            )

        conn.execute(
            "INSERT INTO order_status_history (order_ref, stage_key, label, actor, note, created_at) VALUES (?, 'received', 'Order Received', 'guest', 'Placed via RESTROVERSE', ?)",
            (order_ref, now),
        )
        conn.execute(
            "INSERT INTO order_status_history (order_ref, stage_key, label, actor, note, created_at) VALUES (?, 'accepted', 'Routed to Kitchen', 'system', 'Auto-routed to kitchen stations', ?)",
            (order_ref, now),
        )
        _idempotency_orders[req.idempotency_key] = order_ref
        order = _serialize_order(conn, order_ref)
        tables = _get_tables_list(conn)

    await _broadcast_tables(tables)
    await _broadcast_order(order)
    return {"order": order}


@app.post("/api/payments/process")
async def process_payment(req: PaymentProcessRequest):
    if req.idempotency_key in _idempotency_payments:
        return _idempotency_payments[req.idempotency_key]

    with get_conn() as conn:
        order_row = conn.execute("SELECT * FROM orders WHERE order_ref = ?", (req.order_ref,)).fetchone()
        if not order_row:
            raise HTTPException(status_code=404, detail="Order not found")
        quote = json.loads(order_row["quote_json"])
        amount = quote["finalPayable"]
        txn_ref = f"TXN-DEV-{uuid.uuid4().hex[:8].upper()}"
        now = iso_now()

        if req.simulate_outcome == "fail":
            conn.execute("UPDATE orders SET payment_status = 'failed' WHERE order_ref = ?", (req.order_ref,))
            conn.execute(
                "INSERT INTO payments (order_ref, amount, method, status, transaction_ref, created_at) VALUES (?, ?, ?, 'failed', ?, ?)",
                (req.order_ref, amount, req.payment_method, txn_ref, now),
            )
            order = _serialize_order(conn, req.order_ref)
            res = {"status": "failed", "transactionRef": txn_ref, "message": "Sandbox gateway declined transaction. Please retry.", "order": order}
        elif req.simulate_outcome == "cancel":
            conn.execute("UPDATE orders SET payment_status = 'cancelled' WHERE order_ref = ?", (req.order_ref,))
            order = _serialize_order(conn, req.order_ref)
            res = {"status": "cancelled", "transactionRef": txn_ref, "message": "Payment cancelled by guest.", "order": order}
        else:
            is_offline = req.payment_method in ("pay_at_table", "pay_at_counter", "cash_on_delivery")
            p_stat = "pay_on_arrival" if is_offline else "paid"
            conn.execute(
                "UPDATE orders SET payment_status = ?, transaction_ref = ? WHERE order_ref = ?",
                (p_stat, txn_ref, req.order_ref),
            )
            if not is_offline:
                conn.execute(
                    "INSERT INTO payments (order_ref, amount, method, status, transaction_ref, created_at) VALUES (?, ?, ?, 'successful', ?, ?)",
                    (req.order_ref, amount, req.payment_method, txn_ref, now),
                )
            order = _serialize_order(conn, req.order_ref)
            res = {"status": "success", "transactionRef": txn_ref, "message": "Order confirmed (Development Sandbox).", "order": order}

    _idempotency_payments[req.idempotency_key] = res
    await _broadcast_order(res["order"])
    return res


@app.get("/api/orders/{order_ref}")
def get_order(order_ref: str):
    with get_conn() as conn:
        return {"order": _serialize_order(conn, order_ref)}


@app.post("/api/orders/{order_ref}/advance")
async def advance_order_stage(order_ref: str):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM orders WHERE order_ref = ?", (order_ref,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Order not found")
        stages = _build_stages(row["order_mode"], row["current_stage_index"])
        idx = row["current_stage_index"]
        if idx + 1 < len(stages):
            idx += 1
            st_key = stages[idx]["key"]
            st_lbl = stages[idx]["label"]
            k_stat = "completed" if idx == len(stages) - 1 else ("ready" if st_key == "ready" else "preparing")
            conn.execute(
                "UPDATE orders SET current_stage_index = ?, kitchen_status = ? WHERE order_ref = ?",
                (idx, k_stat, order_ref),
            )
            conn.execute(
                "INSERT INTO order_status_history (order_ref, stage_key, label, actor, note, created_at) VALUES (?, ?, ?, 'kitchen_sync', 'Stage progressed', ?)",
                (order_ref, st_key, st_lbl, iso_now()),
            )
            if st_key in ("ready", "served", "collected", "delivered"):
                _deduct_recipe_inventory(conn, order_ref, row["outlet_id"])
        order = _serialize_order(conn, order_ref)
    await _broadcast_order(order)
    return {"order": order}


@app.post("/api/orders/{order_ref}/feedback")
async def submit_feedback(order_ref: str, body: FeedbackRequest):
    with get_conn() as conn:
        conn.execute(
            "UPDATE orders SET feedback_json = ? WHERE order_ref = ?",
            (json.dumps({"rating": body.rating, "comment": body.comment.strip()}), order_ref),
        )
        order = _serialize_order(conn, order_ref)
    await _broadcast_order(order)
    return {"order": order}


# ---------------------------------------------------------------------------
# Staff & Operations Routes (Phases 11 - 14)
# ---------------------------------------------------------------------------
@app.post("/api/staff/login")
def staff_login(req: StaffLoginRequest):
    with get_conn() as conn:
        emp = conn.execute("SELECT * FROM employees WHERE id = ?", (req.employee_id,)).fetchone()
        if not emp or emp["pin_code"] != req.pin_code:
            raise HTTPException(status_code=401, detail="Invalid staff ID or PIN")
        return {"employee": dict(emp)}


@app.get("/api/ops/orders")
def list_ops_orders(outlet_id: Optional[str] = None):
    with get_conn() as conn:
        sql = "SELECT order_ref FROM orders"
        params: tuple = ()
        if outlet_id:
            sql += " WHERE outlet_id = ?"
            params = (outlet_id,)
        sql += " ORDER BY created_at DESC LIMIT 100"
        refs = [r["order_ref"] for r in conn.execute(sql, params).fetchall()]
        orders = [_serialize_order(conn, ref) for ref in refs]
    return {"orders": orders}


@app.post("/api/kds/orders/{order_ref}/transition")
async def kds_transition(order_ref: str, req: KitchenTransitionRequest, x_staff_role: Optional[str] = Header(default="Chef")):
    role = _require_role(x_staff_role, {"Owner", "Manager", "Chef", "Waiter", "Cashier"})
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM orders WHERE order_ref = ?", (order_ref,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Order not found")

        idx = row["current_stage_index"]
        k_stat = row["kitchen_status"]
        note = req.reason or ""

        if req.action == "accept":
            k_stat = "accepted"
            idx = max(idx, 1)
        elif req.action == "start_prep":
            k_stat = "preparing"
            idx = max(idx, 2)
        elif req.action == "cooking":
            k_stat = "preparing"
            idx = max(idx, 3)
        elif req.action == "quality_check":
            k_stat = "quality_check"
            idx = max(idx, 4)
        elif req.action == "ready":
            k_stat = "ready"
            idx = max(idx, 5)
            _deduct_recipe_inventory(conn, order_ref, row["outlet_id"])
        elif req.action == "complete":
            k_stat = "completed"
            idx = 6
            _deduct_recipe_inventory(conn, order_ref, row["outlet_id"])
        elif req.action == "pause":
            k_stat = "paused"
            conn.execute("UPDATE orders SET pause_reason = ? WHERE order_ref = ?", (req.reason or "Station hold", order_ref))
        elif req.action == "reject":
            k_stat = "rejected"
            conn.execute("UPDATE orders SET rejection_reason = ? WHERE order_ref = ?", (req.reason or "Kitchen rejected", order_ref))
        elif req.action == "cancel":
            k_stat = "cancelled"
            conn.execute("UPDATE orders SET rejection_reason = ? WHERE order_ref = ?", (req.reason or "Cancelled by staff", order_ref))

        if req.priority:
            conn.execute("UPDATE orders SET priority = ? WHERE order_ref = ?", (req.priority, order_ref))

        conn.execute("UPDATE orders SET kitchen_status = ?, current_stage_index = ? WHERE order_ref = ?", (k_stat, idx, order_ref))
        conn.execute(
            "INSERT INTO order_status_history (order_ref, stage_key, label, actor, note, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (order_ref, k_stat, f"KDS: {req.action}", role, note, iso_now()),
        )
        _audit(conn, role, role, f"kds_{req.action}", order_ref, note or k_stat)
        order = _serialize_order(conn, order_ref)

    await _broadcast_order(order)
    return {"order": order}


@app.post("/api/kds/items/{item_row_id}/status")
async def kds_item_status(item_row_id: int, req: KitchenItemStatusRequest, x_staff_role: Optional[str] = Header(default="Chef")):
    _require_role(x_staff_role, {"Owner", "Manager", "Chef"})
    with get_conn() as conn:
        it = conn.execute("SELECT order_ref FROM order_items WHERE id = ?", (item_row_id,)).fetchone()
        if not it:
            raise HTTPException(status_code=404, detail="Order item not found")
        conn.execute("UPDATE order_items SET item_status = ? WHERE id = ?", (req.item_status, item_row_id))
        order = _serialize_order(conn, it["order_ref"])
    await _broadcast_order(order)
    return {"order": order}


@app.post("/api/ops/tables/{table_id}/action")
async def table_operation(table_id: str, req: TableOpRequest, x_staff_role: Optional[str] = Header(default="Manager")):
    role = _require_role(x_staff_role, {"Owner", "Manager", "Waiter", "Cashier"})
    with get_conn() as conn:
        tbl = conn.execute("SELECT * FROM restaurant_tables WHERE id = ?", (table_id,)).fetchone()
        if not tbl:
            raise HTTPException(status_code=404, detail="Table not found")

        if req.action == "seat":
            conn.execute("UPDATE restaurant_tables SET status = 'occupied', seated_at = ?, held_by = NULL, hold_expires_at = NULL WHERE id = ?", (iso_now(), table_id))
        elif req.action == "clean":
            conn.execute("UPDATE restaurant_tables SET status = 'cleaning', active_order_ref = NULL, seated_at = NULL WHERE id = ?", (table_id,))
        elif req.action == "mark_available":
            conn.execute("UPDATE restaurant_tables SET status = 'available', active_order_ref = NULL, seated_at = NULL, merged_with = NULL WHERE id = ?", (table_id,))
        elif req.action == "reserve":
            conn.execute("UPDATE restaurant_tables SET status = 'reserved' WHERE id = ?", (table_id,))
        elif req.action == "out_of_service":
            conn.execute("UPDATE restaurant_tables SET status = 'out_of_service' WHERE id = ?", (table_id,))
        elif req.action == "assign_waiter" and req.waiter:
            conn.execute("UPDATE restaurant_tables SET assigned_waiter = ? WHERE id = ?", (req.waiter, table_id))
        elif req.action == "merge" and req.target_table_id:
            conn.execute("UPDATE restaurant_tables SET merged_with = ? WHERE id = ?", (req.target_table_id, table_id))
        elif req.action == "split":
            conn.execute("UPDATE restaurant_tables SET merged_with = NULL WHERE id = ?", (table_id,))
        elif req.action == "transfer" and req.target_table_id:
            conn.execute("UPDATE restaurant_tables SET status = 'occupied', active_order_ref = ?, seated_at = ? WHERE id = ?", (tbl["active_order_ref"], tbl["seated_at"], req.target_table_id))
            conn.execute("UPDATE restaurant_tables SET status = 'cleaning', active_order_ref = NULL, seated_at = NULL WHERE id = ?", (table_id,))

        _audit(conn, role, role, f"table_{req.action}", table_id, req.waiter or req.target_table_id or req.action)
        tables = _get_tables_list(conn)

    await _broadcast_tables(tables)
    return {"tables": tables}


@app.post("/api/billing/orders/{order_ref}/pay")
async def record_split_payment(order_ref: str, req: SplitPaymentRequest, x_staff_role: Optional[str] = Header(default="Cashier")):
    role = _require_role(x_staff_role, {"Owner", "Manager", "Cashier"})
    with get_conn() as conn:
        order = _serialize_order(conn, order_ref)
        due = order["quote"]["finalPayable"] - order["paidAmount"]
        if req.amount > due:
            raise HTTPException(status_code=400, detail=f"Payment exceeds remaining due ₹{due}")
        txn = f"BILL-{uuid.uuid4().hex[:8].upper()}"
        conn.execute(
            "INSERT INTO payments (order_ref, amount, method, status, transaction_ref, created_at) VALUES (?, ?, ?, 'successful', ?, ?)",
            (order_ref, req.amount, req.method, txn, iso_now()),
        )
        new_paid = order["paidAmount"] + req.amount
        new_stat = "paid" if new_paid >= order["quote"]["finalPayable"] else "partially_paid"
        conn.execute("UPDATE orders SET payment_status = ? WHERE order_ref = ?", (new_stat, order_ref))
        if req.method == "cash":
            conn.execute("UPDATE cashier_shifts SET cash_sales = cash_sales + ? WHERE status = 'open'", (req.amount,))
        _audit(conn, role, role, "billing_payment", order_ref, f"₹{req.amount} via {req.method}")
        updated = _serialize_order(conn, order_ref)
    await _broadcast_order(updated)
    return {"order": updated}


@app.post("/api/billing/orders/{order_ref}/refund")
async def issue_refund(order_ref: str, req: RefundRequest, x_staff_role: Optional[str] = Header(default="Manager")):
    role = _require_role(x_staff_role, {"Owner", "Manager"})
    with get_conn() as conn:
        order = _serialize_order(conn, order_ref)
        if req.amount > order["paidAmount"] - order["refundedAmount"]:
            raise HTTPException(status_code=400, detail="Refund exceeds net paid amount")
        txn = f"RFD-{uuid.uuid4().hex[:8].upper()}"
        conn.execute(
            "INSERT INTO payments (order_ref, amount, method, status, transaction_ref, is_refund, reason, created_at) VALUES (?, ?, ?, 'refunded', ?, 1, ?, ?)",
            (order_ref, req.amount, order["paymentMethod"], txn, req.reason, iso_now()),
        )
        new_stat = "refunded" if (order["refundedAmount"] + req.amount) >= order["paidAmount"] else "partially_refunded"
        conn.execute("UPDATE orders SET payment_status = ? WHERE order_ref = ?", (new_stat, order_ref))
        _audit(conn, role, role, "refund", order_ref, f"₹{req.amount} — {req.reason}")
        updated = _serialize_order(conn, order_ref)
    await _broadcast_order(updated)
    return {"order": updated}


@app.get("/api/billing/shifts")
def get_shifts():
    with get_conn() as conn:
        shifts = [dict(r) for r in conn.execute("SELECT * FROM cashier_shifts ORDER BY opened_at DESC").fetchall()]
        txns = [dict(r) for r in conn.execute("SELECT * FROM payments ORDER BY id DESC LIMIT 40").fetchall()]
    return {"shifts": shifts, "transactions": txns}


@app.post("/api/billing/shifts")
def manage_shift(req: ShiftOpRequest, x_staff_role: Optional[str] = Header(default="Cashier")):
    role = _require_role(x_staff_role, {"Owner", "Manager", "Cashier"})
    with get_conn() as conn:
        open_shift = conn.execute("SELECT * FROM cashier_shifts WHERE status = 'open' ORDER BY opened_at DESC LIMIT 1").fetchone()
        if req.action == "open":
            if open_shift:
                raise HTTPException(status_code=400, detail="A shift is already open")
            sid = f"SHIFT-{uuid.uuid4().hex[:6].upper()}"
            conn.execute(
                "INSERT INTO cashier_shifts (id, outlet_id, cashier_name, opening_cash, status, opened_at) VALUES (?, 'karaikudi', ?, ?, 'open', ?)",
                (sid, req.cashier_name or "Cashier", req.amount or 0, iso_now()),
            )
        elif open_shift:
            if req.action == "cash_in":
                conn.execute("UPDATE cashier_shifts SET cash_additions = cash_additions + ? WHERE id = ?", (req.amount or 0, open_shift["id"]))
            elif req.action == "cash_out":
                conn.execute("UPDATE cashier_shifts SET cash_withdrawals = cash_withdrawals + ? WHERE id = ?", (req.amount or 0, open_shift["id"]))
            elif req.action == "close":
                expected = open_shift["opening_cash"] + open_shift["cash_sales"] + open_shift["cash_additions"] - open_shift["cash_withdrawals"]
                actual = req.amount if req.amount is not None else expected
                conn.execute(
                    "UPDATE cashier_shifts SET actual_cash = ?, variance = ?, status = 'closed', closed_at = ? WHERE id = ?",
                    (actual, actual - expected, iso_now(), open_shift["id"]),
                )
        _audit(conn, role, role, f"shift_{req.action}", "cashier_shifts", f"amount={req.amount}")
        shifts = [dict(r) for r in conn.execute("SELECT * FROM cashier_shifts ORDER BY opened_at DESC").fetchall()]
    return {"shifts": shifts}


# ---------------------------------------------------------------------------
# Admin, Inventory, Workforce, Multi-Outlet & AI Routes (Phases 15 - 18)
# ---------------------------------------------------------------------------
@app.post("/api/admin/menu")
def upsert_menu_item(req: MenuUpsertRequest, x_staff_role: Optional[str] = Header(default="Owner")):
    role = _require_role(x_staff_role, {"Owner", "Manager"})
    item_id = req.id or req.name.lower().replace(" ", "-")[:28]
    with get_conn() as conn:
        existing = conn.execute("SELECT * FROM menu_items WHERE id = ?", (item_id,)).fetchone()
        payload = json.loads(existing["payload_json"]) if existing else {
            "id": item_id,
            "rating": None,
            "bestseller": False,
            "recommended": False,
            "allergens": [],
            "customizations": [],
            "chefPairingIds": [],
        }
        payload.update({
            "id": item_id,
            "tamilName": req.tamilName,
            "name": req.name,
            "categories": req.categories,
            "regionalOrigin": req.regionalOrigin,
            "heritageClassification": req.heritageClassification,
            "description": req.description,
            "culturalNote": req.culturalNote,
            "prepMethod": req.prepMethod,
            "servingSuggestion": req.servingSuggestion,
            "ingredients": req.ingredients,
            "portion": req.portion,
            "price": req.price,
            "isVeg": req.isVeg,
            "spiceLevel": req.spiceLevel,
            "prepTime": req.prepTime,
            "available": req.available,
            "seasonalOnly": req.seasonalOnly,
            "image": req.image,
        })
        if existing:
            conn.execute(
                """UPDATE menu_items SET tamil_name=?, name=?, station_id=?, regional_origin=?, heritage_classification=?,
                   price=?, is_veg=?, spice_level=?, prep_time=?, available=?, seasonal_only=?, payload_json=? WHERE id=?""",
                (req.tamilName, req.name, req.stationId, req.regionalOrigin, req.heritageClassification, req.price, 1 if req.isVeg else 0, req.spiceLevel, req.prepTime, 1 if req.available else 0, 1 if req.seasonalOnly else 0, json.dumps(payload, ensure_ascii=False), item_id),
            )
            _audit(conn, role, role, "menu_update", item_id, f"Price=₹{req.price}, Available={req.available}")
        else:
            conn.execute(
                """INSERT INTO menu_items (id, tamil_name, name, station_id, regional_origin, heritage_classification, price, is_veg, spice_level, prep_time, available, seasonal_only, payload_json)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (item_id, req.tamilName, req.name, req.stationId, req.regionalOrigin, req.heritageClassification, req.price, 1 if req.isVeg else 0, req.spiceLevel, req.prepTime, 1 if req.available else 0, 1 if req.seasonalOnly else 0, json.dumps(payload, ensure_ascii=False)),
            )
            _audit(conn, role, role, "menu_create", item_id, f"Created ₹{req.price}")
    return {"item": payload}


@app.get("/api/inventory")
def get_inventory():
    with get_conn() as conn:
        ingredients = [dict(r) for r in conn.execute("SELECT * FROM ingredients ORDER BY category, name").fetchall()]
        suppliers = [dict(r) for r in conn.execute("SELECT * FROM suppliers").fetchall()]
        pos = [dict(r) for r in conn.execute("SELECT * FROM purchase_orders ORDER BY created_at DESC").fetchall()]
        ledger = [dict(r) for r in conn.execute("SELECT * FROM stock_ledger ORDER BY id DESC LIMIT 40").fetchall()]
        recipes = [dict(r) for r in conn.execute("SELECT * FROM recipes").fetchall()]
        transfers = [dict(r) for r in conn.execute("SELECT * FROM stock_transfers ORDER BY created_at DESC").fetchall()]
    total_val = round(sum(i["stock_qty"] * i["unit_cost"] for i in ingredients), 2)
    low_stock = [i for i in ingredients if i["stock_qty"] <= i["reorder_level"]]
    return {
        "ingredients": ingredients,
        "suppliers": suppliers,
        "purchase_orders": pos,
        "ledger": ledger,
        "recipes": recipes,
        "transfers": transfers,
        "total_valuation": total_val,
        "low_stock_count": len(low_stock),
    }


@app.post("/api/inventory/move")
def record_stock_movement(req: StockMovementRequest, x_staff_role: Optional[str] = Header(default="Inventory")):
    role = _require_role(x_staff_role, {"Owner", "Manager", "Inventory"})
    with get_conn() as conn:
        ing = conn.execute("SELECT * FROM ingredients WHERE id = ?", (req.ingredient_id,)).fetchone()
        if not ing:
            raise HTTPException(status_code=404, detail="Ingredient not found")
        conn.execute("UPDATE ingredients SET stock_qty = MAX(0, ROUND(stock_qty + ?, 3)) WHERE id = ?", (req.delta_qty, req.ingredient_id))
        conn.execute(
            "INSERT INTO stock_ledger (outlet_id, ingredient_id, delta_qty, movement_type, reference, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (ing["outlet_id"], req.ingredient_id, req.delta_qty, req.movement_type, "manual", req.note, iso_now()),
        )
        if req.movement_type == "transfer" and req.to_outlet:
            tid = f"TRF-{uuid.uuid4().hex[:6].upper()}"
            conn.execute(
                "INSERT INTO stock_transfers (id, from_outlet, to_outlet, ingredient_id, qty, status, created_at) VALUES (?, ?, ?, ?, ?, 'dispatched', ?)",
                (tid, ing["outlet_id"], req.to_outlet, req.ingredient_id, abs(req.delta_qty), iso_now()),
            )
        _audit(conn, role, role, f"stock_{req.movement_type}", req.ingredient_id, f"delta={req.delta_qty} ({req.note})")
    return get_inventory()


@app.post("/api/inventory/purchase-orders")
def create_po(req: PurchaseOrderRequest, x_staff_role: Optional[str] = Header(default="Manager")):
    role = _require_role(x_staff_role, {"Owner", "Manager", "Inventory"})
    poid = f"PO-{uuid.uuid4().hex[:6].upper()}"
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO purchase_orders (id, outlet_id, supplier_id, ingredient_id, qty, total_cost, status, created_at) VALUES (?, 'karaikudi', ?, ?, ?, ?, 'approved', ?)",
            (poid, req.supplier_id, req.ingredient_id, req.qty, req.total_cost, iso_now()),
        )
        _audit(conn, role, role, "po_create", poid, f"qty={req.qty}, cost=₹{req.total_cost}")
    return get_inventory()


@app.post("/api/inventory/purchase-orders/{po_id}/receive")
def receive_po(po_id: str, x_staff_role: Optional[str] = Header(default="Inventory")):
    role = _require_role(x_staff_role, {"Owner", "Manager", "Inventory"})
    with get_conn() as conn:
        po = conn.execute("SELECT * FROM purchase_orders WHERE id = ?", (po_id,)).fetchone()
        if not po or po["status"] == "received":
            raise HTTPException(status_code=400, detail="PO already received or missing")
        conn.execute("UPDATE purchase_orders SET status = 'received' WHERE id = ?", (po_id,))
        conn.execute("UPDATE ingredients SET stock_qty = ROUND(stock_qty + ?, 3) WHERE id = ?", (po["qty"], po["ingredient_id"]))
        conn.execute(
            "INSERT INTO stock_ledger (outlet_id, ingredient_id, delta_qty, movement_type, reference, note, created_at) VALUES (?, ?, ?, 'goods_received', ?, 'PO Goods Receipt', ?)",
            (po["outlet_id"], po["ingredient_id"], po["qty"], po_id, iso_now()),
        )
        _audit(conn, role, role, "po_receive", po_id, f"+{po['qty']}")
    return get_inventory()


@app.get("/api/workforce")
def get_workforce():
    with get_conn() as conn:
        emps = [dict(r) for r in conn.execute("SELECT * FROM employees").fetchall()]
        outlets = [dict(r) for r in conn.execute("SELECT * FROM outlets").fetchall()]
        audits = [dict(r) for r in conn.execute("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 25").fetchall()]
    return {"employees": emps, "outlets": outlets, "audit_logs": audits}


@app.post("/api/workforce/{emp_id}/checkin")
def toggle_attendance(emp_id: str, x_staff_role: Optional[str] = Header(default="Manager")):
    role = _require_role(x_staff_role, {"Owner", "Manager", "Chef", "Waiter", "Cashier", "Inventory"})
    with get_conn() as conn:
        emp = conn.execute("SELECT * FROM employees WHERE id = ?", (emp_id,)).fetchone()
        if not emp:
            raise HTTPException(status_code=404, detail="Employee not found")
        nxt = 0 if emp["checked_in"] else 1
        conn.execute("UPDATE employees SET checked_in = ?, last_checkin = ? WHERE id = ?", (nxt, iso_now(), emp_id))
        _audit(conn, role, role, "attendance_toggle", emp_id, f"checked_in={nxt}")
    return get_workforce()


@app.get("/api/analytics/summary")
def analytics_summary(outlet_id: str = "karaikudi"):
    with get_conn() as conn:
        orders_rows = conn.execute("SELECT * FROM orders").fetchall()
        items_rows = conn.execute("SELECT * FROM order_items").fetchall()
        menu_map = {m["id"]: m for m in _get_menu_items(conn, include_unavailable=True)}
        ings = [dict(r) for r in conn.execute("SELECT * FROM ingredients").fetchall()]
        wastage_rows = conn.execute("SELECT * FROM stock_ledger WHERE movement_type = 'wastage'").fetchall()

        gross = 0
        net = 0
        mode_breakdown = {"dine-in": 0, "takeaway": 0, "delivery": 0}
        pay_breakdown: Dict[str, int] = {}
        feedback_scores: List[int] = []

        for r in orders_rows:
            if r["kitchen_status"] in ("rejected", "cancelled"):
                continue
            q = json.loads(r["quote_json"])
            gross += q["finalPayable"]
            net += max(0, q["itemsSubtotal"] + q["customizationCharges"] - q["discount"])
            mode_breakdown[r["order_mode"]] = mode_breakdown.get(r["order_mode"], 0) + q["finalPayable"]
            pay_breakdown[r["payment_method"]] = pay_breakdown.get(r["payment_method"], 0) + q["finalPayable"]
            if r["feedback_json"]:
                fb = json.loads(r["feedback_json"])
                feedback_scores.append(fb["rating"])

        dish_counts: Dict[str, Dict[str, Any]] = {}
        veg_sales = 0
        nonveg_sales = 0
        forgotten_sales = 0
        for ir in items_rows:
            dish = menu_map.get(ir["item_id"], {})
            d_entry = dish_counts.setdefault(ir["item_id"], {"name": ir["name"], "qty": 0, "revenue": 0})
            d_entry["qty"] += ir["quantity"]
            d_entry["revenue"] += ir["line_total"]
            if dish.get("isVeg"):
                veg_sales += ir["line_total"]
            else:
                nonveg_sales += ir["line_total"]
            if "Forgotten Flavours" in dish.get("categories", []):
                forgotten_sales += ir["line_total"]

        top_dishes = sorted(dish_counts.values(), key=lambda x: x["revenue"], reverse=True)[:5]
        inv_val = round(sum(i["stock_qty"] * i["unit_cost"] for i in ings), 2)
        low_stock = [i["name"] for i in ings if i["stock_qty"] <= i["reorder_level"]]
        avg_rating = round(sum(feedback_scores) / len(feedback_scores), 2) if feedback_scores else None
        total_orders = len([r for r in orders_rows if r["kitchen_status"] not in ("rejected", "cancelled")])

        return {
            "reporting_period": "Current Persisted Session",
            "data_source": "SQLite Operational Database (restroverse.db)",
            "timestamp": iso_now(),
            "total_orders": total_orders,
            "gross_sales": gross,
            "net_sales": net,
            "avg_order_value": round(gross / total_orders, 2) if total_orders > 0 else 0,
            "mode_breakdown": mode_breakdown,
            "payment_breakdown": pay_breakdown,
            "top_dishes": top_dishes,
            "veg_vs_nonveg": {"veg": veg_sales, "nonveg": nonveg_sales},
            "forgotten_flavours_revenue": forgotten_sales,
            "inventory_valuation": inv_val,
            "low_stock_items": low_stock,
            "wastage_events": len(wastage_rows),
            "average_rating": avg_rating,
        }


@app.post("/api/ai/ask")
def chef_bruno_ai_assistant(req: AIQuestionRequest, x_staff_role: Optional[str] = Header(default="Owner")):
    _require_role(x_staff_role, {"Owner", "Manager"})
    stats = analytics_summary(req.outlet_id)
    q = req.question.lower()

    if any(w in q for w in ("change price", "refund", "payroll", "delete", "approve purchase", "purchase order", "permission", "marketing", "send promo")):
        return {
            "answer": "For financial governance and audit safety, Chef Bruno AI cannot autonomously modify prices, issue refunds, approve purchase orders, alter payroll, delete records, change staff permissions, or send marketing communications. Please approve those actions directly in the authorized portal.",
            "reporting_period": stats["reporting_period"],
            "data_source": stats["data_source"],
            "timestamp": stats["timestamp"],
            "requires_human_approval": True,
        }

    if "stock" in q or "low" in q or "ingredient" in q:
        low = stats["low_stock_items"]
        ans = (
            f"Inventory Valuation is ₹{stats['inventory_valuation']}. "
            + (f"Low-stock items requiring reorder attention: {', '.join(low)}." if low else "All tracked ingredients are currently above reorder thresholds.")
        )
    elif "forgotten" in q or "veg" in q:
        ans = (
            f"Vegetarian sales stand at ₹{stats['veg_vs_nonveg']['veg']} vs Non-Vegetarian ₹{stats['veg_vs_nonveg']['nonveg']}. "
            f"Marandhu Pona Suvaigal (Forgotten Flavours) has generated ₹{stats['forgotten_flavours_revenue']} in persisted orders."
        )
    elif "dish" in q or "best" in q or "popular" in q:
        top = ", ".join(f"{d['name']} ({d['qty']} sold, ₹{d['revenue']})" for d in stats["top_dishes"]) or "No dish sales recorded yet."
        ans = f"Top-performing dishes from persisted orders: {top}."
    else:
        ans = (
            f"Persisted Summary: {stats['total_orders']} active/completed orders totalling ₹{stats['gross_sales']} gross sales "
            f"(Avg Order Value ₹{stats['avg_order_value']}). Dine-in: ₹{stats['mode_breakdown'].get('dine-in', 0)}, "
            f"Takeaway: ₹{stats['mode_breakdown'].get('takeaway', 0)}, Delivery: ₹{stats['mode_breakdown'].get('delivery', 0)}."
        )

    return {
        "answer": ans,
        "reporting_period": stats["reporting_period"],
        "data_source": stats["data_source"],
        "calculation": "Live SQLite aggregation over non-cancelled persisted orders & stock_ledger",
        "timestamp": stats["timestamp"],
    }


# ---------------------------------------------------------------------------
# WebSockets
# ---------------------------------------------------------------------------
@app.websocket("/ws/tables")
async def ws_tables(ws: WebSocket):
    await ws.accept()
    _ws_table_clients.add(ws)
    with get_conn() as conn:
        tables = _get_tables_list(conn)
    await ws.send_json({"type": "tables_update", "tables": tables})
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        _ws_table_clients.discard(ws)


@app.websocket("/ws/orders/{order_ref}")
async def ws_order(ws: WebSocket, order_ref: str):
    await ws.accept()
    _ws_order_clients.setdefault(order_ref, set()).add(ws)
    try:
        with get_conn() as conn:
            await ws.send_json({"type": "order_update", "order": _serialize_order(conn, order_ref)})
    except HTTPException:
        pass
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        _ws_order_clients.get(order_ref, set()).discard(ws)


@app.websocket("/ws/operations")
async def ws_ops(ws: WebSocket):
    await ws.accept()
    _ws_ops_clients.add(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        _ws_ops_clients.discard(ws)
