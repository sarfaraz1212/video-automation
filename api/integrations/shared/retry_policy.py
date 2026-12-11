"""Exponential backoff with full jitter."""

import secrets
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta

from integrations.errors import IntegrationError

Uniform = Callable[[float, float], float]


@dataclass(frozen=True)
class RetryPolicy:
    base_seconds: float = 30.0
    factor: float = 2.0
    cap_seconds: float = 3600.0
    max_attempts: int = 5
    uniform: Uniform = secrets.SystemRandom().uniform

    def exhausted(self, failure_count: int) -> bool:
        return failure_count >= self.max_attempts

    def delay(self, failure_count: int) -> timedelta:
        ceiling = min(
            self.cap_seconds, self.base_seconds * self.factor ** max(failure_count - 1, 0)
        )
        return timedelta(seconds=self.uniform(0.0, ceiling))

    def next_attempt_at(
        self, error: IntegrationError, failure_count: int, now: datetime
    ) -> datetime:
        """A provider's ``retry_after`` (or quota reset) takes priority over backoff."""
        if error.retry_after is not None:
            return max(error.retry_after, now)
        return now + self.delay(failure_count)
