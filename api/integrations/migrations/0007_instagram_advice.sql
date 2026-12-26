-- Suggestions for the next videos, written by Claude from the reels' numbers after a sync.
CREATE TABLE IF NOT EXISTS ig_advice (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id TEXT NOT NULL,
    sync_id INTEGER,
    created_at TEXT NOT NULL,
    finished_at TEXT,
    status TEXT NOT NULL,         -- running | done | failed
    data TEXT,                    -- JSON: summary, working, fix, try_next, confidence
    message TEXT
);
CREATE INDEX IF NOT EXISTS ig_advice_account ON ig_advice (account_id, id);
