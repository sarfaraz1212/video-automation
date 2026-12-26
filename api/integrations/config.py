"""Environment configuration. Fails at startup with messages that never include values."""

import re
from typing import Literal, Self
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, SecretStr, ValidationError, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from integrations.errors import ConfigurationError
from integrations.shared.encryption import parse_keyring


def _settings(prefix: str) -> SettingsConfigDict:
    return SettingsConfigDict(
        env_prefix=prefix,
        env_file_encoding="utf-8",
        env_ignore_empty=True,
        extra="ignore",
        hide_input_in_errors=True,
    )


def _check_app_url(name: str, url: str) -> None:
    parts = urlsplit(url)
    local = parts.scheme == "http" and parts.hostname in ("localhost", "127.0.0.1")
    if not (parts.scheme == "https" or local) or not parts.hostname:
        raise ValueError(f"{name} must be an https URL (http is allowed for localhost only)")
    if parts.username or parts.password or parts.fragment:
        raise ValueError(f"{name} must not contain userinfo or a fragment")


def _all_or_nothing(prefix: str, values: dict[str, object]) -> bool:
    """True when the group is fully set, False when unused, an error when partial."""
    missing = [name for name, value in values.items() if value is None]
    if len(missing) == len(values):
        return False
    if missing:
        raise ValueError("missing " + ", ".join(prefix + name.upper() for name in missing))
    return True


class GoogleSettings(BaseSettings):
    model_config = _settings("GOOGLE_")

    client_id: str | None = None
    client_secret: SecretStr | None = None
    redirect_uri: str | None = None
    allow_delete: bool = False  # also ask for the permission to delete a video (re-upload with "delete the old one")
    daily_quota_units: int = 10_000  # the Data API project quota; the console shows the real one
    upload_cost_units: int = 1600  # what one upload costs against it

    @property
    def configured(self) -> bool:
        return self.client_id is not None

    @model_validator(mode="after")
    def _check(self) -> Self:
        group = {k: v for k, v in dict(self).items() if k in ("client_id", "client_secret", "redirect_uri")}
        if _all_or_nothing("GOOGLE_", group) and self.redirect_uri:
            _check_app_url("GOOGLE_REDIRECT_URI", self.redirect_uri)
        return self


class MetaSettings(BaseSettings):
    model_config = _settings("META_")

    app_id: str | None = None
    app_secret: SecretStr | None = None
    redirect_uri: str | None = None
    graph_api_version: str | None = None  # deliberately no fallback
    config_id: str | None = None  # set it for "Instagram API with Unified Login" (Facebook Login for Business)

    @property
    def configured(self) -> bool:
        return self.app_id is not None

    @model_validator(mode="after")
    def _check(self) -> Self:
        group = {k: v for k, v in dict(self).items() if k != "config_id"}
        if _all_or_nothing("META_", group):
            _check_app_url("META_REDIRECT_URI", self.redirect_uri or "")
            if not re.fullmatch(r"v[0-9]+\.[0-9]+", self.graph_api_version or ""):
                raise ValueError("META_GRAPH_API_VERSION must look like v<major>.<minor>")
        return self


class D1Settings(BaseSettings):
    model_config = _settings("D1_")

    account_id: str | None = None
    database_id: str | None = None
    api_token: SecretStr | None = None

    @property
    def configured(self) -> bool:
        return self.account_id is not None

    @model_validator(mode="after")
    def _check(self) -> Self:
        if _all_or_nothing("D1_", dict(self)):
            for value in (self.account_id, self.database_id):
                # Both go into a URL path.
                if not re.fullmatch(r"[A-Za-z0-9-]{1,64}", value or ""):
                    raise ValueError("D1_ACCOUNT_ID and D1_DATABASE_ID have unexpected characters")
        return self


class EncryptionSettings(BaseSettings):
    model_config = _settings("TOKEN_ENCRYPTION_")

    keys: SecretStr
    active_version: int

    @model_validator(mode="after")
    def _check(self) -> Self:
        if self.active_version not in parse_keyring(self.keys.get_secret_value()):
            raise ValueError("TOKEN_ENCRYPTION_ACTIVE_VERSION has no matching key")
        return self


class WorkerSettings(BaseSettings):
    model_config = _settings("WORKER_")

    concurrency: int = Field(default=4, ge=1, le=64)
    poll_interval_seconds: float = Field(default=5.0, gt=0)
    lease_seconds: int = Field(default=300, ge=60)
    upload_write_timeout_seconds: float = Field(default=120.0, gt=0)

    @model_validator(mode="after")
    def _check(self) -> Self:
        if self.lease_seconds <= self.upload_write_timeout_seconds:
            raise ValueError("WORKER_LEASE_SECONDS must exceed the upload write timeout")
        return self


class AppSettings(BaseSettings):
    model_config = _settings("")

    database_backend: Literal["sqlite", "d1"] = "sqlite"
    sqlite_path: str = "publishing.db"
    allowed_media_hosts: str
    frontend_callback_url: str
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    @property
    def media_hosts(self) -> tuple[str, ...]:
        return tuple(h.strip().lower() for h in self.allowed_media_hosts.split(",") if h.strip())

    @model_validator(mode="after")
    def _check(self) -> Self:
        _check_app_url("FRONTEND_CALLBACK_URL", self.frontend_callback_url)
        if not self.media_hosts or any(
            not re.fullmatch(r"[a-z0-9.-]+\.[a-z0-9-]+", h) for h in self.media_hosts
        ):
            raise ValueError("ALLOWED_MEDIA_HOSTS must be a comma-separated list of hostnames")
        return self


class Settings(BaseModel):
    model_config = ConfigDict(frozen=True)

    app: AppSettings
    encryption: EncryptionSettings
    google: GoogleSettings
    meta: MetaSettings
    d1: D1Settings
    worker: WorkerSettings


def _describe(prefix: str, exc: ValidationError) -> list[str]:
    errors = exc.errors(include_input=False, include_url=False)
    return [
        f"{prefix}{'_'.join(str(p) for p in e['loc']).upper() or '*'}: {e['msg']}" for e in errors
    ]


def load_settings(env_file: str | None = ".env") -> Settings:
    groups: dict[str, type[BaseSettings]] = {
        "app": AppSettings,
        "encryption": EncryptionSettings,
        "google": GoogleSettings,
        "meta": MetaSettings,
        "d1": D1Settings,
        "worker": WorkerSettings,
    }
    loaded: dict[str, BaseSettings] = {}
    problems: list[str] = []
    for name, group in groups.items():
        try:
            loaded[name] = group(_env_file=env_file)
        except ValidationError as exc:
            problems += _describe(str(group.model_config.get("env_prefix", "")), exc)
    if not problems:
        settings = Settings.model_validate(loaded)
        if settings.app.database_backend == "d1" and not settings.d1.configured:
            problems.append("DATABASE_BACKEND=d1 requires the D1_* variables")
        else:
            return settings
    raise ConfigurationError("Invalid configuration: " + "; ".join(problems))
