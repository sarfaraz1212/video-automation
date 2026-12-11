"""``SocialProvider`` implementation for Instagram (Instagram Login)."""

import logging
from collections.abc import Mapping
from typing import Any

from pydantic import SecretStr

from integrations.contracts import PublishContext
from integrations.errors import PermissionDenied
from integrations.instagram.client import InstagramClient
from integrations.instagram.mapper import PROVIDER
from integrations.instagram.oauth import InstagramOAuth
from integrations.instagram.publisher import InstagramPublisher
from integrations.models import OAuthCredentials, ProviderAccount, PublishResult

log = logging.getLogger(__name__)
# VERIFY: account_type values returned for professional accounts.
PROFESSIONAL_TYPES = {"BUSINESS", "MEDIA_CREATOR", "CREATOR"}


class InstagramAdapter:
    def __init__(
        self, oauth: InstagramOAuth, client: InstagramClient, publisher: InstagramPublisher
    ) -> None:
        self._oauth = oauth
        self._client = client
        self._publisher = publisher

    def get_authorization_url(self, state: str, code_challenge: str, redirect_uri: str) -> str:
        return self._oauth.authorization_url(state, redirect_uri)

    async def exchange_code(
        self, code: SecretStr, code_verifier: SecretStr, redirect_uri: str
    ) -> OAuthCredentials:
        return await self._oauth.exchange_code(code, redirect_uri)

    async def refresh_token(self, credentials: OAuthCredentials) -> OAuthCredentials:
        return await self._oauth.refresh(credentials)

    async def get_account_info(self, credentials: OAuthCredentials) -> ProviderAccount:
        me = await self._client.call(
            "GET",
            "me",
            credentials.access_token,
            params={"fields": "user_id,username,account_type"},
        )
        account_type = str(me.get("account_type", "")).upper()
        if account_type not in PROFESSIONAL_TYPES or not me.get("user_id"):
            raise PermissionDenied(
                "Only Instagram Business or Creator accounts are supported.", provider=PROVIDER
            )
        return ProviderAccount(
            provider_account_id=str(me["user_id"]),
            account_name=str(me.get("username", "")),
            account_type=account_type,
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
        # VERIFY: no token revocation endpoint is known for Instagram Login. Tokens are
        # deleted locally; the user can remove the app in Instagram's settings.
        log.info("no remote revocation available", extra={"provider": PROVIDER})
