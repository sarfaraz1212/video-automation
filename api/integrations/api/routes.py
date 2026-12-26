"""HTTP routes. They translate requests and call services; no business logic here."""

import logging
from typing import Annotated
from urllib.parse import urlencode

from fastapi import APIRouter, Header, Query, Request, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field, SecretStr

from integrations.api.dependencies import ContainerDep, LimitedUserDep, UserDep
from integrations.api.schemas import (
    AccountOut,
    AttemptOut,
    ConnectOut,
    JobDetailOut,
    JobOut,
    JobPageOut,
    ProviderOut,
    PublishBody,
)
from integrations.errors import ErrorCode, IntegrationError, ValidationFailed
from integrations.models import ProviderName, PublishRequest, PublishStatus

log = logging.getLogger(__name__)
router = APIRouter(prefix="/api")
COOKIE = "oauth_binding"


def _callback_path(provider: str) -> str:
    return f"/api/integrations/{provider}/callback"


@router.get("/integrations")
async def list_integrations(user: UserDep, container: ContainerDep) -> list[ProviderOut]:
    return [
        ProviderOut(provider=p.name, configured=p.configured, capabilities=p.capabilities)
        for p in container.registry.all()
    ]


@router.get("/integrations/{provider}/connect")
async def connect(
    provider: str, response: Response, user: LimitedUserDep, container: ContainerDep
) -> ConnectOut:
    name = container.registry.get(provider).name
    started = await container.connections.start(user.id, name)
    response.set_cookie(
        COOKIE,
        started.browser_nonce.get_secret_value(),
        max_age=600,
        path=_callback_path(name),
        secure=True,
        httponly=True,
        samesite="lax",
    )
    return ConnectOut(authorization_url=started.authorization_url)


class TokenBody(BaseModel):
    token: SecretStr = Field(min_length=20, max_length=2000)


@router.post("/integrations/{provider}/token", status_code=201)
async def connect_token(
    provider: str, body: TokenBody, user: LimitedUserDep, container: ContainerDep
) -> AccountOut:
    name = container.registry.get(provider).name
    account = await container.connections.connect_with_token(user.id, name, body.token)
    return AccountOut.of(account)


@router.get("/integrations/{provider}/callback")
async def callback(provider: str, request: Request, container: ContainerDep) -> RedirectResponse:
    """The redirect target is fixed by configuration; nothing from the request chooses it."""
    name = container.registry.get(provider).name  # unknown provider: 404
    session = await container.auth.authenticate(request)
    query = request.query_params
    result = {"status": "success", "provider": name.value}
    try:
        await container.connections.complete(
            name,
            state=query.get("state"),
            code=query.get("code"),
            error=query.get("error"),
            browser_nonce=request.cookies.get(COOKIE),
            session_user_id=None if session is None else session.id,
        )
    except IntegrationError as error:
        log.warning("oauth callback failed", extra={"provider": name, "error_code": error.code})
        result.update(status="error", error=error.code.value)
    except Exception:
        # The browser must land on the frontend, never on an internal error page.
        log.exception("oauth callback crashed", extra={"provider": name})
        result.update(status="error", error=ErrorCode.INTERNAL_ERROR.value)
    base = container.settings.app.frontend_callback_url
    separator = "&" if "?" in base else "?"
    redirect = RedirectResponse(f"{base}{separator}{urlencode(result)}", status_code=303)
    redirect.delete_cookie(COOKIE, path=_callback_path(name))
    return redirect


@router.get("/social-accounts")
async def list_accounts(user: UserDep, container: ContainerDep) -> list[AccountOut]:
    return [AccountOut.of(a) for a in await container.connections.list_accounts(user.id)]


@router.delete("/social-accounts/{account_id}", status_code=204)
async def delete_account(account_id: str, user: UserDep, container: ContainerDep) -> None:
    await container.connections.disconnect(user.id, account_id)


@router.post("/publish", status_code=201)
async def publish(
    body: PublishBody,
    response: Response,
    user: LimitedUserDep,
    container: ContainerDep,
    idempotency_key: Annotated[str | None, Header()] = None,
) -> JobOut:
    job, created = await container.publishing.create(
        user.id,
        idempotency_key or "",
        body.social_account_id,
        PublishRequest(**body.model_dump(exclude={"social_account_id"})),
    )
    if not created:
        response.status_code = 200
    return JobOut.of(job)


@router.get("/publish/{job_id}")
async def get_job(job_id: str, user: UserDep, container: ContainerDep) -> JobDetailOut:
    job, attempts = await container.publishing.get(user.id, job_id)
    return JobDetailOut(**JobOut.of(job).model_dump(), history=[AttemptOut.of(a) for a in attempts])


@router.get("/publish")
async def list_jobs(
    user: UserDep,
    container: ContainerDep,
    status: PublishStatus | None = None,
    provider: ProviderName | None = None,
    cursor: Annotated[str | None, Query(max_length=64)] = None,
    limit: Annotated[int, Query(ge=1, le=99)] = 25,
) -> JobPageOut:
    if cursor is not None and not cursor.isalnum():
        raise ValidationFailed("Invalid cursor.")
    jobs, more = await container.publishing.list_jobs(
        user.id,
        status=status,
        provider=provider,
        after_job_id=cursor,
        limit=limit,
    )
    return JobPageOut(
        items=[JobOut.of(j) for j in jobs], next_cursor=None if more is None else more.id
    )


@router.post("/publish/{job_id}/retry")
async def retry_job(job_id: str, user: LimitedUserDep, container: ContainerDep) -> JobOut:
    return JobOut.of(await container.publishing.retry(user.id, job_id))


@router.post("/publish/{job_id}/cancel")
async def cancel_job(job_id: str, user: UserDep, container: ContainerDep) -> JobOut:
    return JobOut.of(await container.publishing.cancel(user.id, job_id))
