"""OAuth state rows. Implements ``contracts.OAuthStateStore``."""

from datetime import datetime

from integrations.models import OAuthStateRecord, ProviderName
from integrations.repositories.base import Repository
from integrations.timestamps import format_ts


class OAuthStateRepository(Repository):
    async def add(self, record: OAuthStateRecord) -> None:
        await self._write(
            "INSERT INTO oauth_states (id, user_id, provider, state_hash, browser_binding_hash,"
            " encrypted_code_verifier, expires_at, consumed_at, created_at)"
            " VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)",
            record.id,
            record.user_id,
            record.provider.value,
            record.state_hash,
            record.browser_binding_hash,
            record.encrypted_code_verifier,
            format_ts(record.expires_at),
            format_ts(record.created_at),
        )

    async def consume(
        self, state_hash: str, provider: ProviderName, now: datetime
    ) -> OAuthStateRecord | None:
        stamp = format_ts(now)
        affected = await self._write(
            "UPDATE oauth_states SET consumed_at = ?"
            " WHERE state_hash = ? AND provider = ? AND consumed_at IS NULL AND expires_at > ?",
            stamp,
            state_hash,
            provider.value,
            stamp,
        )
        if affected != 1:
            return None
        return await self._one(
            OAuthStateRecord, "SELECT * FROM oauth_states WHERE state_hash = ?", state_hash
        )

    async def purge_expired(self, now: datetime) -> int:
        return await self._write("DELETE FROM oauth_states WHERE expires_at <= ?", format_ts(now))
