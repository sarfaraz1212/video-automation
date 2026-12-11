"""HTTP helpers shared by the provider clients."""

import json
from datetime import UTC, datetime, timedelta
from email.utils import parsedate_to_datetime
from typing import Any

import httpx

from integrations.errors import ProviderUnavailable, RequestNotSent
from integrations.http import CappedResponse, send_capped


async def send(client: httpx.AsyncClient, request: httpx.Request, provider: str) -> CappedResponse:
    """Translate transport failures.

    ``RequestNotSent`` is safe to repeat. A plain ``ProviderUnavailable`` means the
    request may have reached the provider.
    """
    try:
        return await send_capped(client, request)
    except (httpx.ConnectError, httpx.ConnectTimeout, httpx.PoolTimeout):
        raise RequestNotSent(provider=provider) from None
    except httpx.HTTPError:
        raise ProviderUnavailable(provider=provider) from None


def parse_json(body: bytes) -> dict[str, Any]:
    """Return an object, or ``{}`` when the body is not a JSON object."""
    try:
        value = json.loads(body)
    except ValueError:
        return {}
    return value if isinstance(value, dict) else {}


def parse_retry_after(headers: httpx.Headers, now: datetime) -> datetime | None:
    value = headers.get("Retry-After")
    if value is None:
        return None
    if value.isdigit():
        return now + timedelta(seconds=min(int(value), 86_400))
    try:
        parsed = parsedate_to_datetime(value)
    except (ValueError, TypeError):
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)
