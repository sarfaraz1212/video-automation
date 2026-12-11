"""Tests for make_film.py (the finish in one command). Run from E:\\video automation: python -I -X utf8 scripts\\test_make_film.py"""
import json, os, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import make_film as mf

BUILD_DATA = {
    "film": "t", "total": 20, "fps": 30, "order": ["a", "b"],
    "seams": [{"t": 10.0, "kind": "scene", "from": "a", "to": "b"}, {"t": 4.0, "kind": "shot", "scene": "a", "from": "A", "to": "B"}],
    "scenes": [
        {"id": "a", "off": 0, "dur": 10, "shots": [{"name": "A", "sid": "a-A", "t0": 0, "t1": 4, "kind": "shot"}, {"name": "B", "sid": "a-B", "t0": 4, "t1": 10, "kind": "shot"}],
         "transitions": [{"kind": "whip", "t": 4.0, "from": "a-A", "to": "a-B"}, {"kind": "gust", "t": 6.5}]},
        {"id": "b", "off": 10, "dur": 10, "shots": [{"name": "C", "sid": "b-C", "t0": 0, "t1": 10, "kind": "shot"}], "transitions": []},
    ],
}


class AtList(unittest.TestCase):
    def test_shot_starts_plus_a_third_of_a_second_are_in(self):
        at = mf.at_list(BUILD_DATA)
        for t in (0.3, 4.3, 10.3):
            self.assertIn(t, at)

    def test_shot_middles_seams_and_whip_midpoints_are_in(self):
        at = mf.at_list(BUILD_DATA)
        for t in (2.0, 7.0, 15.0):                  # middles of A, B, C
            self.assertIn(t, at)
        for t in (4.0, 10.0):                       # the seams
            self.assertIn(t, at)
        self.assertTrue(any(3.9 < t < 4.3 and t not in (4.0, 4.3) for t in at), at)   # inside the whip (it runs 4.0-0.17 .. 4.0+0.22)

    def test_sorted_unique_and_inside_the_film(self):
        at = mf.at_list(BUILD_DATA)
        self.assertEqual(at, sorted(set(at)))
        self.assertTrue(all(0 < t < 20 for t in at))


EBU = """
[Parsed_ebur128_0 @ 000001] Summary:

  Integrated loudness:
    I:         -13.1 LUFS
    Threshold: -23.5 LUFS

  Loudness range:
    LRA:         6.0 LU

  True peak:
    Peak:       -0.4 dBFS
"""


class CheckFindings(unittest.TestCase):
    ERR = {"code": "contrast_aa_failure", "severity": "error", "message": "Contrast is 1.03:1", "time": 0.3, "text": "भारत का नेपोलियन?"}

    def report(self, *errs, ok=False):
        return {"ok": ok, "contrast": {"findings": list(errs)}, "layout": {"findings": [{"code": "container_overflow", "severity": "warning"}, {"code": "container_overflow", "severity": "info"}]}}

    def test_errors_are_returned_with_their_category_and_warnings_counted(self):
        errors, warnings, waived = mf.check_findings(self.report(self.ERR))
        self.assertEqual((len(errors), warnings, waived), (1, 1, []))
        self.assertEqual(errors[0]["category"], "contrast")

    def test_a_waiver_on_code_and_text_moves_the_error_to_waived(self):
        w = [{"code": "contrast_aa_failure", "text": "भारत का नेपोलियन?", "reason": "cream title with a dark glow, read by eye"}]
        errors, warnings, waived = mf.check_findings(self.report(self.ERR), w)
        self.assertEqual(errors, [])
        self.assertEqual(len(waived), 1)
        self.assertEqual(waived[0]["reason"], "cream title with a dark glow, read by eye")

    def test_a_waiver_for_another_text_does_not_hide_the_error(self):
        w = [{"code": "contrast_aa_failure", "text": "something else", "reason": "x"}]
        errors, _, waived = mf.check_findings(self.report(self.ERR), w)
        self.assertEqual((len(errors), waived), (1, []))

    def test_a_waiver_without_a_text_covers_the_whole_code(self):
        errors, _, waived = mf.check_findings(self.report(self.ERR), [{"code": "contrast_aa_failure", "reason": "all outlined"}])
        self.assertEqual((errors, len(waived)), ([], 1))

    def test_ok_false_with_every_error_waived_is_not_an_error_but_ok_false_with_no_findings_is(self):
        w = [{"code": "contrast_aa_failure", "reason": "r"}]
        self.assertEqual(mf.check_findings(self.report(self.ERR), w)[0], [])
        errors, _, _ = mf.check_findings(self.report())
        self.assertEqual(errors[0]["code"], "not_ok")

    def test_a_waiver_needs_a_code_and_a_reason(self):
        for bad in ([{"code": "contrast_aa_failure"}], [{"reason": "r"}], [{"code": "contrast_aa_failure", "reason": "  "}]):
            with self.assertRaises(ValueError):
                mf.check_findings(self.report(self.ERR), bad)


