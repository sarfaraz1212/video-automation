"""Tests for edit_agent.py (a viewer's note and captured frames change the scenes, rebuild and render). No Claude, no render: those calls are patched.
Run from E:\\video automation: python -I -X utf8 scripts\\test_edit_agent.py"""
import json, shutil, sys, tempfile, unittest
from pathlib import Path
from unittest import mock
sys.path.insert(0, str(Path(__file__).resolve().parent))
import edit_agent as ea
import envcfg
import make_film
import scene_agent as sa

CFG = envcfg.load()
TIMING = {"ORDER": ["hook", "mid", "end"], "OFF": {"hook": 0, "mid": 10, "end": 30}, "DUR": {"hook": 10, "mid": 20, "end": 12}, "TOTAL": 42}
BUILD = {"scenes": [
    {"id": "hook", "shots": [{"name": "A", "t0": 0, "t1": 10}]},
    {"id": "mid", "shots": [{"name": "A", "t0": 0, "t1": 8}, {"name": "B", "t0": 8, "t1": 20}]},
    {"id": "end", "shots": [{"name": "A", "t0": 0, "t1": 12}]}]}


def ref(n, t, scene=None):
    return {"n": n, "t": t, "image": f"frame-{n}.jpg", "scene": scene}


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="ea-", dir=CFG["env"]["TMP"]))
        self.film = self.tmp / "video"
        (self.film / "project").mkdir(parents=True)
        (self.film / "project" / "timing.json").write_text(json.dumps(TIMING), encoding="utf-8")
        (self.film / "project" / "build-data.json").write_text(json.dumps(BUILD), encoding="utf-8")
        for sid in TIMING["ORDER"]:
            (self.film / "scenes").mkdir(exist_ok=True)
            (self.film / "scenes" / f"{sid}.mjs").write_text(f"// {sid}\n", encoding="utf-8")
            (self.film / "work" / sid).mkdir(parents=True)
            (self.film / "work" / sid / "scene.json").write_text(json.dumps({"line": f"words of {sid}"}), encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def request(self, text, refs=(), edit="001"):
        folder = self.film / "edits" / edit
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "request.json").write_text(json.dumps({"id": edit, "text": text, "refs": list(refs)}), encoding="utf-8")
        return folder

    def status(self, edit="001"):
        return json.loads((self.film / "edits" / edit / "status.json").read_text(encoding="utf-8"))

    def go(self, session=None, problems=None, film=None, **kw):
        session = session or mock.Mock(return_value={"text": "changed it\nP1 DONE"})
        problems = problems if problems is not None else mock.Mock(return_value=[])
        made = film or mock.Mock(return_value={"failed": None, "film": str(self.film / "renders" / "x-draft-edit-001.mp4")})
        with mock.patch.object(sa, "_session", session), mock.patch.object(sa, "build_film", problems), mock.patch.object(make_film, "make_film", made):
            out = ea.run(self.film, "001", cfg=CFG, log=lambda s: None, **kw)
        return out, session, problems, made


class Finding(Base):
    def test_locate_at_a_scene_start_inside_a_shot_at_the_end_and_past_it(self):
        self.assertEqual(ea.locate(self.film, 0), ("hook", 0, "A"))
        self.assertEqual(ea.locate(self.film, 10), ("mid", 0, "A"))
        self.assertEqual(ea.locate(self.film, 19.5), ("mid", 9.5, "B"))
        self.assertEqual(ea.locate(self.film, 42), ("end", 12, "A"))
        self.assertEqual(ea.locate(self.film, 900), ("end", 12, "A"))
        self.assertEqual(ea.locate(self.film, -3), ("hook", 0, "A"))

    def test_times_in_a_note(self):
        self.assertEqual(ea.times_in("cut it at 0:42 please"), [42])
        self.assertEqual(ea.times_in("around 1:05.5 and at 7s"), [65.5, 7])
        self.assertEqual(ea.times_in("at 42 seconds"), [42])
        self.assertEqual(ea.times_in("make the sky darker, 3 people, 2026"), [])

    def test_refs_and_written_times_are_grouped_by_scene_in_film_order(self):
        got = ea.by_scene(self.film, [ref(1, 35), ref(2, 12), ref(3, 14, "mid")], "and at 0:03 too")
        self.assertEqual(list(got), ["hook", "mid", "end"])
        self.assertEqual([r["n"] for r in got["mid"]], [2, 3])
        self.assertEqual(got["hook"], [])

    def test_the_planner_keeps_only_known_scenes(self):
        with mock.patch.object(ea.claude_cli, "run", return_value={"text": 'ok {"scenes": ["mid", "nope"]}'}) as call:
            self.assertEqual(ea.plan_scenes(self.film, "the middle is dull", cfg=CFG), ["mid"])
        self.assertEqual(call.call_args.kwargs["tools"], [])
        self.assertIn("words of mid", call.call_args.args[0])
        with mock.patch.object(ea.claude_cli, "run", return_value={"text": "no idea"}):
            self.assertEqual(ea.plan_scenes(self.film, "x", cfg=CFG), [])


