"""Tests for book/stages.py (the staged, resumable Chapter video pipeline engine). Run: python -I -X utf8 scripts\\test_book_stages.py"""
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
from book import stages

NAMES = ["one", "two", "gate", "three"]


TMP = envcfg.load()["env"]["TMP"]   # once: loading the config is slow

class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="bs-", dir=TMP))
        self.db = str(self.tmp / "q.db")
        con = sqlite3.connect(self.db)
        con.execute("PRAGMA synchronous = OFF")   # a throwaway file: the schema has ~40 tables, each created with its own fsync
        con.executescript((ROOT / "api" / "schema.sql").read_text(encoding="utf-8"))
        con.execute("INSERT INTO runs (id, created, workspace) VALUES ('r1', 'now', 'book')")
        con.commit()
        con.close()
        self.calls = []
        self.fail = set()
        self.approved = False

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def fns(self):
        def make(name):
            def fn(ctx):
                self.calls.append(name)
                if name in self.fail:
                    raise RuntimeError(f"{name} broke")
                if name == "gate" and not self.approved:
                    raise stages.Gate("waiting for approval")
                return f"{name}.json"
            return fn
        return {n: make(n) for n in NAMES}

    def go(self, confirm=False):
        return stages.run(self.db, "r1", self.tmp, self.fns(), names=NAMES, confirm=confirm, log=lambda s: None)

    def rows(self):
        return {r["stage"]: r for r in stages.status(self.db, "r1", NAMES)}

    def statuses(self):
        return [self.rows()[n]["status"] for n in NAMES]


class Engine(unittest.TestCase if False else Case):
    def test_stages_run_in_order_and_each_saves_its_artifact_and_status(self):
        self.approved = True
        out = self.go()
        self.assertEqual(self.calls, NAMES)
        self.assertEqual(out["state"], "done")
        self.assertEqual(self.statuses(), ["done"] * 4)
        self.assertEqual(self.rows()["two"]["artifact"], "two.json")
        self.assertIsNotNone(self.rows()["two"]["finished"])
        self.assertGreaterEqual(self.rows()["two"]["seconds"], 0)

    def test_a_gate_pauses_the_run_and_the_next_run_resumes_at_it(self):
        out = self.go()
        self.assertEqual((out["state"], out["stage"]), ("waiting", "gate"))
        self.assertEqual(self.statuses(), ["done", "done", "waiting", "pending"])
        self.approved = True
        self.calls.clear()
        self.assertEqual(self.go()["state"], "done")
        self.assertEqual(self.calls, ["gate", "three"])                 # finished work is reused

    def test_a_failed_stage_stops_the_run_keeps_the_error_and_stays_failed_until_retry(self):
        self.approved = True
        self.fail = {"three"}
        out = self.go()
        self.assertEqual((out["state"], out["stage"]), ("failed", "three"))
        self.assertIn("three broke", self.rows()["three"]["error"])
        self.calls.clear()
        self.assertEqual(self.go()["state"], "failed")                  # nothing runs behind the user's back
        self.assertEqual(self.calls, [])

    def test_retry_reruns_only_that_stage_and_marks_the_later_finished_ones_stale(self):
        self.approved = True
        self.go()
        self.calls.clear()
        stages.retry(self.db, "r1", "two", names=NAMES)
        self.assertEqual(self.statuses(), ["done", "pending", "stale", "stale"])
        out = self.go()
        self.assertEqual((out["state"], out["stage"]), ("stale", "gate"))     # it stops before redoing later work: the user confirms
        self.assertEqual(self.calls, ["two"])
        self.assertEqual(self.rows()["two"]["retries"], 1)
        self.assertEqual(self.rows()["gate"]["artifact"], "gate.json")        # the stale stage's artifact is kept
        self.calls.clear()
        self.assertEqual(self.go(confirm=True)["state"], "done")
        self.assertEqual(self.calls, ["gate", "three"])

    def test_retrying_a_failed_stage_clears_the_error(self):
        self.approved = True
        self.fail = {"three"}
        self.go()
        self.fail = set()
        stages.retry(self.db, "r1", "three", names=NAMES)
        self.assertEqual(self.go()["state"], "done")
        self.assertIsNone(self.rows()["three"]["error"])

    def test_a_stage_left_running_by_a_dead_process_is_failed_as_interrupted(self):
        stages.init(self.db, "r1", NAMES)
        con = sqlite3.connect(self.db)
        con.execute("UPDATE chapter_video_stages SET status = 'running' WHERE stage = 'two'")
        con.commit()
        con.close()
        stages.recover(self.db, "r1")
        self.assertEqual(self.rows()["two"]["status"], "failed")
        self.assertIn("interrupted", self.rows()["two"]["error"])

    def test_the_run_row_follows_the_pipeline(self):
        self.go()
        con = sqlite3.connect(self.db)
        self.assertEqual(con.execute("SELECT status, stage FROM runs WHERE id = 'r1'").fetchone(), ("ok", "waiting at gate"))
        self.approved = True
        self.go()
        self.assertEqual(con.execute("SELECT status, stage FROM runs WHERE id = 'r1'").fetchone(), ("ok", "done"))
        self.fail = {"two"}
        stages.retry(self.db, "r1", "two", names=NAMES)
        self.go()
        self.assertEqual(con.execute("SELECT status, stage FROM runs WHERE id = 'r1'").fetchone(), ("failed", "two"))

    def test_the_pipeline_writes_a_heartbeat_the_api_can_read(self):
        self.approved = True
        self.go()
        beat = json.loads((self.tmp / "pipeline.json").read_text(encoding="utf-8"))
        self.assertIn("pid", beat)
        self.assertFalse(stages.alive(self.tmp, stale=90))              # it has finished: not running any more

    def test_a_beat_that_is_recent_counts_as_alive_and_an_old_one_does_not(self):
        import time
        stages.beat(self.tmp, running=True)
        self.assertTrue(stages.alive(self.tmp, stale=90))
        (self.tmp / "pipeline.json").write_text(json.dumps({"pid": 1, "beat": time.time() - 500, "running": True}), encoding="utf-8")
        self.assertFalse(stages.alive(self.tmp, stale=90))


if __name__ == "__main__":
    unittest.main()
