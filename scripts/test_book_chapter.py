"""Tests for book/chapter.py (a Chapter video, start to finish, with the model, the voice and the renderer replaced by fakes). Run: python -I -X utf8 scripts\\test_book_chapter.py"""
import json
import re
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
from book import chapter, stages, story, voice

TEXT = " ".join(f"Sentence {i} explains a thought about power, patience and people in the court of a king." for i in range(1, 60))
ANALYSIS = {"central_idea": "Do not outshine your master.", "concepts": ["insecurity", "flattery"], "examples": [{"text": "A courtier", "illustrative": False}], "takeaways": ["Shine quietly"]}


TMP = envcfg.load()["env"]["TMP"]   # once: loading the config is slow

def make_script(n=8):
    purposes = ["hook"] + ["point"] * (n - 3) + ["example", "conclusion"]
    return {"title": "Never outshine", "segments": [{"id": f"s{i + 1:02d}", "narration": " ".join(f"alpha{i}beta{k}" + ("." if i == 0 and k == 7 else "") for k in range(30)), "purpose": purposes[i], "visual": "a person at a desk"} for i in range(n)]}


def make_plan(script):
    return {"characters": [{"id": "c1", "name": "Advisor", "skin": 1, "hair": 0, "cloth": 2, "glasses": True, "bun": False}, {"id": "c2", "name": "Ruler", "skin": 0, "hair": 1, "cloth": 0}],
            "scenes": [{"segment": g["id"], "layout": story.LAYOUTS[i % 6], "cast": {"a": "c1", "b": "c2"}, "camera": story.CAMERAS[i % 4], "transition": None, "note": ""} for i, g in enumerate(script["segments"])]}


class Fakes:
    """The model, the voice and the renderer, with a record of every call."""
    def __init__(self):
        self.asked, self.narrated, self.rendered, self.prompts, self.narrate_kw = [], [], [], [], []
        self.script = make_script()
        self.script_replies = None
        self.too_long = 0              # how many narrations come back over the limit
        self.duration = 40.0

    def ask(self, label):
        def ask(prompt):
            self.asked.append(label)
            self.prompts.append(prompt)
            if label == "analysis":
                return json.dumps(ANALYSIS)
            if label == "script":
                return json.dumps(next(self.script_replies) if self.script_replies else self.script)
            if "SHADOW-PUPPET" in prompt:       # a plan for the theatre: every scene has a stage whose beats are on words of its own narration
                scenes = []
                for sid, narr in re.findall(r"^(s\d\d) \[.*?\| narration: (.*)$", prompt, re.M):
                    w = narr.split()
                    scenes.append({"segment": sid, "camera": "push", "transition": None, "note": "",
                                   "stage": {"set": "palace", "actors": [{"id": "king", "role": "king", "at": "center"}, {"id": "noble", "role": "noble", "at": "offstage-left"}], "props": [{"id": "throne", "kind": "throne", "at": "right"}],
                                             "beats": [{"at": w[1].strip(".,"), "who": "noble", "do": "enter", "to": "left"}, {"at": w[4].strip(".,"), "who": "king", "do": "speak"}]}})
                return json.dumps({"scenes": scenes})
            ids = re.findall(r"^(s\d\d) \[", prompt, re.M)               # the plan is made for the segments the prompt shows (a trimmed script has fewer)
            return json.dumps(make_plan({"segments": [{"id": i} for i in ids]}))
        return ask

    def narrate(self, segments, folder, url, profile, seed, **kw):
        self.narrated.append(list(segments))
        self.narrate_kw.append(kw)
        if self.too_long:
            self.too_long -= 1
            e = voice.TooLong("too long")
            e.seconds = 185.0
            raise e
        Path(folder).mkdir(parents=True, exist_ok=True)
        t, out = 0.0, []
        for i, text in enumerate(segments, 1):
            out.append({"id": f"s{i:02d}", "text": text, "start": round(t, 3), "end": round(t + 4.0, 3), "seed": 11, "attempts": 1, "status": "ok", "heard": text})
            t += 4.35
        (Path(folder) / "take.wav").write_bytes(b"RIFFfake")
        take = {"file": str(Path(folder) / "take.wav"), "duration": out[-1]["end"], "provider": "VoiceStudio", "profile": profile, "voice_mark": "non-commercial voice", "segments": out}
        (Path(folder) / "take.json").write_text(json.dumps(take), encoding="utf-8")
        return take

    def render(self, folder, files, wav, **kw):
        self.rendered.append(sorted(files))
        final = Path(folder) / "video" / "renders" / "final.mp4"
        final.parent.mkdir(parents=True, exist_ok=True)
        final.write_bytes(b"mp4")
        self.duration = json.loads(files["timeline.json"])["duration"]
        return {"ok": True, "failed": None, "final": str(final), "found": {"duration": json.loads(files["timeline.json"])["duration"], "audio": True, "spread": 99}, "voice_mark": "non-commercial voice"}


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="bch-", dir=TMP))
        self.db = str(self.tmp / "q.db")
        con = sqlite3.connect(self.db)
        con.execute("PRAGMA synchronous = OFF")   # a throwaway file: the schema has ~40 tables, each created with its own fsync
        con.executescript((ROOT / "api" / "schema.sql").read_text(encoding="utf-8"))
        con.execute("INSERT INTO books (id, title, filename, status, extraction_version, created, updated) VALUES ('bk1', 'The Book', 'b.pdf', 'ready', 1, 'now', 'now')")
        con.execute("INSERT INTO book_chapters (book_id, extraction_version, n, title, subtitle, page_from, page_to, kind, text) VALUES ('bk1', 1, 5, 'Law 1', 'Never Outshine', 4, 9, 'chapter', ?)", [TEXT])
        con.execute("INSERT INTO book_chapters (book_id, extraction_version, n, title, subtitle, page_from, page_to, kind, text) VALUES ('bk1', 1, 1, 'Front cover', '', 1, 1, 'front', '')")
        con.commit()
        con.close()
        self.runs = self.tmp / "runs"
        self.fk = Fakes()
        self.deps = chapter.Deps(ask=self.fk.ask, narrate=self.fk.narrate, render=self.fk.render, inspect=lambda p: {"duration": self.fk.duration, "audio": True, "spread": 99},
                                 cfg={"book_narrator_profile": "p1", "voicestudio_url": "http://x", "book_style": "flat-vector"})

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def q(self, sql, *a):
        con = sqlite3.connect(self.db)
        con.row_factory = sqlite3.Row
        try:
            return [dict(r) for r in con.execute(sql, a)]
        finally:
            con.close()

    def new(self, n=5, style="flat-vector"):
        return chapter.create(self.db, "bk1", n, runs=self.runs, style=style)

    def go(self, run_id, confirm=False):
        return chapter.run(self.db, run_id, runs=self.runs, deps=self.deps, confirm=confirm, log=lambda s: None)

    def approve(self, run_id):
        chapter.approve(self.runs / run_id)

    def statuses(self, run_id):
        return {r["stage"]: r["status"] for r in stages.status(self.db, run_id, chapter.NAMES)}


