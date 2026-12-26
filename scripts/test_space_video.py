"""Tests for space/video.py with fakes for the model, the voice, the pages and everything that draws or renders. Run from E:\\video automation: python -I -X utf8 scripts\\test_space_video.py"""
import contextlib
import io
import json
import os
import re
import shutil
import sqlite3
import sys
import tempfile
import unittest
from unittest import mock
import unittest.mock
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg
from book import stages
from space import assets, timeline, video

CFG = envcfg.load()
FIXTURE = json.loads((ROOT / "space" / "fixtures" / "plan.json").read_text(encoding="utf-8"))
CARD = json.loads((ROOT / "space" / "fixtures" / "testcard" / "assets.json").read_text(encoding="utf-8"))["catalogue"]
CATALOGUE = {i: {**e, "what": i, "kind": "sky" if i == "stars" else "planet", "credit": "c", "source_page": "s"} for i, e in CARD.items()}
CATALOGUE["galaxy-far"] = {**CATALOGUE["stars"], "id": "galaxy-far"}
CATALOGUE["ship"] = {**CATALOGUE["stars"], "id": "ship", "kind": "ship", "what": "the film's spaceship"}
PAGE = " ".join(f"{s['near']} {s['printed']}" for f in FIXTURE["facts"] for s in f["sources"])


class Fakes:
    """The fixture plan from Opus, an empty Scene from Sonnet, and a film that always measures well."""

    def __init__(self, plan=FIXTURE):
        self.plan, self.calls, self.narrated, self.die_at = json.loads(json.dumps(plan)), [], 0, None

    def ask(self, prompt, *, cwd, label, model, effort, **kw):
        self.calls.append((label, model, effort, prompt))
        if label == "space plan":
            return json.dumps(self.plan)
        if self.die_at == len(self.scene_calls):
            self.die_at = None
            raise KeyboardInterrupt      # the process is killed
        if label.startswith("space body"):
            return "```js\n// a ship\nexport default (k) => new k.THREE.Group();\n```"
        sid = label.split()[-1]
        move = "k.chase();" if "- ship:" in prompt else "k.frame('mars');" if "A PLANET CLOSE-UP" in prompt else ""
        return f"```js\nimport {{ scene }} from '../lib/director.js';\nscene('{sid}', (k) => {{ {move} return {{ update() {{}} }}; }});\n```"

    @property
    def scene_calls(self):
        return [c[0] for c in self.calls if c[0].startswith("space scene")]

    @property
    def plan_calls(self):
        return [c for c in self.calls if c[0] == "space plan"]

    def narrate(self, sentences, folder, url, profile, seed, language="English"):
        self.narrated += 1
        take = timeline.silent_take(sentences, folder, language)
        del take["silent"]
        return take

    def probe(self, project, start, end, cfg):
        tl = json.loads((Path(project) / "timeline.json").read_text(encoding="utf-8"))
        body = {"x": 0.5, "y": 0.4, "front": True, "r": 0.35, "at": [0, 0, 0]}
        real = {"mars": 3389.5, "earth": 6371.0084, "moon": 1737.4}
        return {"errors": [], "sameInAnyOrder": True, "differ": [], "sentences": [
            {"scene": s["id"], "sentence": n["id"], "dark": 0, "bright": 200, "mean": 30, "motion": 5, "bodies": {b: {**body, "radius": real.get(b, 1)} for b in s["bodies"]}}
            for s in tl["scenes"] for n in s["sentences"]]}

    def render(self, folder, tl, **kw):
        (folder / "video" / "renders").mkdir(parents=True, exist_ok=True)
        (folder / "video" / "renders" / "final.mp4").write_bytes(b"mp4")
        self.duration = tl["duration"]
        return {"ok": True, "failed": None, "error": None, "voice_mark": None}

    def deps(self, tmp):
        return video.Deps(ask=self.ask, narrate=self.narrate, render=self.render, probe=self.probe, film_check=lambda *a: {"ok": True, "faults": [], "errors": []},
                          inspect=lambda p: {"duration": self.duration, "audio": True, "spread": 200}, size=lambda p: (1080, 1920, 30), page=lambda url: PAGE,
                          fetch=lambda entries, **kw: 0, catalogue=CATALOGUE, bodies_dir=tmp / "known", cfg={**CFG, "voicestudio_url": "u", "book_narrator_profile": "p"})


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sp-", dir=CFG["env"]["TMP"]))
        self.db = str(self.tmp / "admin.db")
        con = sqlite3.connect(self.db)
        con.execute("PRAGMA synchronous = OFF")
        con.executescript((ROOT / "api" / "schema.sql").read_text(encoding="utf-8"))
        con.close()
        self.fakes = Fakes()

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def new(self, voiced=False, seconds=30):
        return video.create(self.db, "A short visit to Mars and then to our Moon", voiced, "English", seconds, runs=self.tmp)

    def go(self, rid, confirm=False):
        return video.run(self.db, rid, self.tmp, self.fakes.deps(self.tmp), confirm, log=lambda *a: None)

    def approve(self, rid):
        video.approve(rid, self.tmp)

    def row(self, rid):
        with contextlib.closing(sqlite3.connect(self.db)) as con:
            con.row_factory = sqlite3.Row
            return dict(con.execute("SELECT * FROM runs WHERE id = ?", [rid]).fetchone())

    def done(self, voiced=False):
        rid = self.new(voiced)
        self.go(rid)
        self.approve(rid)
        out = self.go(rid)
        self.assertEqual(out["state"], "done", stages.status(self.db, rid, video.NAMES))
        return rid


