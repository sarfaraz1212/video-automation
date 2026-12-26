"""Oddly Satisfying Videos (satisfying/): the stages with fakes for everything outside. No Claude, no network, no renderer, no real database.
Run: python -I -X utf8 scripts\\test_satisfying_pipeline.py"""
import array
import hashlib
import json
import math
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
for p in (ROOT, ROOT / "scripts", ROOT / "api"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from book import stages  # noqa: E402
from satisfying import briefs, builder, render, video  # noqa: E402
from sqlite_db import SqliteDB  # noqa: E402

WORDS = {"answer": "toucan", "top": "CAN YOU GUESS IT?", "end": "TOUCAN!", "look": "molten", "focus": [0.5, 0.4], "youtube_title": "Can you guess it?",
         "youtube_description": "One block, 254 cuts.", "instagram_caption": "How early did you know?"}


class Fakes:
    """Records what would have reached outside."""

    def __init__(self, replies=None, fail=None):
        self.asked, self.made, self.films, self.fail = [], [], 0, fail
        self.replies = list(replies or [json.dumps(WORDS), '{"problems": []}'])

    def deps(self):
        return video.Deps(tools=lambda claude: None, ask=self.ask, shrink=self.shrink, make=self.make, film=self.film, sheet=self.sheet, loop=lambda *a: .99)

    def ask(self, prompt, folder, request, label):
        self.asked.append((prompt, request["model"], request["effort"]))
        reply = self.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply

    def shrink(self, source, target):
        shutil.copy2(source, target)
        return 900, 900

    def make(self, folder, spec):
        self.made.append(spec)
        film = Path(folder) / "film"
        film.mkdir(exist_ok=True)
        for name in ("film.json", "frames.bin", "sound.wav"):
            (film / name).write_bytes(b"{}")

    def film(self, folder, seconds, db, log):
        self.films += 1
        if self.fail:
            error, self.fail = self.fail, None
            raise error
        out = Path(folder) / "video" / "renders"
        out.mkdir(parents=True, exist_ok=True)
        (out / "final.mp4").write_bytes(b"film")
        return []

    def sheet(self, folder, seconds):
        path = Path(folder) / "video" / "check.jpg"
        path.write_bytes(b"jpg")
        return path


class Case(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.old = {k: os.environ.get(k) for k in ("VP_PIPELINE_DIR", "VP_ADMIN_SQLITE")}
        self.addCleanup(self.restore)
        self.db = str(Path(self.tmp.name) / "test.sqlite")
        os.environ.update(VP_PIPELINE_DIR=self.tmp.name, VP_ADMIN_SQLITE=self.db)
        SqliteDB(self.db).con.close()      # the real schema
        fonts = Path(self.tmp.name) / "package" / "assets"
        fonts.mkdir(parents=True)
        shutil.copytree(ROOT / "satisfying" / "lib", fonts.parent / "lib")
        for name in builder.FONTS.values():
            (fonts / name).write_bytes(b"font")
        self.here, builder.HERE = builder.HERE, fonts.parent
        self.addCleanup(lambda: setattr(builder, "HERE", self.here))

    def restore(self):
        for k, v in self.old.items():
            os.environ.pop(k, None) if v is None else os.environ.__setitem__(k, v)

    def new(self, **k):
        return video.new(self.db, **{"kind": "slice", "picture": b"image", **k})

    def go(self, run_id, fakes):
        return video.run(self.db, run_id, fakes.deps(), log=lambda *a: None)

    def file(self, run_id, name):
        return video.read(video.runs_dir() / run_id / name)

    def statuses(self, run_id):
        return {s["stage"]: s["status"] for s in stages.status(self.db, run_id, video.NAMES)}


class Pipeline(Case):
    def test_whole_run_uses_two_claude_calls_with_the_chosen_model(self):
        run_id, fakes = self.new(model="claude-opus-5-6", effort="high", channel="@me"), Fakes()
        self.assertRegex(run_id, r"^os-[0-9a-f]{8}$")
        self.assertEqual(self.go(run_id, fakes)["state"], "done")
        self.assertEqual([a[1:] for a in fakes.asked], [("claude-opus-5-6", "high")] * 2)
        self.assertEqual(self.file(run_id, "post.json")["youtube"]["title"], WORDS["youtube_title"])
        page = json.loads((video.runs_dir() / run_id / "video/project/assets/plan.json").read_text(encoding="utf-8"))
        self.assertEqual((page["top"], page["end"], page["mark"], page["picture"]), ("CAN YOU GUESS IT?", "TOUCAN!", "@me", "picture.jpg"))
        con = sqlite3.connect(self.db)
        self.assertEqual(con.execute("SELECT title, workspace, status, stage FROM runs").fetchone(), (WORDS["youtube_title"], "satisfying", "ok", "done"))
        self.assertEqual(con.execute("SELECT title, caption FROM publish_drafts").fetchone(), (WORDS["youtube_title"], WORDS["youtube_description"]))
        con.close()
        self.assertEqual(self.file(run_id, "video/project/timing.json")["TOTAL"], 35)      # the Publish button looks for it

    def test_a_bad_reply_gets_one_correction(self):
        fakes = Fakes([json.dumps({**WORDS, "top": "GUESS THE TOUCAN"}), json.dumps(WORDS), '{"problems": []}'])
        run_id = self.new()
        self.assertEqual(self.go(run_id, fakes)["state"], "done")
        self.assertEqual(len(fakes.asked), 3)

    def test_a_killed_run_is_retried_from_the_stage_it_died_in(self):
        run_id, fakes = self.new(), Fakes(fail=KeyboardInterrupt())
        with self.assertRaises(KeyboardInterrupt):
            self.go(run_id, fakes)
        self.assertEqual(self.statuses(run_id)["page"], "done")
        self.assertEqual(self.go(run_id, fakes), {"state": "failed", "stage": "render"})      # shown as interrupted until Retry
        video.again(self.db, run_id, "render")
        self.assertEqual(self.go(run_id, fakes)["state"], "done")
        self.assertEqual((len(fakes.made), len(fakes.asked), fakes.films), (1, 2, 2))  # movement and words were not made twice

    def test_films_wait_in_line_and_one_that_fails_does_not_stop_the_rest(self):
        first, second, third = (self.new(kind=k) for k in ("slice", "popcorn", "tray"))
        self.assertEqual(video.claim(self.db), first)
        self.assertIsNone(video.claim(self.db))      # one at a time
        self.assertTrue(stages.alive(video.runs_dir() / first))
        fakes = Fakes([json.dumps(WORDS), '{"problems": []}', RuntimeError("no answer"), json.dumps(WORDS), '{"problems": []}'])
        with mock.patch.object(video, "Deps", lambda deps=fakes.deps(): deps), mock.patch.object(video, "db_path", lambda: self.db), mock.patch("builtins.print"):
            self.assertEqual(video.main(["run", first, "--launched"]), 0)
        with video.connect(self.db) as con:
            self.assertEqual(con.execute("SELECT id, status, stage FROM runs ORDER BY rowid").fetchall(),
                             [(first, "ok", "done"), (second, "failed", "words"), (third, "ok", "done")])

    def test_a_usage_limit_fails_the_stage_and_retry_continues(self):
        run_id, fakes = self.new(), Fakes([RuntimeError("usage limit reached"), json.dumps(WORDS), '{"problems": []}'])
        self.assertEqual(self.go(run_id, fakes), {"state": "failed", "stage": "words"})
        video.again(self.db, run_id, "words")
        self.assertEqual(self.go(run_id, fakes)["state"], "done")

    def test_an_edit_also_clears_a_later_failure(self):
        run_id, fakes = self.new(), Fakes(fail=RuntimeError("no space left"))
        self.assertEqual(self.go(run_id, fakes)["stage"], "render")
        video.edit(self.db, run_id, seconds=30)
        self.assertEqual(self.go(run_id, fakes)["state"], "done")

    def test_text_saved_in_the_publish_dialog_is_kept(self):
        run_id, fakes = self.new(), Fakes()
        self.go(run_id, fakes)
        with video.connect(self.db) as con:
            con.execute("UPDATE publish_drafts SET title = 'mine'")
        video.edit(self.db, run_id, top="NEW")
        self.go(run_id, fakes)
        with video.connect(self.db) as con:
            self.assertEqual(con.execute("SELECT title FROM publish_drafts").fetchall(), [("mine",)])

    def test_an_edit_renders_again_without_claude_and_keeps_the_seed(self):
        run_id, fakes = self.new(), Fakes()
        self.go(run_id, fakes)
        video.edit(self.db, run_id, top="WHAT IS IT?", look="candy", seconds=45)
        self.assertEqual(self.go(run_id, fakes)["state"], "done")
        self.assertEqual((len(fakes.asked), fakes.films), (2, 2))
        self.assertEqual(fakes.made[1], {**fakes.made[0], "seconds": 45})
        plan = video.film_plan(video.runs_dir() / run_id)
        self.assertEqual((plan["top"], plan["look"], plan["end"]), ("WHAT IS IT?", "candy", "TOUCAN!"))

    def test_problems_become_warnings_not_failures(self):
        run_id = self.new()
        self.assertEqual(self.go(run_id, Fakes([json.dumps(WORDS), '{"problems": ["The title is cut off."]}']))["state"], "done")
        self.assertEqual(self.file(run_id, "warnings.json"), [{"stage": "check", "message": "The title is cut off."}])

    def test_the_gear_type_has_no_picture(self):
        run_id, fakes = self.new(kind="gear", picture=None), Fakes()
        self.assertEqual(self.go(run_id, fakes)["state"], "done")
        self.assertNotIn("picture.jpg", fakes.asked[0][0])

    def test_without_claude_nothing_is_asked(self):
        run_id, fakes = self.new(claude=False, top="WHAT IS IT?", end="A BIRD!", look="candy"), Fakes()
        self.assertEqual(self.go(run_id, fakes)["state"], "done")
        self.assertEqual(fakes.asked, [])
        plan = video.film_plan(video.runs_dir() / run_id)
        self.assertEqual((plan["top"], plan["end"], plan["look"], plan["focus"]), ("WHAT IS IT?", "A BIRD!", "candy", [.5, .5]))
        self.assertEqual(self.file(run_id, "post.json")["youtube"]["title"], "WHAT IS IT?")

    def test_a_missing_program_stops_the_run_before_claude_is_used(self):
        run_id, fakes = self.new(), Fakes()
        deps = fakes.deps()
        deps.tools = render.tools
        with mock.patch("envcfg.load", lambda: {k: "/nowhere" for k in ("node", "hyperframes", "chrome", "ffmpeg", "ffprobe", "claude")}):
            self.assertEqual(video.run(self.db, run_id, deps, log=lambda *a: None), {"state": "failed", "stage": "prepare"})
        self.assertIn("Node.js is not on this PC", stages.status(self.db, run_id, video.NAMES)[0]["error"])
        self.assertEqual(fakes.asked, [])

    def test_wrong_requests_are_refused(self):
        for bad in ({"kind": "nope"}, {"picture": None}, {"kind": "gear"}, {"seconds": 14}, {"seconds": 91}, {"model": "claude-haiku-5-5"}, {"top": "x" * 27}, {"claude": False}, {"look": "nope"}):
            with self.subTest(bad), self.assertRaises(ValueError):
                self.new(**bad)

    def test_typed_words_must_come_back_unchanged(self):
        check = briefs.words_check({"type": "slice", "top": "MY WORDS", "end": ""})
        self.assertTrue(any("exactly" in e for e in check(WORDS)))
        self.assertEqual(check({**WORDS, "top": "MY WORDS"}), [])


@unittest.skipUnless(shutil.which("node"), "Node is not on the PATH")
class Movement(unittest.TestCase):
    def test_the_movement_fits_the_length(self):
        make = ROOT / "satisfying" / "lib" / "make.js"
        for kind in briefs.TYPES:
            happens = []
            for seconds in (video.SHORTEST, 40, video.LONGEST):
                with self.subTest(kind, seconds=seconds), tempfile.TemporaryDirectory() as tmp:
                    spec = Path(tmp) / "spec.json"
                    spec.write_text(json.dumps({"type": kind, "seconds": seconds, "seed": 5}), encoding="utf-8")
                    out = json.loads(subprocess.run([shutil.which("node"), str(make), str(spec), tmp], check=True, capture_output=True).stdout)
                    film = json.loads((Path(tmp) / "film.json").read_text(encoding="utf-8"))
                    end = film.get("ANS") or film.get("END") or film.get("B") or film.get("T") or film["Tm"][-1]
                    self.assertTrue(1 < seconds - end < 6, f"the picture is finished at {end}")      # near the end at every length
                    happens.append(out["hits"])
            if kind != "slice":      # the knife always makes its 254 cuts, faster or slower
                self.assertTrue(happens[0] < happens[1] < happens[2], happens)

    def test_more_balls_sound_louder(self):
        make = ROOT / "satisfying" / "lib" / "make.js"
        for kind in ("tray", "board", "popcorn"):
            with self.subTest(kind), tempfile.TemporaryDirectory() as tmp:
                spec = Path(tmp) / "spec.json"
                spec.write_text(json.dumps({"type": kind, "seconds": 30, "seed": 5}), encoding="utf-8")
                subprocess.run([shutil.which("node"), str(make), str(spec), tmp], check=True, capture_output=True)
                splits = json.loads((Path(tmp) / "film.json").read_text(encoding="utf-8"))["Tm"]
                left = array.array("h", (Path(tmp) / "sound.wav").read_bytes()[44:])[::2]
                loud = [math.sqrt(sum(v * v for v in left[int(t * 48000):int((t + .3) * 48000)]) / 14400) for t in (splits[1], splits[6], splits[-1])]
                self.assertTrue(loud[0] < loud[1] < loud[2], loud)

    def test_same_seed_same_files_and_right_length(self):
        make = ROOT / "satisfying" / "lib" / "make.js"
        for kind in briefs.TYPES:
            with self.subTest(kind), tempfile.TemporaryDirectory() as tmp:
                sums = []
                for turn in ("a", "b"):
                    out = Path(tmp) / turn
                    out.mkdir()
                    (out / "spec.json").write_text(json.dumps({"type": kind, "seconds": 30, "seed": 5}), encoding="utf-8")
                    subprocess.run([shutil.which("node"), str(make), str(out / "spec.json"), str(out)], check=True, capture_output=True)
                    sums.append([hashlib.sha256((out / f).read_bytes()).hexdigest() for f in ("film.json", "frames.bin", "sound.wav")])
                self.assertEqual(*sums)
                film = json.loads((out / "film.json").read_text(encoding="utf-8"))
                self.assertEqual(film["dur"], 30)
                self.assertEqual((out / "sound.wav").stat().st_size, 44 + 30 * 48000 * 4)
                if kind == "reveal":
                    self.assertAlmostEqual(film["T"], 27.4, delta=1.5)
                if kind == "gear":
                    self.assertGreater(film["counts"][-1], 1200)


if __name__ == "__main__":
    unittest.main()
