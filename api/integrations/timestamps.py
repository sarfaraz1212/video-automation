"""The single timestamp and ID format used everywhere.

Timestamps are UTC ISO-8601 with microseconds and a ``Z`` suffix, so that string order
in SQL equals time order.
"""

import uuid
from collections.abc import Callable
from datetime import UTC, datetime

Clock = Callable[[], datetime]


def utc_now() -> datetime:
    return datetime.now(UTC)


def format_ts(value: datetime) -> str:
    if value.utcoffset() is None:
        raise ValueError("naive datetimes are not allowed")
    return value.astimezone(UTC).isoformat(timespec="microseconds").replace("+00:00", "Z")


def format_optional_ts(value: datetime | None) -> str | None:
    return None if value is None else format_ts(value)


def new_id() -> str:
    return uuid.uuid4().hex
