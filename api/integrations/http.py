"""The one place outbound HTTP clients are built."""

from dataclasses import dataclass

import httpx

from integrations.errors import ConfigurationError, ProviderUnavailable

CONNECT_TIMEOUT = 5.0
READ_TIMEOUT = 30.0
MAX_ERROR_BYTES = 8 * 1024
MAX_BODY_BYTES = 2 * 1024 * 1024


@dataclass(frozen=True)
class CappedResponse:
    status_code: int
    headers: httpx.Headers
    body: bytes
    truncated: bool


async def _require_https(request: httpx.Request) -> None:
    if request.url.scheme != "https":
        raise ConfigurationError("Outbound requests must use HTTPS.")


def upload_timeout(write_seconds: float) -> httpx.Timeout:
    return httpx.Timeout(
        connect=CONNECT_TIMEOUT, read=READ_TIMEOUT, write=write_seconds, pool=CONNECT_TIMEOUT
    )


def create_http_client(transport: httpx.AsyncBaseTransport | None = None) -> httpx.AsyncClient:
    return httpx.AsyncClient(
        timeout=upload_timeout(READ_TIMEOUT),
        follow_redirects=False,
        event_hooks={"request": [_require_https]},
        transport=transport,
    )


async def send_capped(
    client: httpx.AsyncClient,
    request: httpx.Request,
    *,
    max_body_bytes: int = MAX_BODY_BYTES,
    max_error_bytes: int = MAX_ERROR_BYTES,
) -> CappedResponse:
    """Send and read at most a bounded amount. Network errors propagate to the caller."""
    response = await client.send(request, stream=True)
    try:
        is_error = response.status_code >= 400
        limit = max_error_bytes if is_error else max_body_bytes
        body = bytearray()
        async for chunk in response.aiter_bytes():
            body.extend(chunk)
            if len(body) > limit:
                break
    finally:
        await response.aclose()
    truncated = len(body) > limit
    if truncated and not is_error:
        raise ProviderUnavailable("The response was larger than expected.")
    return CappedResponse(response.status_code, response.headers, bytes(body[:limit]), truncated)
