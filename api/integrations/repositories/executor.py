"""The only database interface the repositories use. One statement per call."""

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any, Protocol

SqlValue = str | int | float | None


@dataclass(frozen=True)
class QueryResult:
    rows: list[dict[str, Any]]
    rows_affected: int


class SqlExecutor(Protocol):
    async def execute(self, sql: str, params: Sequence[SqlValue] = ()) -> QueryResult:
        """Raise ``StorageError`` on failure."""
        ...
