"""stdlib sqlite3 in a worker thread, with a short-lived connection per statement."""

import asyncio
import sqlite3
from collections.abc import Sequence
from contextlib import closing
from pathlib import Path

from integrations.errors import StorageError
from integrations.repositories.executor import QueryResult, SqlValue

BUSY_TIMEOUT_SECONDS = 10.0


def connect(path: str | Path) -> sqlite3.Connection:
    connection = sqlite3.connect(path, timeout=BUSY_TIMEOUT_SECONDS, isolation_level=None)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


class SqliteExecutor:
    def __init__(self, path: str | Path) -> None:
        self._path = path

    async def execute(self, sql: str, params: Sequence[SqlValue] = ()) -> QueryResult:
        return await asyncio.to_thread(self._run, sql, tuple(params))

    def _run(self, sql: str, params: tuple[SqlValue, ...]) -> QueryResult:
        try:
            with closing(connect(self._path)) as connection:
                cursor = connection.execute(sql, params)
                rows = [dict(row) for row in cursor.fetchall()]
                return QueryResult(rows, max(cursor.rowcount, 0))
        except (sqlite3.Error, UnicodeError, OverflowError):
            raise StorageError() from None
