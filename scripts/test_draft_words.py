"""Tests for draft_words.py (timing from the script, before any voice exists). Run from E:\\video automation: python -I -X utf8 scripts\\test_draft_words.py"""
import json, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import draft_words as dw
import fixture_film

ROOT = Path(__file__).resolve().parent.parent
CFG = envcfg.load()
LINE = "कहलूर के एक घर में जन्मे, ज़ोरावर सिंह… और जम्मू आए। वज़ीर बने!"


class Line(unittest.TestCase):
    def test_the_words_are_the_scripts_words_in_order(self):
        d = dw.draft_line(LINE, 2.45)
        self.assertEqual([w["w"] for w in d["words"]], ["कहलूर", "के", "एक", "घर", "में", "जन्मे,", "ज़ोरावर", "सिंह…", "और", "जम्मू", "आए।", "वज़ीर", "बने!"])

    def test_the_length_follows_the_pace(self):
        fast, slow = dw.draft_line(LINE, dw.VOICE_PACE["elevenlabs"]), dw.draft_line(LINE, dw.VOICE_PACE["scratch"])
        self.assertAlmostEqual(fast["dur"], 13 / 2.45, delta=0.05)
        self.assertAlmostEqual(slow["dur"], 13 / 2.0, delta=0.05)

    def test_times_run_forward_inside_the_clip(self):
        d = dw.draft_line(LINE, 2.45)
        last = 0.0
        for w in d["words"]:
            self.assertGreaterEqual(w["t"], last - 1e-6)
            self.assertGreater(w["e"], w["t"])
            last = w["e"]
        self.assertLessEqual(last, d["dur"])
        self.assertAlmostEqual(d["words"][0]["t"], d["onset"], places=3)

    def test_punctuation_leaves_a_pause(self):
        w = dw.draft_line(LINE, 2.45)["words"]
        gap = lambda i: w[i + 1]["t"] - w[i]["e"]
        self.assertLess(gap(0), 0.01)          # inside a phrase
        self.assertGreater(gap(5), 0.15)       # comma
        self.assertGreater(gap(10), gap(5))    # a full stop waits longer than a comma

    def test_a_short_line_full_of_stops_still_gives_every_word_time(self):
        d = dw.draft_line("रुदोक… गारतोक… कैलाश। तकलाकोट!", 2.45)
        self.assertTrue(all(w["e"] - w["t"] >= 0.12 for w in d["words"]), d)

    def test_a_pause_moves_every_later_word_and_lengthens_the_clip(self):
        plain = dw.draft_line(LINE, 2.45)
        p = dw.apply_pauses(plain, [["जम्मू", 1, 1.2]])
        self.assertAlmostEqual(p["dur"], plain["dur"] + 1.2, places=3)
        for a, b in zip(plain["words"], p["words"]):
            moved = 1.2 if a["t"] > plain["words"][9]["t"] else 0.0
            self.assertAlmostEqual(b["t"], a["t"] + moved, places=3, msg=a["w"])
        self.assertEqual(plain["words"][10]["t"], dw.draft_line(LINE, 2.45)["words"][10]["t"], "the input is not changed")

    def test_a_pause_after_a_word_that_is_not_there_is_an_error(self):
        with self.assertRaises(ValueError):
            dw.apply_pauses(dw.draft_line(LINE, 2.45), [["लाहौर", 1, 1.0]])


class SceneTimes(unittest.TestCase):
    WORDS = {"n1": {"dur": 5.0, "words": []}, "n2": {"dur": 7.0, "words": []}, "n3": {"dur": 3.0, "words": []}}

    def test_lead_line_and_tail_make_a_scene_and_the_last_takes_the_rest(self):
        film = {"order": ["a", "b", "c"], "line": {"a": "n1", "b": "n2", "c": "n3"}, "lead": 0.3, "tail": {"a": 0.4, "b": 0.7}, "total": 20}
        t = dw.scene_times(film, self.WORDS)
        self.assertAlmostEqual(t["a"][1], 5.7, places=2)
        self.assertAlmostEqual(t["b"][0], 5.7, places=2)
        self.assertAlmostEqual(t["c"][1], 20 - 5.7 - 8.0, places=2)

    def test_without_a_total_the_last_scene_gets_its_ending_hold(self):
        film = {"order": ["a", "c"], "line": {"a": "n1", "c": "n3"}}
        t = dw.scene_times(film, self.WORDS)
        self.assertGreaterEqual(t["c"][1], 0.3 + 3.0 + 1.5 - 1e-6)
        self.assertAlmostEqual((t["c"][0] + t["c"][1]) % 1.0, 0.0, places=2)   # a whole number of seconds


