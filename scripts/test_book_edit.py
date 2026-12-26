"""Tests for book/frames.py (captured frames tied to Scene IDs) and book/edit_agent.py (a Book edit, one Scene at a time). Run: python -I -X utf8 scripts\\test_book_edit.py"""
import copy
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg
from book import edit_agent as ea
from book import frames, story, timeline

TMP = envcfg.load()["env"]["TMP"]
TAKE = {"duration": 30.0, "segments": [{"id": f"s{i:02d}", "text": f"Line {i}.", "start": (i - 1) * 5.0, "end": (i - 1) * 5.0 + 4.5} for i in range(1, 7)]}
SCRIPT = {"title": "T", "segments": [{"id": f"s{i:02d}", "narration": f"Line {i}.", "purpose": "point", "visual": "v", "scene_id": f"sc-{i:08d}"} for i in range(1, 7)]}
PLAN = {"characters": [{"id": "c1", "name": "A", "skin": 1, "hair": 0, "cloth": 2}],
        "scenes": [{"segment": f"s{i:02d}", "layout": "idea", "cast": {"a": "c1"}, "camera": "push", "transition": None, "note": ""} for i in range(1, 7)]}
TL = timeline.assemble(SCRIPT, PLAN, TAKE)


class Frames(unittest.TestCase):
    def test_a_frame_is_one_record_with_its_scene_its_time_in_the_scene_and_its_own_note(self):
        fs = frames.add([], scene="sc-00000002", scene_t=1.5, image="frame-1.jpg", note="brighter")
        self.assertEqual(fs, [{"id": 1, "scene": "sc-00000002", "scene_t": 1.5, "image": "frame-1.jpg", "note": "brighter", "orphaned": False}])
        fs = frames.add(fs, scene="sc-00000003", scene_t=0.5, image="frame-2.jpg", note="")
        self.assertEqual([f["id"] for f in fs], [1, 2])

    def test_reordering_scenes_leaves_every_note_on_its_own_scene(self):
        fs = frames.add(frames.add([], "sc-00000002", 1, "a.jpg", "A"), "sc-00000005", 2, "b.jpg", "B")
        order = [s["id"] for s in TL["scenes"]]
        shuffled = copy.deepcopy(TL)
        shuffled["scenes"].reverse()
        self.assertEqual([f["note"] for f in frames.of_scene(fs, "sc-00000005")], ["B"])
        self.assertEqual(frames.reconcile(fs, shuffled), fs)                          # nothing moves: the Scene ID is the key, not the position
        self.assertEqual(order[1], "sc-00000002")

    def test_inserting_a_scene_changes_nothing_about_existing_frames(self):
        fs = frames.add([], "sc-00000003", 1, "a.jpg", "A")
        grown = copy.deepcopy(TL)
        grown["scenes"].insert(0, {**grown["scenes"][0], "id": "sc-new00001"})
        self.assertEqual(frames.of_scene(frames.reconcile(fs, grown), "sc-00000003")[0]["note"], "A")
        self.assertEqual(frames.of_scene(frames.reconcile(fs, grown), "sc-new00001"), [])

    def test_deleting_a_scene_marks_its_frames_orphaned_and_does_not_move_them_to_a_neighbour(self):
        fs = frames.add(frames.add([], "sc-00000002", 1, "a.jpg", "A"), "sc-00000003", 1, "b.jpg", "B")
        shrunk = copy.deepcopy(TL)
        shrunk["scenes"] = [s for s in shrunk["scenes"] if s["id"] != "sc-00000002"]
        got = frames.reconcile(fs, shrunk)
        self.assertEqual([(f["scene"], f["orphaned"]) for f in got], [("sc-00000002", True), ("sc-00000003", False)])
        self.assertEqual([f["note"] for f in frames.orphans(got)], ["A"])
        self.assertEqual(frames.of_scene(got, "sc-00000003")[0]["note"], "B")
        back = frames.reconcile(got, TL)                                              # the Scene is restored: the frame is whole again
        self.assertFalse(any(f["orphaned"] for f in back))

    def test_replacing_a_frame_s_image_and_editing_its_note_keep_the_association(self):
        fs = frames.add([], "sc-00000004", 2.0, "a.jpg", "old")
        fs = frames.set_note(frames.replace_image(fs, 1, "new.jpg", scene_t=2.5), 1, "new note")
        self.assertEqual((fs[0]["scene"], fs[0]["image"], fs[0]["note"], fs[0]["scene_t"]), ("sc-00000004", "new.jpg", "new note", 2.5))
        with self.assertRaises(KeyError):
            frames.set_note(fs, 9, "x")

    def test_frames_are_saved_with_the_project_and_read_back_as_they_were(self):
        d = Path(tempfile.mkdtemp(prefix="bf-", dir=TMP))
        try:
            fs = frames.add(frames.add([], "sc-00000002", 1, "a.jpg", "A"), "sc-00000003", 1, "b.jpg", "B")
            frames.save(d / "frames.json", fs)
            self.assertEqual(frames.load(d / "frames.json"), fs)
            self.assertEqual(frames.load(d / "none.json"), [])
        finally:
            shutil.rmtree(d, ignore_errors=True)


