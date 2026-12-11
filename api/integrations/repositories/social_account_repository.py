"""Connected accounts. This layer only ever sees ciphertext."""

import json
from datetime import datetime

from integrations.errors import StorageError
from integrations.models import (
    ProviderAccount,
    ProviderName,
    SealedTokens,
    Sealer,
    SocialAccount,
)
from integrations.repositories.base import Repository
from integrations.timestamps import format_optional_ts, format_ts, new_id


class SocialAccountRepository(Repository):
    async def get_for_user(self, user_id: str, account_id: str) -> SocialAccount | None:
        return await self._one(
            SocialAccount,
            "SELECT * FROM social_accounts WHERE id = ? AND user_id = ?",
            account_id,
            user_id,
        )

    async def list_for_user(self, user_id: str) -> list[SocialAccount]:
        return await self._many(
            SocialAccount,
            "SELECT * FROM social_accounts WHERE user_id = ? ORDER BY created_at, id",
            user_id,
        )

    async def _find(
        self, user_id: str, provider: ProviderName, provider_account_id: str
    ) -> SocialAccount | None:
        return await self._one(
            SocialAccount,
            "SELECT * FROM social_accounts"
            " WHERE user_id = ? AND provider = ? AND provider_account_id = ?",
            user_id,
            provider.value,
            provider_account_id,
        )

    async def connect(
        self,
        user_id: str,
        provider: ProviderName,
        account: ProviderAccount,
        token_expires_at: datetime | None,
        seal: Sealer,
        now: datetime,
    ) -> SocialAccount:
        """Insert, or update the existing row when the same account reconnects."""
        for _ in range(3):  # a concurrent connect makes one pass lose, then it re-reads
            existing = await self._find(user_id, provider, account.provider_account_id)
            if existing is None:
                account_id = new_id()
                affected = await self._insert(
                    account_id, user_id, provider, account, token_expires_at, seal(account_id), now
                )
            else:
                account_id = existing.id
                affected = await self._reconnect(
                    existing, account, token_expires_at, seal(account_id), now
                )
            if affected == 1:
                saved = await self.get_for_user(user_id, account_id)
                if saved is not None:
                    return saved
        raise StorageError("The account could not be saved. Try again.")

    async def _insert(
        self,
        account_id: str,
        user_id: str,
        provider: ProviderName,
        account: ProviderAccount,
        expires_at: datetime | None,
        tokens: SealedTokens,
        now: datetime,
    ) -> int:
        return await self._write(
            "INSERT INTO social_accounts (id, user_id, provider, provider_account_id,"
            " account_name, account_type, encrypted_access_token, encrypted_refresh_token,"
            " token_expires_at, granted_scopes, encryption_key_version, status, token_version,"
            " created_at, updated_at)"
            " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?, ?)"
            " ON CONFLICT (user_id, provider, provider_account_id) DO NOTHING",
            account_id,
            user_id,
            provider.value,
            account.provider_account_id,
            account.account_name,
            account.account_type,
            tokens.access_token,
            tokens.refresh_token,
            format_optional_ts(expires_at),
            json.dumps(account.granted_scopes),
            tokens.key_version,
            format_ts(now),
            format_ts(now),
        )

    async def _reconnect(
        self,
        existing: SocialAccount,
        account: ProviderAccount,
        expires_at: datetime | None,
        tokens: SealedTokens,
        now: datetime,
    ) -> int:
        return await self._write(
            "UPDATE social_accounts SET account_name = ?, account_type = ?,"
            " encrypted_access_token = ?, encrypted_refresh_token = ?, token_expires_at = ?,"
            " granted_scopes = ?, encryption_key_version = ?, status = 'active',"
            " token_version = token_version + 1, updated_at = ?"
            " WHERE id = ? AND user_id = ? AND token_version = ?",
            account.account_name,
            account.account_type,
            tokens.access_token,
            tokens.refresh_token,
            format_optional_ts(expires_at),
            json.dumps(account.granted_scopes),
            tokens.key_version,
            format_ts(now),
            existing.id,
            existing.user_id,
            existing.token_version,
        )

    async def update_tokens(
        self,
        user_id: str,
        account_id: str,
        expected_token_version: int,
        tokens: SealedTokens,
        token_expires_at: datetime | None,
        scopes: tuple[str, ...],
        now: datetime,
    ) -> bool:
        """False means another writer got there first: re-read and use the newer row."""
        affected = await self._write(
            "UPDATE social_accounts SET encrypted_access_token = ?, encrypted_refresh_token = ?,"
            " token_expires_at = ?, granted_scopes = ?, encryption_key_version = ?,"
            " token_version = token_version + 1, updated_at = ?"
            " WHERE id = ? AND user_id = ? AND token_version = ? AND status = 'active'",
            tokens.access_token,
            tokens.refresh_token,
            format_optional_ts(token_expires_at),
            json.dumps(scopes),
            tokens.key_version,
            format_ts(now),
            account_id,
            user_id,
            expected_token_version,
        )
        return affected == 1

    async def mark_reauth_required(
        self, user_id: str, account_id: str, expected_token_version: int, now: datetime
    ) -> bool:
        """Version-checked, so a stale failed refresh cannot disable newer tokens."""
        affected = await self._write(
            "UPDATE social_accounts SET status = 'reauth_required', updated_at = ?"
            " WHERE id = ? AND user_id = ? AND token_version = ? AND status = 'active'",
            format_ts(now),
            account_id,
            user_id,
            expected_token_version,
        )
        return affected == 1

    async def disconnect(self, user_id: str, account_id: str, now: datetime) -> bool:
        affected = await self._write(
            "UPDATE social_accounts SET status = 'disconnected', encrypted_access_token = NULL,"
            " encrypted_refresh_token = NULL, token_expires_at = NULL,"
            " encryption_key_version = NULL, token_version = token_version + 1, updated_at = ?"
            " WHERE id = ? AND user_id = ?",
            format_ts(now),
            account_id,
            user_id,
        )
        return affected == 1

    # Maintenance. Not for use by request handlers.

    async def list_expiring(
        self, provider: ProviderName, before: datetime, limit: int
    ) -> list[SocialAccount]:
        return await self._many(
            SocialAccount,
            "SELECT * FROM social_accounts WHERE provider = ? AND status = 'active'"
            " AND token_expires_at IS NOT NULL AND token_expires_at <= ?"
            " ORDER BY token_expires_at LIMIT ?",
            provider.value,
            format_ts(before),
            limit,
        )

    async def list_not_on_key(
        self, key_version: int, after_id: str, limit: int
    ) -> list[SocialAccount]:
        return await self._many(
            SocialAccount,
            "SELECT * FROM social_accounts WHERE encryption_key_version IS NOT NULL"
            " AND encryption_key_version <> ? AND id > ? ORDER BY id LIMIT ?",
            key_version,
            after_id,
            limit,
        )

    async def replace_ciphertexts(
        self, account: SocialAccount, tokens: SealedTokens, now: datetime
    ) -> bool:
        affected = await self._write(
            "UPDATE social_accounts SET encrypted_access_token = ?, encrypted_refresh_token = ?,"
            " encryption_key_version = ?, token_version = token_version + 1, updated_at = ?"
            " WHERE id = ? AND token_version = ?",
            tokens.access_token,
            tokens.refresh_token,
            tokens.key_version,
            format_ts(now),
            account.id,
            account.token_version,
        )
        return affected == 1
