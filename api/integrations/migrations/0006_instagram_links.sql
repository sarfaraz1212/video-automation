-- Which pipeline video (a run in the main database) each Instagram post was made from.
CREATE TABLE IF NOT EXISTS ig_links (
    media_id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    linked_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ig_links_run ON ig_links (run_id);