class Film(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="draft-", dir=CFG["env"]["TMP"]))
        (self.tmp / "narration").mkdir()
        (self.tmp / "narration" / "lines.json").write_text(json.dumps({"lines": [{"id": "n1", "scene": "a", "text": LINE}]}, ensure_ascii=False), encoding="utf-8")

    def words(self):
        return json.loads((self.tmp / "narration" / "words.json").read_text(encoding="utf-8"))

    def test_it_writes_words_json_marked_as_a_draft(self):
        dw.write(self.tmp, "elevenlabs")
        self.assertTrue(self.words()["n1"]["draft"])

    def test_real_timing_is_never_overwritten(self):
        (self.tmp / "narration" / "words.json").write_text(json.dumps({"n1": {"dur": 9, "words": []}}), encoding="utf-8")
        with self.assertRaises(RuntimeError):
            dw.write(self.tmp, "elevenlabs")
        self.assertEqual(self.words()["n1"]["dur"], 9)

    def test_a_draft_can_be_written_again(self):
        dw.write(self.tmp, "elevenlabs")
        dw.write(self.tmp, "scratch")
        self.assertAlmostEqual(self.words()["n1"]["dur"], 13 / 2.0, delta=0.05)

    def test_silent_clips_have_the_drafts_length_and_leave_a_real_clip_alone(self):
        dw.write(self.tmp, "elevenlabs", silence=True)
        clip = self.tmp / "voice" / "n1.mp3"
        n = float(subprocess.run([CFG["ffprobe"], "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(clip)], capture_output=True, text=True).stdout)
        self.assertAlmostEqual(n, self.words()["n1"]["dur"], delta=0.1)
        (self.tmp / "voice" / "n1.draft").unlink()          # now it counts as a real take
        before = clip.read_bytes()
        dw.write(self.tmp, "scratch", silence=True)
        self.assertEqual(clip.read_bytes(), before)

    def test_silence_for_words_already_written_makes_only_the_missing_clips(self):
        (self.tmp / "voice").mkdir()
        (self.tmp / "voice" / "n2.mp3").write_bytes(b"a real take")
        made = dw.silence(self.tmp, {"n1": {"dur": 1.2}, "n2": {"dur": 4.0}})
        self.assertEqual(made, ["n1"])
        self.assertTrue((self.tmp / "voice" / "n1.draft").is_file())
        self.assertEqual((self.tmp / "voice" / "n2.mp3").read_bytes(), b"a real take")
        self.assertFalse((self.tmp / "voice" / "n2.draft").exists())


class Tails(unittest.TestCase):
    """edge-tts ends every clip with about 1 s of silence, so the default tail made the scene hang on after its voice."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="draft-tail-", dir=CFG["env"]["TMP"]))
        self.conf = {"id": "t", "order": ["a", "b", "c"], "line": {"a": "n1", "b": "n2", "c": "n3"}, "tail": {"a": dw.HOOK_TAIL, "b": dw.TAIL}}
        (self.tmp / "film.json").write_text(json.dumps(self.conf), encoding="utf-8")

    def fit(self, quiet):
        words = {k: {"dur": 5.0, "words": [{"w": "क", "t": 0.2, "e": 5.0 - quiet}]} for k in ("n1", "n2", "n3")}
        dw.fit_total(self.tmp, words)
        return json.loads((self.tmp / "film.json").read_text(encoding="utf-8"))

    def cut(self, film, sid):
        return film["tail"][sid] + self.quiet

    def test_a_clip_with_a_quiet_end_gets_a_shorter_tail(self):
        self.quiet = 1.0
        film = self.fit(self.quiet)
        for sid in ("a", "b"):
            self.assertTrue(0.45 <= self.cut(film, sid) <= 1.55, (sid, film["tail"]))
        self.assertAlmostEqual(film["tail"]["b"], dw.MIN_TAIL, places=3)   # 0.9 - (1.0 - 0.35) = 0.25 would sit on the build's own limit

    def test_a_trimmed_real_take_later_gets_the_normal_tail_back(self):
        self.fit(1.0)
        film = self.fit(0.35)
        self.assertEqual((film["tail"]["a"], film["tail"]["b"]), (dw.HOOK_TAIL, dw.TAIL))

    def test_no_tail_is_below_the_floor_the_build_needs_even_for_a_very_quiet_end(self):
        """The zafarnama run: 1.5 s of silence gave a tail of 0, and the build said "does not fit" three times."""
        film = self.fit(1.5)
        for sid in ("a", "b"):
            self.assertGreaterEqual(film["tail"][sid], dw.MIN_TAIL, (sid, film["tail"]))
            lo, hi = film["tailRange"].get(sid) or film["tailRange"]["default"]
            self.assertTrue(lo <= film["tail"][sid] + 1.5 <= hi, (sid, film["tailRange"]))   # the cut after the last word is still allowed
        self.assertIn("default", film["tailRange"])   # film.mjs replaces its default range with this one
        self.assertEqual(self.fit(1.5)["tail"], film["tail"])   # fitting again changes nothing

    def test_a_tail_set_by_hand_that_is_in_range_stays(self):
        (self.tmp / "film.json").write_text(json.dumps({**self.conf, "tail": {"a": 0.4, "b": 0.5}}), encoding="utf-8")
        film = self.fit(0.8)
        self.assertEqual(film["tail"], {"a": 0.4, "b": 0.5})


class Total(unittest.TestCase):
    def test_a_draft_sets_the_films_total_to_what_its_lines_need(self):
        tmp = Path(tempfile.mkdtemp(prefix="draft-total-", dir=CFG["env"]["TMP"]))
        (tmp / "narration").mkdir()
        (tmp / "narration" / "lines.json").write_text(json.dumps({"lines": [{"id": "n1", "scene": "a", "text": LINE}, {"id": "n2", "scene": "b", "text": LINE}]}, ensure_ascii=False), encoding="utf-8")
        (tmp / "film.json").write_text(json.dumps({"id": "t", "order": ["a", "b"], "line": {"a": "n1", "b": "n2"}, "tail": {"a": 0.9}, "total": 178}), encoding="utf-8")
        dw.write(tmp, "elevenlabs")
        total = json.loads((tmp / "film.json").read_text(encoding="utf-8"))["total"]
        self.assertEqual(total, 14)             # 0.3 + 5.306 + 0.9 = 6.5, then 0.3 + 5.306 + 1.5 = 7.1: 13.6, up to the whole second


if __name__ == "__main__":
    unittest.main(verbosity=1)
