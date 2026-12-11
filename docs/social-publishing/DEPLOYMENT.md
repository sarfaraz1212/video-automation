# Deployment

Verify against the real provider sandboxes first (see PROGRESS.md, outstanding blockers).

## Processes

- **API:** `uvicorn --factory yourapp:create_api --no-access-log`, behind a TLS-terminating
  proxy. The proxy must not log callback query strings. Limit request body size there.
- **Worker:** your entry point calling `integrations.worker.run(container)`. Run it under a
  supervisor that restarts it. On SIGTERM it waits up to 25 s, then releases leases, so give it
  at least 35 s before SIGKILL.

Several workers are safe: claims are conditional updates. `WORKER_LEASE_SECONDS` must exceed the
longest single step (one upload chunk). Keep host clocks synchronised: leases compare timestamps.

## Database

**SQLite:** one host only. `python -m integrations.repositories.migrate /var/lib/app/publishing.db`.
Back up the file.

**Cloudflare D1:** run the three checks in LIMITATIONS.md first.

```bash
wrangler d1 create social-publishing      # note the database id
cp wrangler.toml.example wrangler.toml    # paste the id
wrangler d1 migrations apply social-publishing --remote
```

Then set `DATABASE_BACKEND=d1` and `D1_ACCOUNT_ID`, `D1_DATABASE_ID`, `D1_API_TOKEN` (a token
limited to D1). Every statement is one HTTPS call, so expect higher latency and check the
account's API rate limits against your polling interval.

## Queue options

| Option | Status | Notes |
|---|---|---|
| Database polling | implemented | Simple and durable. Polling cost grows with workers |
| Cloudflare Queues | not implemented | Pairs with D1. Keep the table as the source of truth |
| SQS | not implemented | Use delayed messages for retries; the visibility timeout is not the lease |
| Celery | not implemented | Needs a broker. Keep the conditional claim in the database |

A replacement implements `contracts.JobQueue` (`claim`, `release`).

## Secrets

Inject through the platform's secret manager, never an image or the repository. Keep encryption
keys apart from database backups. Use different keys and OAuth apps per environment. For
rotation see SECURITY.md.

## Rate limiting

The built-in limiter counts per process. Add edge rules (for example Cloudflare WAF) on
`/connect`, `/callback` and `/publish`.
