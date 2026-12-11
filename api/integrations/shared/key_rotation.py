"""Re-encrypt stored values under the active key.

OAuth state verifiers are not rotated: they expire after 10 minutes, so keep a retired key
at least that long. Rows that change mid-run are counted as skipped; run again until zero.
"""

from dataclasses import dataclass

from integrations.models import SealedTokens, SocialAccount
from integrations.repositories.publishing_repository import PublishingRepository
from integrations.repositories.social_account_repository import SocialAccountRepository
from integrations.shared.encryption import TokenCipher
from integrations.timestamps import Clock, utc_now

BATCH = 100


@dataclass
class RotationReport:
    rotated: int = 0
    skipped: int = 0


def _reseal(cipher: TokenCipher, account: SocialAccount) -> SealedTokens:
    def again(stored: str, column: str) -> str:
        return cipher.reencrypt(stored, table="social_accounts", row_id=account.id, field=column)

    if account.encrypted_access_token is None:
        raise ValueError("account has no access token to rotate")
    refresh = account.encrypted_refresh_token
    return SealedTokens(
        access_token=again(account.encrypted_access_token, "encrypted_access_token"),
        refresh_token=None if refresh is None else again(refresh, "encrypted_refresh_token"),
        key_version=cipher.active_version,
    )


async def rotate_keys(
    cipher: TokenCipher,
    accounts: SocialAccountRepository,
    jobs: PublishingRepository,
    clock: Clock = utc_now,
) -> RotationReport:
    report = RotationReport()
    after = ""
    while batch := await accounts.list_not_on_key(cipher.active_version, after, BATCH):
        for account in batch:
            ok = await accounts.replace_ciphertexts(account, _reseal(cipher, account), clock())
            report.rotated += ok
            report.skipped += not ok
        after = batch[-1].id

    after = ""
    prefix = f"v{cipher.active_version}:"
    while job_batch := await jobs.list_checkpoints_not_on_key(prefix, after, clock(), BATCH):
        for job in job_batch:
            sealed = cipher.reencrypt(
                job.encrypted_checkpoint or "",
                table="publishing_jobs",
                row_id=job.id,
                field="encrypted_checkpoint",
            )
            ok = await jobs.replace_checkpoint(job, sealed, clock())
            report.rotated += ok
            report.skipped += not ok
        after = job_batch[-1].id
    return report
