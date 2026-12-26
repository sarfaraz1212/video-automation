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

    def test_a_note_on_one_frame_is_in_the_prompt_next_to_that_frame_only(self):
        refs = [{**ref(2, 14, "mid"), "scene_t": 4.0, "shot": "A", "edit": "001", "note": "the sky is too bright"}, {**ref(3, 15, "mid"), "scene_t": 5.0, "shot": "A", "edit": "001"}]
        text = ea.edit_prompt(self.film, "mid", "change [2]", refs, CFG)
        line2 = next(x for x in text.splitlines() if x.startswith("- [2]"))
        line3 = next(x for x in text.splitlines() if x.startswith("- [3]"))
        self.assertIn('Their note on this frame: """the sky is too bright"""', line2)
        self.assertNotIn("Their note on this frame", line3)

    def test_a_drawing_picked_from_the_library_is_to_be_imported_and_used(self):
        self.assertNotIn("picked from the library", ea.edit_prompt(self.film, "mid", "other soldiers", [], CFG))
        self.assertIn("picked from the library", ea.edit_prompt(self.film, "mid", "use `mughal` (kit/soldiers/mughal/index.mjs)", [], CFG))

    def test_an_edit_with_no_frame_notes_gets_the_same_prompt_as_before(self):
        refs = [{**ref(2, 14, "mid"), "scene_t": 4.0, "shot": "A", "edit": "001"}]
        self.assertNotIn("Their note on this frame", ea.edit_prompt(self.film, "mid", "change [2]", refs, CFG))

    def test_the_spec_leads_the_edit_prompt_and_an_edit_is_written_into_it(self):
        self.assertNotIn("THE USER'S SPEC", ea.edit_prompt(self.film, "mid", "x", [], CFG))
        self.assertFalse(ea.spec.append_change(self.film.parent, "x"))   # no spec: nothing is written
        (self.film.parent / "docs").mkdir(exist_ok=True)
        (self.film.parent / "docs" / "SPEC.md").write_text("## Look\nThe Panj Pyare wear saffron.", encoding="utf-8")
        self.assertIn("The Panj Pyare wear saffron.", ea.edit_prompt(self.film, "mid", "x", [], CFG))
        self.assertTrue(ea.spec.append_change(self.film.parent, "make the sky\ndarker", "edit 001: 1 of 1 points done"))
        ea.spec.append_change(self.film.parent, "flag red")
        text = (self.film.parent / "docs" / "SPEC.md").read_text(encoding="utf-8")
        self.assertEqual(text.count("## Changes after the first cut"), 1)
        self.assertTrue(text.endswith("- make the sky darker (edit 001: 1 of 1 points done)\n- flag red\n"))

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

    def test_the_words_step_not_doing_a_point_wins_over_a_scene_that_did_its_part(self):
        got = ea.checklist("[1] a figure and 2:58", ["P1 DONE"], "P1 NOT DONE: the film is 3:01, 3 s over")
        self.assertEqual(got, [{"text": "[1] a figure and 2:58", "done": False, "why": "the film is 3:01, 3 s over"}])


import video_agent as va   # noqa: E402  (edit_agent put n8n/scripts on the path)

TENT, INSIDE = "गुरु उसे तंबू में ले गए।", "गुरु जी के साथ अंदर गए।"


class FakeSteps:
    """video_agent.Steps without edge-tts or Whisper: each pauses() call sets the next film total."""
    totals, timed = [], []

    def __init__(self, run_dir):
        pass

    def scratch_voice(self, film, lines):
        for l in lines:
            (film / "voice" / f"{l['id']}.mp3").write_text(l["text"], encoding="utf-8")

    def _tool(self, *args):
        FakeSteps.timed.append([str(a) for a in args[2:]])

    def pauses(self, film):
        f = json.loads((film / "film.json").read_text(encoding="utf-8"))
        f["total"] = FakeSteps.totals.pop(0)
        (film / "film.json").write_text(json.dumps(f), encoding="utf-8")


