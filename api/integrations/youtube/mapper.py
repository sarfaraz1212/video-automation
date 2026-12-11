"""Turns raw Google and YouTube responses into internal models and errors."""

from datetime import UTC, datetime, timedelta, timezone, tzinfo
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from integrations.errors import (
    AuthorizationRevoked,
    ErrorCode,
    IntegrationError,
    MediaRejected,
    PermissionDenied,
    ProviderUnavailable,
    QuotaExceeded,
    RateLimited,
    ResourceNotFound,
    TokenExpired,
    ValidationFailed,
)
from integrations.http import CappedResponse
from integrations.models import NormalizedError, PublishResult, PublishStatus
from integrations.shared.normalizers import parse_json, parse_retry_after

PROVIDER = "youtube"
PROCESSING_POLL = timedelta(seconds=60)


def next_quota_reset(now: datetime) -> datetime:
    """Midnight Pacific time."""
    pacific: tzinfo
    try:
        pacific = ZoneInfo("America/Los_Angeles")
    except ZoneInfoNotFoundError:
        pacific = timezone(timedelta(hours=-8))  # no tz database: err on the late side
    tomorrow = now.astimezone(pacific).date() + timedelta(days=1)
    return datetime(tomorrow.year, tomorrow.month, tomorrow.day, tzinfo=pacific).astimezone(UTC)


def _reason(body: bytes) -> str:
    error = parse_json(body).get("error")
    if isinstance(error, str):  # OAuth endpoints
        return error
    if isinstance(error, dict):
        for item in error.get("errors") or []:
            if isinstance(item, dict) and item.get("reason"):
                return str(item["reason"])
    return ""


def error_from_response(response: CappedResponse, now: datetime) -> IntegrationError:
    status, reason = response.status_code, _reason(response.body)
    retry_after = parse_retry_after(response.headers, now)
    # VERIFY: error reason strings against the YouTube Data API errors reference.
    if reason == "invalid_grant":
        return AuthorizationRevoked(provider=PROVIDER)
    if reason in ("quotaExceeded", "dailyLimitExceeded"):
        return QuotaExceeded(provider=PROVIDER, retry_after=next_quota_reset(now))
    if reason == "uploadLimitExceeded":
        return QuotaExceeded(
            "The channel's upload limit was reached.",
            code=ErrorCode.UPLOAD_LIMIT_EXCEEDED,
            provider=PROVIDER,
            retry_after=now + timedelta(hours=24),
        )
    if status == 429 or reason in ("rateLimitExceeded", "userRateLimitExceeded"):
        return RateLimited(provider=PROVIDER, retry_after=retry_after)
    if status == 401:
        return TokenExpired(provider=PROVIDER)
    if status >= 500:
        return ProviderUnavailable(provider=PROVIDER, retry_after=retry_after)
    if status == 403:
        return PermissionDenied(provider=PROVIDER)
    if status == 404:
        return ResourceNotFound(provider=PROVIDER)
    if reason.startswith("invalid") or status == 400:
        return ValidationFailed("YouTube rejected the request.", provider=PROVIDER)
    return ProviderUnavailable(provider=PROVIDER, retryable=False)


def video_url(video_id: str) -> str:
    # VERIFY: the /shorts/ form. https://www.youtube.com/watch?v={id} always works.
    return f"https://www.youtube.com/shorts/{video_id}"


def _failed(video_id: str, message: str) -> PublishResult:
    error = MediaRejected(message)
    return PublishResult(
        status=PublishStatus.FAILED,
        external_post_id=video_id,
        error=NormalizedError(code=error.code, safe_message=error.safe_message),
    )


def video_result(video_id: str, item: dict[str, Any] | None, now: datetime) -> PublishResult:
    """Map a ``videos.list`` item. A missing item may just be propagation delay."""
    status = (item or {}).get("status") or {}
    processing = (item or {}).get("processingDetails") or {}
    upload = status.get("uploadStatus")
    if upload in ("failed", "rejected", "deleted"):
        return _failed(video_id, f"YouTube reported the upload as {upload}.")
    if processing.get("processingStatus") in ("failed", "terminated"):
        return _failed(video_id, "YouTube could not process the video.")
    done = upload == "processed"
    return PublishResult(
        status=PublishStatus.PUBLISHED if done else PublishStatus.PROCESSING,
        external_post_id=video_id,
        external_url=video_url(video_id),
        retry_after=None if done else now + PROCESSING_POLL,
    )
