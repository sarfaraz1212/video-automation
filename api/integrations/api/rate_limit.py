"""Per-user rate limiting."""

import time
from collections.abc import Callable
from typing import Protocol


class RateLimiter(Protocol):
    async def allow(self, key: str) -> bool: ...


class InMemoryRateLimiter:
    """Token bucket. SINGLE INSTANCE ONLY: each process counts on its own. In production
    also rate limit at the edge (for example Cloudflare WAF rules)."""

    def __init__(
        self,
        capacity: int = 20,
        refill_per_second: float = 0.2,
        max_keys: int = 10_000,
        monotonic: Callable[[], float] = time.monotonic,
    ) -> None:
        self._capacity = capacity
        self._refill = refill_per_second
        self._max_keys = max_keys
        self._now = monotonic
        self._buckets: dict[str, tuple[float, float]] = {}

    async def allow(self, key: str) -> bool:
        now = self._now()
        tokens, updated = self._buckets.pop(key, (float(self._capacity), now))
        tokens = min(self._capacity, tokens + (now - updated) * self._refill)
        allowed = tokens >= 1
        self._buckets[key] = (tokens - 1 if allowed else tokens, now)
        if len(self._buckets) > self._max_keys:
            del self._buckets[next(iter(self._buckets))]  # least recently used
        return allowed
