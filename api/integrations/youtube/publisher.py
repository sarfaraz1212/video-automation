"""Resumable upload driven by a checkpoint.

Checkpoint stages:
  uploading: {session_uri, size, final_sent}
  uploaded:  {video_id}
``final_sent`` is written before the last chunk leaves, because that request creates the video.
"""

import logging
from collections.abc import Mapping
from typing import Any

from pydantic import SecretStr

from integrations.contracts import PublishContext
from integrations.errors import (
    AmbiguousOutcome,
    MediaRejected,
    ProviderUnavailable,
    RateLimited,
    TokenExpired,
)
from integrations.http import CappedResponse
from integrations.models import PublishResult, PublishStatus
from integrations.shared.assets import AssetInfo, AssetStore
from integrations.shared.normalizers import parse_json
from integrations.youtube.capabilities import CAPABILITIES
from integrations.youtube.client import YouTubeClient, committed_bytes
from integrations.youtube.mapper import PROVIDER, error_from_response, video_result
from integrations.youtube.options import YouTubeOptions

CHUNK_UNIT = 256 * 1024
DEFAULT_CHUNK = 32 * CHUNK_UNIT  # 8 MiB
MAX_STALLS = 3
_GONE = (404, 410)
THUMBED = "-thumb-upload.mp4"  # an upload copy with its thumbnail saved beside it as .jpg
log = logging.getLogger(__name__)


def _video_id(response: CappedResponse) -> str:
    video_id = parse_json(response.body).get("id")
    if not isinstance(video_id, str) or not video_id:
        raise AmbiguousOutcome(provider=PROVIDER)
    return video_id


