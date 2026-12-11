"""Request dependencies."""

from typing import Annotated

from fastapi import Depends, HTTPException, Request

from integrations.api.auth import AuthenticatedUser
from integrations.bootstrap import Container


def get_container(request: Request) -> Container:
    container: Container = request.app.state.container
    return container


ContainerDep = Annotated[Container, Depends(get_container)]


async def current_user(request: Request, container: ContainerDep) -> AuthenticatedUser:
    """The only source of ``user_id``."""
    user = await container.auth.authenticate(request)
    if user is None:
        raise HTTPException(status_code=401)
    return user


UserDep = Annotated[AuthenticatedUser, Depends(current_user)]


async def rate_limited_user(user: UserDep, container: ContainerDep) -> AuthenticatedUser:
    if not await container.rate_limiter.allow(user.id):
        raise HTTPException(status_code=429)
    return user


LimitedUserDep = Annotated[AuthenticatedUser, Depends(rate_limited_user)]
