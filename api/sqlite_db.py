"""In-memory SQLite with the same query(sql, params) shape as D1, for tests."""
from __future__ import annotations

import sqlite3
import threading
from pathlib import Path

SCHEMA = (Path(__file__).resolve().parent / "schema.sql").read_text(encoding="utf-8")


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
