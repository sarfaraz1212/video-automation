"""Application factory and error handling.

Run: ``uvicorn --factory integrations.api.app:create_default_app --no-access-log``
"""

import logging
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from integrations.api.insights import router as insights_router
from integrations.api.routes import router
from integrations.bootstrap import Container, build_container
from integrations.errors import ErrorCode, IntegrationError
from integrations.logging import configure_logging

log = logging.getLogger(__name__)

_STATUS = {
    ErrorCode.RESOURCE_NOT_FOUND: 404,
    ErrorCode.VALIDATION_FAILED: 422,
    ErrorCode.MEDIA_REJECTED: 422,
    ErrorCode.OAUTH_STATE_INVALID: 400,
    ErrorCode.PERMISSION_DENIED: 403,
    ErrorCode.IDEMPOTENCY_CONFLICT: 409,
    ErrorCode.INVALID_TRANSITION: 409,
    ErrorCode.ACCOUNT_NOT_ACTIVE: 409,
    ErrorCode.RATE_LIMITED: 429,
    ErrorCode.CONFIGURATION_ERROR: 503,
    ErrorCode.STORAGE_UNAVAILABLE: 503,
    ErrorCode.DECRYPTION_FAILED: 500,
}
_HTTP_CODES = {401: "unauthorized", 404: "resource_not_found", 429: "rate_limited"}


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message}}, status_code=status)


async def _integration_error(request: Request, exc: Exception) -> Response:
    assert isinstance(exc, IntegrationError)  # noqa: S101 - narrows the type for mypy
    return _error(_STATUS.get(exc.code, 502), exc.code, exc.safe_message)


async def _validation_error(request: Request, exc: Exception) -> Response:
    # FastAPI's default response echoes the input back.
    return _error(422, ErrorCode.VALIDATION_FAILED, "The request is not valid.")


async def _http_error(request: Request, exc: Exception) -> Response:
    assert isinstance(exc, HTTPException)  # noqa: S101 - narrows the type for mypy
    code = _HTTP_CODES.get(exc.status_code, "request_failed")
    return _error(exc.status_code, code, code.replace("_", " ").capitalize() + ".")


def create_app(container: Container) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        yield
        await container.aclose()

    app = FastAPI(title="Social publishing", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.state.container = container

    @app.middleware("http")
    async def guard(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        try:
            response = await call_next(request)
        except Exception:
            log.exception("unhandled error")
            response = _error(500, ErrorCode.INTERNAL_ERROR, "Something went wrong.")
        response.headers["Cache-Control"] = "no-store"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    app.add_exception_handler(IntegrationError, _integration_error)
    app.add_exception_handler(RequestValidationError, _validation_error)
    app.add_exception_handler(HTTPException, _http_error)
    app.include_router(router)
    app.include_router(insights_router)
    return app


def create_default_app() -> FastAPI:
    """Rejects every request until the host supplies an AuthProvider."""
    container = build_container()
    configure_logging(container.settings.app.log_level)
    return create_app(container)