class Create(Case):
    def test_a_chapter_video_is_a_book_run_tied_to_its_chapter_and_version(self):
        rid = self.new()
        run = self.q("SELECT * FROM runs WHERE id = ?", rid)[0]
        self.assertEqual((run["workspace"], run["width"], run["height"]), ("book", 1080, 1920))
        self.assertIn("non-commercial voice", json.loads(run["warnings_json"]))
        cv = self.q("SELECT * FROM chapter_videos WHERE run_id = ?", rid)[0]
        self.assertEqual((cv["book_id"], cv["chapter_n"], cv["version"], cv["extraction_version"]), ("bk1", 5, 1, 1))
        self.assertEqual(len(self.q("SELECT * FROM chapter_video_stages WHERE run_id = ?", rid)), len(chapter.NAMES))

    def test_the_language_is_chosen_per_video_and_goes_to_the_script_and_the_voice(self):
        hi = chapter.create(self.db, "bk1", 5, runs=self.runs, style="flat-vector", language="Hindi")
        self.assertEqual(json.loads((self.runs / hi / "request.json").read_text(encoding="utf-8"))["language"], "Hindi")
        self.go(hi)
        self.assertIn("Devanagari", next(p for p in self.fk.prompts if "narration script" in p or "Write the narration" in p))
        self.assertEqual(json.loads((self.runs / hi / "script.json").read_text(encoding="utf-8"))["language"], "Hindi")
        self.approve(hi)
        self.go(hi)
        self.assertEqual(self.fk.narrate_kw[-1]["language"], "Hindi")
        with self.assertRaises(ValueError):
            chapter.create(self.db, "bk1", 5, runs=self.runs, style="flat-vector", language="Klingon")

    def test_a_shadow_puppet_video_is_planned_as_stages_and_built_as_the_theatre(self):
        rid = self.new(style="shadow-puppet")
        self.go(rid)
        self.approve(rid)
        self.assertEqual(self.go(rid)["state"], "done")
        self.assertIn("SHADOW-PUPPET", next(p for p in self.fk.prompts if "SHADOW-PUPPET" in p))
        tl = json.loads((self.runs / rid / "timeline.json").read_text(encoding="utf-8"))
        self.assertTrue(all(sc["stage"]["set"] == "palace" and sc["layout"] == "stage" for sc in tl["scenes"]))
        looks = json.loads((self.runs / rid / "looks.json").read_text(encoding="utf-8"))
        self.assertEqual((looks["sets"], looks["roles"], looks["props"]), (["palace"], ["king", "noble"], ["throne"]))
        self.assertEqual(tl["title"], "Never outshine")

    def test_regenerating_makes_a_new_version_and_keeps_the_old_one(self):
        a, b = self.new(), self.new()
        self.assertNotEqual(a, b)
        self.assertEqual([r["version"] for r in self.q("SELECT version FROM chapter_videos ORDER BY version")], [1, 2])
        self.assertEqual(len(self.q("SELECT id FROM runs")), 2)

    def test_only_a_real_chapter_can_be_made_into_a_video(self):
        with self.assertRaises(ValueError):
            self.new(1)            # the front cover
        with self.assertRaises(ValueError):
            self.new(99)

    def test_without_a_chosen_style_nothing_is_made(self):
        with self.assertRaises(ValueError):
            chapter.create(self.db, "bk1", 5, runs=self.runs, style=None)


