"""Tests for cut_take.py: one ElevenLabs take becomes one clip per line, cut only in the pauses.
Run from E:\\video automation: python -I -X utf8 scripts\\test_cut_take.py"""
import json, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import cut_take as ct
import envcfg

CFG = envcfg.load()
LINES = [{"id": "n1", "scene": "a", "text": "एक दो तीन।"}, {"id": "n2", "scene": "b", "text": "चार पाँच…"}, {"id": "n3", "scene": "c", "text": "छह सात आठ!"}]


def words(spec):
    return [(w, t, round(t + 0.4, 3)) for w, t in spec]


HEARD = words([("एक", 0.5), ("दो", 1.05), ("तीन", 1.6), ("चार", 3.5), ("पाँच", 4.1), ("छह", 6.0), ("सात", 6.55), ("आठ", 7.1)])
SILENCES = [(2.1, 3.3), (4.7, 5.8)]


class Plan(unittest.TestCase):
    def test_each_line_is_cut_around_its_own_words_inside_the_pauses(self):
        plan, problems = ct.plan_cuts(LINES, HEARD, SILENCES, 8.0)
        self.assertEqual(problems, [])
        self.assertEqual([(p["id"], p["start"], p["end"]) for p in plan], [("n1", 0.2, 2.45), ("n2", 3.0, 5.05), ("n3", 5.5, 7.85)])

    def test_a_short_pause_is_split_in_the_middle(self):
        plan, problems = ct.plan_cuts(LINES[:2], words([("एक", 0.5), ("दो", 1.05), ("तीन", 1.6), ("चार", 2.3), ("पाँच", 2.9)]), [(2.05, 2.25)], 4.0)
        self.assertEqual(problems, [])
        self.assertEqual((plan[0]["end"], plan[1]["start"]), (2.15, 2.15))

    def test_a_word_whisper_misses_does_not_move_the_cut(self):
        heard = [h for h in HEARD if h[0] != "पाँच"]
        plan, problems = ct.plan_cuts(LINES, heard, SILENCES, 8.0)
        self.assertEqual(plan[1]["start"], 3.0)
        self.assertGreaterEqual(plan[1]["end"], 4.5)          # the unheard last word is still in the clip: the audio says where speech ends
        self.assertEqual(plan[2]["start"], 5.5)
        self.assertEqual(problems, [])

    def test_the_greeting_whisper_writes_as_two_words_is_still_found(self):
        lines = [{"id": "n1", "text": "वाहेगुरु जी का ख़ालसा… वाहेगुरु जी की फ़तेह!"}]
        words = "वाहे गुरुजी का खालसा, वाह आहे गुरुजी की फते".split()   # heard from the Chamkaur take, 22 Dec
        heard = [(w, 1 + i * 0.4, 1.3 + i * 0.4) for i, w in enumerate(words)]
        plan, problems = ct.plan_cuts(lines, heard, [], 6.0)
        self.assertEqual(problems, [])

    def test_a_line_that_is_not_in_the_take_is_named(self):
        heard = [h for h in HEARD if h[0] not in ("चार", "पाँच")]
        plan, problems = ct.plan_cuts(LINES, heard, SILENCES, 8.0)
        self.assertTrue(any("n2" in p for p in problems), problems)


class Cut(unittest.TestCase):
    def setUp(self):
        self.film = Path(tempfile.mkdtemp(prefix="ct-", dir=CFG["env"]["TMP"]))
        (self.film / "narration").mkdir()
        (self.film / "narration" / "lines.json").write_text(json.dumps({"lines": LINES}, ensure_ascii=False), encoding="utf-8")
        for d in ("voice", "work"):
            (self.film / d).mkdir()
        for lid in ("n1", "n2", "n3"):
            (self.film / "voice" / f"{lid}.mp3").write_bytes(b"the scratch voice")
            (self.film / "voice" / f"{lid}.scratch").write_text("x", encoding="utf-8")
        for name in ("n1.cut.mp3", "n1.nopause.mp3"):
            (self.film / "work" / name).write_bytes(b"the scratch voice before a splice or a pause")
        self.take = self.film / "take.mp3"
        tones = "+".join(f"between(t,{a},{b})" for a, b in ((0.5, 2.0), (3.5, 4.5), (6.0, 7.5)))
        subprocess.run([CFG["ffmpeg"], "-v", "error", "-y", "-f", "lavfi", "-i", f"aevalsrc='0.4*sin(2*PI*220*t)*gt({tones},0)':s=44100:d=8", "-c:a", "libmp3lame", "-b:a", "128k", str(self.take)], check=True)

    def tearDown(self):
        shutil.rmtree(self.film, ignore_errors=True)

    def seconds(self, path):
        return float(subprocess.run([CFG["ffprobe"], "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True).stdout)

    def test_the_clips_replace_the_scratch_voice_and_its_leftovers(self):
        r = ct.cut(self.film, self.take, transcribe=lambda path, db, dur: HEARD)
        self.assertEqual(r["problems"], [])
        for lid, want in (("n1", 2.15), ("n2", 1.65), ("n3", 2.15)):
            self.assertAlmostEqual(self.seconds(self.film / "voice" / f"{lid}.mp3"), want, delta=0.12, msg=lid)
            self.assertFalse((self.film / "voice" / f"{lid}.scratch").exists())
        self.assertEqual(list((self.film / "work").glob("n1.*")), [])

    def test_a_bad_take_changes_nothing(self):
        r = ct.cut(self.film, self.take, transcribe=lambda path, db, dur: HEARD[:3])
        self.assertTrue(r["problems"])
        self.assertEqual((self.film / "voice" / "n2.mp3").read_bytes(), b"the scratch voice")

    def test_a_stretch_not_heard_is_heard_again_in_shorter_pieces(self):
        asked, real = [], ct._whisper
        ct._whisper = lambda path, db, dur, want=20.0: asked.append(want) or (HEARD[:3] if want == 20.0 else HEARD)
        try:
            r = ct.cut(self.film, self.take)
        finally:
            ct._whisper = real
        self.assertEqual((asked, r["problems"]), ([20.0, 10.0], []))


if __name__ == "__main__":
    unittest.main(verbosity=1)