class Prompt(Base):
    def test_the_prompt_has_the_note_the_frame_paths_and_the_timing_rule_and_not_other_scenes(self):
        refs = [{**ref(2, 14, "mid"), "scene_t": 4.0, "shot": "A", "edit": "001"}]
        text = ea.edit_prompt(self.film, "mid", "make the sky darker [2] and the flag red [1]", refs, CFG)
        self.assertIn("make the sky darker [2] and the flag red [1]", text)
        self.assertIn((self.film / "edits" / "001" / "frame-2.jpg").as_posix(), text)
        self.assertIn("[2] at film time 0:14.0 (scene time 4.0 s, shot A)", text)
        self.assertNotIn("[1] at film time", text)
        self.assertIn("do not change the scene's length or its cue times", text)
        self.assertIn("scenes/mid.mjs", text)
        self.assertIn("the plan is", text)

    def test_an_imported_film_without_shot_plans_uses_its_narration_lines(self):
        shutil.rmtree(self.film / "work")
        (self.film / "narration").mkdir(exist_ok=True)
        (self.film / "narration" / "lines.json").write_text(json.dumps({"lines": [{"scene": "mid", "text": "spoken in mid"}]}), encoding="utf-8")
        self.assertNotIn("the plan is", ea.edit_prompt(self.film, "mid", "x", [], CFG))
        self.assertEqual({sid: words for sid, _, _, words, _ in ea.lines_of(self.film)}, {"hook": "", "mid": "spoken in mid", "end": ""})


class Checklist(unittest.TestCase):
    def test_the_note_is_cut_at_lines_and_frame_marks(self):
        self.assertEqual(ea.points("[1] sky darker [2] flag red\n\nlonger film"), ["[1] sky darker", "[2] flag red", "longer film"])

    def test_a_point_one_scene_did_is_done_and_a_why_is_kept_for_the_rest(self):
        got = ea.checklist("[1] a [2] b\nc", ["did it\nP1 DONE\nP3 NOT DONE: the length is fixed", "**P3 DONE**\np2 not done: other scene"])
        self.assertEqual(got, [{"text": "[1] a", "done": True, "why": ""}, {"text": "[2] b", "done": False, "why": "other scene"},
                               {"text": "c", "done": True, "why": ""}])


