"""Authenticated YouTube Data API calls."""

import re
from typing import Any
from urllib.parse import urlsplit

import httpx
from pydantic import SecretStr

from integrations.errors import ProviderUnavailable, ResourceNotFound
from integrations.http import CappedResponse, upload_timeout
from integrations.shared.normalizers import parse_json, send
from integrations.timestamps import Clock, utc_now
from integrations.youtube.mapper import PROVIDER, error_from_response

API = "https://www.googleapis.com/youtube/v3"
UPLOAD = "https://www.googleapis.com/upload/youtube/v3/videos"
THUMBNAILS = "https://www.googleapis.com/upload/youtube/v3/thumbnails/set"


def check_session_uri(uri: str) -> str:
    """The access token and video bytes go to this URI, so it must be Google's."""
    parts = urlsplit(uri)
    host = parts.hostname or ""
    if parts.scheme != "https" or not (
        host == "googleapis.com" or host.endswith(".googleapis.com")
    ):
        raise ProviderUnavailable("Unexpected upload location.", provider=PROVIDER)
    return uri


def _bearer(token: SecretStr) -> dict[str, str]:
    return {"Authorization": f"Bearer {token.get_secret_value()}"}


class YouTubeClient:
    def __init__(
        self, http: httpx.AsyncClient, write_timeout: float = 120.0, clock: Clock = utc_now
    ) -> None:
        self._http = http
        self._write_timeout = write_timeout
        self.clock = clock

    async def _get(self, path: str, token: SecretStr, params: dict[str, str]) -> dict[str, Any]:
        request = self._http.build_request(
            "GET", f"{API}/{path}", params=params, headers=_bearer(token)
        )
        response = await send(self._http, request, PROVIDER)
        if response.status_code != 200:
            raise error_from_response(response, self.clock())
        return parse_json(response.body)

    async def my_channel(self, token: SecretStr) -> dict[str, Any]:
        data = await self._get("channels", token, {"part": "snippet", "mine": "true"})
        items = data.get("items") or []
        if not items:
            raise ResourceNotFound("This Google account has no YouTube channel.", provider=PROVIDER)
        channel: dict[str, Any] = items[0]
        return channel

    async def video(self, token: SecretStr, video_id: str) -> dict[str, Any] | None:
        data = await self._get(
            "videos", token, {"part": "status,processingDetails", "id": video_id}
        )
        items = data.get("items") or []
        return items[0] if items else None

    async def set_thumbnail(self, token: SecretStr, video_id: str, jpeg: bytes) -> None:
        request = self._http.build_request(
            "POST",
            THUMBNAILS,
            params={"videoId": video_id, "uploadType": "media"},
            content=jpeg,
            headers={**_bearer(token), "Content-Type": "image/jpeg"},
            timeout=upload_timeout(self._write_timeout),
        )
        response = await send(self._http, request, PROVIDER)
        if response.status_code != 200:
            raise error_from_response(response, self.clock())

    async def start_session(
        self, token: SecretStr, metadata: dict[str, Any], size: int, mime_type: str
    ) -> str:
        """Creates an upload session, not a video, so it is safe to repeat."""
        request = self._http.build_request(
            "POST",
            UPLOAD,
            params={"uploadType": "resumable", "part": "snippet,status"},
            json=metadata,
            headers={
                **_bearer(token),
                "X-Upload-Content-Length": str(size),
                "X-Upload-Content-Type": mime_type,
            },
        )
        response = await send(self._http, request, PROVIDER)
        if response.status_code != 200 or "Location" not in response.headers:
            raise error_from_response(response, self.clock())
        return check_session_uri(response.headers["Location"])

    async def put_chunk(
        self, token: SecretStr, uri: str, chunk: bytes, start: int, total: int
    ) -> CappedResponse:
        content_range = f"bytes {start}-{start + len(chunk) - 1}/{total}"
        request = self._http.build_request(
            "PUT",
            check_session_uri(uri),
            content=chunk,
            headers={**_bearer(token), "Content-Range": content_range},
            timeout=upload_timeout(self._write_timeout),
        )
        return await send(self._http, request, PROVIDER)

    async def query_session(self, token: SecretStr, uri: str, total: int) -> CappedResponse:
        request = self._http.build_request(
            "PUT",
            check_session_uri(uri),
            headers={**_bearer(token), "Content-Range": f"bytes */{total}", "Content-Length": "0"},
        )
        return await send(self._http, request, PROVIDER)


def committed_bytes(response: CappedResponse) -> int:
    """From a 308 response. No ``Range`` header means nothing was stored."""
    match = re.fullmatch(r"bytes=0-([0-9]+)", response.headers.get("Range", ""))
    return int(match[1]) + 1 if match else 0