class Prompt(unittest.TestCase):
    def setUp(self):
        self.groups = {"sc-00000002": [{"n": 1, "t": 6.0, "scene": "sc-00000002", "scene_t": 0.6, "note": "make it a map scene"}], "sc-00000004": [{"n": 2, "t": 16.0, "scene": "sc-00000004", "scene_t": 0.6, "note": "two people talking"}]}

    def test_each_scene_section_holds_only_its_own_frames_and_notes(self):
        text = ea.edit_prompt(TL, self.groups, "keep the style calm")
        a, b = text.index("SCENE sc-00000002"), text.index("SCENE sc-00000004")
        first, second = text[a:b], text[b:]
        self.assertIn("make it a map scene", first)
        self.assertNotIn("two people talking", first)
        self.assertIn("two people talking", second)
        self.assertNotIn("make it a map scene", second)
        self.assertIn("keep the style calm", text)
        self.assertNotIn("SCENE sc-00000003", text)                                   # a scene nobody pointed at is not offered for change

    def test_the_voice_and_the_timing_are_not_open_to_change(self):
        text = ea.edit_prompt(TL, self.groups, "x")
        self.assertIn("narration", text)
        self.assertIn("never change", text.lower())


class Patch(unittest.TestCase):
    def setUp(self):
        self.allowed = {"sc-00000002", "sc-00000004"}
        self.groups = {"sc-00000002": [{"n": 1, "t": 6.0, "scene": "sc-00000002", "scene_t": 0.6, "note": "make it a map scene"}], "sc-00000004": [{"n": 2, "t": 16.0, "scene": "sc-00000004", "scene_t": 0.6, "note": "two people talking"}]}

    def test_a_good_patch_has_no_errors(self):
        patch = {"scenes": {"sc-00000002": {"layout": "map", "camera": "pull", "transition": "wipe", "cast": {"a": {"skin": 2, "hair": 1, "cloth": 3, "glasses": True, "bun": False}}}}}
        self.assertEqual(ea.check_patch(patch, TL, self.allowed), [])

    def test_a_scene_nobody_pointed_at_a_unknown_scene_and_bad_values_are_refused(self):
        patch = {"scenes": {"sc-00000005": {"layout": "map"}, "sc-nope": {"layout": "map"}, "sc-00000002": {"layout": "explosion", "camera": "spin", "transition": "zoom"}}}
        errs = " | ".join(ea.check_patch(patch, TL, self.allowed))
        for want in ("sc-00000005", "sc-nope", "explosion", "spin", "zoom"):
            self.assertIn(want, errs)

    def test_the_narration_the_times_and_the_ids_cannot_be_patched(self):
        errs = " | ".join(ea.check_patch({"scenes": {"sc-00000002": {"text": "new words", "start": 3, "id": "sc-x"}}}, TL, self.allowed))
        for want in ("text", "start", "id"):
            self.assertIn(want, errs)

    def test_applying_a_patch_changes_only_the_named_scene_and_records_the_instructions_where_they_belong(self):
        patch = {"scenes": {"sc-00000002": {"layout": "map", "camera": "pull"}}}
        new = ea.apply_patch(TL, patch, "003", self.groups, "keep it calm")
        by = {s["id"]: s for s in new["scenes"]}
        self.assertEqual((by["sc-00000002"]["layout"], by["sc-00000002"]["camera"]), ("map", "pull"))
        self.assertEqual([s["id"] for s in new["scenes"]], [s["id"] for s in TL["scenes"]])      # order, times and ids are untouched
        self.assertEqual([(s["start"], s["end"]) for s in new["scenes"]], [(s["start"], s["end"]) for s in TL["scenes"]])
        self.assertEqual(by["sc-00000002"]["instructions"][-1], {"edit": "003", "frame": 1, "note": "make it a map scene"})
        self.assertEqual(by["sc-00000004"]["instructions"][-1]["note"], "two people talking")
        self.assertEqual(by["sc-00000003"]["instructions"], [])
        self.assertEqual(TL["scenes"][1]["layout"], "idea")                                        # the old timeline is not changed in place
        self.assertEqual(timeline.validate(new, TAKE, SCRIPT, exists=lambda p: True), [])


