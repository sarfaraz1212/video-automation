"""Copies every table of D1 into a local SQLite file, reading D1 only, so the API can run without D1 writes.

    python local_copy.py [file]        default: pipeline/tmp/admin-local.db
    then start the API with VP_ADMIN_SQLITE=<file>

D1's free tier allows 100,000 row writes a day and refuses writes after that, while reads keep working. Runs started while the API
uses the file exist only in the file: copy them back to D1 yourself when D1 is the database again.
"""
from __future__ import annotations

import sys
from pathlib import Path

DEFAULT = Path(__file__).resolve().parents[1] / "pipeline" / "tmp" / "admin-local.db"


def copy(src, dst) -> dict[str, int]:
    """Replace every table of `dst` (a SqliteDB with the schema) with the rows of the same table in `src`. Returns {table: rows}."""
    tables = [r["name"] for r in dst.query("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")]
    counts: dict[str, int] = {}
    for table in tables:
        have = {r["name"] for r in dst.query(f"PRAGMA table_info({table})")}
        try:
            rows = src.query(f"SELECT * FROM {table}")
        except Exception as e:   # a table D1 does not have yet
            print(f"  {table}: skipped ({str(e)[:80]})")
            continue
        dst.query(f"DELETE FROM {table}")
        for row in rows:
            cols = [c for c in row if c in have]
            dst.query(f"INSERT OR REPLACE INTO {table} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})", [row[c] for c in cols])
        counts[table] = len(rows)
    return counts


def main(argv: list[str]) -> int:
    from d1 import D1
    from sqlite_db import SqliteDB

    path = Path(argv[0]) if argv else DEFAULT
    path.parent.mkdir(parents=True, exist_ok=True)
    counts = copy(D1(), SqliteDB(str(path)))
    for table, n in counts.items():
        print(f"  {table}: {n} rows")
    print(f"copied to {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
