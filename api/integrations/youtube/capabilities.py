"""YouTube limits. Duration and format are guidance: this module does not probe videos."""

from integrations.capabilities import ProviderCapabilities

SCOPE_UPLOAD = "https://www.googleapis.com/auth/youtube.upload"
SCOPE_READONLY = "https://www.googleapis.com/auth/youtube.readonly"
SCOPE_ANALYTICS = "https://www.googleapis.com/auth/yt-analytics.readonly"
SCOPE_MANAGE = "https://www.googleapis.com/auth/youtube.force-ssl"  # only to delete a video; asked for when GOOGLE_ALLOW_DELETE=true

CAPABILITIES = ProviderCapabilities(
    max_duration_seconds=180,  # to be classed as a Short; longer videos still upload
    max_file_size_bytes=256 * 1024**3,
    accepted_containers=("video/mp4", "video/quicktime", "video/webm"),
    accepted_video_codecs=("h264",),
    accepted_audio_codecs=("aac",),
    aspect_ratio_guidance="Square or vertical (9:16). YouTube decides whether it is a Short.",
    supports_title=True,
    title_max_length=100,
    caption_max_length=5000,  # VERIFY: the description limit is 5000 bytes
    privacy_options=("private", "unlisted", "public"),
    requires_public_media_url=False,
    daily_publish_limit=None,  # governed by the API project's quota
    required_scopes=(SCOPE_UPLOAD, SCOPE_READONLY, SCOPE_ANALYTICS),
    title_required=True,
    forbidden_text_characters="<>",
)
