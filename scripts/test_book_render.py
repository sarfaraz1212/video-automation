"""Tests for book/render.py (a Book Animation film through the Render queue). Run from E:\\video automation: python -I -X utf8 scripts\\test_book_render.py
HyperFrames, ffmpeg and ffprobe are replaced by a fake runner: these tests are about the order of the steps, the queue ticket and what makes a film fail."""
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
import render_queue as rq
from book import builder, render

TAKE = {"file": "x.wav", "duration": 20.0, "segments": [{"id": f"s0{i}", "text": f"Line {i}.", "start": i * 5.0, "end": i * 5.0 + 4.5} for i in range(4)]}
CFG = {"node": "node", "hyperframes": "cli.js", "ffmpeg": "ffmpeg", "ffprobe": "ffprobe"}
GOOD = {"duration": 21.2, "audio": True, "spread": 120.0}


TMP = envcfg.load()["env"]["TMP"]   # once: loading the config is slow

class Fake:
    """The runner: records each command and answers like the tool would."""
    def __init__(self, check_errors=0, make_raw=True):
        self.calls, self.check_errors, self.make_raw = [], check_errors, make_raw

    def __call__(self, cmd, cwd=None, env=None):
        cmd = [str(c) for c in cmd]
        self.calls.append(cmd)
        if "check" in cmd:
            f = [{"severity": "error", "code": "x", "message": "bad"}] * self.check_errors
            return (1 if f else 0), json.dumps({"lint": {"findings": f}})
        if "render" in cmd:
            if self.make_raw:
                Path(cmd[cmd.index("-o") + 1]).write_bytes(b"raw")
            return 0, ""
        if cmd[0] == "ffmpeg":
            Path(cmd[-1]).write_bytes(b"final")
        return 0, ""

    def steps(self):
        return [("check" if "check" in c else "render" if "render" in c else "ffmpeg") for c in self.calls]


class RenderCase(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="bk-", dir=TMP))
        self.db = str(self.tmp / "q.db")
        self.wav = self.tmp / "take.wav"
        self.wav.write_bytes(b"RIFFwav")
        self.files = builder.build("flat-vector", TAKE)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def go(self, fake=None, inspect=None, name="book-style-flat-vector"):
        fake = fake or Fake()
        res = render.render_clip(self.tmp / name, self.files, self.wav, cfg=CFG, runner=fake, inspect=inspect or (lambda p: dict(GOOD)),
                                 measure=lambda p: (-14.5, -3.0), db=self.db, log=lambda s: None)
        return res, fake

    def test_a_good_clip_is_written_checked_rendered_and_normalised_in_order(self):
        res, fake = self.go()
        self.assertTrue(res["ok"], res)
        self.assertEqual(fake.steps(), ["check", "render", "ffmpeg"])
        project = self.tmp / "book-style-flat-vector" / "video" / "project"
        self.assertTrue((project / "index.html").exists() and (project / "timeline.json").exists())
        self.assertEqual((project / "assets" / "voice" / "take.wav").read_bytes(), b"RIFFwav")
        self.assertEqual(Path(res["final"]).read_bytes(), b"final")
        self.assertEqual(res["voice_mark"], "non-commercial voice")

    def test_the_render_holds_a_book_ticket_that_ends_succeeded(self):
        self.go()
        recent = rq.snapshot(self.db)["recent"]
        self.assertEqual([(j["workspace"], j["status"]) for j in recent], [("book", "succeeded")])

    def test_a_failed_check_stops_before_the_render_and_the_ticket_fails(self):
        res, fake = self.go(Fake(check_errors=2))
        self.assertEqual((res["ok"], res["failed"]), (False, "check"))
        self.assertEqual(fake.steps(), ["check"])
        self.assertEqual(rq.snapshot(self.db)["recent"][0]["status"], "failed")

    def test_no_render_output_is_a_failure(self):
        res, _ = self.go(Fake(make_raw=False))
        self.assertEqual((res["ok"], res["failed"]), (False, "render"))

    def test_a_film_over_179_seconds_fails(self):
        res, _ = self.go(inspect=lambda p: {**GOOD, "duration": 180.0})
        self.assertEqual((res["ok"], res["failed"]), (False, "validate"))
        self.assertIn("179", res["error"])

    def test_a_film_with_no_audio_fails(self):
        res, _ = self.go(inspect=lambda p: {**GOOD, "audio": False})
        self.assertEqual((res["ok"], res["failed"]), (False, "validate"))
        self.assertIn("audio", res["error"])

    def test_a_blank_picture_fails(self):
        res, _ = self.go(inspect=lambda p: {**GOOD, "spread": 3.0})
        self.assertEqual((res["ok"], res["failed"]), (False, "validate"))
        self.assertIn("blank", res["error"])

    def test_a_length_that_is_not_the_projects_fails(self):
        res, _ = self.go(inspect=lambda p: {**GOOD, "duration": 15.0})
        self.assertEqual((res["ok"], res["failed"]), (False, "validate"))
        self.assertIn("length", res["error"])

    def test_loudness_off_target_is_fixed_by_gain_and_the_check_reads_the_result(self):
        fake = Fake()
        res = render.render_clip(self.tmp / "b", self.files, self.wav, cfg=CFG, runner=fake, inspect=lambda p: dict(GOOD),
                                 measure=lambda p: (-20.0, -9.0), db=self.db, log=lambda s: None)
        self.assertFalse(res["ok"])                      # the fake measures -20 again after the gain, so the film is still off target
        self.assertEqual(res["failed"], "loudness")
        ff = next(c for c in fake.calls if c[0] == "ffmpeg")
        self.assertIn("volume=5.5dB", ff[ff.index("-af") + 1])


if __name__ == "__main__":
    unittest.main()