class Thin(unittest.TestCase):
    def test_a_short_list_is_left_alone(self):
        self.assertEqual(mf.thin([1.0, 2.0, 3.0], 10), [1.0, 2.0, 3.0])

    def test_a_long_list_is_cut_to_n_evenly_and_keeps_the_first_and_the_last(self):
        ts = [float(i) for i in range(100)]
        out = mf.thin(ts, 10)
        self.assertEqual(len(out), 10)
        self.assertEqual((out[0], out[-1]), (0.0, 99.0))
        self.assertEqual(out, sorted(out))

    def test_none_or_zero_means_no_limit(self):
        self.assertEqual(len(mf.thin([float(i) for i in range(50)], None)), 50)
        self.assertEqual(len(mf.thin([float(i) for i in range(50)], 0)), 50)


class Budget(unittest.TestCase):
    def test_a_budget_in_ms_seconds_or_minutes(self):
        self.assertEqual(mf.budget_seconds("90s"), 90)
        self.assertEqual(mf.budget_seconds("8m"), 480)
        self.assertEqual(mf.budget_seconds(120000), 120)
        self.assertEqual(mf.budget_seconds("45000"), 45)

    def test_a_budget_under_the_30_seconds_hyperframes_allows_is_refused(self):
        with self.assertRaises(ValueError):
            mf.budget_seconds("10s")


class Loudness(unittest.TestCase):
    def test_parses_integrated_and_true_peak(self):
        self.assertEqual(mf.parse_ebur128(EBU), (-13.1, -0.4))

    def test_no_summary_is_an_error(self):
        with self.assertRaises(ValueError):
            mf.parse_ebur128("nothing here")

    def test_gain_brings_the_film_to_minus_14_5(self):
        g, lim = mf.plan_gain(-13.1, -0.4)
        self.assertAlmostEqual(g, -1.4, places=2)
        self.assertFalse(lim)                       # -0.4 - 1.4 = -1.8 dBTP, under the ceiling

    def test_a_quiet_film_that_would_clip_gets_the_limiter(self):
        g, lim = mf.plan_gain(-16.0, -1.2)
        self.assertAlmostEqual(g, 1.5, places=2)
        self.assertTrue(lim)                        # -1.2 + 1.5 = +0.3 dBTP

    def test_inside_the_window_the_check_passes_outside_it_fails(self):
        self.assertTrue(mf.loudness_ok(-14.5, -2.2))
        self.assertTrue(mf.loudness_ok(-14.05, -1.0))
        self.assertFalse(mf.loudness_ok(-13.2, -2.0))
        self.assertFalse(mf.loudness_ok(-14.5, -0.8))


def fake_film(tmp, check_ok=True):
    film = Path(tmp) / "film"
    (film / "project").mkdir(parents=True)
    (film / "film.json").write_text(json.dumps({"id": "t", "total": 20, "voice": "elevenlabs"}), encoding="utf-8")
    (film / "narration").mkdir()
    return film


