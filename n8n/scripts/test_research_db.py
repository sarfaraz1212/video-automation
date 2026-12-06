"""Tests for research_db.py (the read-only lookup tool the script writer runs). Run: python -I -X utf8 scripts/test_research_db.py"""
import os, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import db, research_db as rdb

BRIEF = {"run_id": "r1", "created": "2026-12-05T10:00:00", "topic": "Zorawar Singh", "references": [], "length_s": 120,
         "platform": "YouTube Shorts", "ratio": "9:16", "width": 1080, "height": 1920, "voice": "omnivoice", "folder": "X", "warnings": []}
SRC = [{"n": 1, "kind": "page", "url": "https://a", "title": "Zorawar - Wikipedia", "credibility": "high", "reason": "encyclopedia",
        "file": "raw/01-a.md", "chars": 900, "user_reference": True,
        "digest": {"facts": [{"claim": "Entered Ladakh", "date": "1834", "people": ["Zorawar Singh"], "place": "Leh, Ladakh"},
                             {"claim": "Won at Taklakot", "date": "1841", "people": [], "place": "Taklakot"}],
                   "open_questions": ["Who held Toyo?"]}},
       {"n": 2, "kind": "youtube", "url": "https://y", "title": "Y", "credibility": "medium", "file": "transcripts/02-y.md", "method": "Whisper"}]


class Tool(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.TemporaryDirectory(); self.path = Path(self.d.name) / "runs.db"
        c = db.connect(self.path); db.upsert_run(c, BRIEF); db.save_sources(c, "r1", SRC)
        db.upsert_run(c, {**BRIEF, "run_id": "r2", "topic": "Hari Singh Nalwa"})
        db.save_sources(c, "r2", [{"n": 1, "kind": "page", "url": "https://n", "title": "Nalwa", "credibility": "high",
                                   "digest": {"facts": [{"claim": "Took Peshawar", "date": "1834", "people": ["Hari Singh"], "place": "Peshawar"}]}}])
        c.close()
        self.con = rdb.ro_connect(self.path)
    def tearDown(self):
        self.con.close(); self.d.cleanup()

    def test_runs(self):
        out = rdb.cmd_runs(self.con)
        self.assertIn("r1", out); self.assertIn("Zorawar Singh", out); self.assertIn("r2", out)

    def test_sources_show_file_and_credibility(self):
        out = rdb.cmd_sources(self.con, "r1")
        for s in ("#1", "high", "raw/01-a.md", "https://a", "#2", "transcripts/02-y.md", "Whisper"):
            self.assertIn(s, out)

    def test_facts_all_and_by_source(self):
        out = rdb.cmd_facts(self.con, "r1")
        self.assertIn("Entered Ladakh", out); self.assertIn("Leh, Ladakh", out); self.assertIn("Zorawar Singh", out); self.assertIn("1841", out)
        self.assertNotIn("Took Peshawar", out)                      # another run's fact
        self.assertEqual(rdb.cmd_facts(self.con, "r1", source=2).strip(), "(no facts)")

    def test_questions(self):
        self.assertIn("Who held Toyo?", rdb.cmd_questions(self.con, "r1"))

    def test_search_one_run_and_all_runs(self):
        one = rdb.cmd_search(self.con, "ladakh", "r1")
        self.assertIn("Entered Ladakh", one); self.assertNotIn("Peshawar", one)
        everywhere = rdb.cmd_search(self.con, "1834")
        self.assertIn("Entered Ladakh", everywhere); self.assertIn("Took Peshawar", everywhere); self.assertIn("r2", everywhere)
        self.assertIn("no match", rdb.cmd_search(self.con, "zzzz"))

    def test_is_read_only(self):
        import sqlite3
        with self.assertRaises(sqlite3.OperationalError):
            self.con.execute("DELETE FROM facts")

    def test_command_line(self):
        here = Path(__file__).resolve().parent
        env = {**os.environ, "VP_DB": str(self.path)}
        r = subprocess.run([sys.executable, "-I", "-X", "utf8", str(here / "research_db.py"), "facts", "r1", "--source", "1"],
                           capture_output=True, env=env, encoding="utf-8")
        self.assertEqual(r.returncode, 0, r.stderr); self.assertIn("Won at Taklakot", r.stdout)
        r = subprocess.run([sys.executable, "-I", "-X", "utf8", str(here / "research_db.py"), "nonsense"], capture_output=True, env=env, encoding="utf-8")
        self.assertNotEqual(r.returncode, 0)
        r = subprocess.run([sys.executable, "-I", "-X", "utf8", str(here / "research_db.py"), "sources", "nope"], capture_output=True, env=env, encoding="utf-8")
        self.assertIn("no run", r.stdout.lower() + r.stderr.lower())


if __name__ == "__main__":
    unittest.main()