class StagePatch(unittest.TestCase):
    """A Scene acted by shadow puppets is edited by giving it a new stage."""
    def setUp(self):
        import copy
        self.tl = copy.deepcopy(TL)
        text = self.tl["scenes"][0]["text"]
        word = text.split()[0].strip(".,!?").lower()
        self.word = word
        self.tl["scenes"][0]["stage"] = {"set": "palace", "actors": [{"id": "king", "role": "king", "at": "center"}], "props": [],
                                         "beats": [{"at": word, "who": "king", "do": "speak"}, {"at": word, "who": "king", "do": "bow"}]}
        self.sid = self.tl["scenes"][0]["id"]

    def test_the_prompt_shows_the_stage_and_the_vocabulary(self):
        prompt = ea.edit_prompt(self.tl, {self.sid: [{"n": 1, "t": 1.0, "scene_t": 1.0}]}, "more action")
        self.assertIn('"set": "palace"', prompt)
        self.assertIn("actor verbs:", prompt)

    def test_a_new_stage_is_checked_against_the_scene_narration_and_applied(self):
        new = {"set": "street", "actors": [{"id": "a", "role": "merchant", "at": "left"}], "props": [], "beats": [{"at": self.word, "who": "a", "do": "raise"}, {"at": self.word, "who": "a", "do": "jump"}]}
        self.assertEqual(ea.check_patch({"scenes": {self.sid: {"stage": new}}}, self.tl, {self.sid}), [])
        self.assertTrue(ea.check_patch({"scenes": {self.sid: {"stage": {**new, "set": "moon base"}}}}, self.tl, {self.sid}))
        out = ea.apply_patch(self.tl, {"scenes": {self.sid: {"stage": new}}}, "001", {self.sid: []}, "")
        self.assertEqual(out["scenes"][0]["stage"]["set"], "street")
        self.assertEqual(self.tl["scenes"][0]["stage"]["set"], "palace")                # the old timeline is untouched


class Groups(unittest.TestCase):
    def test_frames_group_by_their_scene_and_those_of_a_scene_that_is_gone_are_orphans(self):
        refs = [{"n": 1, "t": 6, "scene": "sc-00000002", "scene_t": 0.6, "note": "a"}, {"n": 2, "t": 7, "scene": "sc-00000002", "scene_t": 1.6}, {"n": 3, "t": 1, "scene": "sc-gone", "scene_t": 0, "note": "c"}]
        groups, orphans = ea.group(refs, TL)
        self.assertEqual(list(groups), ["sc-00000002"])
        self.assertEqual([r["n"] for r in groups["sc-00000002"]], [1, 2])
        self.assertEqual([r["n"] for r in orphans], [3])

    def test_a_frame_with_no_scene_is_found_from_its_time_by_the_timeline(self):
        groups, orphans = ea.group([{"n": 1, "t": 12.0}], TL)
        self.assertEqual((list(groups), orphans), (["sc-00000003"], []))


