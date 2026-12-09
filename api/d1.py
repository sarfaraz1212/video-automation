"""Cloudflare D1 over the HTTP API, using Wrangler login when no API token is set."""
from __future__ import annotations

import json
import os
import tomllib
import urllib.error
import urllib.request
from pathlib import Path

ACCOUNT_ID = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "3c8c827c34f515167e89d06d26c67468")
DATABASE_ID = os.environ.get("D1_DATABASE_ID", "6d2a745b-66e0-4d32-a473-3798e1e443e5")
WRANGLER_TOML = Path.home() / ".config/.wrangler/config/default.toml"


class D1Error(RuntimeError):
    pass


def _token() -> str:
    env = os.environ.get("CLOUDFLARE_API_TOKEN") or os.environ.get("CLOUDFLARE_D1_TOKEN")
    if env:
        return env
    if not WRANGLER_TOML.is_file():
        raise D1Error("no CLOUDFLARE_API_TOKEN and no wrangler login at " + str(WRANGLER_TOML))
    cfg = tomllib.loads(WRANGLER_TOML.read_text(encoding="utf-8"))
    token = cfg.get("oauth_token")
    if not token:
        raise D1Error("wrangler config has no oauth_token")
    return token


class D1:
    def __init__(self, account_id: str = ACCOUNT_ID, database_id: str = DATABASE_ID, token: str | None = None):
        self.account_id = account_id
        self.database_id = database_id
        self._token = token

    def query(self, sql: str, params: list | None = None) -> list[dict]:
        token = self._token if self._token is not None else _token()
        url = f"https://api.cloudflare.com/client/v4/accounts/{self.account_id}/d1/database/{self.database_id}/query"
        payload = {"sql": sql}
        if params is not None:
            payload["params"] = params
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            method="POST",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                body = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", errors="replace")[:800]
            raise D1Error(f"D1 HTTP {e.code}: {detail}") from e
        if not body.get("success"):
            raise D1Error(f"D1 error: {body.get('errors')}")
        results = body.get("result") or []
        if not results:
            return []
        first = results[0]
        if not first.get("success", True):
            raise D1Error(f"D1 statement failed: {first}")
        rows = first.get("results") or []
        return [dict(r) for r in rows]