class Words(Base):
    """The script step: the note's asks about the spoken words and the film's length."""
    def setUp(self):
        super().setUp()
        f = self.film
        (f / "film.json").write_text(json.dumps({"voice": "scratch", "order": TIMING["ORDER"], "line": {"hook": "n01", "mid": "n02", "end": "n03"}, "total": 42}), encoding="utf-8")
        (f / "narration").mkdir()
        lines = [{"id": "n01", "scene": "hook", "text": "कौन थे पाँच प्यारे?"}, {"id": "n02", "scene": "mid", "text": TENT}, {"id": "n03", "scene": "end", "text": "वाहेगुरु जी की फ़तेह।"}]
        (f / "narration" / "lines.json").write_text(json.dumps({"lines": lines}, ensure_ascii=False), encoding="utf-8")
        (f / "narration" / "words.json").write_text(json.dumps({"n01": {"dur": 9}, "n02": {"dur": 19}, "n03": {"dur": 10}}), encoding="utf-8")
        (f / "voice").mkdir()
        for l in lines:
            (f / "voice" / f"{l['id']}.mp3").write_text("old", encoding="utf-8")
            (f / "voice" / f"{l['id']}.scratch").write_text("scratch", encoding="utf-8")
        (f / "scenes" / "mid.mjs").write_text("const [S, w] = open('mid'); S.at(w('तंबू')); S.at(w('गए')); w('#s-x', 3);\n", encoding="utf-8")
        (self.tmp / "script").mkdir()
        (self.tmp / "script" / "narration.txt").write_text(f"# Hook\nकौन थे पाँच प्यारे? <break time=\"1.5s\" />\n\n{TENT}\n\nवाहेगुरु जी की फ़तेह।\n", encoding="utf-8")
        (f / "script.sha1").write_text("old\n", encoding="utf-8")
        FakeSteps.timed = []
        self.folder = self.request("x")

    def step(self, replies, totals, **kw):
        FakeSteps.totals = list(totals)
        with mock.patch.object(ea.claude_cli, "run", side_effect=[{"text": r} for r in replies]) as call, mock.patch.object(va, "Steps", FakeSteps):
            out = ea.script_step(self.film, self.folder, "the line should be guruji ke sath andar gaye [2] and make it 0:40", cfg=CFG, **kw)
        return out, call

    def test_a_changed_line_is_voiced_timed_and_written_everywhere(self):
        (said, changed, target), call = self.step([json.dumps({"lines": {"n02": INSIDE}, "target": None, "target_point": None}, ensure_ascii=False) + "\nP1 DONE"], [41])
        self.assertEqual(changed, {"n02": (TENT, INSIDE)})
        self.assertIsNone(target)
        self.assertIn("P1 DONE", said)
        self.assertEqual(call.call_args.kwargs["tools"], [])
        self.assertIn("the animation waits for: तंबू, गए", call.call_args.args[0])
        lines = json.loads((self.film / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]
        self.assertEqual([l["text"] for l in lines][1], INSIDE)
        self.assertEqual((self.film / "voice" / "n02.mp3").read_text(encoding="utf-8"), INSIDE)
        self.assertEqual((self.film / "voice" / "n01.mp3").read_text(encoding="utf-8"), "old")          # only the changed line is voiced again
        self.assertEqual(FakeSteps.timed, [["n02"]])                                                      # and timed again
        self.assertEqual((self.folder / "before" / "voice" / "n02.mp3").read_text(encoding="utf-8"), "old")
        self.assertIn(TENT, (self.folder / "before" / "lines.json").read_text(encoding="utf-8"))
        self.assertEqual(json.loads((self.film / "work" / "mid" / "scene.json").read_text(encoding="utf-8"))["line"], INSIDE)
        text = (self.tmp / "script" / "narration.txt").read_text(encoding="utf-8")
        self.assertEqual(text, f"# Hook\nकौन थे पाँच प्यारे? <break time=\"1.5s\" />\n\n{INSIDE}\n\nवाहेगुरु जी की फ़तेह।\n")
        self.assertEqual([b["text"] for b in va.split_beats(text)], [l["text"] for l in lines])         # the video agent reads the same lines
        self.assertEqual((self.film / "script.sha1").read_text(encoding="utf-8").strip(), va.hashlib.sha1(text.encode("utf-8")).hexdigest())

    def test_a_length_is_checked_on_the_voiced_film_and_cut_again(self):
        first = json.dumps({"lines": {"n02": "गुरु उसे ले गए।"}, "target": 40, "target_point": 2}, ensure_ascii=False) + "\nP2 DONE"
        second = json.dumps({"lines": {"n03": "फ़तेह।"}, "target": 40}, ensure_ascii=False)
        (said, changed, target), call = self.step([first, second], [41, 39])
        self.assertEqual(target, 40)
        self.assertEqual(set(changed), {"n02", "n03"})
        self.assertIn("The film is now 41 s; the note asks for 40 s at most", call.call_args_list[1].args[0])
        self.assertIn("P2 DONE", said)

    def test_a_length_still_missed_after_the_rounds_is_not_done(self):
        cut = lambda t: json.dumps({"lines": {"n02": t}, "target": 40, "target_point": 2}, ensure_ascii=False) + "\nP2 DONE"
        (said, _, _), call = self.step([cut("गुरु ले गए।"), cut("ले गए।")], [44, 43], rounds=2)
        self.assertEqual(call.call_count, 2)
        self.assertEqual(ea.checklist("[1] a\n[2] b", [], said)[1], {"text": "[2] b", "done": False, "why": "the film is 0:43, 3 s over"})

    def test_a_note_with_nothing_about_the_words_changes_nothing(self):
        (said, changed, target), call = self.step(['{"lines": {}, "target": null, "target_point": null}'], [])
        self.assertEqual((changed, target, call.call_count), ({}, None, 1))
        self.assertEqual((self.film / "voice" / "n02.mp3").read_text(encoding="utf-8"), "old")

    def recorded(self):
        """This film's voice is a real take: n02 says two sentences, with word times."""
        f = json.loads((self.film / "film.json").read_text(encoding="utf-8"))
        (self.film / "film.json").write_text(json.dumps({**f, "voice": "elevenlabs"}), encoding="utf-8")
        for m in self.film.glob("voice/*.scratch"):
            m.unlink()
        two = "कौन ले गया? भारत का नेपोलियन कौन था?"
        lines = json.loads((self.film / "narration" / "lines.json").read_text(encoding="utf-8"))
        lines["lines"][1]["text"] = two
        (self.film / "narration" / "lines.json").write_text(json.dumps(lines, ensure_ascii=False), encoding="utf-8")
        ws = [{"w": w, "t": 0.5 + i, "e": 1.2 + i} for i, w in enumerate(two.split())]
        words = {"n01": {"dur": 9, "words": []}, "n02": {"dur": 8.0, "words": ws}, "n03": {"dur": 10, "words": []}}
        (self.film / "narration" / "words.json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
        return two

    def test_a_recorded_voice_waits_for_the_users_take_of_new_words_and_changes_nothing_before(self):
        self.recorded()
        lines_before = (self.film / "narration" / "lines.json").read_text(encoding="utf-8")
        with self.assertRaises(ea.WaitingForVoice) as w:
            self.step([json.dumps({"lines": {"n02": "कौन भारत की सीमा तिब्बत तक ले गया?"}}, ensure_ascii=False) + "\nP1 DONE"], [])
        self.assertEqual(w.exception.lines, {"n02": "कौन भारत की सीमा तिब्बत तक ले गया?"})
        self.assertEqual((self.film / "narration" / "lines.json").read_text(encoding="utf-8"), lines_before)
        self.assertEqual((self.film / "voice" / "n02.mp3").read_text(encoding="utf-8"), "old")
        self.assertTrue((self.folder / "words-plan.json").is_file())

    def test_the_users_take_goes_on_with_the_saved_plan_and_no_new_claude_call(self):
        self.recorded()
        with self.assertRaises(ea.WaitingForVoice):
            self.step([json.dumps({"lines": {"n02": INSIDE}}, ensure_ascii=False) + "\nP1 DONE"], [])
        (self.folder / "take.mp3").write_bytes(b"ID3take")

        def cut(film, take, cfg=None):
            (Path(film) / "voice").mkdir(exist_ok=True)
            for l in json.loads((Path(film) / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]:
                (Path(film) / "voice" / f"{l['id']}.mp3").write_text("take of " + l["text"], encoding="utf-8")
            return {"problems": [], "lines": []}
        import cut_take
        with mock.patch.object(cut_take, "cut", side_effect=cut):
            (said, changed, _), call = self.step([], [41])
        call.assert_not_called()
        self.assertEqual(changed["n02"][1], INSIDE)
        self.assertIn("P1 DONE", said)
        self.assertEqual((self.film / "voice" / "n02.mp3").read_text(encoding="utf-8"), "take of " + INSIDE)
        self.assertEqual(FakeSteps.timed, [["n02"]])
        self.assertFalse((self.folder / "take-cut").exists())

    def test_reordered_recorded_sentences_are_cut_from_the_recording_with_no_new_voice(self):
        self.recorded()
        with mock.patch.object(ea, "_splice") as splice:
            (said, changed, _), _ = self.step([json.dumps({"lines": {"n02": "भारत का नेपोलियन कौन था? कौन ले गया?"}}, ensure_ascii=False)], [40])
        self.assertEqual(set(changed), {"n02"})
        film, source, lid, parts, _ = splice.call_args.args
        self.assertEqual((lid, source), ("n02", self.folder / "before" / "voice"))
        self.assertEqual(parts, [("n02", 3.35, 8.0), ("n02", 0.2, 3.35)])   # cut in the middle of the pause between the two sentences
        self.assertFalse((self.folder / "take.mp3").exists())

    def test_a_waiting_edit_shows_the_lines_to_record(self):
        with mock.patch.object(ea, "script_step", side_effect=ea.WaitingForVoice({"n02": INSIDE})):
            self.request("say andar", [ref(1, 12, "mid")])
            out, session, problems, made = self.go()
        self.assertEqual((out["status"], out["step"]), ("waiting", "waiting for voice"))
        self.assertEqual(out["voice"], {"lines": [{"id": "n02", "text": INSIDE}], "text": INSIDE + "\n"})
        session.assert_not_called()
        made.assert_not_called()

    def test_a_film_without_lines_asks_nothing(self):
        (self.film / "narration" / "lines.json").unlink()
        with mock.patch.object(ea.claude_cli, "run") as call:
            self.assertEqual(ea.script_step(self.film, self.folder, "x", cfg=CFG), ("", {}, None))
        call.assert_not_called()

    def test_lost_cues_are_the_words_the_new_line_no_longer_says(self):
        scene = self.film / "scenes" / "mid.mjs"
        self.assertEqual(ea.cues(scene), [("तंबू", 1), ("गए", 1)])
        self.assertEqual(ea.lost_cues(scene, INSIDE), [("तंबू", 1)])
        self.assertEqual(ea.lost_cues(scene, "तंबू में गए।"), [])

    def test_a_shot_that_started_on_a_word_now_gone_starts_on_the_word_at_its_place(self):
        sb = {"scenes": [{"id": "mid", "line": "n02", "shots": [{"name": "A"}, {"name": "B", "at": {"w": "उसे", "d": -0.1}},
                                                                {"name": "C", "at": {"w": "तंबू", "d": -0.2}}, {"name": "D", "at": {"w": "गए"}}]}]}
        (self.film / "storyboard.json").write_text(json.dumps(sb, ensure_ascii=False), encoding="utf-8")
        moved = ea.reanchor(self.film, {"n02": TENT}, {"n02": "गुरु उसे अंदर ले गए।"})
        self.assertEqual(moved, ["mid C: तंबू -> अंदर"])
        shots = json.loads((self.film / "storyboard.json").read_text(encoding="utf-8"))["scenes"][0]["shots"]
        self.assertEqual([s.get("at") for s in shots], [None, {"w": "उसे", "d": -0.1}, {"w": "अंदर", "d": -0.2}, {"w": "गए"}])

    def test_the_length_asked_for_is_no_moment_of_the_film(self):
        self.assertEqual(list(ea.by_scene(self.film, [], "make it 0:40 and fix 0:12", 40)), ["mid"])

    def test_the_changed_scene_is_told_its_new_words_and_others_are_not(self):
        with mock.patch.object(ea, "script_step", return_value=("P1 DONE", {"n02": (TENT, INSIDE)}, None)):
            self.request("the line should be guruji ke sath andar gaye", [ref(1, 1, "hook")])
            out, session, problems, _ = self.go()
        self.assertEqual((out["status"], out["scenes"], out["words"]), ("done", ["hook", "mid"], {"n02": INSIDE}))
        prompts = {c.args[2]: c.args[0] for c in session.call_args_list}
        self.assertIn(f'It says now: "{INSIDE}"', prompts["mid"])           # तंबू is gone from mid's line: it gets a session
        self.assertIn("do not change the scene's length", prompts["hook"])
        self.assertTrue((self.film / "edits" / "001" / "before" / "mid.mjs").is_file())
        self.assertEqual(out["items"], [{"text": "the line should be guruji ke sath andar gaye", "done": True, "why": ""}])

    def test_a_changed_scene_whose_cues_all_remain_is_only_rebuilt(self):
        with mock.patch.object(ea, "script_step", return_value=("", {"n02": (TENT, "गुरु उसे तंबू में ले गए, चुपचाप।")}, None)):
            self.request("x", [ref(1, 1, "hook")])
            out, session, *_ = self.go(problems=mock.Mock(side_effect=[["mid: shot B ends after the scene"], []]))
        self.assertEqual(out["scenes"], ["hook", "mid"])
        self.assertEqual([c.args[2] for c in session.call_args_list], ["hook", "hook", "mid"])   # an edit for hook, then a fix round for both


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
