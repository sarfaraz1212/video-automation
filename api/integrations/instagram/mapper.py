"""Turns Graph API error payloads into internal errors."""

from datetime import datetime, timedelta

from integrations.errors import (
    IntegrationError,
    MediaRejected,
    PermissionDenied,
    ProviderUnavailable,
    RateLimited,
    TokenExpired,
    ValidationFailed,
)
from integrations.http import CappedResponse
from integrations.shared.normalizers import parse_json, parse_retry_after

PROVIDER = "instagram"

# VERIFY: all codes and subcodes against the Instagram Platform error reference.
TOKEN_CODES = {190}
RATE_CODES = {4, 17, 32, 613}
PUBLISH_LIMIT_SUBCODES = {2207042}
MEDIA_SUBCODES = {2207004, 2207009, 2207023, 2207026, 2207052, 2207057}
TRANSIENT_SUBCODES = {2207003, 2207027}
TRANSIENT_CODES = {1, 2}


def error_from_response(response: CappedResponse, now: datetime) -> IntegrationError:
    data = parse_json(response.body)
    nested = data.get("error")
    error = nested if isinstance(nested, dict) else data
    code = error.get("code") or 0
    subcode = error.get("error_subcode") or 0
    status = response.status_code
    retry_after = parse_retry_after(response.headers, now)
    if code in TOKEN_CODES or status == 401:
        return TokenExpired(provider=PROVIDER)
    if subcode in PUBLISH_LIMIT_SUBCODES:
        return RateLimited(
            "The daily publishing limit was reached.",
            provider=PROVIDER,
            retry_after=now + timedelta(hours=1),
        )
    if status == 429 or code in RATE_CODES:
        return RateLimited(provider=PROVIDER, retry_after=retry_after)
    if subcode in MEDIA_SUBCODES:
        return MediaRejected("Instagram rejected the video.", provider=PROVIDER)
    if (
        subcode in TRANSIENT_SUBCODES
        or code in TRANSIENT_CODES
        or error.get("is_transient") is True
        or status >= 500
    ):
        return ProviderUnavailable(provider=PROVIDER, retry_after=retry_after)
    if code == 10 or 200 <= (code if isinstance(code, int) else 0) <= 299 or status == 403:
        return PermissionDenied(provider=PROVIDER)
    return ValidationFailed("Instagram rejected the request.", provider=PROVIDER)
