"""Apply ``migrations/*.sql`` to a SQLite file. D1 uses ``wrangler d1 migrations apply``.

Usage: ``python -m integrations.repositories.migrate publishing.db``
"""

import argparse
import re
import sqlite3
from collections.abc import Iterator
from contextlib import closing
from pathlib import Path

from integrations.repositories.sqlite_executor import connect
from integrations.timestamps import format_ts, utc_now

DEFAULT_DIR = Path(__file__).resolve().parents[1] / "migrations"
_NAME = re.compile(r"[0-9]{4}_[a-z0-9_]+\.sql")


def _statements(script: str) -> Iterator[str]:
    buffer = ""
    for line in script.splitlines(keepends=True):
        buffer += line
        if sqlite3.complete_statement(buffer):
            yield buffer
            buffer = ""
    if any(ln.strip() and not ln.strip().startswith("--") for ln in buffer.splitlines()):
        raise ValueError("migration ends with an unterminated statement")


def _apply_one(connection: sqlite3.Connection, path: Path) -> bool:
    """Apply one file and record it, all or nothing."""
    connection.execute("BEGIN IMMEDIATE")
    try:
        seen = connection.execute(
            "SELECT 1 FROM schema_migrations WHERE name = ?", (path.name,)
        ).fetchone()
        if seen is None:
            for statement in _statements(path.read_text(encoding="utf-8")):
                connection.execute(statement)
            connection.execute(
                "INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)",
                (path.name, format_ts(utc_now())),
            )
        connection.execute("COMMIT")
    except (sqlite3.Error, OSError, ValueError):
        connection.execute("ROLLBACK")
        raise
    return seen is None


def apply_migrations(database: str | Path, directory: Path = DEFAULT_DIR) -> list[str]:
    files = sorted(p for p in directory.glob("*.sql") if _NAME.fullmatch(p.name))
    if not files:
        raise ValueError(f"no migrations found in {directory}")
    with closing(connect(database)) as connection:
        connection.execute("PRAGMA journal_mode = WAL")
        connection.execute(
            "CREATE TABLE IF NOT EXISTS schema_migrations "
            "(name TEXT PRIMARY KEY NOT NULL, applied_at TEXT NOT NULL)"
        )
        return [path.name for path in files if _apply_one(connection, path)]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database")
    parser.add_argument("--dir", type=Path, default=DEFAULT_DIR)
    args = parser.parse_args()
    applied = apply_migrations(args.database, args.dir)
    print("applied: " + (", ".join(applied) or "nothing, already up to date"))


if __name__ == "__main__":
    main()
