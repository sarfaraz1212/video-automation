"""Tests for space/score.py (the soft score of a silent Space film). Run from E:\\video automation: python -I -X utf8 scripts\\test_space_score.py"""
import shutil
import sys
import tempfile
import unittest
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import score

TL = {"duration": 12.0, "scenes": [{"purpose": "point", "start": 0, "end": 4}, {"purpose": "travel", "start": 4, "end": 9}, {"purpose": "point", "start": 9, "end": 12}]}


class Score(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sp-"))
        self.addCleanup(shutil.rmtree, self.tmp, True)

    def test_it_is_as_long_as_the_film_the_same_each_time_soft_and_fuller_on_the_flights(self):
        a, b = score.compose(TL, self.tmp / "a.wav"), score.compose(TL, self.tmp / "b.wav")
        self.assertEqual(a.read_bytes(), b.read_bytes())
        with wave.open(str(a)) as w:
            self.assertEqual((w.getnchannels(), w.getframerate(), w.getnframes()), (2, 48000, 12 * 48000))
            x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(float).reshape(-1, 2).mean(1) / 32767
        with wave.open(str(score.compose({"duration": 12.0, "scenes": []}, self.tmp / "still.wav"))) as w:
            pads = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(float).reshape(-1, 2).mean(1) / 32767
        rms = lambda s, e: np.sqrt((x[int(s * 48000):int(e * 48000)] ** 2).mean())
        self.assertLessEqual(np.abs(x).max(), 0.51)
        self.assertLess(rms(0, 0.05), 0.002)                        # fades in
        self.assertLess(rms(11.95, 12), 0.002)                      # and out
        leg = slice(int(6 * 48000), int(8 * 48000))                 # on a travel leg: the engine and the whoosh on top of the pads
        self.assertGreater((x[leg] ** 2).mean(), 1.4 * (pads[leg] ** 2).mean())
        blocks = np.array([rms(s, s + 0.05) for s in np.arange(1.5, 10, 0.05)])
        self.assertLess((blocks[1:] / blocks[:-1]).max(), 1.8)      # no hit, no drum: nothing starts suddenly


if __name__ == "__main__":
    unittest.main()
