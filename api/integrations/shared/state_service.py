"""One-time OAuth state, PKCE verifier and browser binding."""

import base64
import hashlib
import hmac
import re
import secrets
from dataclasses import dataclass
from datetime import timedelta

from pydantic import SecretStr

from integrations.contracts import OAuthStateStore
from integrations.errors import OAuthStateInvalid
from integrations.models import OAuthStateRecord, ProviderName
from integrations.shared.encryption import TokenCipher
from integrations.timestamps import Clock, new_id, utc_now

STATE_TTL = timedelta(minutes=10)
_TOKEN = re.compile(r"[A-Za-z0-9_-]{20,128}")
_TABLE = "oauth_states"
_FIELD = "encrypted_code_verifier"


def sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def pkce_challenge(verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")


@dataclass(frozen=True)
class IssuedState:
    state: str
    browser_nonce: SecretStr  # goes into the HttpOnly binding cookie
    code_challenge: str


@dataclass(frozen=True)
class ConsumedState:
    user_id: str
    code_verifier: SecretStr


class StateService:
    def __init__(self, store: OAuthStateStore, cipher: TokenCipher, clock: Clock = utc_now) -> None:
        self._store = store
        self._cipher = cipher
        self._clock = clock

    async def issue(self, user_id: str, provider: ProviderName) -> IssuedState:
        state = secrets.token_urlsafe(32)
        nonce = secrets.token_urlsafe(32)
        verifier = secrets.token_urlsafe(64)
        row_id = new_id()
        now = self._clock()
        await self._store.add(
            OAuthStateRecord(
                id=row_id,
                user_id=user_id,
                provider=provider,
                state_hash=sha256_hex(state),
                browser_binding_hash=sha256_hex(nonce),
                encrypted_code_verifier=self._cipher.encrypt(
                    SecretStr(verifier), table=_TABLE, row_id=row_id, field=_FIELD
                ),
                expires_at=now + STATE_TTL,
                created_at=now,
            )
        )
        return IssuedState(state, SecretStr(nonce), pkce_challenge(verifier))

    async def consume(
        self,
        state: str,
        provider: ProviderName,
        browser_nonce: str | None,
        session_user_id: str | None = None,
    ) -> ConsumedState:
        """Consume first, then check the binding: a failed check still burns the state."""
        if not _TOKEN.fullmatch(state):
            raise OAuthStateInvalid()
        record = await self._store.consume(sha256_hex(state), provider, self._clock())
        if record is None or browser_nonce is None or not _TOKEN.fullmatch(browser_nonce):
            raise OAuthStateInvalid()
        if not hmac.compare_digest(record.browser_binding_hash, sha256_hex(browser_nonce)):
            raise OAuthStateInvalid()
        if session_user_id is not None and session_user_id != record.user_id:
            raise OAuthStateInvalid()
        verifier = self._cipher.decrypt(
            record.encrypted_code_verifier, table=_TABLE, row_id=record.id, field=_FIELD
        )
        return ConsumedState(record.user_id, verifier)
