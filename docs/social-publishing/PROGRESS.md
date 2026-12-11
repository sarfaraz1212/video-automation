# Progress

All six phases are **implemented**. By the prompt's own done-when rules they are **not complete**,
because each required a pytest suite that was skipped at the user's request.

| Phase | Code | Checked against fakes |
|---|---|---|
| 1 Foundation | done | yes |
| 2 YouTube | done | upload, resume after 5xx, lost final response, quota, revoked grant |
| 3 Instagram | done | container flow, publish timeout, ERROR, EXPIRED |
| 4 Orchestration | done | idempotency, scheduling, retry, reconciliation, reclaim |
| 5 API and worker | done | routes, tenant isolation, rate limit, shutdown |
| 6 Hardening and docs | docs done | security probes in the smoke run; no security test suite |

## Outstanding blockers before production

1. No test suite. Start with the lists in the prompt's testing section.
2. Never run against Google or Meta. Test each flow with real test accounts.
3. D1 `meta.changes` accuracy is unverified; concurrency safety on D1 depends on it.
4. Google OAuth verification and API audit; Meta App Review.
5. The host must supply `AuthProvider` and a tenant-checking `AssetStore`.
6. Check the Instagram 10-minute settle rule (LIMITATIONS.md).
