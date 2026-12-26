"""Plugs the social-publishing module (api/integrations, YouTube and Instagram uploads) into this app.

The module needs two things from us: who is calling (PanelAuth) and the video files (RenderAssets).
Its settings come from api/.env (template: docs/social-publishing/env.example).

    API     mounted by app.py at /social (the panel reaches it at /backend/social/api/...)
    worker  python social_host.py      (a second process; nothing publishes while it is stopped)
"""
from __future__ import annotations

import asyncio
import time
import logging
import mimetypes
import os
from pathlib import Path
from typing import Any, Callable

from fastapi import Request

import auth
import r2
import bridge
from integrations.api.auth import AuthenticatedUser
from integrations.bootstrap import Container, build_container
from integrations.config import load_settings
from integrations.errors import ConfigurationError, ResourceNotFound
from integrations.repositories.migrate import apply_migrations
from integrations.shared.assets import AssetInfo

HERE = Path(__file__).resolve().parent
ENV_FILE = HERE / ".env"
# One channel: every panel user publishes to the same connected accounts.
TENANT = "channel"

log = logging.getLogger(__name__)


def env_value(name: str) -> str:
    """The environment first, then api/.env (which is otherwise read only by the module's own settings)."""
    if os.environ.get(name):
        return os.environ[name]
    try:
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            if line.startswith(name + "="):
                return line.split("=", 1)[1].strip().strip("\"'")
    except OSError:
        pass
    return ""


def render_path(run_id: str, name: str) -> Path | None:
    """A file directly inside runs/<run_id>/video/renders, or None. Nothing outside that folder."""
    runs = (bridge.pipeline_dir() / "runs").resolve()
    folder = (runs / run_id / "video" / "renders").resolve()
    path = (folder / name).resolve()
    if folder.parents[2] != runs or path.parent != folder or not path.is_file():
        return None
    return path


class PanelAuth:
    """The panel's own bearer token (the same check as app.require_user)."""

    def __init__(self, get_db: Callable[[], Any]) -> None:
        self._get_db = get_db

    async def authenticate(self, request: Request) -> AuthenticatedUser | None:
        header = request.headers.get("Authorization", "")
        token = header[7:] if header.lower().startswith("bearer ") else ""
        uid = auth.read_token(token) if token else None
        if uid is None or not await asyncio.to_thread(auth.find_user, self._get_db(), uid):
            return None
        return AuthenticatedUser(TENANT)


class RenderAssets:
    """asset_id is "<run_id>/<render file name>"."""

    def _path(self, user_id: str, asset_id: str) -> Path:
        run_id, _, name = asset_id.partition("/")
        path = render_path(run_id, name) if user_id == TENANT and run_id and name else None
        if path is None:
            raise ResourceNotFound("Asset not found.")
        return path

    async def describe(self, user_id: str, asset_id: str) -> AssetInfo:
        path = self._path(user_id, asset_id)
        return AssetInfo(size_bytes=path.stat().st_size, mime_type=mimetypes.guess_type(path.name)[0] or "video/mp4")

    async def read(self, user_id: str, asset_id: str, offset: int, length: int) -> bytes:
        path = self._path(user_id, asset_id)

        def chunk() -> bytes:
            with path.open("rb") as f:
                f.seek(offset)
                return f.read(length)

        return await asyncio.to_thread(chunk)

    async def public_url(self, user_id: str, asset_id: str) -> str:
        path = self._path(user_id, asset_id)
        r2_env = {n: env_value(n) for n in (*r2.NAMES, "R2_ARCHIVE_BUCKET", "R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY")}
        if all(r2_env[n] for n in r2.NAMES):  # Cloudflare R2: upload the render, return its public address
            try:
                return await asyncio.to_thread(r2.make(r2_env).publish, asset_id, path)
            except Exception as e:  # noqa: BLE001 - the job fails with words, not a stack trace
                raise ConfigurationError(f"Could not put the video on R2: {e}") from None
        base = env_value("SOCIAL_MEDIA_BASE_URL").rstrip("/")
        if not base:
            raise ConfigurationError("Instagram needs SOCIAL_MEDIA_BASE_URL: a public https address that serves the renders.")
        return f"{base}/{asset_id}"


def container(get_db: Callable[[], Any] | None = None) -> Container:
    """Raises ConfigurationError when api/.env is missing or incomplete."""
    settings = load_settings(str(ENV_FILE) if ENV_FILE.is_file() else None)
    db_file = Path(settings.app.sqlite_path)
    db_file.parent.mkdir(parents=True, exist_ok=True)
    apply_migrations(db_file)
    return build_container(settings, auth=PanelAuth(get_db or _admin_db), assets=RenderAssets())


def youtube_login() -> tuple[str, float]:
    """(access token, when it expires as epoch seconds) of the connected YouTube account, refreshed first if due.
    For the sync code (posts.py). Raises ConfigurationError/ResourceNotFound when nothing is connected."""
    from integrations.errors import ResourceNotFound
    from integrations.models import AccountStatus, ProviderName

    async def go() -> tuple[str, float]:
        c = container()
        try:
            found = [a for a in await c.accounts.list_for_user(TENANT) if a.provider is ProviderName.YOUTUBE and a.status is AccountStatus.ACTIVE]
            if not found:
                raise ResourceNotFound("Connect YouTube first (Connections page).")
            creds = await c.tokens.credentials_for(found[-1])
            return creds.access_token.get_secret_value(), creds.expires_at.timestamp() if creds.expires_at else time.time() + 300
        finally:
            await c.aclose()

    return asyncio.run(go())


def instagram_login() -> tuple[str, str, str]:
    """(access token, Instagram account id, graph base url) of the connected Instagram account. For posts.py."""
    from integrations.models import AccountStatus, ProviderName

    async def go() -> tuple[str, str, str]:
        c = container()
        try:
            found = [a for a in await c.accounts.list_for_user(TENANT) if a.provider is ProviderName.INSTAGRAM and a.status is AccountStatus.ACTIVE]
            if not found:
                raise ResourceNotFound("Connect Instagram first (Connections page).")
            creds = await c.tokens.credentials_for(found[-1])
            host = "https://graph.facebook.com" if c.settings.meta.config_id else "https://graph.instagram.com"
            return creds.access_token.get_secret_value(), found[-1].provider_account_id, f"{host}/{c.settings.meta.graph_api_version}"
        finally:
            await c.aclose()

    return asyncio.run(go())


def _admin_db():
    from sqlite_db import admin_db

    return admin_db()


if __name__ == "__main__":
    from integrations.worker import run

    asyncio.run(run(container()))
