"""Tests for space/render.py (a Space film through the Render queue). Run from E:\\video automation: python -I -X utf8 scripts\\test_space_render.py
HyperFrames and ffmpeg are replaced by a fake runner."""
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import render
from space.render import render_queue as rq

CFG = {"node": "node", "hyperframes": "cli.js", "ffmpeg": "ffmpeg", "ffprobe": "ffprobe"}
GOOD = {"duration": 6.0, "audio": True, "spread": 120.0}


class Fake:
    def __init__(self, make_raw=True):
        self.calls, self.make_raw = [], make_raw

    def __call__(self, cmd, cwd=None, env=None):
        cmd = [str(c) for c in cmd]
        self.calls.append(cmd)
        if "render" in cmd:
            if self.make_raw:
                Path(cmd[cmd.index("-o") + 1]).write_bytes(b"raw")
        else:
            Path(cmd[-1]).write_bytes(b"loud")
        return 0, ""


class Render(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sp-"))
        self.db = str(self.tmp / "q.db")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def go(self, silent=True, fake=None, inspect=None, **kw):
        fake = fake or Fake()
        res = render.render_film(self.tmp / "run", {"silent": silent, "duration": 6.0}, cfg=CFG, runner=fake, inspect=inspect or (lambda p: dict(GOOD)),
                                 measure=lambda p: (-14.5, -3.0), db=self.db, log=lambda s: None, **kw)
        return res, fake

    def test_a_silent_film_gets_the_soft_score_and_no_voice_mark(self):
        res, fake = self.go()
        self.assertTrue(res["ok"], res)
        self.assertEqual([c[0] for c in fake.calls], ["node", "ffmpeg"])
        self.assertEqual(fake.calls[0][4:-3], ["-q", "delivery", "-f", "30", "-w", "4", "--browser-gpu", "--no-best-effort"])
        mux = " ".join(fake.calls[1])
        self.assertIn("score.wav -map 0:v -map 1:a -af volume=-1.5dB", mux)      # -14.5 LUFS measured, -16 wanted
        self.assertTrue((self.tmp / "run" / "video" / "renders" / "score.wav").is_file())
        self.assertIsNone(res["voice_mark"])
        self.assertFalse((self.tmp / "run" / "NON-COMMERCIAL-VOICE.txt").exists())
        self.assertEqual([(j["workspace"], j["status"]) for j in rq.snapshot(self.db)["recent"]], [("space", "succeeded")])

    def test_a_voiced_film_gets_its_loudness_and_its_mark(self):
        res, fake = self.go(silent=False)
        self.assertTrue(res["ok"], res)
        self.assertEqual([c[0] for c in fake.calls], ["node", "ffmpeg"])
        self.assertEqual(res["voice_mark"], "non-commercial voice")
        self.assertTrue((self.tmp / "run" / "NON-COMMERCIAL-VOICE.txt").exists())

    def test_an_edit_renders_to_its_own_file(self):
        self.go()
        res, _ = self.go(final_name="final-edit-001.mp4")
        self.assertEqual(sorted(p.name for p in Path(res["final"]).parent.glob("*.mp4")), ["final-edit-001.mp4", "final.mp4", "raw-edit-001.mp4", "raw.mp4"])

    def test_no_output_and_a_wrong_length_are_reported_and_fail_the_ticket(self):
        res, _ = self.go(fake=Fake(make_raw=False))
        self.assertEqual((res["ok"], res["failed"]), (False, "render"))
        res, _ = self.go(inspect=lambda p: {**GOOD, "duration": 9.0})
        self.assertEqual((res["ok"], res["failed"]), (False, "validate"))
        self.assertEqual(rq.snapshot(self.db)["recent"][0]["status"], "failed")


if __name__ == "__main__":
    unittest.main()