class Running(Base):
    def test_an_edit_changes_the_scene_rebuilds_renders_and_ends_done(self):
        self.request("darker sky [1]", [ref(1, 12, "mid")])
        out, session, problems, made = self.go()
        self.assertEqual(out["status"], "done", out)
        self.assertEqual(session.call_args.args[3]["VP_CLAUDE_EFFORT"], "high")   # edits think at high effort (user, 2026-12-11)
        self.assertEqual(self.status()["render"], "x-draft-edit-001.mp4")
        self.assertEqual((self.film / "edits" / "001" / "before" / "mid.mjs").read_text(encoding="utf-8"), "// mid\n")
        self.assertEqual(session.call_count, 1)
        self.assertEqual(made.call_args.kwargs["suffix"], "-edit-001")
        self.assertTrue(made.call_args.kwargs["draft"])
        self.assertEqual(out["items"], [{"text": "darker sky", "done": True, "why": ""}, {"text": "[1]", "done": None, "why": ""}])

    def test_the_render_runner_skips_only_the_check(self):
        self.assertEqual(ea.no_check(["node", "hf.mjs", "check", "p"]), (0, '{"ok": true}'))
        with mock.patch.object(make_film, "run_cmd", return_value=(0, "ok")) as run:
            self.assertEqual(ea.no_check(["node", "hf.mjs", "render", "p"], cwd="c", env={}), (0, "ok"))
        run.assert_called_once()

    def test_no_render_stops_after_the_build(self):
        self.request("darker sky", [ref(1, 12, "mid")])
        out, _, _, made = self.go(render=False)
        self.assertEqual((out["status"], out["render"]), ("done", None))
        made.assert_not_called()

    def test_build_problems_give_one_fix_round_then_render_anyway(self):
        self.request("darker sky", [ref(1, 12, "mid")])
        out, session, problems, made = self.go(problems=mock.Mock(return_value=["shot A: text off screen"]))
        self.assertEqual(out["status"], "done")
        self.assertEqual((session.call_count, problems.call_count), (2, 2))
        made.assert_called_once()

    def test_a_build_that_crashed_fails_without_a_render(self):
        self.request("darker sky", [ref(1, 12, "mid")])
        out, _, _, made = self.go(problems=mock.Mock(return_value=["the build crashed:\nTypeError"]))
        self.assertEqual(out["status"], "failed")
        made.assert_not_called()

    def test_a_fix_round_that_works_goes_on_to_render(self):
        self.request("darker sky", [ref(1, 12, "mid")])
        out, _, _, made = self.go(problems=mock.Mock(side_effect=[["x"], []]))
        self.assertEqual(out["status"], "done")
        made.assert_called_once()

    def test_a_failed_render_names_its_step(self):
        self.request("darker sky", [ref(1, 12, "mid")])
        out, *_ = self.go(film=mock.Mock(return_value={"failed": "render", "film": "x"}))
        self.assertEqual(out["status"], "failed")
        self.assertIn("render step", out["message"])

    def test_a_crash_ends_failed_never_running(self):
        self.request("darker sky", [ref(1, 12, "mid")])
        out, *_ = self.go(session=mock.Mock(side_effect=ValueError("boom")))
        self.assertEqual(out["status"], "failed")
        self.assertEqual(self.status()["status"], "failed")
        self.assertIn("boom", self.status()["message"])
        self.assertTrue(self.status()["finished"])

    def test_a_broken_request_ends_failed(self):
        (self.film / "edits" / "001").mkdir(parents=True)
        out, *_ = self.go()
        self.assertEqual(out["status"], "failed")

    def test_another_running_edit_is_a_lock(self):
        self.request("first", [ref(1, 12, "mid")], edit="001")
        self.request("second", [ref(1, 12, "mid")], edit="002")
        (self.film / "edits" / "001" / "status.json").write_text(json.dumps({"status": "running"}), encoding="utf-8")
        with mock.patch.object(sa, "_session") as session:
            out = ea.run(self.film, "002", cfg=CFG, log=lambda s: None)
        self.assertEqual((out["status"], out["message"]), ("failed", "another edit is running"))
        session.assert_not_called()
        self.assertEqual(self.status("001")["status"], "running")

    def test_the_planner_path_names_the_scenes_when_there_is_no_ref_and_no_time(self):
        self.request("the middle is dull")
        with mock.patch.object(ea, "plan_scenes", return_value=["end"]) as plan:
            out, session, *_ = self.go()
        plan.assert_called_once()
        self.assertEqual((out["status"], out["scenes"]), ("done", ["end"]))
        self.assertTrue((self.film / "edits" / "001" / "before" / "end.mjs").is_file())

    def test_a_time_in_the_note_is_enough(self):
        self.request("at 0:12 the sky is flat")
        with mock.patch.object(ea, "plan_scenes") as plan:
            out, *_ = self.go()
        plan.assert_not_called()
        self.assertEqual(out["scenes"], ["mid"])

    def test_nothing_to_go_on_fails_with_a_hint(self):
        self.request("make it better")
        with mock.patch.object(ea, "plan_scenes", return_value=[]):
            out, session, *_ = self.go()
        self.assertEqual(out["status"], "failed")
        self.assertIn("capture a frame or write a time", out["message"])
        session.assert_not_called()


if __name__ == "__main__":
    unittest.main()
