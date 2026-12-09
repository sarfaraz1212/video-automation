CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  created TEXT NOT NULL,
  topic TEXT,
  refs_json TEXT NOT NULL DEFAULT '[]',
  length_s INTEGER,
  platform TEXT,
  platforms_json TEXT NOT NULL DEFAULT '[]',
  model TEXT NOT NULL DEFAULT 'sonnet',
  ratio TEXT,
  width INTEGER,
  height INTEGER,
  voice TEXT,
  stage TEXT NOT NULL DEFAULT 'brief saved',
  status TEXT NOT NULL DEFAULT 'ok',
  folder TEXT,
  warnings_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS sources (
  run_id TEXT NOT NULL,
  n INTEGER NOT NULL,
  kind TEXT,
  url TEXT,
  title TEXT,
  credibility TEXT,
  reason TEXT,
  file TEXT,
  chars INTEGER,
  user_reference INTEGER DEFAULT 0,
  error TEXT,
  method TEXT,
  open_questions_json TEXT DEFAULT '[]',
  PRIMARY KEY (run_id, n)
);

CREATE TABLE IF NOT EXISTS facts (
  run_id TEXT NOT NULL,
  source_n INTEGER,
  claim TEXT,
  date TEXT,
  people TEXT,
  place TEXT
);

CREATE TABLE IF NOT EXISTS artifacts (
  run_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  path TEXT,
  created TEXT,
  PRIMARY KEY (run_id, kind)
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  ts TEXT NOT NULL,
  stage TEXT,
  message TEXT
);

CREATE TABLE IF NOT EXISTS library_entries (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  names_json TEXT NOT NULL,
  card TEXT,
  approved_in TEXT,
  refs_json TEXT NOT NULL DEFAULT '[]',
  kit TEXT,
  updated TEXT
);

CREATE INDEX IF NOT EXISTS idx_runs_created ON runs(created DESC);
CREATE INDEX IF NOT EXISTS idx_events_run ON events(run_id, id);
CREATE INDEX IF NOT EXISTS idx_library_kind ON library_entries(kind);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  password_hash TEXT NOT NULL,
  created TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS run_steps (
  run_id TEXT NOT NULL,
  n INTEGER NOT NULL,
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  blurb TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  started TEXT,
  finished TEXT,
  until TEXT,
  PRIMARY KEY (run_id, n)
);

CREATE TABLE IF NOT EXISTS run_scripts (
  run_id TEXT PRIMARY KEY,
  script_json TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0,
  updated TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  run_id TEXT NOT NULL,
  model TEXT NOT NULL,
  points REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS run_research (
  run_id TEXT PRIMARY KEY,
  dossier TEXT NOT NULL,
  length_s INTEGER,
  open_questions_json TEXT NOT NULL DEFAULT '[]',
  created TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS run_cuts (
  run_id TEXT NOT NULL,
  key TEXT NOT NULL,
  length_s INTEGER NOT NULL,
  platforms_json TEXT NOT NULL DEFAULT '[]',
  script_json TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0,
  updated TEXT NOT NULL,
  PRIMARY KEY (run_id, key)
);

CREATE TABLE IF NOT EXISTS run_videos (
  run_id TEXT NOT NULL,
  key TEXT NOT NULL,
  length_s INTEGER NOT NULL,
  role TEXT NOT NULL DEFAULT 'cut',
  platforms_json TEXT NOT NULL DEFAULT '[]',
  script_json TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'drafted',
  updated TEXT NOT NULL,
  PRIMARY KEY (run_id, key)
);