class Pipeline(Case):
    def test_a_run_stops_at_the_approval_gate_and_finishes_once_approved(self):
        rid = self.new()
        self.assertEqual(self.go(rid), {"state": "waiting", "stage": "approval"})
        self.assertEqual(self.fakes.scene_calls, [])
        self.assertEqual(self.fakes.plan_calls[0][1:3], ("claude-opus-5-6", "xhigh"))
        self.assertNotIn("<<", self.fakes.plan_calls[0][3])
        self.assertIn("approve", video.summary(self.db, rid, {"state": "waiting", "stage": "approval"}, self.tmp))
        self.assertEqual(self.go(rid)["state"], "waiting")
        self.approve(rid)
        self.assertEqual(self.go(rid)["state"], "done")
        self.assertEqual(len(self.fakes.scene_calls), 2)
        self.assertEqual({c[1:3] for c in self.fakes.calls if c[0].startswith("space scene")}, {("claude-sonnet-5-6", "xhigh")})
        row = self.row(rid)
        self.assertEqual((row["workspace"], row["status"], row["stage"], row["title"]), ("space", "ok", "done", FIXTURE["title"]))
        assets_ = json.loads((self.tmp / rid / "assets.json").read_text(encoding="utf-8"))
        self.assertLessEqual({"stars", "galaxy-far"}, set(assets_["catalogue"]))      # every film's sky: all of it
        self.assertIn("stars", (self.tmp / rid / "credits.txt").read_text(encoding="utf-8"))

    def test_a_note_after_a_failed_voice_makes_the_film_again(self):
        rid = self.new(voiced=True)
        self.go(rid)
        self.approve(rid)

        def too_long(*a, **kw):
            raise RuntimeError("the narration is over 179 s: send the plan back with a note to shorten it")
        good, self.fakes.narrate = self.fakes.narrate, too_long
        self.assertEqual(self.go(rid), {"state": "failed", "stage": "voice"})
        self.fakes.narrate = good
        video.feedback(self.db, rid, {}, "Shorten it.", self.tmp)
        self.fakes.plan["title"] = "A shorter visit"
        self.assertEqual(self.go(rid, confirm=True)["state"], "waiting")
        self.approve(rid)
        self.assertEqual(self.go(rid)["state"], "done")

    def test_the_run_the_api_launches_does_not_take_the_api_s_beat_for_another_process(self):
        rid = self.new()
        stages.beat(self.tmp / rid, True)
        ran = []
        with contextlib.redirect_stdout(io.StringIO()), unittest.mock.patch.object(video, "runs_dir", lambda: self.tmp), \
                unittest.mock.patch.object(video, "run", lambda *a, **kw: ran.append(a) or {"state": "waiting", "stage": "approval"}), unittest.mock.patch.object(video, "summary", lambda *a: ""):
            self.assertEqual(video.main(["run", rid], self.db), 2)
            self.assertEqual(video.main(["run", rid, "--launched"], self.db), 0)
        self.assertEqual(len(ran), 1)

    def test_a_note_before_there_is_a_plan_is_refused(self):
        with self.assertRaisesRegex(ValueError, "no plan"):
            video.feedback(self.db, self.new(), {}, "Make it calm.", self.tmp)

    def test_an_approval_of_an_older_plan_does_not_count(self):
        rid = self.new()
        self.go(rid)
        self.approve(rid)
        path = self.tmp / rid / "plan.json"
        path.write_text(path.read_text(encoding="utf-8") + " ", encoding="utf-8")
        self.assertEqual(self.go(rid)["state"], "waiting")
        with self.assertRaisesRegex(ValueError, "no checked plan"):
            self.approve(rid)

    def test_answers_with_a_note_send_the_plan_back_to_opus(self):
        rid = self.new()
        self.go(rid)
        self.assertEqual(video.feedback(self.db, rid, {}, "Make the Moon bigger.", self.tmp), "plan")
        self.assertEqual(self.go(rid, confirm=True)["state"], "waiting")
        self.assertEqual(len(self.fakes.plan_calls), 2)
        self.assertIn("Make the Moon bigger.", self.fakes.plan_calls[1][3])
        self.assertIn("YOU WROTE THIS PLAN BEFORE", self.fakes.plan_calls[1][3])
        self.assertTrue((self.tmp / rid / "plan.v1.json").is_file())
        ids = lambda n: [s["scene_id"] for s in json.loads((self.tmp / rid / n).read_text(encoding="utf-8"))["scenes"]]
        self.assertEqual(ids("plan.json"), ids("plan.v1.json"))

    def test_keep_it_on_every_question_repeats_only_the_fact_check(self):
        self.fakes.plan["facts"][0]["sources"][0]["printed"] = "not on the page"
        rid = self.new()
        self.go(rid)
        with self.assertRaisesRegex(ValueError, "questions are open"):
            self.approve(rid)
        with self.assertRaisesRegex(ValueError, "no open question"):
            video.feedback(self.db, rid, {"q9": "x"}, "", self.tmp)
        self.assertEqual(video.feedback(self.db, rid, {"fact-f1": "Keep it"}, "", self.tmp), "fact-check")
        self.assertEqual(self.go(rid, confirm=True)["state"], "waiting")
        self.assertEqual(len(self.fakes.plan_calls), 1)
        self.approve(rid)

    def test_a_killed_stage_resumes_there_and_redoes_nothing_finished(self):
        rid = self.new()
        self.go(rid)
        self.approve(rid)
        self.fakes.die_at = 2      # while the second Scene is written
        with self.assertRaises(KeyboardInterrupt):
            self.go(rid)
        self.assertEqual(self.go(rid), {"state": "failed", "stage": "scenes"})
        take = (self.tmp / rid / "voice" / "take.wav").stat().st_mtime_ns
        self.assertEqual(video.retry(self.db, rid, runs=self.tmp), "scenes")
        self.assertEqual(self.go(rid, confirm=True)["state"], "done")
        first, second = sorted(set(self.fakes.scene_calls), key=self.fakes.scene_calls.index)
        self.assertEqual((self.fakes.scene_calls.count(first), self.fakes.scene_calls.count(second), len(self.fakes.plan_calls)), (1, 2, 1))
        self.assertEqual((self.tmp / rid / "voice" / "take.wav").stat().st_mtime_ns, take)

    def test_a_silent_film_never_calls_voicestudio_and_carries_no_mark(self):
        rid = self.done(voiced=False)
        self.assertEqual(self.fakes.narrated, 0)
        self.assertEqual(json.loads(self.row(rid)["warnings_json"]), [])
        self.assertIsNone(json.loads((self.tmp / rid / "result.json").read_text(encoding="utf-8"))["voice_mark"])

    def test_a_voiced_film_carries_the_non_commercial_mark(self):
        rid = self.done(voiced=True)
        self.assertEqual(self.fakes.narrated, 1)
        self.assertEqual(json.loads(self.row(rid)["warnings_json"]), [video.MARK])
        self.assertEqual(json.loads((self.tmp / rid / "result.json").read_text(encoding="utf-8"))["voice_mark"], video.MARK)

    def test_the_ship_comes_from_the_catalogue_and_a_custom_body_is_built_once_and_kept(self):
        self.fakes.plan["bodies"] += [{"id": "ship", "source": "known", "size_km": None}, {"id": "beacon", "source": "custom", "build": "a cone on a tube", "size_km": None}]
        for s in self.fakes.plan["scenes"]:
            s["bodies"] += ["ship", "beacon"]
            s["scale"] = "none"
        with mock.patch.object(timeline, "legs", lambda plan: [1]):      # a flight leads to Scene 2, which is where the ship is seen
            rid = self.done()
        calls = [c[0] for c in self.fakes.calls]
        self.assertEqual((calls.count("space body beacon"), calls.count("space body ship")), (1, 0))
        prompts = [c[3] for c in self.fakes.calls if c[0].startswith("space scene")]
        self.assertTrue(prompts and all("there is no spaceship" in p and "- ship:" not in p for p in prompts))
        self.assertIn("ship", json.loads((self.tmp / rid / "assets.json").read_text(encoding="utf-8"))["catalogue"])
        self.assertEqual(sorted(f.name for f in (self.tmp / "known").glob("*.js")), ["beacon.js"])

    def test_the_terminal_commands_approve_and_refuse(self):
        os.environ["VP_PIPELINE_DIR"] = str(self.tmp)
        self.addCleanup(os.environ.pop, "VP_PIPELINE_DIR")
        rid = video.create(self.db, "A short visit to Mars and then to our Moon", False, "English", 30)
        video.run(self.db, rid, deps=self.fakes.deps(self.tmp), log=lambda *a: None)
        said = io.StringIO()
        with contextlib.redirect_stdout(said):
            self.assertEqual(video.main(["run", rid], self.db), 0)
            self.assertEqual(video.main(["approve", rid], self.db), 0)
            self.assertEqual(video.main(["approve", "sp-nothing"], self.db), 2)
            self.assertEqual(video.main(["new", "short"], self.db), 2)
            self.assertEqual(video.main(["feedback", rid, "--answer", "no-equals-sign"], self.db), 2)
        self.assertIn(f"approve {rid}", said.getvalue())
        self.assertTrue((self.tmp / "runs" / rid / "approval.json").is_file())

    def test_bad_input_is_refused(self):
        for idea, seconds in (("short", 60), ("x" * 1001, 60), ("a good long idea", 500)):
            with self.assertRaises(ValueError):
                video.create(self.db, idea, False, "English", seconds, runs=self.tmp)


if __name__ == "__main__":
    unittest.main()
