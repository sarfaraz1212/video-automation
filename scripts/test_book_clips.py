"""Tests for book/clips.py (the six Style clips: the sample narration, and each clip's row in the admin database). Run: python -I -X utf8 scripts\\test_book_clips.py"""
import json
import shutil
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg
from book import clips
from book.styles import ORDER


TMP = envcfg.load()["env"]["TMP"]   # once: loading the config is slow

class Clips(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="bc-", dir=TMP))
        self.db = self.tmp / "admin.db"
        con = sqlite3.connect(self.db)
        con.execute("PRAGMA synchronous = OFF")   # a throwaway file: the schema has ~40 tables, each created with its own fsync
        con.executescript((ROOT / "api" / "schema.sql").read_text(encoding="utf-8"))
        con.commit()
        con.close()

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_the_sample_narration_is_four_short_sentences_about_twenty_seconds(self):
        words = sum(len(s.split()) for s in clips.SAMPLE)
        self.assertEqual(len(clips.SAMPLE), 4)
        self.assertTrue(40 <= words <= 60, words)

    def test_a_clip_is_registered_as_a_book_run_with_the_non_commercial_mark(self):
        clips.register(self.db, "book-style-woodblock", "woodblock", str(self.tmp / "x"), 21.2, ok=True)
        clips.register(self.db, "book-style-woodblock", "woodblock", str(self.tmp / "x"), 21.2, ok=True)     # again: the same row
        con = sqlite3.connect(self.db)
        rows = con.execute("SELECT id, workspace, status, warnings_json, width, height FROM runs").fetchall()
        self.assertEqual(len(rows), 1)
        id_, ws, status, warn, w, h = rows[0]
        self.assertEqual((id_, ws, status, w, h), ("book-style-woodblock", "book", "ok", 1080, 1920))
        self.assertIn("non-commercial voice", json.loads(warn))

    def test_a_failed_clip_is_registered_as_failed(self):
        clips.register(self.db, "book-style-low-poly", "low-poly", str(self.tmp / "y"), None, ok=False)
        self.assertEqual(sqlite3.connect(self.db).execute("SELECT status FROM runs").fetchone()[0], "failed")

    def test_a_database_from_before_the_workspace_column_is_upgraded(self):
        old = self.tmp / "old.db"
        con = sqlite3.connect(old)
        con.executescript((ROOT / "api" / "schema.sql").read_text(encoding="utf-8").replace("  warnings_json TEXT NOT NULL DEFAULT '[]',\n  workspace TEXT NOT NULL DEFAULT 'sikh'\n", "  warnings_json TEXT NOT NULL DEFAULT '[]'\n"))
        con.commit()
        self.assertNotIn("workspace", [r[1] for r in con.execute("PRAGMA table_info(runs)")])
        con.close()
        clips.register(old, "book-style-paper-cut", "paper-cut", "x", 20.0, ok=True)
        self.assertEqual(sqlite3.connect(old).execute("SELECT workspace FROM runs").fetchone()[0], "book")

    def test_a_missing_database_gets_the_schema(self):
        fresh = self.tmp / "fresh.db"
        clips.register(fresh, "book-style-paper-cut", "paper-cut", "x", 20.0, ok=True)
        self.assertEqual(sqlite3.connect(fresh).execute("SELECT count(*) FROM runs").fetchone()[0], 1)

    def test_there_are_six_styles_to_make(self):
        self.assertEqual(len(ORDER), 6)


if __name__ == "__main__":
    unittest.main()