class Run(unittest.TestCase):
    """The whole edit with a fake model and a fake renderer: the status protocol the panel already reads."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="bea-", dir=TMP))
        self.run = self.tmp / "run"
        self.video = self.run / "video"
        (self.video / "project").mkdir(parents=True)
        (self.video / "renders").mkdir()
        (self.run / "voice").mkdir()
        (self.run / "voice" / "take.wav").write_bytes(b"RIFF")
        (self.run / "voice" / "take.json").write_text(json.dumps(TAKE), encoding="utf-8")
        (self.run / "script.json").write_text(json.dumps(SCRIPT), encoding="utf-8")
        (self.run / "timeline.json").write_text(json.dumps({**TL, "style": "flat-vector"}), encoding="utf-8")
        e = self.video / "edits" / "001"
        e.mkdir(parents=True)
        (e / "request.json").write_text(json.dumps({"id": "001", "text": "calmer", "refs": [{"n": 1, "t": 6.0, "scene": "sc-00000002", "scene_t": 0.6, "shot": None, "image": "frame-1.jpg", "note": "make it a map scene"},
                                                                                              {"n": 2, "t": 1.0, "scene": "sc-gone", "scene_t": 1.0, "shot": None, "image": "frame-2.jpg", "note": "lost"}]}), encoding="utf-8")
        (e / "status.json").write_text(json.dumps({"status": "queued", "step": "queued", "message": "", "scenes": [], "render": None, "started": None, "finished": None}), encoding="utf-8")
        self.asked, self.rendered = [], []

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def ask(self, prompt):
        self.asked.append(prompt)
        return json.dumps({"scenes": {"sc-00000002": {"layout": "map"}}})

    def render(self, folder, files, wav, **kw):
        self.rendered.append((kw.get("final_name"), json.loads(files["timeline.json"])["scenes"][1]["layout"]))
        out = Path(folder) / "video" / "renders" / kw["final_name"]
        out.write_bytes(b"mp4")
        return {"ok": True, "failed": None, "error": None, "final": str(out)}

    def status(self):
        return json.loads((self.video / "edits" / "001" / "status.json").read_text(encoding="utf-8"))

    def go(self):
        ea.run(self.video, "001", ask=self.ask, render=self.render, cfg={}, db=None, log=lambda s: None)

    def test_an_edit_changes_the_named_scene_renders_a_new_file_and_never_calls_the_voice(self):
        self.go()
        st = self.status()
        self.assertEqual((st["status"], st["step"]), ("done", "done"))
        self.assertEqual(st["render"], "final-edit-001.mp4")
        self.assertEqual(self.rendered, [("final-edit-001.mp4", "map")])
        self.assertEqual(len(self.asked), 1)
        self.assertEqual([o["note"] for o in st["orphaned"]], ["lost"])                # shown for review, applied to nobody
        tl = json.loads((self.run / "timeline.json").read_text(encoding="utf-8"))
        self.assertEqual(tl["scenes"][1]["layout"], "map")
        self.assertTrue((self.run / "timeline.before-edit-001.json").exists())          # the timeline before the edit is kept
        self.assertEqual([(f["id"], f["scene"], f["orphaned"]) for f in frames.load(self.run / "frames.json")], [(1, "sc-00000002", False), (2, "sc-gone", True)])
        self.assertNotIn("lost", self.asked[0])                                         # an orphan is not offered to the model

    def test_an_invalid_patch_fails_the_edit_with_the_reason_and_changes_nothing(self):
        self.ask = lambda prompt: json.dumps({"scenes": {"sc-00000005": {"layout": "map"}}})
        self.go()
        st = self.status()
        self.assertEqual(st["status"], "failed")
        self.assertIn("sc-00000005", st["message"])
        self.assertEqual(self.rendered, [])
        self.assertEqual(json.loads((self.run / "timeline.json").read_text(encoding="utf-8"))["scenes"][1]["layout"], "idea")

    def test_a_failed_render_fails_the_edit_and_keeps_the_old_timeline(self):
        self.render = lambda folder, files, wav, **kw: {"ok": False, "failed": "render", "error": "boom", "final": None}
        self.go()
        self.assertEqual(self.status()["status"], "failed")
        self.assertIn("boom", self.status()["message"])
        self.assertEqual(json.loads((self.run / "timeline.json").read_text(encoding="utf-8"))["scenes"][1]["layout"], "idea")


if __name__ == "__main__":
    unittest.main()
