"""Connecting, listing, refreshing and disconnecting provider accounts."""

import logging
import re
from dataclasses import dataclass
from datetime import timedelta

from pydantic import SecretStr

from integrations.contracts import AccountStore, JobStore
from integrations.errors import (
    ConfigurationError,
    ErrorCode,
    IntegrationError,
    OAuthStateInvalid,
    PermissionDenied,
    ResourceNotFound,
    ValidationFailed,
)
from integrations.models import AccountStatus, SocialAccount
from integrations.registry import ProviderRegistry, RegisteredProvider
from integrations.shared.state_service import StateService
from integrations.shared.token_service import TokenService
from integrations.timestamps import Clock, utc_now

log = logging.getLogger(__name__)
_CODE = re.compile(r"[\x21-\x7e]{1,2048}")
# Refresh idle tokens this far ahead of their margin, so they do not lapse unused.
SWEEP_AHEAD = timedelta(days=1)


@dataclass(frozen=True)
class ConnectStart:
    authorization_url: str
    browser_nonce: SecretStr


class AccountConnectionService:
    def __init__(
        self,
        accounts: AccountStore,
        jobs: JobStore,
        registry: ProviderRegistry,
        states: StateService,
        tokens: TokenService,
        clock: Clock = utc_now,
    ) -> None:
        self._accounts = accounts
        self._jobs = jobs
        self._registry = registry
        self._states = states
        self._tokens = tokens
        self._clock = clock

    def _provider(self, name: str) -> RegisteredProvider:
        provider = self._registry.get(name)
        if not provider.configured:
            raise ConfigurationError("This provider is not configured.")
        return provider

    async def start(self, user_id: str, provider_name: str) -> ConnectStart:
        provider = self._provider(provider_name)
        issued = await self._states.issue(user_id, provider.name)
        url = provider.adapter.get_authorization_url(
            issued.state, issued.code_challenge, provider.redirect_uri
        )
        return ConnectStart(url, issued.browser_nonce)

    async def complete(
        self,
        provider_name: str,
        *,
        state: str | None,
        code: str | None,
        error: str | None,
        browser_nonce: str | None,
        session_user_id: str | None,
    ) -> SocialAccount:
        provider = self._provider(provider_name)
        if state is None:
            raise OAuthStateInvalid()
        # The user identity comes from the state row, never from the request.
        consumed = await self._states.consume(state, provider.name, browser_nonce, session_user_id)
        if error is not None:
            raise PermissionDenied("Authorization was not granted.", code=ErrorCode.ACCESS_DENIED)
        if code is None or not _CODE.fullmatch(code):
            raise ValidationFailed("The authorization code is missing or malformed.")
        credentials = await provider.adapter.exchange_code(
            SecretStr(code), consumed.code_verifier, provider.redirect_uri
        )
        account = await provider.adapter.get_account_info(credentials)
        if not account.provider_account_id:
            raise ValidationFailed("The provider did not identify the account.")
        return await self._accounts.connect(
            consumed.user_id,
            provider.name,
            account,
            credentials.expires_at,
            lambda account_id: self._tokens.seal(account_id, credentials),
            self._clock(),
        )

    async def connect_with_token(self, user_id: str, provider_name: str, token: SecretStr) -> SocialAccount:
        """For a provider whose token is made on its own dashboard: no redirect, so no public address is needed."""
        provider = self._provider(provider_name)
        from_token = getattr(provider.adapter, "credentials_from_token", None)
        if from_token is None:
            raise ValidationFailed("This provider does not take a pasted token.")
        credentials = await from_token(token)
        account = await provider.adapter.get_account_info(credentials)
        if not account.provider_account_id:
            raise ValidationFailed("The provider did not identify the account.")
        return await self._accounts.connect(
            user_id, provider.name, account, credentials.expires_at,
            lambda account_id: self._tokens.seal(account_id, credentials), self._clock(),
        )

    async def list_accounts(self, user_id: str) -> list[SocialAccount]:
        return await self._accounts.list_for_user(user_id)

    async def disconnect(self, user_id: str, account_id: str) -> None:
        account = await self._accounts.get_for_user(user_id, account_id)
        if account is None:
            raise ResourceNotFound("Social account not found.")
        if account.status is not AccountStatus.DISCONNECTED:
            await self._revoke(account)
        now = self._clock()
        await self._accounts.disconnect(user_id, account_id, now)
        await self._jobs.fail_waiting_for_account(
            user_id,
            account_id,
            ErrorCode.AUTHORIZATION_REVOKED,
            "The account was disconnected.",
            now,
        )

    async def _revoke(self, account: SocialAccount) -> None:
        """Best effort: local deletion happens whatever the provider says."""
        try:
            adapter = self._registry.get(account.provider).adapter
            await adapter.revoke_access(self._tokens.stored_credentials(account))
        except IntegrationError as error:
            log.warning(
                "remote revoke failed",
                extra={"account_id": account.id, "error_code": error.code},
            )

    async def refresh_expiring(self, limit: int = 20) -> int:
        refreshed = 0
        for provider in self._registry.all():
            # Short-lived tokens with refresh tokens are refreshed on use instead.
            if not provider.configured or provider.refresh_margin < timedelta(days=1):
                continue
            before = self._clock() + provider.refresh_margin + SWEEP_AHEAD
            for account in await self._accounts.list_expiring(provider.name, before, limit):
                try:
                    await self._tokens.refresh(account)
                    refreshed += 1
                except IntegrationError as error:
                    log.warning(
                        "token refresh failed",
                        extra={"account_id": account.id, "error_code": error.code},
                    )
        return refreshed
