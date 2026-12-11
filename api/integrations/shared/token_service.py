"""The only place stored tokens are decrypted and refreshed."""

import logging

from pydantic import SecretStr

from integrations.contracts import AccountStore, JobStore
from integrations.errors import AuthorizationRevoked, ErrorCode, ResourceNotFound, StorageError
from integrations.models import (
    AccountStatus,
    OAuthCredentials,
    SealedTokens,
    SocialAccount,
)
from integrations.registry import ProviderRegistry
from integrations.shared.encryption import TokenCipher
from integrations.timestamps import Clock, utc_now

log = logging.getLogger(__name__)
_TABLE = "social_accounts"


class TokenService:
    def __init__(
        self,
        accounts: AccountStore,
        jobs: JobStore,
        cipher: TokenCipher,
        registry: ProviderRegistry,
        clock: Clock = utc_now,
    ) -> None:
        self._accounts = accounts
        self._jobs = jobs
        self._cipher = cipher
        self._registry = registry
        self._clock = clock

    def seal(self, account_id: str, credentials: OAuthCredentials) -> SealedTokens:
        def encrypt(value: SecretStr, column: str) -> str:
            return self._cipher.encrypt(value, table=_TABLE, row_id=account_id, field=column)

        refresh = credentials.refresh_token
        return SealedTokens(
            access_token=encrypt(credentials.access_token, "encrypted_access_token"),
            refresh_token=None if refresh is None else encrypt(refresh, "encrypted_refresh_token"),
            key_version=self._cipher.active_version,
        )

    def stored_credentials(self, account: SocialAccount) -> OAuthCredentials:
        if account.encrypted_access_token is None:
            raise AuthorizationRevoked(provider=account.provider)

        def decrypt(value: str, column: str) -> SecretStr:
            return self._cipher.decrypt(value, table=_TABLE, row_id=account.id, field=column)

        refresh = account.encrypted_refresh_token
        return OAuthCredentials(
            access_token=decrypt(account.encrypted_access_token, "encrypted_access_token"),
            refresh_token=None if refresh is None else decrypt(refresh, "encrypted_refresh_token"),
            expires_at=account.token_expires_at,
            scopes=account.granted_scopes,
        )

    async def credentials_for(self, account: SocialAccount) -> OAuthCredentials:
        """Stored credentials, refreshed first if they are about to expire."""
        if account.status is not AccountStatus.ACTIVE:
            raise AuthorizationRevoked(provider=account.provider)
        margin = self._registry.get(account.provider).refresh_margin
        expires = account.token_expires_at
        if expires is not None and expires <= self._clock() + margin:
            return await self.refresh(account)
        return self.stored_credentials(account)

    async def refresh(self, account: SocialAccount) -> OAuthCredentials:
        """Safe under concurrency: a stale result never overwrites newer tokens."""
        old = self.stored_credentials(account)
        adapter = self._registry.get(account.provider).adapter
        try:
            fresh = await adapter.refresh_token(old)
        except AuthorizationRevoked:
            return await self._revoked(account)
        if fresh.refresh_token is None:
            fresh = fresh.model_copy(update={"refresh_token": old.refresh_token})
        if not fresh.scopes:
            fresh = fresh.model_copy(update={"scopes": old.scopes})
        return await self._store(account, old, fresh)

    async def _store(
        self, account: SocialAccount, old: OAuthCredentials, fresh: OAuthCredentials
    ) -> OAuthCredentials:
        version = account.token_version
        for _ in range(3):
            if await self._accounts.update_tokens(
                account.user_id,
                account.id,
                version,
                self.seal(account.id, fresh),
                fresh.expires_at,
                fresh.scopes,
                self._clock(),
            ):
                return fresh
            current = await self._reload(account)
            stored = self.stored_credentials(current)
            # Key rotation changes only the ciphertext. Any other difference is a newer refresh.
            if stored != old:
                return stored
            version = current.token_version  # re-encrypted only (key rotation): write again
        raise StorageError()

    async def _reload(self, account: SocialAccount) -> SocialAccount:
        current = await self._accounts.get_for_user(account.user_id, account.id)
        if current is None:
            raise ResourceNotFound()
        if current.status is not AccountStatus.ACTIVE:
            raise AuthorizationRevoked(provider=current.provider)
        return current

    async def _revoked(self, account: SocialAccount) -> OAuthCredentials:
        if await self.mark_revoked(account):
            raise AuthorizationRevoked(provider=account.provider)
        # The row moved on while we were refreshing, so newer tokens may be fine.
        return self.stored_credentials(await self._reload(account))

    async def mark_revoked(self, account: SocialAccount) -> bool:
        now = self._clock()
        marked = await self._accounts.mark_reauth_required(
            account.user_id, account.id, account.token_version, now
        )
        if marked:
            failed = await self._jobs.fail_waiting_for_account(
                account.user_id,
                account.id,
                ErrorCode.AUTHORIZATION_REVOKED,
                AuthorizationRevoked.default_message,
                now,
            )
            log.warning(
                "account needs reauthorization",
                extra={"account_id": account.id, "provider": account.provider, "failed": failed},
            )
        return marked
