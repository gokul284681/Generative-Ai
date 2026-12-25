# Database Setup Guide — RESTROVERSE

RESTROVERSE uses a unified relational schema (`backend/schema.sql`) designed to support both zero-config local development via SQLite and multi-worker production deployments on PostgreSQL.

## 1. Local Development (SQLite — Zero Configuration)
By default, `backend/db.py` initializes and seeds `backend/restroverse.db` automatically on application startup using `backend/schema.sql` and `backend/data.py`.

To verify or inspect the local database:
```bash
cd backend
python -c "import main; print(main.get_menu(True)['total_items'])"
```

## 2. Production PostgreSQL Migration Path
For multi-instance production environments:
1. Provision a PostgreSQL 15+ database (`restroverse`).
2. Review `backend/schema.sql` and adapt SQLite `INTEGER PRIMARY KEY AUTOINCREMENT` / `TEXT` timestamp columns to PostgreSQL `SERIAL` / `TIMESTAMPTZ` equivalents as needed.
3. Configure `DATABASE_URL` in `.env` (refer to `.env.example`).
4. Apply row-level locks (`SELECT ... FOR UPDATE`) on table holds (`tables` / `table_holds`) and stock consumption (`inventory_items` / `stock_movements`) inside transactions.

## 3. Core Tables Overview
- **Catalogue & Configuration**: `menu_categories`, `menu_items`, `recipes`, `recipe_ingredients`, `coupons`, `restaurant_config`, `outlets`
- **Guest Flow & Orders**: `tables`, `table_holds`, `orders`, `order_items`, `order_status_history`, `payments`, `payment_audit`
- **Operations & ERP**: `kitchen_stations`, `staff_users`, `shifts`, `inventory_items`, `stock_movements`, `suppliers`, `purchase_orders`, `billing_invoices`, `cashier_shifts`

## 4. Development / Seed Data Notice
Initial records in `backend/data.py` (menu items, staff PINs/accounts, sample suppliers, and inventory quantities) are development seed data clearly labeled in the UI.
