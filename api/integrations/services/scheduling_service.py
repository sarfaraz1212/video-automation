"""Promotes due SCHEDULED jobs. Runs inside the worker loop."""

from integrations.contracts import JobStore
from integrations.timestamps import Clock, utc_now


class SchedulingService:
    def __init__(self, jobs: JobStore, clock: Clock = utc_now) -> None:
        self._jobs = jobs
        self._clock = clock

    async def promote_due(self, limit: int = 100) -> int:
        now = self._clock()
        promoted = 0
        for job in await self._jobs.find_due_scheduled(now, limit):
            promoted += await self._jobs.promote_scheduled(job, now)
        return promoted
