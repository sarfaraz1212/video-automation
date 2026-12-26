"""Staged Reel publish.

Checkpoint stages:
  container_created: {container_id, caption}
  publish_requested: {container_id, caption, requested_at}  (written BEFORE media_publish)
  published:         {container_id, media_id}
"""

import re
from collections.abc import Collection, Mapping
from datetime import datetime, timedelta
from typing import Any

from pydantic import SecretStr

from integrations.contracts import PublishContext
from integrations.errors import (
    AmbiguousOutcome,
    ErrorCode,
    IntegrationError,
    PermissionDenied,
    ProviderUnavailable,
    RateLimited,
    RequestNotSent,
    ResourceNotFound,
    ValidationFailed,
)
from integrations.instagram.client import InstagramClient
from integrations.instagram.mapper import PROVIDER
from integrations.instagram.options import InstagramOptions
from integrations.models import NormalizedError, PublishResult, PublishStatus
from integrations.shared.assets import AssetStore
from integrations.shared.ssrf import validate_media_url
from integrations.timestamps import format_ts

POLL_INTERVAL = timedelta(seconds=60)  # VERIFY: recommended polling interval
# How long a FINISHED container must stay unpublished before we believe the call did nothing.
SETTLE = timedelta(minutes=10)  # VERIFY: judgment call, not a documented guarantee
_ID = re.compile(r"[0-9]{1,32}")


def _id(value: object) -> str:
    """Provider ids go into URL paths."""
    if not isinstance(value, str) or not _ID.fullmatch(value):
        raise ProviderUnavailable("Unexpected identifier from Instagram.", provider=PROVIDER)
    return value


