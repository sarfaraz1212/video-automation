"""Reels limits. Duration and codecs are guidance: this module does not probe videos."""

from integrations.capabilities import ProviderCapabilities

SCOPE_BASIC = "instagram_business_basic"
SCOPE_PUBLISH = "instagram_business_content_publish"
# Unified Login (Facebook Login for Business) names the same two permissions differently.
UNIFIED_BASIC = "instagram_basic"
UNIFIED_PUBLISH = "instagram_content_publish"

CAPABILITIES = ProviderCapabilities(
    max_duration_seconds=15 * 60,
    max_file_size_bytes=300 * 1000 * 1000,
    accepted_containers=("video/mp4", "video/quicktime"),
    accepted_video_codecs=("h264", "hevc"),
    accepted_audio_codecs=("aac",),
    aspect_ratio_guidance="9:16 recommended (0.01:1 to 10:1 accepted).",
    supports_title=False,
    title_max_length=None,
    caption_max_length=2200,
    privacy_options=(),
    requires_public_media_url=True,
    daily_publish_limit=None,  # read from content_publishing_limit at publish time
    required_scopes=(SCOPE_BASIC, SCOPE_PUBLISH),
)
