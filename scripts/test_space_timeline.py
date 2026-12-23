"""Tests for space/timeline.py (the silent Take and timeline.json). Run from E:\\video automation: python -I -X utf8 scripts\\test_space_timeline.py"""
import shutil
import sys
import tempfile
import unittest
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import timeline

PLAN = {"title": "t", "look": {}, "facts": [{"id": "f1", "value": 384400}], "scenes": [
    {"scene_id": "sc-1", "purpose": "hook", "scale": "true", "distances": [{"a": "earth", "b": "moon", "fact": "f1"}], "subject": "earth", "bodies": ["earth", "moon"],
     "set": "s", "camera": "c", "transition": "cut", "what_if": True, "sentences": [{"text": "Hi.", "beat": "b1", "label": {"text": "far", "fact": "f1"}}]},
    {"scene_id": "sc-2", "purpose": "conclusion", "scale": "single", "subject": "hole", "bodies": ["hole"], "set": "s", "camera": "c", "transition": "dip",
     "sentences": [{"text": "A much longer sentence of nine words to say it.", "beat": "b2", "label": None}]}]}


class Silent(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sp-"))
        self.take = timeline.silent_take(["Hi.", "A much longer sentence of nine words to say it."], self.tmp)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_each_sentence_gets_its_reading_time_and_the_wav_is_silence(self):
        a, b = self.take["segments"]
        self.assertEqual((a["start"], a["end"]), (0, 2.0))
        self.assertAlmostEqual(b["start"], 2.35)
        self.assertGreater(b["end"] - b["start"], 4)
        with wave.open(self.take["file"]) as w:
            self.assertEqual((w.getframerate(), w.getnchannels(), w.getsampwidth()), (48000, 1, 2))
            self.assertAlmostEqual(w.getnframes() / 48000, self.take["duration"], 2)
            self.assertEqual(set(w.readframes(w.getnframes())), {0})

    def test_the_scenes_cover_the_film_and_carry_their_tags(self):
        tl = timeline.assemble(PLAN, self.take, illustrations={"hole"})
        self.assertEqual(timeline.validate(tl), [])
        a, b = tl["scenes"]
        self.assertEqual((a["start"], a["end"], b["end"]), (0, b["start"], tl["duration"]))
        self.assertEqual(b["start"], b["sentences"][0]["start"])
        self.assertAlmostEqual(tl["duration"], self.take["duration"] + 1.1, 3)
        self.assertEqual(a["tags"], ["Sizes and distances to scale", "What if"])
        self.assertEqual(b["tags"], ["Illustration"])
        self.assertEqual(a["distances"], [{"a": "earth", "b": "moon", "km": 384400}])
        self.assertEqual((a["sentences"][0]["label"], tl["silent"]), ("far", True))

    def test_validate_names_each_fault(self):
        tl = timeline.assemble(PLAN, self.take)
        tl["scenes"][1]["start"] += 1
        tl["scenes"][1]["id"] = "sc-1"
        tl["duration"] = 200
        said = " | ".join(timeline.validate(tl))
        for word in ("gap", "twice", "outside", "cover", "179"):
            self.assertIn(word, said)


if __name__ == "__main__":
    unittest.main()
