"""Cloudflare D1 over its REST query endpoint.

Writes are never retried here: after a network error the statement may already have applied.
"""

import json
from collections.abc import Sequence
from typing import Any

import httpx
from pydantic import SecretStr

from integrations.errors import StorageError
from integrations.http import send_capped
from integrations.repositories.executor import QueryResult, SqlValue

API_BASE = "https://api.cloudflare.com/client/v4"
MAX_RESULT_BYTES = 10 * 1024 * 1024


class D1HttpExecutor:
    def __init__(
        self, client: httpx.AsyncClient, account_id: str, database_id: str, api_token: SecretStr
    ) -> None:
        self._client = client
        self._url = f"{API_BASE}/accounts/{account_id}/d1/database/{database_id}/query"
        self._token = api_token

    async def execute(self, sql: str, params: Sequence[SqlValue] = ()) -> QueryResult:
        # VERIFY: D1 REST accepts JSON numbers and null in "params" (docs type it as strings).
        request = self._client.build_request(
            "POST",
            self._url,
            json={"sql": sql, "params": list(params)},
            headers={"Authorization": f"Bearer {self._token.get_secret_value()}"},
        )
        try:
            response = await send_capped(self._client, request, max_body_bytes=MAX_RESULT_BYTES)
        except httpx.HTTPError:
            raise StorageError() from None
        if response.status_code != 200:
            raise StorageError()
        return _parse(response.body)


def _parse(body: bytes) -> QueryResult:
    # VERIFY: response shape {success, result: [{success, results, meta: {changes}}]}.
    # VERIFY: meta.changes is exact for single-row conditional writes (documented as "rough").
    try:
        payload: Any = json.loads(body)
        if payload["success"] is not True:
            raise StorageError()
        (statement,) = payload["result"]
        if statement["success"] is not True:
            raise StorageError()
        rows = [dict(row) for row in statement["results"]]
        # A missing count must be an error: reading it as 0 would look like a lost race.
        changes = int(statement["meta"]["changes"])
    except (ValueError, KeyError, TypeError):
        raise StorageError("Unexpected response from the database.") from None
    return QueryResult(rows, changes)
