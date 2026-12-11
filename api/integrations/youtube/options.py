"""YouTube-specific publish options."""

from typing import Literal

from pydantic import Field, field_validator

from integrations.registry import ProviderOptions


class YouTubeOptions(ProviderOptions):
    privacy_status: Literal["private", "unlisted", "public"] = "private"
    category_id: str = Field(default="22", pattern=r"^[0-9]{1,3}$")
    # A legal declaration by the uploader, so there is deliberately no default.
    made_for_kids: bool
    tags: tuple[str, ...] = ()

    @field_validator("tags")
    @classmethod
    def _check_tags(cls, tags: tuple[str, ...]) -> tuple[str, ...]:
        # VERIFY: YouTube's combined tag limit of 500 characters.
        if sum(len(t) + 1 for t in tags) > 500 or any(not t or "<" in t or ">" in t for t in tags):
            raise ValueError("invalid tags")
        return tags
