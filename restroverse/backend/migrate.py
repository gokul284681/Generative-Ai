"""
RESTROVERSE — Database Migration Runner
Applies ordered SQL migration scripts in `backend/migrations/` idempotently
and records applied migration versions in `schema_migrations`.
"""
from __future__ import annotations
import os
import glob
import sqlite3
from datetime import datetime, timezone

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "restroverse.db")
MIGRATIONS_DIR = os.path.join(BASE_DIR, "migrations")


def run_migrations(db_path: str = DB_PATH) -> list[str]:
    conn = sqlite3.connect(db_path)
    applied: list[str] = []
    try:
        conn.execute(
            """CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                applied_at TEXT NOT NULL
            )"""
        )
        existing = {
            row[0] for row in conn.execute("SELECT version FROM schema_migrations").fetchall()
        }
        sql_files = sorted(glob.glob(os.path.join(MIGRATIONS_DIR, "*.sql")))
        for path in sql_files:
            version = os.path.basename(path)
            if version in existing:
                continue
            with open(path, "r", encoding="utf-8") as f:
                conn.executescript(f.read())
            conn.execute(
                "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
                (version, datetime.now(timezone.utc).isoformat()),
            )
            applied.append(version)
        conn.commit()
    finally:
        conn.close()
    return applied


if __name__ == "__main__":
    newly_applied = run_migrations()
    print("Applied migrations:", newly_applied or ["(all up to date)"])
