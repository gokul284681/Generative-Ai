# System Architecture — RESTROVERSE (Phases 1–18)

## High-Level Overview
RESTROVERSE unifies a 3D Chettinad Heritage spatial frontend (`Next.js 15 + React Three Fiber + Three.js`) with a stateful operational backend (`FastAPI + SQLite/SQLAlchemy schema + WebSockets`) into a single integrated restaurant ecosystem.

```
+-------------------------------------------------------------------+
|  Next.js App Router (Frontend: Phases 1-18)                       |
|  - Guest Journey (/): 3D Mansion -> Mutram -> Table/Order -> Pay  |
|  - Operations Portal (/operations): RBAC KDS, POS, Tables, ERP    |
|  - Shared State: GuestSessionContext + restaurantService/opsService|
+-------------------------------+-----------------------------------+
                                | REST (JSON) + WebSockets (/ws/*)
+-------------------------------v-----------------------------------+
|  FastAPI Operational Engine (backend/main.py)                     |
|  - /api/menu, /api/tables, /api/quotes, /api/orders, /api/payments|
|  - /api/ops/* (KDS, POS, Floor Plan, Billing, Menu, Inventory, HR)|
|  - WebSocket Channels: /ws/tables, /ws/orders/{ref}, /ws/operations|
+-------------------------------+-----------------------------------+
                                | Transactional Persistence
+-------------------------------v-----------------------------------+
|  SQLite Relational Store (backend/restroverse.db)                 |
|  - Atomic Table Holds (10-min TTL, double-booking guard)          |
|  - Recipe BOM Stock Deduction + Movement Ledger                   |
|  - Idempotent Order & Sandbox Payment Auditing                    |
+-------------------------------------------------------------------+
```

## Module Breakdown
1. **3D Spatial Pipeline (`src/components/three/`, `scripts/`, `blender/`)**:
   - `blender/*.py`: Blender 4.x `bpy` source blueprints for **The Grand Restroverse** mansion and **Chef Bruno**.
   - `scripts/generate_assets.py`: Deterministic glTF 2.0 compiler generating `public/models/grand-restroverse.glb` and `public/models/chef-bruno.glb` with embedded PBR materials, Athangudi tile textures, skeletal skinning, and animation tracks.
   - `RestroverseCanvas.tsx`: Renders the exterior facade, open-to-sky Mutram courtyard, interactive 3D tables (`InteractiveTables3D.tsx`), Chettinad-attired staff (`ChettinadStaff.tsx`), and reactive Chef Bruno (`ChefBrunoModel.tsx`).
2. **Customer Journey (Phases 1–10)**:
   - Frictionless guest entry (`HeroOverlay`), mansion exploration (`Phase2MansionExplorer`), real-time table holds (`Phase3TableSelection`), takeaway/delivery zone validation (`Phase4TakeawayDelivery`), 14-category heritage + *Marandhu Pona Suvaigal* menu with EN/தமிழ் search & Phase 6 customization (`Phase5MenuExperience`), persisted cart drawer (`CartDrawer`), guest checkout (`Phase8Checkout`), sandbox payment gateway (`Phase9Payment`), and WebSocket order tracker (`Phase10OrderTracking`).
3. **Operations Ecosystem (Phases 11–18 — `/operations`)**:
   - Role-based access portal (`Owner`, `Manager`, `Chef`, `Cashier`, `Waiter`, `Inventory`) housing KDS station routing (`Phase11KDS`), Staff POS (`Phase12POS`), Live Floor Plan (`Phase13TablesOps`), GST Billing & Shifts (`Phase14Billing`), Menu & Pricing Admin (`Phase15MenuAdmin`), Inventory & Recipe Deduction (`Phase16Inventory`), Workforce & Multi-Outlet (`Phase17Workforce`), and Business Intelligence + Chef Bruno Ops Assistant (`Phase18AnalyticsAI`).
