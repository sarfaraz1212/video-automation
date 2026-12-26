"""Business Login for Instagram. Its documentation describes no PKCE support, so the flow
relies on one-time state, the browser binding and a confidential client."""

from datetime import UTC, datetime, timedelta
from typing import Any
from urllib.parse import urlencode

import httpx
from pydantic import SecretStr

from integrations.errors import (
    AuthorizationRevoked,
    PermissionDenied,
    ProviderUnavailable,
    TokenExpired,
)
from integrations.instagram.capabilities import SCOPE_BASIC, SCOPE_PUBLISH, UNIFIED_BASIC, UNIFIED_PUBLISH
from integrations.instagram.mapper import PROVIDER, error_from_response
from integrations.models import OAuthCredentials
from integrations.shared.normalizers import parse_json, send
from integrations.timestamps import Clock, utc_now

AUTHORIZE_URL = "https://www.instagram.com/oauth/authorize"
CODE_URL = "https://api.instagram.com/oauth/access_token"
EXCHANGE_URL = "https://graph.instagram.com/access_token"
REFRESH_URL = "https://graph.instagram.com/refresh_access_token"


def _permissions(value: object) -> tuple[str, ...]:
    if isinstance(value, str):
        return tuple(p.strip() for p in value.split(",") if p.strip())
    return tuple(str(p) for p in value) if isinstance(value, list) else ()


class InstagramOAuth:
    def __init__(
        self,
        http: httpx.AsyncClient,
        app_id: str,
        app_secret: SecretStr,
        clock: Clock = utc_now,
        *,
        config_id: str | None = None,
        graph_version: str = "",
    ) -> None:
        self._config_id = config_id  # set: Unified Login, i.e. Facebook Login for Business
        self._graph = f"https://graph.facebook.com/{graph_version}"
        self._dialog = f"https://www.facebook.com/{graph_version}/dialog/oauth"
        self._http = http
        self._app_id = app_id
        self._app_secret = app_secret
        self._clock = clock

    def authorization_url(self, state: str, redirect_uri: str) -> str:
        if self._config_id:  # the configuration, made on Meta's side, decides the permissions
            query = urlencode(
                {
                    "client_id": self._app_id,
                    "redirect_uri": redirect_uri,
                    "response_type": "code",
                    "config_id": self._config_id,
                    "override_default_response_type": "true",
                    "state": state,
                }
            )
            return f"{self._dialog}?{query}"
        query = urlencode(
            {
                "client_id": self._app_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "scope": f"{SCOPE_BASIC},{SCOPE_PUBLISH}",
                "state": state,
            }
        )
        return f"{AUTHORIZE_URL}?{query}"

    async def _unified_exchange(self, code: SecretStr, redirect_uri: str) -> OAuthCredentials:
        """Code to a system-user token (it does not expire when the configuration says Never), then ask Meta
        what it was granted and when it ends."""
        data = await self._request(
            self._http.build_request(
                "GET",
                f"{self._graph}/oauth/access_token",
                params={
                    "client_id": self._app_id,
                    "client_secret": self._app_secret.get_secret_value(),
                    "redirect_uri": redirect_uri,
                    "code": code.get_secret_value(),
                },
            )
        )
        token = data.get("access_token")
        if not isinstance(token, str):
            raise ProviderUnavailable(provider=PROVIDER)
        return await self.inspect_token(SecretStr(token))

    async def inspect_token(self, token_value: SecretStr) -> OAuthCredentials:
        """What Meta says a Unified Login token was granted and when it ends. Also how a pasted token is checked."""
        token = token_value.get_secret_value()
        info = await self._request(
            self._http.build_request(
                "GET",
                f"{self._graph}/debug_token",
                params={
                    "input_token": token,
                    "access_token": f"{self._app_id}|{self._app_secret.get_secret_value()}",
                },
            )
        )
        detail = info.get("data")
        detail = detail if isinstance(detail, dict) else {}
        scopes = _permissions(detail.get("scopes"))
        if not {UNIFIED_BASIC, UNIFIED_PUBLISH} <= set(scopes):
            raise PermissionDenied("Not all required permissions were granted.", provider=PROVIDER)
        ends = detail.get("expires_at")
        expires = (
            datetime.fromtimestamp(ends, UTC) if isinstance(ends, int) and ends > 0 else None
        )
        return OAuthCredentials(access_token=SecretStr(token), expires_at=expires, scopes=scopes)

    async def exchange_code(self, code: SecretStr, redirect_uri: str) -> OAuthCredentials:
        """Code to short-lived token, then to a long-lived (60 day) token."""
        if self._config_id:
            return await self._unified_exchange(code, redirect_uri)
        data = await self._request(
            self._http.build_request(
                "POST",
                CODE_URL,
                data={
                    "client_id": self._app_id,
                    "client_secret": self._app_secret.get_secret_value(),
                    "grant_type": "authorization_code",
                    "redirect_uri": redirect_uri,
                    "code": code.get_secret_value(),
                },
            )
        )
        entries = data.get("data")
        entry: dict[str, Any] = entries[0] if isinstance(entries, list) and entries else data
        scopes = _permissions(entry.get("permissions"))
        if not {SCOPE_BASIC, SCOPE_PUBLISH} <= set(scopes):
            raise PermissionDenied("Not all required permissions were granted.", provider=PROVIDER)
        short = entry.get("access_token")
        if not isinstance(short, str):
            raise ProviderUnavailable(provider=PROVIDER)
        long_lived = await self._request(
            self._http.build_request(
                "GET",
                EXCHANGE_URL,
                params={
                    "grant_type": "ig_exchange_token",
                    "client_secret": self._app_secret.get_secret_value(),
                    "access_token": short,
                },
            )
        )
        return self._credentials(long_lived, scopes)

    async def refresh(self, credentials: OAuthCredentials) -> OAuthCredentials:
        """Only works while the token is valid and at least 24 hours old."""
        if self._config_id:  # a Unified Login token cannot be refreshed: connect again
            raise AuthorizationRevoked(provider=PROVIDER)
        request = self._http.build_request(
            "GET",
            REFRESH_URL,
            params={
                "grant_type": "ig_refresh_token",
                "access_token": credentials.access_token.get_secret_value(),
            },
        )
        try:
            data = await self._request(request)
        except TokenExpired:
            raise AuthorizationRevoked(provider=PROVIDER) from None
        return self._credentials(data, credentials.scopes)

    async def _request(self, request: httpx.Request) -> dict[str, Any]:
        response = await send(self._http, request, PROVIDER)
        if response.status_code != 200:
            raise error_from_response(response, self._clock())
        return parse_json(response.body)

    def _credentials(self, data: dict[str, Any], scopes: tuple[str, ...]) -> OAuthCredentials:
        token = data.get("access_token")
        if not isinstance(token, str):
            raise ProviderUnavailable(provider=PROVIDER)
        expires_in = int(data.get("expires_in", 60 * 86_400))
        return OAuthCredentials(
            access_token=SecretStr(token),
            expires_at=self._clock() + timedelta(seconds=expires_in),
            scopes=scopes,
        )
