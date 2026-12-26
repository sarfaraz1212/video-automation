-- Instagram analytics. Sync (a button in the admin) reads Instagram once and writes here; the dashboard reads only these
-- tables, so opening it never calls Instagram. Every sync is kept, for trends and later suggestions.

-- One row per press of Sync.
CREATE TABLE ig_syncs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id  TEXT NOT NULL,
    started_at  TEXT NOT NULL,
    finished_at TEXT,
    status      TEXT NOT NULL,            -- running | done | partial | failed
    calls       INTEGER NOT NULL DEFAULT 0,
    usage_pct   INTEGER,                  -- the highest figure in Instagram's X-Business-Use-Case-Usage header
    message     TEXT
);

-- The account as it was at one sync: profile, totals for the last 7 and 30 days, audience, followers online by hour.
CREATE TABLE ig_snapshots (
    sync_id      INTEGER PRIMARY KEY NOT NULL REFERENCES ig_syncs (id),
    account_id   TEXT NOT NULL,
    taken_at     TEXT NOT NULL,
    profile      TEXT NOT NULL,           -- JSON
    totals_7d    TEXT,
    totals_30d   TEXT,
    demographics TEXT,
    online       TEXT
);

-- Day-by-day figures Instagram gives as a series (reach, follower_count): one row per day and metric, updated in place.
CREATE TABLE ig_days (
    account_id TEXT NOT NULL,
    day        TEXT NOT NULL,
    metric     TEXT NOT NULL,
    value      INTEGER NOT NULL,
    PRIMARY KEY (account_id, day, metric)
);

-- Every post and reel, with its latest public counts.
CREATE TABLE ig_media (
    media_id     TEXT PRIMARY KEY NOT NULL,
    account_id   TEXT NOT NULL,
    caption      TEXT,
    product      TEXT,                    -- REELS | FEED | STORY
    media_type   TEXT,                    -- VIDEO | IMAGE | CAROUSEL_ALBUM
    permalink    TEXT,
    thumbnail    TEXT,                    -- Instagram's CDN address; it expires after some days and is renewed by each sync
    posted_at    TEXT NOT NULL,
    last_stat_at TEXT
);

-- A post's insights at one sync: the history each reel's trend and suggestions are built from.
CREATE TABLE ig_media_stats (
    media_id      TEXT NOT NULL REFERENCES ig_media (media_id),
    sync_id       INTEGER NOT NULL REFERENCES ig_syncs (id),
    taken_at      TEXT NOT NULL,
    views         INTEGER,
    reach         INTEGER,
    likes         INTEGER,
    comments      INTEGER,
    shares        INTEGER,
    saves         INTEGER,
    interactions  INTEGER,
    avg_watch_ms  INTEGER,
    watch_ms      INTEGER,
    skip_rate     REAL,
    PRIMARY KEY (media_id, sync_id)
);

CREATE INDEX idx_ig_media_account ON ig_media (account_id, posted_at);
CREATE INDEX idx_ig_stats_media ON ig_media_stats (media_id, taken_at);
