"""Maps a provider name to its adapter, options model and capabilities."""

from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import timedelta
from typing import Any

from pydantic import BaseModel, ConfigDict, ValidationError

from integrations.capabilities import ProviderCapabilities
from integrations.contracts import SocialProvider
from integrations.errors import ConfigurationError, ResourceNotFound, ValidationFailed
from integrations.models import ProviderName
from integrations.shared.retry_policy import RetryPolicy


class ProviderOptions(BaseModel):
    """Base for provider-specific publish options. Unknown fields are rejected."""

    model_config = ConfigDict(frozen=True, extra="forbid", hide_input_in_errors=True)


@dataclass(frozen=True)
class RegisteredProvider:
    name: ProviderName
    adapter: SocialProvider
    options_model: type[ProviderOptions]
    capabilities: ProviderCapabilities
    redirect_uri: str = ""
    configured: bool = True
    refresh_margin: timedelta = timedelta(minutes=5)
    retry_policy: RetryPolicy = field(default_factory=RetryPolicy)


class ProviderRegistry:
    def __init__(self) -> None:
        self._providers: dict[ProviderName, RegisteredProvider] = {}

    def register(self, provider: RegisteredProvider) -> None:
        if provider.name in self._providers:
            raise ConfigurationError(f"Provider '{provider.name}' is already registered.")
        self._providers[provider.name] = provider

    def get(self, name: str) -> RegisteredProvider:
        try:
            return self._providers[ProviderName(name)]
        except (ValueError, KeyError):
            raise ResourceNotFound("Unknown provider.") from None

    def all(self) -> tuple[RegisteredProvider, ...]:
        return tuple(self._providers.values())

    def validate_options(self, name: str, options: Mapping[str, Any]) -> ProviderOptions:
        provider = self.get(name)
        try:
            return provider.options_model.model_validate(dict(options))
        except ValidationError as exc:
            fields = sorted({".".join(str(p) for p in e["loc"]) or "options" for e in exc.errors()})
            raise ValidationFailed(
                f"Invalid options: {', '.join(fields)[:200]}", provider=provider.name
            ) from None
