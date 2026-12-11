"""Validation for media URLs before they are fetched or handed to a provider."""

import asyncio
import ipaddress
import re
import socket
from collections.abc import Awaitable, Callable, Collection
from dataclasses import dataclass
from urllib.parse import urlsplit

from integrations.errors import ValidationFailed

MAX_URL_LENGTH = 2048
# At least two labels and an alphabetic TLD, which also rules out numeric IP spellings.
_HOSTNAME = re.compile(
    r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?"
)
_NAT64 = ipaddress.ip_network("64:ff9b::/96")

Resolver = Callable[[str], Awaitable[list[str]]]


@dataclass(frozen=True)
class ResolvedUrl:
    url: str
    host: str
    addresses: tuple[str, ...]  # connect to one of these to avoid DNS rebinding


def _reject(reason: str) -> ValidationFailed:
    return ValidationFailed(f"Media URL rejected: {reason}.")


def validate_media_url(url: str, allowed_hosts: Collection[str]) -> str:
    """Syntax and allowlist checks. Returns the hostname."""
    if len(url) > MAX_URL_LENGTH:
        raise _reject("too long")
    # Anything URL parsers may disagree about is refused outright.
    if not url.isascii() or "\\" in url or any(c <= " " or c == "\x7f" for c in url):
        raise _reject("illegal characters")
    try:
        parts = urlsplit(url)
        port = parts.port
    except ValueError:
        raise _reject("malformed") from None
    if parts.scheme != "https":
        raise _reject("HTTPS is required")
    if "@" in parts.netloc or "%" in parts.netloc:
        raise _reject("userinfo or escapes in the host")
    if port not in (None, 443):
        raise _reject("non-default port")
    host = parts.hostname or ""
    if not _HOSTNAME.fullmatch(host):
        raise _reject("the host must be a domain name")
    if host not in {h.lower() for h in allowed_hosts}:
        raise _reject("host is not allowed")
    return host


def is_public_address(address: str) -> bool:
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return False
    if isinstance(ip, ipaddress.IPv6Address):
        if ip.ipv4_mapped is not None:
            return is_public_address(str(ip.ipv4_mapped))
        if ip.sixtofour is not None or ip.teredo is not None or ip in _NAT64:
            return False
    return ip.is_global and not (ip.is_multicast or ip.is_reserved)


async def system_resolver(host: str) -> list[str]:
    loop = asyncio.get_running_loop()
    infos = await loop.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
    return [str(info[4][0]) for info in infos]


async def validate_fetch_url(
    url: str, allowed_hosts: Collection[str], resolver: Resolver = system_resolver
) -> ResolvedUrl:
    """For URLs this server fetches itself: every resolved address must be public."""
    host = validate_media_url(url, allowed_hosts)
    try:
        addresses = await resolver(host)
    except OSError:
        raise _reject("the host did not resolve") from None
    if not addresses or not all(is_public_address(a) for a in addresses):
        raise _reject("the host resolves to a non-public address")
    return ResolvedUrl(url, host, tuple(addresses))
