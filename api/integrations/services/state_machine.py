"""The job lifecycle."""

from integrations.errors import Conflict
from integrations.models import PublishStatus as S

ALLOWED: dict[S, frozenset[S]] = {
    S.SCHEDULED: frozenset({S.QUEUED, S.CANCELLED}),
    S.QUEUED: frozenset({S.IN_PROGRESS, S.CANCELLED}),
    S.IN_PROGRESS: frozenset(
        {S.PROCESSING, S.PUBLISHED, S.FAILED, S.QUEUED, S.NEEDS_RECONCILIATION}
    ),
    S.PROCESSING: frozenset({S.PROCESSING, S.PUBLISHED, S.FAILED, S.NEEDS_RECONCILIATION}),
    # The self-loop schedules the next check.
    S.NEEDS_RECONCILIATION: frozenset({S.NEEDS_RECONCILIATION, S.PUBLISHED, S.FAILED, S.QUEUED}),
    S.FAILED: frozenset({S.QUEUED}),
    S.PUBLISHED: frozenset(),
    S.CANCELLED: frozenset(),
}


def ensure_transition(current: S, new: S) -> None:
    """SCHEDULED/QUEUED to FAILED is not listed: only a revoked or disconnected account does
    that, through ``fail_waiting_for_account``."""
    if new not in ALLOWED[current]:
        raise Conflict(f"A job cannot move from {current} to {new}.")
