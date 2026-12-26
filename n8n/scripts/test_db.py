"""Tests for db.py. Run: python -I -X utf8 scripts/test_db.py"""
import sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import db

BRIEF = {"run_id": "r1", "created": "2026-12-05T10:00:00", "topic": "जोरावर", "references": ["https://a"], "length_s": 120,
         "platform": "YouTube Shorts", "ratio": "9:16", "width": 1080, "height": 1920, "voice": "omnivoice", "folder": "X", "warnings": []}
SRC = [{"n": 1, "kind": "page", "url": "https://a", "title": "A", "credibility": "high", "reason": "ok", "file": "raw/01-a.md", "chars": 10,
        "user_reference": True, "digest": {"facts": [{"claim": "Born in Kahlur", "date": "1786", "people": ["Zorawar"], "place": "Kahlur"}],
                                           "open_questions": ["q?"]}},
       {"n": 2, "kind": "youtube", "url": "https://y", "title": "Y", "credibility": "medium", "error": "transcript failed"}]


class T(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.TemporaryDirectory(); self.con = db.connect(Path(self.d.name) / "runs.db")
    def tearDown(self):
        self.con.close(); self.d.cleanup()

    def test_save_and_read_run(self):
        db.upsert_run(self.con, BRIEF)
        r = db.get_run(self.con, "r1")
        self.assertEqual((r["topic"], r["voice"], r["stage"], r["references"]), ("जोरावर", "omnivoice", "brief saved", ["https://a"]))

    def test_upsert_twice_keeps_one_row(self):
        db.upsert_run(self.con, BRIEF); db.upsert_run(self.con, {**BRIEF, "topic": "new"})
        self.assertEqual(len(db.list_runs(self.con)), 1); self.assertEqual(db.get_run(self.con, "r1")["topic"], "new")

    def test_stage_and_events(self):
        db.upsert_run(self.con, BRIEF)
        db.set_stage(self.con, "r1", "research done", "ok", "9 sources")
        r = db.get_run(self.con, "r1")
        self.assertEqual((r["stage"], r["status"]), ("research done", "ok"))
        ev = db.get_events(self.con, "r1")
        self.assertEqual([e["stage"] for e in ev], ["brief saved", "research done"]); self.assertEqual(ev[-1]["message"], "9 sources")

    def test_the_usage_checkpoints_are_taken_at_their_stages(self):
        folder = Path(self.d.name) / "r1"
        folder.mkdir()
        db.upsert_run(self.con, {**BRIEF, "folder": str(folder)})
        db.set_stage(self.con, "r1", "script drafted", "ok")
        self.assertFalse((folder / "usage.json").exists())
        db.set_stage(self.con, "r1", "voice ready", "ok")
        import json
        self.assertEqual([n["point"] for n in json.loads((folder / "usage.json").read_text(encoding="utf-8"))], ["middle"])

    def test_sources_and_facts(self):
        db.upsert_run(self.con, BRIEF); db.save_sources(self.con, "r1", SRC)
        s = db.get_sources(self.con, "r1")
        self.assertEqual([x["n"] for x in s], [1, 2]); self.assertEqual(s[1]["error"], "transcript failed"); self.assertTrue(s[0]["user_reference"])
        f = db.get_facts(self.con, "r1")
        self.assertEqual((f[0]["claim"], f[0]["date"], f[0]["people"], f[0]["source_n"]), ("Born in Kahlur", "1786", "Zorawar", 1))
        db.save_sources(self.con, "r1", SRC[:1])   # saving again replaces, never doubles
        self.assertEqual(len(db.get_sources(self.con, "r1")), 1); self.assertEqual(len(db.get_facts(self.con, "r1")), 1)

    def test_save_sources_survives_loose_fact_types(self):
        loose = {"claim": None, "date": 1834, "people": "Zorawar Singh", "place": ["Leh", "Ladakh"]}
        odd = {"claim": ["a", "b"], "date": None, "people": ["A", 7, None], "place": 3.5}
        src = [{"n": 1, "kind": "page", "url": "https://a", "digest": {"facts": [loose, odd, None, "bare"], "open_questions": None}}]
        db.upsert_run(self.con, BRIEF); db.save_sources(self.con, "r1", src)
        f = db.get_facts(self.con, "r1")
        self.assertEqual((f[0]["date"], f[0]["people"], f[0]["place"]), ("1834", "Zorawar Singh", "Leh, Ladakh"))
        self.assertEqual((f[1]["claim"], f[1]["people"], f[1]["place"]), ("a, b", "A, 7", "3.5"))
        self.assertEqual(len(f), 3)   # None dropped, the bare string kept as a claim
        self.assertEqual(db.get_sources(self.con, "r1")[0]["open_questions"], [])

    def test_artifacts_replace_same_kind(self):
        db.upsert_run(self.con, BRIEF)
        db.add_artifact(self.con, "r1", "script", "script/script.md"); db.add_artifact(self.con, "r1", "script", "script/script-v2.md")
        a = db.get_artifacts(self.con, "r1")
        self.assertEqual([(x["kind"], x["path"]) for x in a], [("script", "script/script-v2.md")])

    def test_list_runs_newest_first(self):
        db.upsert_run(self.con, BRIEF); db.upsert_run(self.con, {**BRIEF, "run_id": "r2", "created": "2026-12-06T10:00:00"})
        self.assertEqual([r["id"] for r in db.list_runs(self.con)], ["r2", "r1"])


if __name__ == "__main__":
    unittest.main()
