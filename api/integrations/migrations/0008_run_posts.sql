-- Where each pipeline video is posted. YouTube posts matched by hand (Instagram's are in ig_links), and posts taken down,
-- so a deleted or replaced post no longer counts as the video being on that platform.
CREATE TABLE IF NOT EXISTS yt_links (
    video_id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    url TEXT NOT NULL,
    posted_at TEXT NOT NULL,
    linked_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS yt_links_run ON yt_links (run_id);
CREATE TABLE IF NOT EXISTS removed_posts (
    provider TEXT NOT NULL,
    post_id TEXT NOT NULL,
    removed_at TEXT NOT NULL,
    PRIMARY KEY (provider, post_id)
);
