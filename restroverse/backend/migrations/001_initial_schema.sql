-- RESTROVERSE Complete Chettinad Heritage Ecosystem Database Schema (PostgreSQL / SQLite compatible)
-- Phases 1 to 18

CREATE TABLE IF NOT EXISTS outlets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT NOT NULL,
    gst_rate REAL NOT NULL DEFAULT 0.05,
    is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS kitchen_stations (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    tamil_name TEXT NOT NULL,
    name TEXT NOT NULL,
    station_id TEXT NOT NULL,
    regional_origin TEXT NOT NULL,
    heritage_classification TEXT NOT NULL,
    price INTEGER NOT NULL,
    is_veg INTEGER NOT NULL,
    spice_level TEXT NOT NULL,
    prep_time INTEGER NOT NULL,
    available INTEGER NOT NULL DEFAULT 1,
    seasonal_only INTEGER NOT NULL DEFAULT 0,
    payload_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS restaurant_tables (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    number TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    category TEXT NOT NULL,
    location TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available',
    held_by TEXT,
    hold_expires_at REAL,
    active_order_ref TEXT,
    assigned_waiter TEXT,
    seated_at TEXT,
    merged_with TEXT
);

CREATE TABLE IF NOT EXISTS orders (
    order_ref TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    order_mode TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    table_id TEXT,
    table_number TEXT,
    guest_count INTEGER,
    pickup_slot TEXT,
    delivery_address_json TEXT,
    quote_json TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    transaction_ref TEXT,
    current_stage_index INTEGER NOT NULL DEFAULT 0,
    kitchen_status TEXT NOT NULL DEFAULT 'new',
    rejection_reason TEXT,
    pause_reason TEXT,
    priority TEXT NOT NULL DEFAULT 'normal',
    created_at TEXT NOT NULL,
    feedback_json TEXT
);

CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_ref TEXT NOT NULL,
    item_id TEXT NOT NULL,
    name TEXT NOT NULL,
    tamil_name TEXT NOT NULL,
    station_id TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price INTEGER NOT NULL,
    line_total INTEGER NOT NULL,
    customizations_json TEXT NOT NULL,
    special_instructions TEXT,
    item_status TEXT NOT NULL DEFAULT 'new'
);

CREATE TABLE IF NOT EXISTS order_status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_ref TEXT NOT NULL,
    stage_key TEXT NOT NULL,
    label TEXT NOT NULL,
    actor TEXT NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_ref TEXT NOT NULL,
    amount INTEGER NOT NULL,
    method TEXT NOT NULL,
    status TEXT NOT NULL,
    transaction_ref TEXT NOT NULL,
    is_refund INTEGER NOT NULL DEFAULT 0,
    reason TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cashier_shifts (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    cashier_name TEXT NOT NULL,
    opening_cash INTEGER NOT NULL,
    cash_sales INTEGER NOT NULL DEFAULT 0,
    cash_additions INTEGER NOT NULL DEFAULT 0,
    cash_withdrawals INTEGER NOT NULL DEFAULT 0,
    actual_cash INTEGER,
    variance INTEGER,
    status TEXT NOT NULL DEFAULT 'open',
    opened_at TEXT NOT NULL,
    closed_at TEXT
);

CREATE TABLE IF NOT EXISTS ingredients (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    unit TEXT NOT NULL,
    stock_qty REAL NOT NULL,
    reorder_level REAL NOT NULL,
    unit_cost REAL NOT NULL,
    expiry_date TEXT,
    supplier_id TEXT
);

CREATE TABLE IF NOT EXISTS recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    menu_item_id TEXT NOT NULL,
    ingredient_id TEXT NOT NULL,
    qty_per_serving REAL NOT NULL,
    wastage_pct REAL NOT NULL DEFAULT 0.05
);

CREATE TABLE IF NOT EXISTS stock_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    outlet_id TEXT NOT NULL,
    ingredient_id TEXT NOT NULL,
    delta_qty REAL NOT NULL,
    movement_type TEXT NOT NULL,
    reference TEXT,
    note TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS suppliers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    contact TEXT NOT NULL,
    lead_time_days INTEGER NOT NULL,
    payment_terms TEXT NOT NULL,
    outstanding_balance INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS purchase_orders (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    supplier_id TEXT NOT NULL,
    ingredient_id TEXT NOT NULL,
    qty REAL NOT NULL,
    total_cost INTEGER NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY,
    outlet_id TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT NOT NULL,
    contact TEXT NOT NULL,
    pin_code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    checked_in INTEGER NOT NULL DEFAULT 0,
    last_checkin TEXT,
    shift_label TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stock_transfers (
    id TEXT PRIMARY KEY,
    from_outlet TEXT NOT NULL,
    to_outlet TEXT NOT NULL,
    ingredient_id TEXT NOT NULL,
    qty REAL NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor TEXT NOT NULL,
    role TEXT NOT NULL,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TEXT NOT NULL
);
