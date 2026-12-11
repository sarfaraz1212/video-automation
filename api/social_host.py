"""Plugs the social-publishing module (api/integrations, YouTube and Instagram uploads) into this app.

The module needs two things from us: who is calling (PanelAuth) and the video files (RenderAssets).
Its settings come from api/.env (template: docs/social-publishing/env.example).

    API     mounted by app.py at /social (the panel reaches it at /backend/social/api/...)
    worker  python social_host.py      (a second process; nothing publishes while it is stopped)
"""
from __future__ import annotations

import asyncio
import logging
import mimetypes
import os
from pathlib import Path
from typing import Any, Callable

from fastapi import Request

import auth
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
        self._path(user_id, asset_id)
        base = os.environ.get("SOCIAL_MEDIA_BASE_URL", "").rstrip("/")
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


def _admin_db():
    from sqlite_db import admin_db

    return admin_db()


if __name__ == "__main__":
    from integrations.worker import run

    asyncio.run(run(container()))
