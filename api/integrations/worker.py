"""The worker process: ``python -m integrations.worker``.

A host with its own asset store writes a two-line entry point instead:
``asyncio.run(run(build_container(assets=MyAssetStore())))``.
"""

import asyncio
import logging
import signal
import sys
from collections.abc import Awaitable, Callable
from datetime import datetime, timedelta
from functools import partial

from integrations.bootstrap import Container, UnconfiguredAssetStore, build_container
from integrations.logging import configure_logging
from integrations.models import ClaimedJob
from integrations.services.job_runner import RunningJob

log = logging.getLogger(__name__)
MAINTENANCE_EVERY = timedelta(minutes=1)
SHUTDOWN_GRACE_SECONDS = 25.0


class Worker:
    def __init__(self, container: Container, grace_seconds: float = SHUTDOWN_GRACE_SECONDS) -> None:
        self._c = container
        self._grace = grace_seconds
        self._running: dict[asyncio.Task[None], RunningJob] = {}
        self._maintenance_due: datetime | None = None

    async def tick(self) -> int:
        """One poll: promote, maintain and start jobs. Returns how many were started."""
        await self._guard("scheduling", self._c.scheduling.promote_due)
        now = self._c.clock()
        if self._maintenance_due is None or now >= self._maintenance_due:
            self._maintenance_due = now + MAINTENANCE_EVERY
            await self._guard("reconciliation", self._c.reconciliation.run_once)
            await self._guard("token refresh", self._c.connections.refresh_expiring)
            await self._guard("state purge", lambda: self._c.states.purge_expired(now))
        free = self._c.settings.worker.concurrency - len(self._running)
        if free <= 0:
            return 0
        claimed = await self._c.queue.claim(free)
        for item in claimed:
            self._start(item)
        return len(claimed)

    def _start(self, claimed: ClaimedJob) -> None:
        running = RunningJob(claimed.job)
        task = asyncio.create_task(self._guard("job", lambda: self._c.runner.run(claimed, running)))
        self._running[task] = running
        task.add_done_callback(lambda t: self._running.pop(t, None))

    async def _guard(self, operation: str, action: Callable[[], Awaitable[object]]) -> None:
        try:
            await action()
        except Exception:
            # Process boundary: one failure must not stop the worker. An unfinished job's
            # lease expires and it is reconciled on the next claim.
            log.exception("worker operation failed", extra={"operation": operation})

    async def drain(self) -> None:
        """Wait for current steps, then release what is still running."""
        if not self._running:
            return
        _, pending = await asyncio.wait(set(self._running), timeout=self._grace)
        unfinished = [self._running[t] for t in pending if t in self._running]
        for task in pending:
            task.cancel()
        await asyncio.gather(*pending, return_exceptions=True)
        for running in unfinished:
            await self._guard("release", partial(self._c.queue.release, running.job))

    async def run(self, stop: asyncio.Event) -> None:
        interval = self._c.settings.worker.poll_interval_seconds
        while not stop.is_set():
            await self._guard("poll", self.tick)
            try:
                await asyncio.wait_for(stop.wait(), timeout=interval)
            except TimeoutError:
                continue
        await self.drain()


async def run(container: Container) -> None:
    configure_logging(container.settings.app.log_level)
    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for signum in (signal.SIGTERM, signal.SIGINT):
        try:
            loop.add_signal_handler(signum, stop.set)
        except NotImplementedError:  # Windows
            signal.signal(signum, lambda *_: loop.call_soon_threadsafe(stop.set))
    log.info("worker started")
    try:
        await Worker(container).run(stop)
    finally:
        await container.aclose()
        log.info("worker stopped")


def main() -> None:
    container = build_container()
    if isinstance(container.assets, UnconfiguredAssetStore):
        # Running would fail every job permanently.
        sys.exit("No AssetStore is configured. See README.md, 'Plugging in your application'.")
    asyncio.run(run(container))


if __name__ == "__main__":
    main()
