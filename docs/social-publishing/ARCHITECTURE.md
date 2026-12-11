# Architecture

Ports and adapters. The core (`models`, `contracts`, `errors`, `services/`) imports no provider,
web or HTTP code. `bootstrap.py` is the only place concrete classes are wired.

```mermaid
flowchart LR
  subgraph Driving
    API[FastAPI api/]
    W[worker.py]
  end
  subgraph Core
    S[services/]
    P[ports: SocialProvider, AccountStore, JobStore, OAuthStateStore, JobQueue]
    R[ProviderRegistry]
  end
  subgraph Adapters
    YT[youtube/]
    IG[instagram/]
    REPO[repositories/]
    EX[(SqlExecutor: SQLite or D1)]
  end
  HOST[Host app: AuthProvider, AssetStore]
  API --> S
  W --> S
  S --> P
  S --> R
  R --> YT
  R --> IG
  P -.implemented by.-> REPO
  REPO --> EX
  API --> HOST
  YT --> HOST
  IG --> HOST
```

## Job lifecycle

```mermaid
stateDiagram-v2
  [*] --> SCHEDULED
  [*] --> QUEUED
  SCHEDULED --> QUEUED: due
  SCHEDULED --> CANCELLED
  QUEUED --> CANCELLED
  QUEUED --> IN_PROGRESS: claimed
  IN_PROGRESS --> PROCESSING
  IN_PROGRESS --> PUBLISHED
  IN_PROGRESS --> FAILED
  IN_PROGRESS --> QUEUED: retryable
  IN_PROGRESS --> NEEDS_RECONCILIATION
  PROCESSING --> PROCESSING
  PROCESSING --> PUBLISHED
  PROCESSING --> FAILED
  PROCESSING --> NEEDS_RECONCILIATION
  NEEDS_RECONCILIATION --> PUBLISHED
  NEEDS_RECONCILIATION --> FAILED
  NEEDS_RECONCILIATION --> QUEUED: proven not posted
  FAILED --> QUEUED: manual retry
  SCHEDULED --> FAILED: account revoked or disconnected
  QUEUED --> FAILED: account revoked or disconnected
```

## How duplicates are avoided

Delivery is **at-least-once**. Exactly-once publishing is not claimed.

1. `UNIQUE(user_id, idempotency_key)` decides racing requests.
2. A lease claim is one conditional UPDATE on `version`.
3. Before a call that can create a post, the checkpoint records it (write-ahead). A stale
   worker cannot save it, so it cannot make the call.
4. After a crash or retry, `get_status` (read-only) runs before `publish`.
5. An unknown outcome goes to `NEEDS_RECONCILIATION`, never to a blind retry.

## Adding a provider

Add a `ProviderName` member and a package implementing `SocialProvider`, with an options model
and capabilities, then register it in `bootstrap.py`. The services do not change.
