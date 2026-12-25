# API Documentation — RESTROVERSE (FastAPI + WebSockets)

Base URL (local): `http://127.0.0.1:8000`
Interactive OpenAPI / Swagger UI (live when backend runs): `http://127.0.0.1:8000/docs`

## Guest & Configuration Endpoints (No Auth Required — Guest-First Design)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health status, active persistence store (`sqlite_persisted`), dev flag |
| `GET` | `/api/config` | Restaurant config, 14 categories, delivery zones, active coupons, payment methods, outlets |
| `GET` | `/api/menu` | Expanded Chettinad + Tamil heritage menu (`?include_unavailable=true`) |
| `GET` | `/api/tables` | Live table inventory & expiry-cleaned holds |
| `POST` | `/api/tables/{table_id}/hold` | Atomically hold a table (10-min TTL, prevents double booking) |
| `POST` | `/api/tables/{table_id}/release` | Release active session hold |
| `POST` | `/api/cart/quote` | Server-authoritative cart pricing (subtotal, customizations, coupon, 5% GST, delivery) |
| `POST` | `/api/orders` | Idempotent order creation across `dine-in`, `takeaway`, and `delivery` |
| `POST` | `/api/payments/process` | Development/Sandbox payment processing with idempotency & audit log |
| `GET` | `/api/orders/{order_ref}` | Live order details, items, and status timeline |
| `POST` | `/api/orders/{order_ref}/advance` | Advance tracked guest order progression |
| `POST` | `/api/orders/{order_ref}/feedback` | Submit customer rating & comments |

## Operations & ERP Endpoints (`X-Staff-Role` RBAC Enforcement)
| Method | Endpoint | Roles | Purpose |
|---|---|---|---|
| `POST` | `/api/staff/login` | Any | Staff portal sign-in verification (demo credentials) |
| `GET` | `/api/ops/orders` | Staff | Active & completed orders filtered by outlet |
| `POST` | `/api/kds/orders/{order_ref}/transition` | Chef, Manager, Owner | KDS state changes (`accepted`, `preparing`, `ready`, `served`, `completed`, etc.) + BOM stock deduction |
| `POST` | `/api/kds/items/{item_row_id}/status` | Chef, Manager, Owner | Item-level KDS kitchen status updates |
| `POST` | `/api/ops/tables/{table_id}/action` | Waiter, Manager, Owner | Seat, assign waiter, transfer, merge, split, close, clean |
| `POST` | `/api/billing/orders/{order_ref}/pay` | Cashier, Manager, Owner | Record split or partial payment |
| `POST` | `/api/billing/orders/{order_ref}/refund` | Cashier, Manager, Owner | Audited refund processing |
| `GET` / `POST` | `/api/billing/shifts` | Cashier, Manager, Owner | Open/close cashier reconciliation shifts |
| `POST` | `/api/admin/menu` | Manager, Owner | Create/update/toggle availability & pricing with audit |
| `GET` / `POST` | `/api/inventory`, `/api/inventory/move` | Inventory, Manager, Owner | Raw ingredients ledger, wastage, outlet stock transfers |
| `POST` | `/api/inventory/purchase-orders`, `.../receive` | Inventory, Manager, Owner | Purchase order creation & GRN stock receipt |
| `GET` / `POST` | `/api/workforce`, `.../{emp_id}/checkin` | Manager, Owner | Staff roster, shifts, outlets, attendance clock-in/out |
| `GET` | `/api/analytics/summary` | Manager, Owner | Persisted SQLite revenue, AOV, veg/non-veg, top dishes, low stock |
| `POST` | `/api/ai/ask` | Owner, Manager | Chef Bruno BI assistant with human-approval governance guardrails |

## Real-Time WebSocket Channels
- `WS /ws/tables` — Broadcasts floor-plan holds and occupancy updates
- `WS /ws/orders/{order_ref}` — Pushes stage transitions to live order tracking
- `WS /ws/operations` — Syncs KDS, POS, Billing, and Table views in real time
