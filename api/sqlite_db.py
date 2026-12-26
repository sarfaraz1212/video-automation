"""SQLite with the same query(sql, params) shape as D1: the admin database on this PC (admin_db), and in memory for tests."""
from __future__ import annotations

import os
import sqlite3
import threading
from pathlib import Path

SCHEMA = (Path(__file__).resolve().parent / "schema.sql").read_text(encoding="utf-8")
LOCAL = Path(__file__).resolve().parents[1] / "pipeline" / "tmp" / "admin-local.db"


def admin_db():
    """The admin database the API and the watchdog share: the local SQLite file (VP_ADMIN_SQLITE, default pipeline/tmp/admin-local.db).
    D1 only with VP_ADMIN_D1=1: the user chose the local db (D1's free tier ran out of writes and its login lasts an hour)."""
    if os.environ.get("VP_ADMIN_D1") == "1":
        from d1 import D1

        return D1()
    path = Path(os.environ.get("VP_ADMIN_SQLITE") or LOCAL)
    path.parent.mkdir(parents=True, exist_ok=True)      # a new PC has no pipeline/tmp yet
    return SqliteDB(str(path))


class SqliteDB:
    def __init__(self, path: str = ":memory:"):
        self._lock = threading.RLock()
        self.con = sqlite3.connect(path, check_same_thread=False)
        self.con.row_factory = sqlite3.Row
        self.con.executescript(SCHEMA)

    def query(self, sql: str, params: list | None = None) -> list[dict]:
        with self._lock:
            cur = self.con.execute(sql, params or [])
            rows = [dict(r) for r in cur.fetchall()] if cur.description else []
            self.con.commit()
            return rows
