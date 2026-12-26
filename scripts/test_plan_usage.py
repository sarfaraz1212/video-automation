"""Tests for plan_usage: Claude usage noted at a video's start, middle and near its end, and the watcher started when it is high.
Run from E:\\video automation\\scripts: python -m unittest test_plan_usage"""

import json
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path

import plan_usage as pu

NOW = datetime(2026, 12, 24, 3, 0)


class Fixture(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.log = self.dir / "claude-usage.jsonl"
        self.log.write_text("\n".join(json.dumps(x) for x in (
            {"label": "scene RUN1 s01", "total_cost_usd": 1.5},
            {"label": "vision RUN1 s01 level", "total_cost_usd": 0.25},
            {"label": "scene OTHER s01", "total_cost_usd": 9.0},
            {"label": "scene RUN1 s02", "ok": False},
        )) + "\nnot json\n", encoding="utf-8")
        self.folder = self.dir / "RUN1"
        self.folder.mkdir()
        self.armed = []
        self.plan = {"session_pct": 30, "session_resets_at": "2026-12-24T05:30:00", "week_pct": 50, "week_resets_at": "2026-12-29T08:30:00"}

    def check(self, point, plan="same"):
        return pu.checkpoint("RUN1", point, self.folder, now=NOW, used=lambda: self.plan if plan == "same" else plan,
                             log=self.log, arm=self.armed.append)


class Spend(Fixture):
    def test_a_videos_spend_is_the_sum_of_its_own_claude_calls(self):
        self.assertEqual(pu.spent("RUN1", self.log), 1.75)
        self.assertEqual(pu.spent("NONE", self.log), 0)
        self.assertEqual(pu.spent("RUN1", self.dir / "missing.jsonl"), 0)


class Checkpoints(Fixture):
    def test_each_point_is_kept_in_the_run_folder_and_the_end_says_what_the_video_cost(self):
        self.check("start")
        self.plan = {**self.plan, "session_pct": 45, "week_pct": 53}
        self.check("middle")
        end = self.check("end")
        kept = json.loads((self.folder / "usage.json").read_text(encoding="utf-8"))
        self.assertEqual([p["point"] for p in kept], ["start", "middle", "end"])
        self.assertEqual(end["effect"], {"session_pct": 15, "week_pct": 3, "spent_usd": 0.0})   # spend so far was already 1.75 at the start
        self.assertEqual(kept[0]["spent_usd"], 1.75)

    def test_below_60_percent_no_watcher_is_started(self):
        self.assertIsNone(self.check("start")["level"])
        self.assertEqual(self.armed, [])

    def test_at_60_or_80_percent_the_watcher_is_started_for_the_reset(self):
        self.plan = {**self.plan, "session_pct": 61}
        self.assertEqual(self.check("middle")["level"], 60)
        self.plan = {**self.plan, "session_pct": 50, "week_pct": 85}   # the weekly figure counts too
        self.assertEqual(self.check("end")["level"], 80)
        self.assertEqual(len(self.armed), 2)
        self.assertEqual(self.armed[1], "2026-12-29T08:30:00")   # wakes for the limit that is high

    def test_unknown_plan_usage_still_records_the_spend_and_starts_no_watcher(self):
        got = self.check("start", plan=None)
        self.assertEqual((got["session_pct"], got["spent_usd"], got["level"]), (None, 1.75, None))
        self.assertEqual(self.armed, [])

    def test_a_stage_maps_to_its_point(self):
        self.assertEqual([pu.POINTS.get(s) for s in ("research done", "voice ready", "scenes built", "film ready")],
                         ["start", "middle", "end", None])


class PlanFile(Fixture):
    def test_plan_usage_is_read_from_its_file_only_while_fresh(self):
        f = self.dir / "plan-usage.json"
        f.write_text(json.dumps({**self.plan, "at": (NOW - timedelta(minutes=5)).isoformat()}), encoding="utf-8")
        self.assertEqual(pu.plan_used(f, now=NOW)["session_pct"], 30)
        f.write_text(json.dumps({**self.plan, "at": (NOW - timedelta(hours=2)).isoformat()}), encoding="utf-8")
        self.assertIsNone(pu.plan_used(f, now=NOW))   # an old figure is worse than none
        self.assertIsNone(pu.plan_used(self.dir / "missing.json", now=NOW))


if __name__ == "__main__":
    unittest.main()