class InstagramPublisher:
    def __init__(
        self, client: InstagramClient, assets: AssetStore, media_hosts: Collection[str]
    ) -> None:
        self._client = client
        self._assets = assets
        self._media_hosts = tuple(media_hosts)

    async def publish(self, ctx: PublishContext) -> PublishResult:
        checkpoint = dict(ctx.checkpoint or {})
        token = ctx.credentials.access_token
        stage = checkpoint.get("stage")
        if stage == "published":
            return await self._published(token, checkpoint["media_id"])
        if stage is None:
            checkpoint = await self._create_container(ctx)
        status = await self._container_status(token, checkpoint["container_id"])
        if status == "IN_PROGRESS":
            return self._processing()
        if status == "ERROR":
            await ctx.save_checkpoint({})  # a manual retry starts with a new container
            return self._failed("Instagram could not process the video.")
        if status == "EXPIRED":
            await ctx.save_checkpoint({})
            raise ProviderUnavailable("The media container expired.", provider=PROVIDER)
        if status == "PUBLISHED":
            return await self._recover(ctx, checkpoint)
        if status != "FINISHED":
            raise ProviderUnavailable("Unknown container status.", provider=PROVIDER)
        if checkpoint.get("stage") == "publish_requested" and not self._settled(checkpoint):
            raise AmbiguousOutcome(provider=PROVIDER)
        return await self._media_publish(ctx, checkpoint)

    async def get_status(
        self,
        token: SecretStr,
        checkpoint: Mapping[str, Any] | None,
        external_post_id: str | None,
    ) -> PublishResult:
        data = dict(checkpoint or {})
        media_id = external_post_id or data.get("media_id")
        if media_id:
            return await self._published(token, media_id)
        stage = data.get("stage")
        if stage not in ("container_created", "publish_requested"):
            return PublishResult(status=PublishStatus.QUEUED)
        status = await self._container_status(token, data["container_id"])
        if status == "PUBLISHED":
            found = await self._find_media(token, data)
            if found is None:
                return PublishResult(status=PublishStatus.NEEDS_RECONCILIATION)
            result = await self._published(token, found)
            return result.model_copy(
                update={"checkpoint": {**data, "stage": "published", "media_id": found}}
            )
        if stage == "publish_requested" and not self._settled(data):
            return PublishResult(status=PublishStatus.NEEDS_RECONCILIATION)
        if status == "ERROR":
            # Drop the dead container so that a manual retry creates a new one.
            failed = self._failed("Instagram could not process the video.")
            return failed.model_copy(update={"checkpoint": {}})
        return PublishResult(status=PublishStatus.QUEUED)  # nothing has been posted

    async def _create_container(self, ctx: PublishContext) -> dict[str, Any]:
        url = await self._assets.public_url(ctx.user_id, ctx.request.asset_id)
        validate_media_url(url, self._media_hosts)
        account = _id(ctx.provider_account_id)
        token = ctx.credentials.access_token
        await self._check_limit(token, account)
        options = InstagramOptions.model_validate(ctx.request.options)
        caption = ctx.request.caption or ""
        data = {
            "media_type": "REELS",
            "video_url": url,
            "caption": caption,
            "share_to_feed": "true" if options.share_to_feed else "false",
        }
        if options.thumb_offset_ms is not None:
            data["thumb_offset"] = str(options.thumb_offset_ms)
        # A timeout here is retried. It can orphan an unpublished container, which is not a post.
        created = await self._client.call("POST", f"{account}/media", token, data=data)
        checkpoint = {
            "stage": "container_created",
            "container_id": _id(created.get("id")),
            "account": account,
            "caption": caption,
        }
        await ctx.save_checkpoint(checkpoint)
        return checkpoint

    async def _check_limit(self, token: SecretStr, account: str) -> None:
        try:
            body = await self._client.call(
                "GET",
                f"{account}/content_publishing_limit",
                token,
                params={"fields": "quota_usage,config"},
            )
            entry = body["data"][0]
            used, total = int(entry["quota_usage"]), int(entry["config"]["quota_total"])
        except (ProviderUnavailable, ValidationFailed, PermissionDenied, LookupError, TypeError):
            return  # optional early check: media_publish enforces the limit anyway
        if used >= total:
            raise RateLimited(
                "The daily publishing limit was reached.",
                provider=PROVIDER,
                retry_after=self._client.clock() + timedelta(hours=1),
            )

    async def _container_status(self, token: SecretStr, container_id: str) -> str:
        body = await self._client.call(
            "GET", _id(container_id), token, params={"fields": "status_code"}
        )
        return str(body.get("status_code", ""))

    async def _media_publish(
        self, ctx: PublishContext, checkpoint: dict[str, Any]
    ) -> PublishResult:
        account = _id(ctx.provider_account_id)
        token = ctx.credentials.access_token
        requested = {
            **checkpoint,
            "stage": "publish_requested",
            "requested_at": format_ts(self._client.clock()),
        }
        await ctx.save_checkpoint(requested)  # write-ahead
        try:
            body = await self._client.call(
                "POST",
                f"{account}/media_publish",
                token,
                data={"creation_id": _id(checkpoint["container_id"])},
            )
            media_id = _id(body.get("id"))
        except RequestNotSent:
            await ctx.save_checkpoint({**checkpoint, "stage": "container_created"})
            raise
        except ProviderUnavailable:  # timeout or 5xx: it may have been published
            raise AmbiguousOutcome(provider=PROVIDER) from None
        except IntegrationError:  # a clear rejection: nothing was posted
            await ctx.save_checkpoint({**checkpoint, "stage": "container_created"})
            raise
        await ctx.save_checkpoint({**requested, "stage": "published", "media_id": media_id})
        return await self._published(token, media_id)

    async def _recover(self, ctx: PublishContext, checkpoint: dict[str, Any]) -> PublishResult:
        media_id = await self._find_media(ctx.credentials.access_token, checkpoint)
        if media_id is None:
            raise AmbiguousOutcome(provider=PROVIDER)
        await ctx.save_checkpoint({**checkpoint, "stage": "published", "media_id": media_id})
        return await self._published(ctx.credentials.access_token, media_id)

    async def _find_media(self, token: SecretStr, checkpoint: Mapping[str, Any]) -> str | None:
        """VERIFY: there is no documented container-to-media lookup. Accept only a single
        recent post with the same caption."""
        if "requested_at" not in checkpoint:
            return None
        since = datetime.fromisoformat(checkpoint["requested_at"]) - timedelta(minutes=2)
        body = await self._client.call(
            "GET", f"{_id(checkpoint.get('account', 'me'))}/media", token, params={"fields": "id,caption,timestamp", "limit": "10"}
        )
        matches = []
        for item in body.get("data") or []:
            try:
                posted = datetime.strptime(item["timestamp"], "%Y-%m-%dT%H:%M:%S%z")
            except (KeyError, TypeError, ValueError):
                continue
            if posted >= since and (item.get("caption") or "") == checkpoint.get("caption", ""):
                matches.append(item.get("id"))
        return _id(matches[0]) if len(matches) == 1 else None

    async def _published(self, token: SecretStr, media_id: str) -> PublishResult:
        permalink = None
        try:
            body = await self._client.call(
                "GET", _id(media_id), token, params={"fields": "permalink"}
            )
            permalink = body.get("permalink")
        except (ProviderUnavailable, RateLimited, ValidationFailed, ResourceNotFound):
            permalink = None  # the post exists; a missing link must not fail the job
        return PublishResult(
            status=PublishStatus.PUBLISHED, external_post_id=media_id, external_url=permalink
        )

    def _settled(self, checkpoint: Mapping[str, Any]) -> bool:
        requested = datetime.fromisoformat(checkpoint["requested_at"])
        return self._client.clock() - requested >= SETTLE

    def _processing(self) -> PublishResult:
        return PublishResult(
            status=PublishStatus.PROCESSING, retry_after=self._client.clock() + POLL_INTERVAL
        )

    def _failed(self, message: str) -> PublishResult:
        return PublishResult(
            status=PublishStatus.FAILED,
            error=NormalizedError(code=ErrorCode.MEDIA_REJECTED, safe_message=message),
        )
