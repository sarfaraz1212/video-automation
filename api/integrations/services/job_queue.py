"""``JobQueue`` implemented by polling the jobs table."""

from datetime import timedelta

from integrations.contracts import JobStore
from integrations.models import ClaimedJob, PublishingJob
from integrations.timestamps import Clock, utc_now


class DbPollingQueue:
    def __init__(
        self, jobs: JobStore, owner: str, lease: timedelta, clock: Clock = utc_now
    ) -> None:
        self._jobs = jobs
        self._owner = owner
        self._lease = lease
        self._clock = clock

    async def claim(self, limit: int) -> list[ClaimedJob]:
        now = self._clock()
        claimed: list[ClaimedJob] = []
        # Look at a few extra rows, since other workers race for the same ones.
        for job in await self._jobs.find_claimable(now, limit * 2):
            if len(claimed) >= limit:
                break
            won = await self._jobs.claim(job, self._owner, now + self._lease, now)
            if won is not None:
                claimed.append(won)
        return claimed

    async def release(self, job: PublishingJob) -> None:
        await self._jobs.release_lease(job, self._clock())
