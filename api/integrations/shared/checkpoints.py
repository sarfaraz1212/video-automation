"""Checkpoints are encrypted: a resumable upload URI works as a bearer credential."""

import json
from typing import Any

from pydantic import SecretStr

from integrations.models import PublishingJob
from integrations.shared.encryption import TokenCipher

_TABLE = "publishing_jobs"
_FIELD = "encrypted_checkpoint"


class CheckpointCodec:
    def __init__(self, cipher: TokenCipher) -> None:
        self._cipher = cipher

    def seal(self, job_id: str, checkpoint: dict[str, Any]) -> str:
        return self._cipher.encrypt(
            SecretStr(json.dumps(checkpoint)), table=_TABLE, row_id=job_id, field=_FIELD
        )

    def open(self, job: PublishingJob) -> dict[str, Any] | None:
        if job.encrypted_checkpoint is None:
            return None
        plain = self._cipher.decrypt(
            job.encrypted_checkpoint, table=_TABLE, row_id=job.id, field=_FIELD
        )
        value: dict[str, Any] = json.loads(plain.get_secret_value())
        return value
