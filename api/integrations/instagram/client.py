"""Graph API calls on graph.instagram.com. The version comes only from configuration."""

from typing import Any

import httpx
from pydantic import SecretStr

from integrations.errors import ProviderUnavailable
from integrations.instagram.mapper import PROVIDER, error_from_response
from integrations.shared.normalizers import parse_json, send
from integrations.timestamps import Clock, utc_now

GRAPH_HOST = "https://graph.instagram.com"


class InstagramClient:
    def __init__(
        self, http: httpx.AsyncClient, api_version: str, clock: Clock = utc_now, host: str = GRAPH_HOST
    ) -> None:
        self._http = http
        self._base = f"{host}/{api_version}"
        self.clock = clock

    async def call(
        self,
        method: str,
        path: str,
        token: SecretStr,
        *,
        params: dict[str, str] | None = None,
        data: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        # VERIFY: graph.instagram.com accepts the token as a Bearer header on every call used
        # here. It keeps the token out of URLs.
        request = self._http.build_request(
            method,
            f"{self._base}/{path}",
            params=params,
            data=data,
            headers={"Authorization": f"Bearer {token.get_secret_value()}"},
        )
        response = await send(self._http, request, PROVIDER)
        if response.status_code != 200:
            raise error_from_response(response, self.clock())
        body = parse_json(response.body)
        if not body:
            raise ProviderUnavailable(provider=PROVIDER)
        return body
