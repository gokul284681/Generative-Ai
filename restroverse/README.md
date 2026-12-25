# RESTROVERSE — Authentic Chettinad Heritage Restaurant Ecosystem (Phases 1–18)

An end-to-end 3D Chettinad heritage restaurant web platform combining **Next.js**, **React Three Fiber**, **Three.js**, **FastAPI**, **WebSockets**, and **SQLite**—featuring original 3D mascot **Chef Bruno**, **The Grand Restroverse** Chettinad mansion, complete guest-first ordering (Phases 1–10), and a role-based staff/owner operational platform (Phases 11–18).

## Key Highlights
- **Phases 1–2 (Cinematic 3D Chettinad Mansion & Mutram)**: Nattukottai Chettiar architecture inspired by Kanadukathan, Karaikudi, and Athangudi—carved teakwood doors, raised *thinnai*, open-to-sky *mutram* courtyard with Athangudi handmade tile patterns, Chettinad-attired staff, and rigged/animated **Chef Bruno**.
- **Phases 3–4 (Real-Time Dine-In Tables, Takeaway & Delivery)**: Interactive 3D & floor-plan dining room with atomic 10-minute table holds (`GREEN`/`RED`/`ORANGE`/`BLUE`/`PURPLE`), heritage takeaway pickup slots, and configured delivery zone validation.
- **Phases 5–7 (14-Category Chettinad + Tamil Heritage Menu, Customization & Cart)**: Authentic dishes alongside *Marandhu Pona Suvaigal – Forgotten Flavours*, *Virundhu*, English/தமிழ் search, Chef Bruno dish pairing advice, custom spice/portion modifiers, and persisted Cart Drawer with coupon validation.
- **Phases 8–10 (Guest Checkout, Sandbox Payment & Live Tracking)**: Frictionless guest-first checkout (zero login/password/OTP), Development/Sandbox payment flow with idempotency & audit logs, and live WebSocket order progress tracker.
- **Phases 11–18 (Unified Operations Portal at `/operations`)**: RBAC dashboard covering Kitchen Display System (KDS) with automatic BOM stock deduction, Staff POS, Live Table Management, GST Billing & Cashier Shifts, Menu & Pricing Admin, Inventory/Suppliers/POs, Workforce & Multi-Outlet Management, and Business Intelligence + Chef Bruno Ops Assistant.

## Setup & Running Locally
```bash
# 1. Start the FastAPI + WebSocket backend (SQLite auto-seeds backend/restroverse.db)
cd backend
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000

# 2. In a separate terminal, install frontend dependencies & build Next.js
cd ..
npm install
npm run build
npm start
```
- Customer Experience: `http://localhost:3000`
- Staff & Owner Operations (`/operations`): `http://localhost:3000/operations`
- Backend API Health: `http://127.0.0.1:8000/api/health`

## Documentation & Environment
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Database Setup & Migration Path](docs/DATABASE_SETUP.md)
- [3D Asset Pipeline (`blender/*.py` blueprints & `scripts/generate_assets.py`)](docs/ASSET_PIPELINE.md)
- [Architectural Reference Board](docs/ARCHITECTURAL_REFERENCE_BOARD.md)
- Environment template: [.env.example](.env.example)

> **Asset & Sandbox Disclosure**: Blender CLI is not installed in this environment, so `blender/*.py` serve as Blender 4.x `bpy` source blueprints while `scripts/generate_assets.py` compiles the runtime `.glb` models deterministically. Payments operate in Development/Sandbox mode until live gateway credentials are configured.
