"""Composition root. The only module that wires concrete classes together."""

import os
import secrets
import socket
from dataclasses import dataclass
from datetime import timedelta

import httpx
from pydantic import SecretStr

from integrations.api.auth import AuthProvider, UnconfiguredAuthProvider
from integrations.api.rate_limit import InMemoryRateLimiter, RateLimiter
from integrations.config import Settings, load_settings
from integrations.errors import ConfigurationError
from integrations.http import create_http_client
from integrations.instagram.adapter import InstagramAdapter
from integrations.instagram.capabilities import CAPABILITIES as INSTAGRAM_CAPABILITIES
from integrations.instagram.client import InstagramClient
from integrations.instagram.oauth import InstagramOAuth
from integrations.instagram.options import InstagramOptions
from integrations.instagram.publisher import InstagramPublisher
from integrations.models import ProviderName
from integrations.registry import ProviderRegistry, RegisteredProvider
from integrations.repositories.d1_executor import D1HttpExecutor
from integrations.repositories.executor import SqlExecutor
from integrations.repositories.oauth_state_repository import OAuthStateRepository
from integrations.repositories.publishing_repository import PublishingRepository
from integrations.repositories.social_account_repository import SocialAccountRepository
from integrations.repositories.sqlite_executor import SqliteExecutor
from integrations.services.account_connection_service import AccountConnectionService
from integrations.services.job_queue import DbPollingQueue
from integrations.services.job_runner import JobRunner
from integrations.services.publishing_service import PublishingService
from integrations.services.reconciliation_service import ReconciliationService
from integrations.services.scheduling_service import SchedulingService
from integrations.shared.assets import AssetInfo, AssetStore
from integrations.shared.checkpoints import CheckpointCodec
from integrations.shared.encryption import TokenCipher, parse_keyring
from integrations.shared.state_service import StateService
from integrations.shared.token_service import TokenService
from integrations.timestamps import Clock, utc_now
from integrations.youtube.adapter import YouTubeAdapter
from integrations.youtube.capabilities import CAPABILITIES as YOUTUBE_CAPABILITIES
from integrations.youtube.client import YouTubeClient
from integrations.youtube.oauth import GoogleOAuth
from integrations.youtube.options import YouTubeOptions
from integrations.youtube.publisher import YouTubePublisher

INSTAGRAM_REFRESH_MARGIN = timedelta(days=7)


class UnconfiguredAssetStore:
    """The host must supply an ``AssetStore``."""

    async def describe(self, user_id: str, asset_id: str) -> AssetInfo:
        raise ConfigurationError("No asset store is configured.")

    async def read(self, user_id: str, asset_id: str, offset: int, length: int) -> bytes:
        raise ConfigurationError("No asset store is configured.")

    async def public_url(self, user_id: str, asset_id: str) -> str:
        raise ConfigurationError("No asset store is configured.")


@dataclass
class Container:
    settings: Settings
    http: httpx.AsyncClient
    cipher: TokenCipher
    accounts: SocialAccountRepository
    jobs: PublishingRepository
    states: OAuthStateRepository
    registry: ProviderRegistry
    connections: AccountConnectionService
    publishing: PublishingService
    scheduling: SchedulingService
    reconciliation: ReconciliationService
    runner: JobRunner
    queue: DbPollingQueue
    auth: AuthProvider
    assets: AssetStore
    rate_limiter: RateLimiter
    clock: Clock
    tokens: TokenService
    db: SqlExecutor

    async def aclose(self) -> None:
        await self.http.aclose()


def _executor(settings: Settings, http: httpx.AsyncClient) -> SqlExecutor:
    if settings.app.database_backend == "sqlite":
        return SqliteExecutor(settings.app.sqlite_path)
    d1 = settings.d1
    if d1.account_id is None or d1.database_id is None or d1.api_token is None:
        raise ConfigurationError("D1 settings are missing.")
    return D1HttpExecutor(http, d1.account_id, d1.database_id, d1.api_token)


def _registry(
    settings: Settings, http: httpx.AsyncClient, assets: AssetStore, clock: Clock
) -> ProviderRegistry:
    registry = ProviderRegistry()
    google, meta = settings.google, settings.meta

    youtube_client = YouTubeClient(http, settings.worker.upload_write_timeout_seconds, clock)
    registry.register(
        RegisteredProvider(
            name=ProviderName.YOUTUBE,
            adapter=YouTubeAdapter(
                GoogleOAuth(
                    http,
                    google.client_id or "",
                    google.client_secret or SecretStr(""),
                    clock,
                    google.allow_delete,
                ),
                youtube_client,
                YouTubePublisher(youtube_client, assets),
            ),
            options_model=YouTubeOptions,
            capabilities=YOUTUBE_CAPABILITIES,
            redirect_uri=google.redirect_uri or "",
            configured=google.configured,
        )
    )

    version = meta.graph_api_version or "unconfigured"
    unified = meta.config_id is not None
    instagram_client = InstagramClient(
        http, version, clock, "https://graph.facebook.com" if unified else "https://graph.instagram.com"
    )
    registry.register(
        RegisteredProvider(
            name=ProviderName.INSTAGRAM,
            adapter=InstagramAdapter(
                InstagramOAuth(
                    http, meta.app_id or "", meta.app_secret or SecretStr(""), clock,
                    config_id=meta.config_id, graph_version=version,
                ),
                instagram_client,
                InstagramPublisher(instagram_client, assets, settings.app.media_hosts),
                unified,
            ),
            options_model=InstagramOptions,
            capabilities=INSTAGRAM_CAPABILITIES,
            redirect_uri=meta.redirect_uri or "",
            configured=meta.configured,
            refresh_margin=INSTAGRAM_REFRESH_MARGIN,
        )
    )
    return registry


def build_container(
    settings: Settings | None = None,
    *,
    auth: AuthProvider | None = None,
    assets: AssetStore | None = None,
    rate_limiter: RateLimiter | None = None,
    executor: SqlExecutor | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
    clock: Clock = utc_now,
) -> Container:
    settings = settings or load_settings()
    assets = assets or UnconfiguredAssetStore()
    http = create_http_client(transport)
    db = executor or _executor(settings, http)
    cipher = TokenCipher(
        parse_keyring(settings.encryption.keys.get_secret_value()),
        settings.encryption.active_version,
    )
    accounts = SocialAccountRepository(db)
    jobs = PublishingRepository(db)
    states = OAuthStateRepository(db)
    registry = _registry(settings, http, assets, clock)
    tokens = TokenService(accounts, jobs, cipher, registry, clock)
    codec = CheckpointCodec(cipher)
    lease = timedelta(seconds=settings.worker.lease_seconds)
    owner = f"{socket.gethostname()}:{os.getpid()}:{secrets.token_hex(4)}"
    return Container(
        settings=settings,
        http=http,
        cipher=cipher,
        accounts=accounts,
        jobs=jobs,
        states=states,
        registry=registry,
        connections=AccountConnectionService(
            accounts, jobs, registry, StateService(states, cipher, clock), tokens, clock
        ),
        publishing=PublishingService(jobs, accounts, registry, assets, clock),
        scheduling=SchedulingService(jobs, clock),
        reconciliation=ReconciliationService(jobs, accounts, registry, tokens, codec, clock),
        runner=JobRunner(jobs, accounts, registry, tokens, codec, lease, clock),
        queue=DbPollingQueue(jobs, owner, lease, clock),
        auth=auth or UnconfiguredAuthProvider(),
        assets=assets,
        rate_limiter=rate_limiter or InMemoryRateLimiter(),
        clock=clock,
        tokens=tokens,
        db=db,
    )
