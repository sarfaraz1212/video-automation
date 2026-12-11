"""Shared helpers for the repositories."""

from typing import TypeVar

from pydantic import BaseModel

from integrations.repositories.executor import SqlExecutor, SqlValue

ModelT = TypeVar("ModelT", bound=BaseModel)


class Repository:
    def __init__(self, db: SqlExecutor) -> None:
        self._db = db

    async def _one(self, model: type[ModelT], sql: str, *params: SqlValue) -> ModelT | None:
        result = await self._db.execute(sql, params)
        return model.model_validate(result.rows[0]) if result.rows else None

    async def _many(self, model: type[ModelT], sql: str, *params: SqlValue) -> list[ModelT]:
        result = await self._db.execute(sql, params)
        return [model.model_validate(row) for row in result.rows]

    async def _write(self, sql: str, *params: SqlValue) -> int:
        return (await self._db.execute(sql, params)).rows_affected
