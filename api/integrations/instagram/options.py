"""Instagram-specific publish options."""

from pydantic import Field

from integrations.registry import ProviderOptions


class InstagramOptions(ProviderOptions):
    share_to_feed: bool = True
    thumb_offset_ms: int | None = Field(default=None, ge=0)