class Flow(unittest.TestCase):
    """The steps in order with a stand-in for every external program."""

    def make(self, fail_on=None, check_errors=0, loud=(-13.1, -0.4)):
        calls = []

        def runner(cmd, cwd=None, env=None):
            joined = " ".join(str(c) for c in cmd)
            calls.append(joined)
            film = self.film
            if "build.mjs" in joined:
                where = Path(cmd[cmd.index("--out") + 1])
                where.mkdir(exist_ok=True)
                (where / "build-data.json").write_text(json.dumps(BUILD_DATA), encoding="utf-8")
                (where / "build-report.json").write_text(json.dumps({"problems": []}), encoding="utf-8")
                rc, out = 0, "0 problems"
            elif "ffprobe" in joined:
                rc, out = 0, "20.000"
            elif " check " in joined:
                bad = [{"code": "contrast_aa_failure", "severity": "error", "message": "Contrast is 2.87:1; WCAG AA requires 3:1.", "time": 49.444, "text": "फिर लेह में"}] * check_errors
                rc, out = 0, json.dumps({"ok": check_errors == 0, "lint": {"ok": True, "errorCount": 0, "findings": [{"code": "composition_file_too_large", "severity": "warning"}]},
                                         "contrast": {"ok": check_errors == 0, "errorCount": check_errors, "findings": bad}, "saved": {"id": "x"}})
            elif " render " in joined:
                out_path = Path(cmd[cmd.index("-o") + 1]); out_path.parent.mkdir(parents=True, exist_ok=True); out_path.write_bytes(b"raw")
                rc, out = 0, "rendered"
            elif "ebur128" in joined:
                rc, out = 0, EBU.replace("-13.1", str(loud[0])).replace("-0.4", str(loud[1]))
            elif "verify_sync.py" in joined:
                Path(cmd[-1]).write_text(json.dumps({"timed_words": 300, "script_words": 383, "median_abs_delta": 0.03, "p95_abs_delta": 0.5, "misses": [], "lines": []}), encoding="utf-8")
                rc, out = 0, "ok"
            elif "-af" in joined and "volume=" in joined:
                Path(cmd[-1]).write_bytes(b"leveled"); rc, out = 0, ""
            else:
                if cmd and str(cmd[-1]).endswith((".jpg", ".png", ".mp4")):
                    Path(cmd[-1]).parent.mkdir(parents=True, exist_ok=True); Path(cmd[-1]).write_bytes(b"x")
                rc, out = 0, ""
            if fail_on and fail_on in joined:
                rc = 1
            return rc, out
        return runner, calls

    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="mf-", dir=envcfg.load()["env"]["TMP"])
        self.film = fake_film(self.tmp)
        self.cfg = envcfg.load()

    def test_all_steps_run_in_order_and_the_result_has_the_numbers(self):
        runner, calls = self.make()
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8) if "renders" in str(p) else (-13.1, -0.4), log=lambda s: None)
        self.assertEqual(res["failed"], None, res)
        self.assertEqual([s["name"] for s in res["steps"]], ["build", "check", "render", "loudness", "sync", "sheets", "result"])
        order = [i for i, c in enumerate(calls) if any(k in c for k in ("build.mjs", " check ", " render ", "verify_sync.py"))]
        self.assertEqual(len(order), 4)
        self.assertTrue((self.film / "work" / "t-draft-raw.mp4").exists(), "the raw render is kept in work/")
        self.assertTrue(res["film"].endswith("t-draft.mp4"), res["film"])
        self.assertEqual(res["loudness"], {"before": [-13.1, -0.4], "gain_db": -1.4, "after": [-14.5, -1.8]})
        self.assertTrue((self.film / "RESULT-draft.md").exists())

    def test_a_suffix_goes_on_the_render_name_so_an_edit_does_not_overwrite_the_film_that_was_watched(self):
        runner, _ = self.make()
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None, suffix="-edit-001")
        self.assertEqual(res["failed"], None, res)
        self.assertTrue(res["film"].endswith("t-draft-edit-001.mp4"), res["film"])
        self.assertTrue((self.film / "renders" / "t-draft-edit-001.mp4").exists())

    def test_the_build_looks_at_the_scenes_in_the_browser_and_runs_every_kit_check(self):
        runner, calls = self.make()
        mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None)
        build = next(c for c in calls if "build.mjs" in c)
        self.assertIn("--probe", build)

    def test_a_landscape_film_is_built_from_the_portrait_probe_and_everything_after_runs_on_it(self):
        runner, calls = self.make()
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None, ratio="16:9")
        self.assertEqual(res["failed"], None, res)
        builds = [c for c in calls if "build.mjs" in c]
        self.assertEqual(len(builds), 2)
        self.assertNotIn("--frame", builds[0])
        self.assertIn("--frame landscape", builds[1])
        self.assertIn("framing.json", builds[1])
        self.assertTrue(any("framing.mjs" in c for c in calls))
        self.assertTrue(calls.index(next(c for c in calls if "framing.mjs" in c)) < calls.index(builds[1]))
        render = next(c for c in calls if " render " in c)
        self.assertIn("project-landscape", render)
        self.assertTrue(res["film"].endswith("t-draft-landscape.mp4"), res["film"])

    def test_the_ratio_can_come_from_film_json(self):
        runner, calls = self.make()
        conf = json.loads((self.film / "film.json").read_text(encoding="utf-8"))
        (self.film / "film.json").write_text(json.dumps({**conf, "ratio": "16:9"}), encoding="utf-8")
        mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None)
        self.assertTrue(any("--frame landscape" in c for c in calls))

    def test_a_ratio_the_kit_does_not_draw_is_refused(self):
        runner, _ = self.make()
        with self.assertRaises(ValueError):
            mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, log=lambda s: None, ratio="1:1")

    def test_the_first_failure_stops_the_run(self):
        runner, calls = self.make(fail_on=" render ")
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, log=lambda s: None)
        self.assertEqual(res["failed"], "render")
        self.assertFalse(any("ebur128" in c or "verify_sync.py" in c for c in calls))

    def test_a_check_error_stops_the_run_before_the_render(self):
        runner, calls = self.make(check_errors=1)
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, log=lambda s: None)
        self.assertEqual(res["failed"], "check")
        self.assertFalse(any(" render " in c for c in calls), "the render must not start")
        self.assertIn("contrast_aa_failure", json.dumps(res["steps"][-1]))
        self.assertIn("2.87:1", json.dumps(res["steps"][-1]))

    def check_cmd(self, check_cfg=None, **kw):
        if check_cfg is not None:
            meta = json.loads((self.film / "film.json").read_text(encoding="utf-8"))
            meta["check"] = check_cfg
            (self.film / "film.json").write_text(json.dumps(meta), encoding="utf-8")
        runner, calls = self.make(**kw)
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None)
        return res, next(c for c in calls if " check " in c)

    def test_the_check_skips_the_craft_pass_has_a_time_budget_and_no_transition_sampling_by_default(self):
        res, cmd = self.check_cmd()
        self.assertIn("--no-craft", cmd)
        self.assertIn("--budget=25m", cmd)
        self.assertNotIn("--at-transitions", cmd)
        self.assertNotIn("--no-cache", cmd)

    def test_film_json_can_turn_the_craft_pass_and_transition_sampling_on_and_set_the_budget(self):
        res, cmd = self.check_cmd({"craft": True, "atTransitions": True, "budget": "40m"})
        self.assertNotIn("--no-craft", cmd)
        self.assertIn("--at-transitions", cmd)
        self.assertIn("--budget=40m", cmd)

    def test_a_failing_check_prints_progress_lines_after_the_json_and_the_errors_are_still_read(self):
        """hyperframes exits 1 with errors and the runner then returns stdout + stderr: the JSON is followed by `[hyperframes] check: ...` lines."""
        runner, calls = self.make(check_errors=1)
        def with_stderr(cmd, cwd=None, env=None):
            rc, out = runner(cmd, cwd, env)
            if " check " in " ".join(map(str, cmd)):
                return 1, out + "\n[hyperframes] check: analyze 2/3\n[hyperframes] check: report saved to E:\\x\\y.json\n"
            return rc, out
        res = mf.make_film(self.film, draft=True, runner=with_stderr, cfg=self.cfg, log=lambda s: None)
        self.assertEqual(res["failed"], "check")
        self.assertIn("contrast_aa_failure", json.dumps(res["steps"][-1]))
        self.assertNotIn("printed no JSON", json.dumps(res["steps"][-1]))

    def test_max_samples_in_film_json_thins_the_sample_list(self):
        res, cmd = self.check_cmd({"maxSamples": 4})
        at = cmd.split("--at=")[1].split(" ")[0].split(",")
        self.assertEqual(len(at), 4)
        self.assertEqual(res["steps"][1]["detail"]["samples"], 4)

    def test_a_check_that_used_its_whole_budget_fails_because_the_coverage_is_unknown(self):
        runner, calls = self.make()
        meta = json.loads((self.film / "film.json").read_text(encoding="utf-8")); meta["check"] = {"budget": "90s"}
        (self.film / "film.json").write_text(json.dumps(meta), encoding="utf-8")
        now = [0.0]
        def clock():
            now[0] += 100.0          # every look at the clock is 100 s later: the check "takes" 100 s of its 90 s
            return now[0]
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None, clock=clock)
        self.assertEqual(res["failed"], "check")
        self.assertIn("budget", json.dumps(res["steps"][-1], ensure_ascii=False))
        self.assertFalse(any(" render " in c for c in calls))

    def test_a_waived_contrast_error_lets_the_run_go_on_and_is_listed_in_the_result(self):
        meta = json.loads((self.film / "film.json").read_text(encoding="utf-8"))
        meta["check"] = {"waive": [{"code": "contrast_aa_failure", "text": "फिर लेह में", "reason": "outlined title, read by eye"}]}
        (self.film / "film.json").write_text(json.dumps(meta), encoding="utf-8")
        runner, calls = self.make(check_errors=1)
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8) if "renders" in str(p) else (-13.1, -0.4), log=lambda s: None)
        self.assertEqual(res["failed"], None, res)
        self.assertTrue(any(" render " in c for c in calls))
        self.assertIn("outlined title, read by eye", (self.film / "RESULT-draft.md").read_text(encoding="utf-8"))

    def test_a_bad_waiver_stops_the_run_at_the_check(self):
        meta = json.loads((self.film / "film.json").read_text(encoding="utf-8"))
        meta["check"] = {"waive": [{"code": "contrast_aa_failure"}]}
        (self.film / "film.json").write_text(json.dumps(meta), encoding="utf-8")
        runner, calls = self.make(check_errors=1)
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, log=lambda s: None)
        self.assertEqual(res["failed"], "check")
        self.assertIn("reason", json.dumps(res["steps"][-1], ensure_ascii=False))

    def test_build_problems_are_reported_and_the_film_is_made_anyway(self):
        runner, calls = self.make()
        def with_problems(cmd, cwd=None, env=None):
            rc, out = runner(cmd, cwd, env)
            if "build.mjs" in " ".join(map(str, cmd)):
                (self.film / "project" / "build-report.json").write_text(json.dumps({"problems": ["hook: bad"]}), encoding="utf-8")
                return 1, "PROBLEMS (1)"
            return rc, out
        res = mf.make_film(self.film, draft=True, runner=with_problems, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None)
        self.assertEqual((res["failed"], res["build_problems"]), (None, ["hook: bad"]))
        self.assertTrue(any(" render " in c for c in calls))

    def test_a_build_that_writes_no_report_crashed_and_stops_the_run(self):
        runner, calls = self.make()
        def crash(cmd, cwd=None, env=None):
            if "build.mjs" in " ".join(map(str, cmd)):
                return 1, "TypeError"
            return runner(cmd, cwd, env)
        res = mf.make_film(self.film, draft=True, runner=crash, cfg=self.cfg, log=lambda s: None)
        self.assertEqual(res["failed"], "build")

    def test_a_scratch_voice_render_ends_in_scratch_mp4(self):
        (self.film / "film.json").write_text(json.dumps({"id": "t", "total": 20, "voice": "scratch"}), encoding="utf-8")
        runner, calls = self.make()
        res = mf.make_film(self.film, draft=False, runner=runner, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None)
        self.assertTrue(res["film"].endswith("t-scratch.mp4"), res["film"])

    def test_loudness_outside_the_window_after_levelling_fails_the_step(self):
        runner, calls = self.make()
        res = mf.make_film(self.film, draft=True, runner=runner, cfg=self.cfg, measure=lambda p: (-13.1, -0.4), log=lambda s: None)
        self.assertEqual(res["failed"], "loudness")

    def test_a_bad_sync_fails_the_step(self):
        runner, calls = self.make()
        def bad_sync(cmd, cwd=None, env=None):
            if "verify_sync.py" in " ".join(map(str, cmd)):
                Path(cmd[-1]).write_text(json.dumps({"timed_words": 40, "script_words": 383, "median_abs_delta": 1.4, "p95_abs_delta": 6.0, "misses": [], "lines": []}), encoding="utf-8")
                return 0, "ok"
            return runner(cmd, cwd, env)
        res = mf.make_film(self.film, draft=True, runner=bad_sync, cfg=self.cfg, measure=lambda p: (-14.5, -1.8), log=lambda s: None)
        self.assertEqual(res["failed"], "sync")


if __name__ == "__main__":
    unittest.main()
