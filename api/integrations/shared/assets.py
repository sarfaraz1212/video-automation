"""Port for video assets. The host application implements it.

Every method takes ``user_id``. An implementation must raise ``ResourceNotFound`` for an
asset that the user does not own, or one tenant could publish another tenant's video.
"""

from typing import Protocol

from pydantic import BaseModel, ConfigDict


class AssetInfo(BaseModel):
    model_config = ConfigDict(frozen=True)

    size_bytes: int
    mime_type: str


class AssetStore(Protocol):
    async def describe(self, user_id: str, asset_id: str) -> AssetInfo: ...

    async def read(self, user_id: str, asset_id: str, offset: int, length: int) -> bytes:
        """Ranged read, so that an interrupted upload can resume from any offset."""
        ...

    async def public_url(self, user_id: str, asset_id: str) -> str:
        """HTTPS URL a provider can fetch. Callers validate it with ``shared.ssrf``."""
        ...
