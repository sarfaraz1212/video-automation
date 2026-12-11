"""CLI: ``python -m integrations.rotate_keys``. Run again until nothing is skipped."""

import asyncio

from integrations.bootstrap import build_container
from integrations.shared.key_rotation import rotate_keys


async def _main() -> None:
    container = build_container()
    try:
        report = await rotate_keys(container.cipher, container.accounts, container.jobs)
    finally:
        await container.aclose()
    print(f"rotated={report.rotated} skipped={report.skipped}")


if __name__ == "__main__":
    asyncio.run(_main())
