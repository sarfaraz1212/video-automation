-- The retention graph Instagram shows in its app but not in its API: a screenshot the user uploads, one per reel.
CREATE TABLE IF NOT EXISTS ig_retention (
    media_id TEXT PRIMARY KEY REFERENCES ig_media (media_id),
    image TEXT NOT NULL,          -- data: URL (PNG, JPEG or WebP)
    taken_at TEXT NOT NULL
);
