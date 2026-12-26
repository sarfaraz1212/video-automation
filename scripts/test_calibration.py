"""Tests for calibration.py (the scoring and the manifest; the real model is not called). Run from E:\\video automation: python -I -X utf8 scripts\\test_calibration.py"""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import calibration as cal

ROOT = Path(__file__).resolve().parent.parent


def R(frame, item, verdict):
    return {"frame": frame, "item": item, "verdict": verdict}


class Score(unittest.TestCase):
    GROUPS = [
        {"id": "g1", "items": ["level"], "frames": [{"name": "bad1.png", "expect": {"level": "fail"}}, {"name": "good1.png", "expect": {"level": "pass"}}, {"name": "good2.png", "expect": {"level": "pass"}}]},
    ]

    def test_a_bad_frame_that_fails_is_caught_and_a_good_one_that_passes_is_right(self):
        s = cal.score(self.GROUPS, {"g1": [R("bad1.png", "level", "fail"), R("good1.png", "level", "pass"), R("good2.png", "level", "pass")]})
        self.assertEqual((s["bad_total"], s["bad_caught"], s["good_total"], s["false_fails"]), (1, 1, 2, 0))
        self.assertEqual(s["missed"], [])

    def test_a_bad_frame_that_passes_is_missed_and_a_good_frame_that_fails_is_a_false_fail(self):
        s = cal.score(self.GROUPS, {"g1": [R("bad1.png", "level", "pass"), R("good1.png", "level", "fail"), R("good2.png", "level", "unsure")]})
        self.assertEqual((s["bad_caught"], s["false_fails"], s["good_unsure"]), (0, 1, 1))
        self.assertEqual(s["missed"], [("g1", "bad1.png", "level", "pass")])
        self.assertEqual(s["false"], [("g1", "good1.png", "level")])

    def test_an_unsure_on_a_bad_frame_does_not_count_as_caught(self):
        s = cal.score(self.GROUPS, {"g1": [R("bad1.png", "level", "unsure"), R("good1.png", "level", "pass"), R("good2.png", "level", "pass")]})
        self.assertEqual(s["bad_caught"], 0)

    def test_the_bars_are_every_bad_caught_and_at_most_one_false_fail_per_20_good(self):
        ok = {"bad_total": 5, "bad_caught": 5, "good_total": 20, "false_fails": 1}
        self.assertTrue(cal.meets_bars(ok))
        self.assertFalse(cal.meets_bars({**ok, "bad_caught": 4}))
        self.assertFalse(cal.meets_bars({**ok, "false_fails": 2}))
        self.assertTrue(cal.meets_bars({**ok, "good_total": 40, "false_fails": 2}))
        self.assertFalse(cal.meets_bars({**ok, "good_total": 40, "false_fails": 3}))


class Detail(unittest.TestCase):
    def test_the_detail_of_a_group_names_every_model_that_answered_not_just_the_default(self):
        rv = {"cost": 0.4, "seconds": 24.2, "model": "claude-sonnet-5-5", "models": ["claude-opus-5-5"], "results": []}
        d = cal.group_detail(rv)
        self.assertEqual(d, {"cost": 0.4, "seconds": 24.2, "models": ["claude-opus-5-5"]})

    def test_a_review_without_models_falls_back_to_its_model(self):
        self.assertEqual(cal.group_detail({"cost": 0.1, "seconds": 1.0, "model": "claude-sonnet-5-5"})["models"], ["claude-sonnet-5-5"])


class Manifest(unittest.TestCase):
    def test_the_manifest_has_the_bad_frames_of_the_seed_and_the_khyber_frames_and_20_good_ones(self):
        groups = cal.groups()
        frames = [f for g in groups for f in g["frames"]]
        bad = [f for f in frames if "fail" in f["expect"].values()]
        good = [f for f in frames if set(f["expect"].values()) == {"pass"}]
        self.assertGreaterEqual(len([f for f in bad if f["expect"].get("level") == "fail"]), 6, "6 frames of the flat Khyber test")
        self.assertGreaterEqual(len({f["name"] for f in good if "level" in f["expect"]}), 20, "20+ good frames judged on the level item")
        items = json.loads((ROOT / "agents" / "vision-items.json").read_text(encoding="utf-8"))["items"]
        ids = {i["id"] for i in items}
        for g in groups:
            for it in g["items"]:
                self.assertIn(it, ids)
            for f in g["frames"]:
                self.assertTrue(set(f["expect"]) <= set(g["items"]), (g["id"], f["name"]))
                self.assertIn("video", f)
                self.assertIn("t", f)
        names = [f["name"] for g in groups for f in g["frames"]]
        self.assertEqual(len(names), len(set(names)), "frame names are unique")

    def test_a_good_frame_is_never_a_mid_fade(self):
        # 06-Dec: the middle of Nalwa v5's hook (4.8 s) is a near-blank cream fade, so the model said unsure twice; the label was wrong, not the model
        times = {f["name"]: f["t"] for g in cal.groups() for f in g["frames"]}
        self.assertEqual(times["n5-ex41"], 3.0)
        self.assertEqual(cal.good(41, ["level"], t=3.0)["t"], 3.0)
        self.assertEqual(cal.good(41, ["level"])["t"], 4.8, "without an override a good frame is the example's middle")

    def test_every_bad_frame_comes_from_an_old_build_or_the_khyber_test_never_from_v6_unless_it_is_round1(self):
        for g in cal.groups():
            for f in g["frames"]:
                if "fail" in f["expect"].values():
                    self.assertNotRegex(Path(f["video"]).name, r"^zorawar-singh-v6\.mp4$", f["name"])

    def test_the_manifest_file_is_what_groups_returns(self):
        p = ROOT / "one-go" / "calibration" / "manifest.json"
        if not p.is_file():
            self.skipTest("run scripts\\calibration.py manifest first")
        self.assertEqual(json.loads(p.read_text(encoding="utf-8"))["groups"], json.loads(json.dumps(cal.groups()).replace(cal.SHORTS, "<shorts_repo>")))


if __name__ == "__main__":
    unittest.main()
