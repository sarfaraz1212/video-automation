"""What a provider can accept. Values are supplied by each provider package."""

from pydantic import BaseModel, ConfigDict


class ProviderCapabilities(BaseModel):
    model_config = ConfigDict(frozen=True)

    max_duration_seconds: int
    max_file_size_bytes: int
    accepted_containers: tuple[str, ...]
    accepted_video_codecs: tuple[str, ...]
    accepted_audio_codecs: tuple[str, ...]
    aspect_ratio_guidance: str
    supports_title: bool
    title_max_length: int | None
    caption_max_length: int
    privacy_options: tuple[str, ...]
    requires_public_media_url: bool
    daily_publish_limit: int | None
    required_scopes: tuple[str, ...]
    title_required: bool = False
    forbidden_text_characters: str = ""
