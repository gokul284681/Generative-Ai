"""
SQLite-backed persistence layer (PostgreSQL-compatible SQL via DATABASE_URL / schema.sql)
for RESTROVERSE Phases 1-18. Seeds initial Chettinad heritage configuration,
menu items, kitchen stations, tables, ingredients, recipes, suppliers, outlets, and staff.
"""

from __future__ import annotations
import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from data import INITIAL_TABLES, MENU_ITEMS

DB_PATH = os.path.join(os.path.dirname(__file__), "restroverse.db")
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")


def iso_now() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def _station_for_dish(dish: dict) -> str:
    cats = set(dish.get("categories", []))
    if "Traditional Beverages" in cats:
        return "st_beverage"
    if "Heritage Sweets" in cats or "Traditional Snacks" in cats:
        return "st_dessert"
    if "Traditional Breakfast" in cats:
        return "st_tiffin"
    if "Rice and Biryani" in cats or "Chettinad Virundhu" in cats:
        return "st_biryani"
    if "Mutton Specialities" in cats or "Chicken Specialities" in cats:
        return "st_curry"
    return "st_main"


def init_and_seed_db() -> None:
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        schema_sql = f.read()

    with get_conn() as conn:
        conn.executescript(schema_sql)

        # Seed Outlets (Phase 17)
        if conn.execute("SELECT COUNT(*) FROM outlets").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO outlets (id, name, city, address, gst_rate, is_active) VALUES (?, ?, ?, ?, ?, ?)",
                [
                    ("karaikudi", "Karaikudi Flagship Mansion", "Karaikudi", "742 Athangudi Heritage Promenade", 0.05, 1),
                    ("kanadukathan", "Kanadukathan Courtyard House", "Kanadukathan", "18 Palace Street, Kanadukathan", 0.05, 1),
                    ("chennai", "Chennai Heritage Dining", "Chennai", "44 Boat Club Avenue, Mylapore", 0.05, 1),
                ],
            )

        # Seed Kitchen Stations (Phase 11)
        if conn.execute("SELECT COUNT(*) FROM kitchen_stations").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO kitchen_stations (id, outlet_id, name, code, is_active) VALUES (?, ?, ?, ?, ?)",
                [
                    ("st_main", "karaikudi", "Main Heritage Kitchen", "MAIN", 1),
                    ("st_curry", "karaikudi", "Chettinad Curry & Chukka Station", "CURRY", 1),
                    ("st_biryani", "karaikudi", "Rice, Biryani & Virundhu Station", "RICE", 1),
                    ("st_tiffin", "karaikudi", "Breakfast & Tiffin Stone Griddle", "TIFFIN", 1),
                    ("st_beverage", "karaikudi", "Brass Filter Kaapi & Beverages", "BEV", 1),
                    ("st_dessert", "karaikudi", "Heritage Sweets & Snacks", "SWEET", 1),
                ],
            )

        # Seed Menu Items (Phase 5 & 15)
        if conn.execute("SELECT COUNT(*) FROM menu_items").fetchone()[0] == 0:
            for item in MENU_ITEMS:
                conn.execute(
                    """INSERT INTO menu_items
                       (id, tamil_name, name, station_id, regional_origin, heritage_classification,
                        price, is_veg, spice_level, prep_time, available, seasonal_only, payload_json)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        item["id"],
                        item["tamilName"],
                        item["name"],
                        _station_for_dish(item),
                        item["regionalOrigin"],
                        item["heritageClassification"],
                        item["price"],
                        1 if item["isVeg"] else 0,
                        item["spiceLevel"],
                        item["prepTime"],
                        1 if item.get("available", True) else 0,
                        1 if item.get("seasonalOnly", False) else 0,
                        json.dumps(item, ensure_ascii=False),
                    ),
                )
        else:
            # Synchronize unique original dish photo & animated video URLs into existing persisted rows
            existing_rows = conn.execute("SELECT id, payload_json FROM menu_items").fetchall()
            seeded_by_id = {m["id"]: m for m in MENU_ITEMS}
            for r in existing_rows:
                ref = seeded_by_id.get(r["id"])
                if not ref:
                    continue
                payload = json.loads(r["payload_json"])
                if payload.get("image") != ref["image"] or payload.get("video") != ref.get("video"):
                    payload["image"] = ref["image"]
                    if ref.get("video"):
                        payload["video"] = ref["video"]
                    conn.execute(
                        "UPDATE menu_items SET payload_json = ? WHERE id = ?",
                        (json.dumps(payload, ensure_ascii=False), r["id"]),
                    )

        # Seed Dining Tables (Phase 3 & 13)
        if conn.execute("SELECT COUNT(*) FROM restaurant_tables").fetchone()[0] == 0:
            for tbl in INITIAL_TABLES:
                conn.execute(
                    """INSERT INTO restaurant_tables
                       (id, outlet_id, number, capacity, category, location, status, assigned_waiter)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        tbl["id"],
                        "karaikudi",
                        tbl["number"],
                        tbl["capacity"],
                        tbl["category"],
                        tbl["location"],
                        tbl["status"],
                        "Karthik" if tbl["location"] == "Courtyard" else "Meenakshi",
                    ),
                )

        # Seed Suppliers & Ingredients & Recipes (Phase 16)
        if conn.execute("SELECT COUNT(*) FROM suppliers").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO suppliers (id, name, category, contact, lead_time_days, payment_terms, outstanding_balance) VALUES (?, ?, ?, ?, ?, ?, ?)",
                [
                    ("sup_grains", "Karaikudi Traditional Paddy Millers", "Grains & Rice", "+91 4565 224100", 2, "Net 15", 14200),
                    ("sup_spices", "Chettinad Whole Spice Guild", "Spices & Oils", "+91 4565 231920", 1, "Net 7", 8900),
                    ("sup_farm", "Sivaganga Country Farms & Dairy", "Proteins & Dairy", "+91 4565 248011", 1, "Weekly", 6400),
                ],
            )

        if conn.execute("SELECT COUNT(*) FROM ingredients").fetchone()[0] == 0:
            conn.executemany(
                """INSERT INTO ingredients
                   (id, outlet_id, name, category, unit, stock_qty, reorder_level, unit_cost, expiry_date, supplier_id)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                [
                    ("ing_seeraga", "karaikudi", "Seeraga Samba Rice", "Grains & Rice", "kg", 48.0, 15.0, 145.0, "2027-06-30", "sup_grains"),
                    ("ing_mappillai", "karaikudi", "Mappillai Samba Red Rice", "Grains & Rice", "kg", 22.0, 10.0, 165.0, "2027-05-15", "sup_grains"),
                    ("ing_pepper", "karaikudi", "Tellicherry Black Pepper", "Spices", "kg", 8.5, 4.0, 820.0, "2027-09-01", "sup_spices"),
                    ("ing_kalpasi", "karaikudi", "Kalpasi (Stone Flower)", "Spices", "kg", 2.4, 1.5, 1150.0, "2027-08-12", "sup_spices"),
                    ("ing_gingelly", "karaikudi", "Cold-Pressed Gingelly Oil", "Oils & Dairy", "L", 34.0, 12.0, 390.0, "2027-04-20", "sup_spices"),
                    ("ing_chicken", "karaikudi", "Farm & Country Chicken", "Non-Veg", "kg", 28.0, 10.0, 290.0, "2026-12-12", "sup_farm"),
                    ("ing_goat", "karaikudi", "Tender Goat Cuts", "Non-Veg", "kg", 16.0, 8.0, 780.0, "2026-12-12", "sup_farm"),
                    ("ing_fish", "karaikudi", "Fresh Coastal Seer Fish", "Non-Veg", "kg", 9.0, 6.0, 690.0, "2026-12-11", "sup_farm"),
                    ("ing_shallots", "karaikudi", "Sambar Shallots (Small Onion)", "Vegetables", "kg", 26.0, 10.0, 75.0, "2026-12-18", "sup_farm"),
                    ("ing_jaggery", "karaikudi", "Udangudi Palm Jaggery", "Other", "kg", 18.0, 6.0, 240.0, "2027-03-01", "sup_spices"),
                    ("ing_banana_leaf", "karaikudi", "Fresh Green Banana Leaves", "Packaging", "pcs", 85.0, 30.0, 8.0, "2026-12-12", "sup_farm"),
                ],
            )

        if conn.execute("SELECT COUNT(*) FROM recipes").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO recipes (menu_item_id, ingredient_id, qty_per_serving, wastage_pct) VALUES (?, ?, ?, ?)",
                [
                    ("chettinad-chicken", "ing_chicken", 0.35, 0.05),
                    ("chettinad-chicken", "ing_pepper", 0.03, 0.02),
                    ("chettinad-chicken", "ing_kalpasi", 0.01, 0.02),
                    ("chettinad-chicken", "ing_shallots", 0.12, 0.08),
                    ("chettinad-chicken", "ing_gingelly", 0.05, 0.02),
                    ("mutton-chukka", "ing_goat", 0.32, 0.05),
                    ("mutton-chukka", "ing_pepper", 0.03, 0.02),
                    ("mutton-chukka", "ing_shallots", 0.10, 0.08),
                    ("seeraga-samba-biryani", "ing_seeraga", 0.25, 0.04),
                    ("seeraga-samba-biryani", "ing_goat", 0.28, 0.05),
                    ("saiva-virundhu", "ing_banana_leaf", 1.0, 0.02),
                    ("saiva-virundhu", "ing_shallots", 0.08, 0.05),
                    ("mappillai-samba-meal", "ing_mappillai", 0.22, 0.03),
                    ("mappillai-samba-meal", "ing_banana_leaf", 1.0, 0.02),
                    ("chettinad-fish-curry", "ing_fish", 0.30, 0.05),
                    ("kavuni-arisi", "ing_jaggery", 0.08, 0.02),
                ],
            )

        # Seed Employees (Phase 17)
        if conn.execute("SELECT COUNT(*) FROM employees").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO employees (id, outlet_id, name, role, department, contact, pin_code, status, checked_in, shift_label) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [
                    ("emp_owner", "karaikudi", "Annamalai Chettiar", "Owner", "Management", "+91 98421 10001", "1111", "active", 1, "All Day"),
                    ("emp_mgr", "karaikudi", "Lakshmi Sundaram", "Manager", "Operations", "+91 98421 10002", "2222", "active", 1, "Morning 09:00–18:00"),
                    ("emp_chef", "karaikudi", "Chef Bruno", "Chef", "Culinary Kitchen", "+91 98421 10003", "3333", "active", 1, "Morning 09:00–18:00"),
                    ("emp_cash", "karaikudi", "Senthil Nathan", "Cashier", "Billing & Reception", "+91 98421 10004", "4444", "active", 1, "Morning 10:00–19:00"),
                    ("emp_wait1", "karaikudi", "Karthik Vel", "Waiter", "Mutram Courtyard", "+91 98421 10005", "5555", "active", 1, "Morning 10:30–19:30"),
                    ("emp_wait2", "karaikudi", "Meenakshi Devi", "Waiter", "Dining Hall", "+91 98421 10006", "6666", "active", 1, "Morning 10:30–19:30"),
                    ("emp_inv", "karaikudi", "Arumugam Pillai", "Inventory", "Stores & Procurement", "+91 98421 10007", "7777", "active", 0, "Afternoon 13:00–22:00"),
                ],
            )

        # Seed an open initial Cashier Shift (Phase 14)
        if conn.execute("SELECT COUNT(*) FROM cashier_shifts WHERE status = 'open'").fetchone()[0] == 0:
            conn.execute(
                "INSERT INTO cashier_shifts (id, outlet_id, cashier_name, opening_cash, status, opened_at) VALUES (?, ?, ?, ?, 'open', ?)",
                ("SHIFT-TODAY-01", "karaikudi", "Senthil Nathan", 5000, iso_now()),
            )