class Pipeline(Case):
    def test_the_pipeline_stops_once_after_the_script_is_checked_and_resumes_when_approved(self):
        rid = self.new()
        out = self.go(rid)
        self.assertEqual((out["state"], out["stage"]), ("waiting", "approval"))
        self.assertEqual(self.fk.asked, ["analysis", "script"])
        self.assertEqual(self.fk.narrated, [])                              # no voice or animation work before the approval
        folder = self.runs / rid
        for f in ("chapter.json", "analysis.json", "script.json", "script-check.json"):
            self.assertTrue((folder / f).exists(), f)
        self.approve(rid)
        out = self.go(rid)
        self.assertEqual(out["state"], "done", self.q("SELECT stage, error FROM chapter_video_stages WHERE status = 'failed'"))
        self.assertEqual(self.fk.asked, ["analysis", "script", "scene-plan"])        # three model calls in all
        for f in ("voice/take.json", "plan.json", "looks.json", "timeline.json", "output-check.json", "result.json"):
            self.assertTrue((folder / f).exists(), f)
        self.assertEqual(self.q("SELECT status, stage FROM runs WHERE id = ?", rid)[0], {"status": "ok", "stage": "done"})
        self.assertEqual(self.q("SELECT length_s FROM runs WHERE id = ?", rid)[0]["length_s"], round(json.loads((folder / "timeline.json").read_text(encoding="utf-8"))["duration"]))

    def test_the_script_carries_permanent_scene_ids_and_an_estimate(self):
        rid = self.new()
        self.go(rid)
        script = json.loads((self.runs / rid / "script.json").read_text(encoding="utf-8"))
        self.assertTrue(all(g["scene_id"].startswith("sc-") for g in script["segments"]))
        self.assertEqual(script["estimate_s"], story.estimate_seconds(script))

    def test_a_script_that_breaks_the_schema_is_asked_for_again_once_and_then_the_stage_fails(self):
        self.fk.script_replies = iter([{"title": "x", "segments": []}, make_script()])
        rid = self.new()
        self.assertEqual(self.go(rid)["state"], "waiting")
        self.assertEqual(self.fk.asked.count("script"), 2)
        self.fk.script_replies = iter([{"title": "x", "segments": []}] * 2)
        rid2 = self.new()
        out = self.go(rid2)
        self.assertEqual((out["state"], out["stage"]), ("failed", "script"))
        self.assertIn("segments", self.q("SELECT error FROM chapter_video_stages WHERE run_id = ? AND stage = 'script'", rid2)[0]["error"])

    def test_a_script_edited_too_long_fails_its_check_before_any_voice_work(self):
        rid = self.new()
        self.go(rid)
        path = self.runs / rid / "script.json"
        script = json.loads(path.read_text(encoding="utf-8"))
        script["segments"][2]["narration"] = "long " * 700
        path.write_text(json.dumps(script), encoding="utf-8")
        stages.retry(self.db, rid, "script-check", names=chapter.NAMES)
        self.assertEqual(self.go(rid)["stage"], "script-check")
        self.assertIn("179", self.q("SELECT error FROM chapter_video_stages WHERE run_id = ? AND stage = 'script-check'", rid)[0]["error"])
        self.assertEqual(self.fk.narrated, [])

    def test_a_narration_over_the_limit_is_trimmed_once_and_made_again(self):
        self.fk.script = make_script(10)
        self.fk.script["segments"][4]["purpose"] = "example"
        self.fk.script["segments"][6]["purpose"] = "example"
        self.fk.too_long = 1
        rid = self.new()
        self.go(rid)
        self.approve(rid)
        self.assertEqual(self.go(rid)["state"], "done")
        self.assertEqual(len(self.fk.narrated), 2)
        self.assertLess(len(self.fk.narrated[1]), len(self.fk.narrated[0]))
        trimmed = json.loads((self.runs / rid / "script.json").read_text(encoding="utf-8"))
        self.assertEqual(len(trimmed["segments"]), len(self.fk.narrated[1]))
        self.assertEqual([g["id"] for g in trimmed["segments"]], [f"s{i:02d}" for i in range(1, len(trimmed["segments"]) + 1)])      # ids run on again
        self.assertTrue((self.runs / rid / "script.before-trim.json").exists())

    def test_a_narration_still_over_after_the_trim_stops_before_any_animation_work(self):
        self.fk.script = make_script(10)
        self.fk.script["segments"][4]["purpose"] = "example"
        self.fk.too_long = 2
        rid = self.new()
        self.go(rid)
        self.approve(rid)
        out = self.go(rid)
        self.assertEqual((out["state"], out["stage"]), ("failed", "voice"))
        self.assertEqual(self.fk.rendered, [])
        self.assertEqual(self.fk.asked.count("scene-plan"), 0)

    def test_voice_unreachable_fails_the_voice_stage_with_the_message_and_a_retry(self):
        def down(*a, **k):
            raise voice.VoiceError("VoiceStudio is not running at http://x: open the app")
        self.deps.narrate = down
        rid = self.new()
        self.go(rid)
        self.approve(rid)
        self.assertEqual(self.go(rid)["stage"], "voice")
        self.assertIn("VoiceStudio is not running", self.q("SELECT error FROM chapter_video_stages WHERE run_id = ? AND stage = 'voice'", rid)[0]["error"])
        self.deps.narrate = self.fk.narrate
        stages.retry(self.db, rid, "voice", names=chapter.NAMES)
        self.assertEqual(self.go(rid, confirm=True)["state"], "done")

    def test_re_rendering_never_calls_the_model_or_the_voice_again(self):
        rid = self.new()
        self.go(rid)
        self.approve(rid)
        self.go(rid)
        asked, narrated = list(self.fk.asked), len(self.fk.narrated)
        stages.retry(self.db, rid, "render", names=chapter.NAMES)
        self.assertEqual(self.statuses(rid)["output-check"], "stale")
        self.assertEqual(self.go(rid)["state"], "stale")                  # waits for the user's confirmation
        self.assertEqual(self.go(rid, confirm=True)["state"], "done")
        self.assertEqual((self.fk.asked, len(self.fk.narrated)), (asked, narrated))
        self.assertEqual(len(self.fk.rendered), 2)

    def test_changing_the_script_marks_everything_after_it_stale_and_keeps_the_files(self):
        rid = self.new()
        self.go(rid)
        self.approve(rid)
        self.go(rid)
        stages.retry(self.db, rid, "script", names=chapter.NAMES)
        st = self.statuses(rid)
        self.assertEqual((st["analysis"], st["script"], st["voice"], st["render"], st["finalize"]), ("done", "pending", "stale", "stale", "stale"))
        self.assertTrue((self.runs / rid / "voice" / "take.json").exists())

    def test_the_render_gets_a_timeline_with_the_scene_ids_of_the_script_and_the_chosen_style(self):
        rid = self.new()
        self.go(rid)
        self.approve(rid)
        self.go(rid)
        script = json.loads((self.runs / rid / "script.json").read_text(encoding="utf-8"))
        tl = json.loads((self.runs / rid / "timeline.json").read_text(encoding="utf-8"))
        self.assertEqual([s["id"] for s in tl["scenes"]], [g["scene_id"] for g in script["segments"]])
        self.assertIn("timing.json", self.fk.rendered[0])
        self.assertEqual(json.loads((self.runs / rid / "looks.json").read_text(encoding="utf-8"))["style"], "flat-vector")


class Approval(Case):
    def test_approving_is_recorded_and_a_rejection_keeps_the_run_waiting(self):
        rid = self.new()
        self.go(rid)
        chapter.approve(self.runs / rid, approved=False)
        self.assertEqual(self.go(rid)["state"], "waiting")
        chapter.approve(self.runs / rid)
        self.assertEqual(json.loads((self.runs / rid / "approval.json").read_text(encoding="utf-8"))["approved"], True)


if __name__ == "__main__":
    unittest.main()
