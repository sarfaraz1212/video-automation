"""Tests for space/timeline.py (the silent Take and timeline.json). Run from E:\\video automation: python -I -X utf8 scripts\\test_space_timeline.py"""
import json
import re
import shutil
import sys
import tempfile
import unittest
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import builder, timeline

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


def voiced(sentences, folder, url, profile, seed, language="English"):
    """Stands in for VoiceStudio: two seconds a sentence, speech inside the segment."""
    segs = [{"id": f"s{i:02d}", "text": t, "start": (i - 1) * 2.35, "end": (i - 1) * 2.35 + 2, "speech": [(i - 1) * 2.35 + 0.1, (i - 1) * 2.35 + 1.9]} for i, t in enumerate(sentences, 1)]
    return {"duration": segs[-1]["end"], "language": language, "profile": profile, "segments": segs}


class BothTakes(unittest.TestCase):
    """What Task 6 asks of a voiced and of a silent film."""
    FIXTURE = json.loads((ROOT / "space" / "fixtures" / "plan.json").read_text(encoding="utf-8"))

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sp-"))
        self.films = {}
        for name, voice in (("voiced", True), ("silent", False)):
            take = timeline.make_take(self.FIXTURE, {"voice": voice, "language": "English"}, self.tmp / name, {"voicestudio_url": "u", "book_narrator_profile": "p"}, voiced)
            self.films[name] = timeline.assemble(self.FIXTURE, take)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_scenes_cover_the_film_and_each_beat_lies_inside_its_scene(self):
        for tl in self.films.values():
            self.assertEqual(timeline.validate(tl), [])
            self.assertEqual(tl["scenes"][0]["start"], 0)
            self.assertEqual(tl["scenes"][0]["end"], tl["scenes"][1]["start"])
            self.assertEqual(tl["scenes"][-1]["end"], tl["duration"])
        self.assertEqual((self.films["silent"]["silent"], self.films["voiced"]["silent"]), (True, False))

    def test_captions_labels_and_tags(self):
        for name, tl in self.films.items():
            rows = re.findall(r'class="clip (\w+)" data-start="([\d.]+)" data-duration="([\d.]+)".*?<span>(.*?)</span>', builder.overlays(tl))
            by = lambda kind: [(float(a), round(float(a) + float(d), 3), t) for c, a, d, t in rows if c == kind]
            words, labels, tags = by("word"), by("label"), by("tag")
            sizes = [len(t.split()) for _, _, t in words]
            self.assertEqual(max(sizes), 1 if name == "voiced" else 5, name)
            self.assertTrue(all(x[1] <= y[0] + 0.002 for x, y in zip(words, words[1:])), "one caption at a time")
            a, b = tl["scenes"]
            said = [n for n in a["sentences"] if n["label"]]
            self.assertEqual([t for _, _, t in labels], ["Olympus Mons", "2 moons", "27% as wide", "384,400 km"])
            self.assertEqual(labels[0][:2], (said[0]["start"], said[1]["start"]))
            self.assertEqual(labels[1][:2], (said[1]["start"], a["end"]))
            self.assertEqual(tags, [(b["start"], b["end"], "Sizes to scale, distances not")])

    def test_a_film_over_179_seconds_is_refused(self):
        long = {**self.FIXTURE, "scenes": [{**s, "scene_id": f"sc-{i}", "sentences": s["sentences"] * 9} for i, s in enumerate(self.FIXTURE["scenes"])]}
        tl = timeline.assemble(long, timeline.make_take(long, {"voice": False, "language": "English"}, self.tmp / "long", {}))
        self.assertIn("179", " ".join(timeline.validate(tl)))

    def test_too_long_a_voice_asks_for_a_shorter_plan(self):
        def long(*a, **k):
            raise timeline.voice.TooLong("the narration is 200.0 s long")
        with self.assertRaisesRegex(RuntimeError, "shorten"):
            timeline.make_take(self.FIXTURE, {"voice": True, "language": "English"}, self.tmp, {"voicestudio_url": "u", "book_narrator_profile": "p"}, long)


if __name__ == "__main__":
    unittest.main()
