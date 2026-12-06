"""Tests for run_all.py (the driver that chains brief -> research -> script -> approve -> video). Run: python -I -X utf8 scripts/test_run_all.py"""
import json, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import run_all as ra


class Driver(unittest.TestCase):
    def test_steps_in_order_with_the_brief_first(self):
        s = ra.steps("Zorawar Singh", 30, "YouTube Shorts", approve=True)
        self.assertEqual([x["name"] for x in s], ["brief", "research", "script", "video"])
        self.assertIn("save_brief.py", " ".join(s[0]["cmd"](None)))
        self.assertIn("--approve", s[3]["cmd"]("r1"))

    def test_without_approve_the_video_step_is_left_out(self):
        s = ra.steps("Zorawar Singh", 30, "YouTube Shorts", approve=False)
        self.assertEqual([x["name"] for x in s], ["brief", "research", "script"])

    def test_runs_each_step_and_passes_the_run_id_on(self):
        calls = []
        def fake(cmd, env):
            calls.append(cmd)
            return 0, json.dumps({"run_id": "r1", "status": "ok"})
        out = ra.drive(ra.steps("Z", 30, "YouTube Shorts", approve=True), runner=fake)
        self.assertEqual(len(calls), 4); self.assertEqual(out["run_id"], "r1"); self.assertEqual(out["failed"], None)
        self.assertIn("r1", calls[1])

    def test_stops_at_the_first_failure(self):
        def fake(cmd, env):
            if "research_agent.py" in " ".join(cmd):
                return 1, "boom"
            return 0, json.dumps({"run_id": "r1"})
        out = ra.drive(ra.steps("Z", 30, "YouTube Shorts", approve=True), runner=fake)
        self.assertEqual(out["failed"], "research"); self.assertEqual([r["name"] for r in out["done"]], ["brief"])

    def test_a_step_that_reports_needs_review_still_stops_the_chain(self):
        def fake(cmd, env):
            if "script_agent.py" in " ".join(cmd):
                return 0, json.dumps({"run_id": "r1", "status": "needs review", "problems": ["x"]})
            return 0, json.dumps({"run_id": "r1"})
        out = ra.drive(ra.steps("Z", 30, "YouTube Shorts", approve=True), runner=fake)
        self.assertEqual(out["failed"], "script")


if __name__ == "__main__":
    unittest.main()
