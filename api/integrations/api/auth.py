"""Authentication port. The host application owns user authentication."""

from dataclasses import dataclass
from typing import Protocol

from fastapi import Request


@dataclass(frozen=True)
class AuthenticatedUser:
    id: str


class AuthProvider(Protocol):
    async def authenticate(self, request: Request) -> AuthenticatedUser | None:
        """``None`` means not authenticated."""
        ...


class UnconfiguredAuthProvider:
    """Rejects everyone until the host supplies a real provider."""

    async def authenticate(self, request: Request) -> AuthenticatedUser | None:
        return None