class YouTubePublisher:
    def __init__(
        self, client: YouTubeClient, assets: AssetStore, chunk_size: int = DEFAULT_CHUNK
    ) -> None:
        if chunk_size <= 0 or chunk_size % CHUNK_UNIT:
            raise ValueError("chunk size must be a multiple of 256 KiB")
        self._client = client
        self._assets = assets
        self._chunk = chunk_size

    async def publish(self, ctx: PublishContext) -> PublishResult:
        checkpoint = dict(ctx.checkpoint or {})
        token = ctx.credentials.access_token
        if checkpoint.get("stage") == "uploaded":
            return await self._status(token, checkpoint["video_id"], checkpoint)
        asset = await self._asset(ctx)
        if checkpoint.get("stage") != "uploading":
            return await self._upload(ctx, await self._new_session(ctx, asset), asset, offset=0)
        if checkpoint["size"] != asset.size_bytes:
            raise MediaRejected("The video changed after the upload started.", provider=PROVIDER)
        return await self._resume(ctx, checkpoint, asset)

    async def get_status(
        self,
        token: SecretStr,
        checkpoint: Mapping[str, Any] | None,
        external_post_id: str | None,
    ) -> PublishResult:
        stage = (checkpoint or {}).get("stage")
        video_id = external_post_id or (checkpoint or {}).get("video_id")
        if video_id:
            return await self._status(token, video_id, checkpoint or {})
        if checkpoint is None or stage != "uploading":
            return PublishResult(status=PublishStatus.QUEUED)  # no byte was ever sent
        response = await self._client.query_session(
            token, checkpoint["session_uri"], checkpoint["size"]
        )
        if response.status_code in (200, 201):
            video_id = _video_id(response)
            result = await self._status_of(token, video_id)
            return result.model_copy(
                update={"checkpoint": {"stage": "uploaded", "video_id": video_id}}
            )
        if response.status_code == 308:
            return PublishResult(status=PublishStatus.QUEUED)  # incomplete: no video yet
        if response.status_code in _GONE:
            unknown = checkpoint.get("final_sent")
            return PublishResult(
                status=PublishStatus.NEEDS_RECONCILIATION if unknown else PublishStatus.QUEUED
            )
        raise error_from_response(response, self._client.clock())

    async def _status_of(self, token: SecretStr, video_id: str) -> PublishResult:
        item = await self._client.video(token, video_id)
        return video_result(video_id, item, self._client.clock())

    async def _status(
        self, token: SecretStr, video_id: str, checkpoint: Mapping[str, Any]
    ) -> PublishResult:
        """The video's status; once YouTube has processed it, set its thumbnail (it cannot be set earlier)."""
        result = await self._status_of(token, video_id)
        thumb = checkpoint.get("thumb")
        if thumb and result.status is PublishStatus.PUBLISHED:
            try:
                user, asset_id = thumb
                size = (await self._assets.describe(user, asset_id)).size_bytes
                jpeg = await self._assets.read(user, asset_id, 0, size)
                await self._client.set_thumbnail(token, video_id, jpeg)
            except Exception:
                # shortcut: the video is up either way (its first frame is the thumbnail); the channel
                # may lack custom thumbnails (phone verification). Show it on the job if that happens.
                log.warning("thumbnail not set for %s", video_id, exc_info=True)
        return result

    async def _asset(self, ctx: PublishContext) -> AssetInfo:
        asset = await self._assets.describe(ctx.user_id, ctx.request.asset_id)
        if not 0 < asset.size_bytes <= CAPABILITIES.max_file_size_bytes:
            raise MediaRejected("The video size is not accepted.", provider=PROVIDER)
        if asset.mime_type not in CAPABILITIES.accepted_containers:
            raise MediaRejected("The video format is not accepted.", provider=PROVIDER)
        return asset

    async def _new_session(self, ctx: PublishContext, asset: AssetInfo) -> dict[str, Any]:
        options = YouTubeOptions.model_validate(ctx.request.options)
        metadata = {
            "snippet": {
                "title": ctx.request.title,
                "description": ctx.request.caption or "",
                "categoryId": options.category_id,
                "tags": list(options.tags),
            },
            "status": {
                "privacyStatus": options.privacy_status,
                "selfDeclaredMadeForKids": options.made_for_kids,
            },
        }
        uri = await self._client.start_session(
            ctx.credentials.access_token, metadata, asset.size_bytes, asset.mime_type
        )
        checkpoint = {
            "stage": "uploading",
            "session_uri": uri,
            "size": asset.size_bytes,
            "final_sent": False,
        }
        await ctx.save_checkpoint(checkpoint)  # before any byte is sent
        return checkpoint

    async def _resume(
        self, ctx: PublishContext, checkpoint: dict[str, Any], asset: AssetInfo
    ) -> PublishResult:
        token = ctx.credentials.access_token
        try:
            response = await self._client.query_session(
                token, checkpoint["session_uri"], asset.size_bytes
            )
        except ProviderUnavailable:
            raise self._unknown(checkpoint) from None
        if response.status_code in (200, 201):
            return await self._completed(ctx, response)
        if response.status_code == 308:
            return await self._upload(ctx, checkpoint, asset, committed_bytes(response))
        if response.status_code in _GONE:
            if checkpoint["final_sent"]:
                raise AmbiguousOutcome(provider=PROVIDER)
            return await self._upload(ctx, await self._new_session(ctx, asset), asset, offset=0)
        error = error_from_response(response, self._client.clock())
        if error.retryable:
            raise self._unknown(checkpoint)
        raise error

    def _unknown(self, checkpoint: Mapping[str, Any]) -> AmbiguousOutcome | ProviderUnavailable:
        """The session cannot be queried right now."""
        if checkpoint.get("final_sent"):
            return AmbiguousOutcome(provider=PROVIDER)
        return ProviderUnavailable(provider=PROVIDER)

    async def _upload(
        self, ctx: PublishContext, checkpoint: dict[str, Any], asset: AssetInfo, offset: int
    ) -> PublishResult:
        token, uri, total = (
            ctx.credentials.access_token,
            checkpoint["session_uri"],
            asset.size_bytes,
        )
        stalls = 0
        while True:
            length = min(self._chunk, total - offset)
            chunk = await self._assets.read(ctx.user_id, ctx.request.asset_id, offset, length)
            if len(chunk) != length or length <= 0:
                raise ProviderUnavailable("The video could not be read.", provider=PROVIDER)
            # Also renews the lease before each chunk.
            checkpoint = {**checkpoint, "final_sent": offset + length == total}
            await ctx.save_checkpoint(checkpoint)
            try:
                response = await self._client.put_chunk(token, uri, chunk, offset, total)
                if response.status_code >= 500:
                    response = await self._client.query_session(token, uri, total)
            except ProviderUnavailable:
                response = await self._query_or_give_up(token, uri, total, checkpoint)
            if response.status_code in (200, 201):
                return await self._completed(ctx, response)
            if response.status_code == 308:
                stored = committed_bytes(response)
                stalls = stalls + 1 if stored <= offset else 0
                offset = stored
                if stalls >= MAX_STALLS or offset >= total:
                    raise self._unknown(checkpoint)
                continue
            raise self._rejected(response, checkpoint)

    async def _query_or_give_up(
        self, token: SecretStr, uri: str, total: int, checkpoint: Mapping[str, Any]
    ) -> CappedResponse:
        try:
            return await self._client.query_session(token, uri, total)
        except ProviderUnavailable:
            raise self._unknown(checkpoint) from None

    def _rejected(self, response: CappedResponse, checkpoint: Mapping[str, Any]) -> Exception:
        if response.status_code >= 500 or response.status_code in _GONE:
            return self._unknown(checkpoint)
        return error_from_response(response, self._client.clock())

    async def _completed(self, ctx: PublishContext, response: CappedResponse) -> PublishResult:
        video_id = _video_id(response)
        done: dict[str, Any] = {"stage": "uploaded", "video_id": video_id}
        if ctx.request.asset_id.endswith(THUMBED):
            done["thumb"] = [ctx.user_id, ctx.request.asset_id[: -len("mp4")] + "jpg"]
        await ctx.save_checkpoint(done)
        try:
            return await self._status(ctx.credentials.access_token, video_id, done)
        except (ProviderUnavailable, RateLimited, TokenExpired):
            return video_result(video_id, None, self._client.clock())  # poll again later
