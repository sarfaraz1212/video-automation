-- Reads we make against a provider's API each Pacific day (uploads are counted from publishing_attempts).
CREATE TABLE api_usage (
    day      TEXT NOT NULL,
    provider TEXT NOT NULL,
    units    INTEGER NOT NULL DEFAULT 0,
    calls    INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, provider)
);

-- A job that re-uploads a video that already went out. One row per job.
CREATE TABLE publish_links (
    job_id         TEXT PRIMARY KEY NOT NULL REFERENCES publishing_jobs (id),
    old_post_id    TEXT NOT NULL,
    delete_old     INTEGER NOT NULL DEFAULT 0,
    old_deleted_at TEXT,
    created_at     TEXT NOT NULL
);

CREATE INDEX idx_links_old ON publish_links (old_post_id);
