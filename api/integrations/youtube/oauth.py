"""Google OAuth 2.0 authorization-code flow with PKCE."""

from datetime import timedelta
from urllib.parse import urlencode

import httpx
from pydantic import SecretStr

from integrations.errors import (
    PermissionDenied,
    ProviderUnavailable,
    ValidationFailed,
)
from integrations.models import OAuthCredentials
from integrations.shared.normalizers import parse_json, send
from integrations.timestamps import Clock, utc_now
from integrations.youtube.capabilities import (
    SCOPE_ANALYTICS,
    SCOPE_MANAGE,
    SCOPE_READONLY,
    SCOPE_UPLOAD,
)
from integrations.youtube.mapper import PROVIDER, error_from_response

AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"  # noqa: S105 - an endpoint
REVOKE_URL = "https://oauth2.googleapis.com/revoke"


class GoogleOAuth:
    def __init__(
        self,
        http: httpx.AsyncClient,
        client_id: str,
        client_secret: SecretStr,
        clock: Clock = utc_now,
        allow_delete: bool = False,
    ) -> None:
        self._allow_delete = allow_delete
        self._http = http
        self._client_id = client_id
        self._client_secret = client_secret
        self._clock = clock

    def authorization_url(self, state: str, code_challenge: str, redirect_uri: str) -> str:
        query = urlencode(
            {
                "client_id": self._client_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "scope": " ".join(
                    (SCOPE_UPLOAD, SCOPE_READONLY, SCOPE_ANALYTICS)
                    + ((SCOPE_MANAGE,) if self._allow_delete else ())
                ),
                "state": state,
                "code_challenge": code_challenge,
                "code_challenge_method": "S256",
                "access_type": "offline",
                "prompt": "consent",
                "include_granted_scopes": "true",
            }
        )
        return f"{AUTHORIZE_URL}?{query}"

    async def exchange_code(
        self, code: SecretStr, code_verifier: SecretStr, redirect_uri: str
    ) -> OAuthCredentials:
        credentials = await self._token_request(
            {
                "grant_type": "authorization_code",
                "code": code.get_secret_value(),
                "code_verifier": code_verifier.get_secret_value(),
                "redirect_uri": redirect_uri,
            }
        )
        if not {SCOPE_UPLOAD, SCOPE_READONLY, SCOPE_ANALYTICS} <= set(credentials.scopes):
            raise PermissionDenied("Not all required permissions were granted.", provider=PROVIDER)
        if credentials.refresh_token is None:
            raise ValidationFailed("Google did not return offline access.", provider=PROVIDER)
        return credentials

    async def refresh(self, credentials: OAuthCredentials) -> OAuthCredentials:
        if credentials.refresh_token is None:
            raise ValidationFailed("No refresh token is stored.", provider=PROVIDER)
        fresh = await self._token_request(
            {
                "grant_type": "refresh_token",
                "refresh_token": credentials.refresh_token.get_secret_value(),
            }
        )
        if fresh.refresh_token is None:  # Google usually keeps the old one
            fresh = fresh.model_copy(update={"refresh_token": credentials.refresh_token})
        return fresh

    async def revoke(self, credentials: OAuthCredentials) -> None:
        token = credentials.refresh_token or credentials.access_token
        request = self._http.build_request(
            "POST", REVOKE_URL, data={"token": token.get_secret_value()}
        )
        response = await send(self._http, request, PROVIDER)
        if response.status_code != 200:
            raise error_from_response(response, self._clock())

    async def _token_request(self, fields: dict[str, str]) -> OAuthCredentials:
        request = self._http.build_request(
            "POST",
            TOKEN_URL,
            data={
                **fields,
                "client_id": self._client_id,
                "client_secret": self._client_secret.get_secret_value(),
            },
        )
        response = await send(self._http, request, PROVIDER)
        if response.status_code != 200:
            raise error_from_response(response, self._clock())
        data = parse_json(response.body)
        if not isinstance(data.get("access_token"), str):
            raise ProviderUnavailable(provider=PROVIDER)
        refresh = data.get("refresh_token")
        return OAuthCredentials(
            access_token=SecretStr(data["access_token"]),
            refresh_token=SecretStr(refresh) if isinstance(refresh, str) else None,
            expires_at=self._clock() + timedelta(seconds=int(data.get("expires_in", 3600))),
            scopes=tuple(str(data.get("scope", "")).split()),
        )
