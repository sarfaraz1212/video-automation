"""``SocialProvider`` implementation for YouTube."""

from collections.abc import Mapping
from typing import Any

from pydantic import SecretStr

from integrations.contracts import PublishContext
from integrations.models import OAuthCredentials, ProviderAccount, PublishResult
from integrations.youtube.client import YouTubeClient
from integrations.youtube.oauth import GoogleOAuth
from integrations.youtube.publisher import YouTubePublisher


class YouTubeAdapter:
    def __init__(
        self, oauth: GoogleOAuth, client: YouTubeClient, publisher: YouTubePublisher
    ) -> None:
        self._oauth = oauth
        self._client = client
        self._publisher = publisher

    def get_authorization_url(self, state: str, code_challenge: str, redirect_uri: str) -> str:
        return self._oauth.authorization_url(state, code_challenge, redirect_uri)

    async def exchange_code(
        self, code: SecretStr, code_verifier: SecretStr, redirect_uri: str
    ) -> OAuthCredentials:
        return await self._oauth.exchange_code(code, code_verifier, redirect_uri)

    async def refresh_token(self, credentials: OAuthCredentials) -> OAuthCredentials:
        return await self._oauth.refresh(credentials)

    async def get_account_info(self, credentials: OAuthCredentials) -> ProviderAccount:
        channel = await self._client.my_channel(credentials.access_token)
        return ProviderAccount(
            provider_account_id=str(channel.get("id", "")),
            account_name=str((channel.get("snippet") or {}).get("title", "")),
            account_type="channel",
            granted_scopes=credentials.scopes,
        )

    async def publish(self, ctx: PublishContext) -> PublishResult:
        return await self._publisher.publish(ctx)

    async def get_status(
        self,
        credentials: OAuthCredentials,
        checkpoint: Mapping[str, Any] | None,
        external_post_id: str | None,
    ) -> PublishResult:
        return await self._publisher.get_status(
            credentials.access_token, checkpoint, external_post_id
        )

    async def revoke_access(self, credentials: OAuthCredentials) -> None:
        await self._oauth.revoke(credentials)
