# Check results (2026-12-10, Python 3.13.18)

**There is no pytest suite** (skipped at the user's request), so the Phase 6 `pytest` gate is not
met. Everything below ran against fakes, never a live provider.

| Command | Result |
|---|---|
| `mypy --strict integrations` | no issues in 63 source files |
| `ruff check .` | all checks passed |
| `ruff format --check .` | clean |
| `pip-audit` | no known vulnerabilities found |
| `python scripts/smoke_e2e.py` (clean install) | 56 checks ok, 0 failures |
| API and worker started as real processes | 401 without token, 200 with; worker exit 0 on SIGTERM |
| Forced shutdown with a running job | lease released with the latest job version |

`scripts/` is excluded from lint and type checks. Python 3.11 was not run; mypy and ruff target it.

## Not covered

Live Google, Meta or D1; two separate worker processes racing; token-expiry edge cases; most
individual error mappings; rotation interrupted by a live lease; the D1 executor beyond a fake
success, a malformed body and a 500.
