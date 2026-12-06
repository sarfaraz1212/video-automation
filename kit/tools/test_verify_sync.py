"""Tests for verify_sync.analyze() with a stand-in for Whisper. Run from E:\\video automation: python -I -X utf8 kit\\tools\\test_verify_sync.py"""
import os, sys, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verify_sync as vs

LINES = [{"id": "n01", "text": "भारत का नेपोलियन किसे बोला जाता था?"}, {"id": "n02", "text": "वह जम्मू का वज़ीर था।"}]
WORDS = {
    "n01": {"dur": 3.0, "words": [{"w": w, "t": round(0.2 + i * 0.5, 3), "e": round(0.6 + i * 0.5, 3)} for i, w in enumerate(["भारत", "का", "नेपोलियन", "किसे", "बोला", "जाता", "था?"])]},
    "n02": {"dur": 2.5, "words": [{"w": w, "t": round(0.2 + i * 0.5, 3), "e": round(0.6 + i * 0.5, 3)} for i, w in enumerate(["वह", "जम्मू", "का", "वज़ीर", "था।"])]},
}
STARTS = {"n01": 0.3, "n02": 5.3}
DURS = {"n01": 3.0, "n02": 2.5}


def heard_for(offset=0.0, drop=()):
    out = []
    for lid in ("n01", "n02"):
        for i, w in enumerate(WORDS[lid]["words"]):
            if (lid, i) in drop:
                continue
            t = STARTS[lid] + w["t"] + offset
            out.append((w["w"], round(t, 3), round(t + 0.3, 3)))
    return out


class Analyze(unittest.TestCase):
    def test_a_perfect_render_has_zero_deltas_and_no_misses(self):
        s = vs.analyze(LINES, WORDS, STARTS, DURS, heard_for(), log=lambda x: None)
        self.assertEqual(s["script_words"], 12)
        self.assertEqual(s["timed_words"], 12)
        self.assertEqual(s["median_abs_delta"], 0.0)
        self.assertEqual(s["misses"], [])

    def test_a_late_render_shows_the_offset(self):
        s = vs.analyze(LINES, WORDS, STARTS, DURS, heard_for(offset=0.25), log=lambda x: None)
        self.assertAlmostEqual(s["median_abs_delta"], 0.25, places=2)
        self.assertAlmostEqual(s["p95_abs_delta"], 0.25, places=2)

    def test_unheard_words_are_misses_not_deltas(self):
        s = vs.analyze(LINES, WORDS, STARTS, DURS, heard_for(drop={("n01", 2), ("n01", 3)}), log=lambda x: None)
        self.assertEqual(s["timed_words"], 10)
        self.assertEqual({m["script"] for m in s["misses"]}, {"नेपोलियन", "किसे"})

    def test_below_0_9_the_line_is_transcribed_again_from_its_own_cut(self):
        heard = heard_for(drop={("n02", 1), ("n02", 2), ("n02", 3)})       # n02: only 2 of 5 matched in the whole-film pass
        calls = []

        def recheck(lid, text):
            calls.append(lid)
            h = [(w["w"], round(STARTS[lid] + w["t"], 3), round(STARTS[lid] + w["t"] + 0.3, 3)) for w in WORDS[lid]["words"]]
            return h, vs.align(vs.script_words_of(text), h)
        s = vs.analyze(LINES, WORDS, STARTS, DURS, heard, recheck, log=lambda x: None)
        self.assertEqual(calls, ["n02"])
        row = [r for r in s["lines"] if r["id"] == "n02"][0]
        self.assertTrue(row["method"].startswith("own cut"), row["method"])
        self.assertEqual(row["matched"], "5/5")

    def test_a_whole_film_match_of_0_9_or_more_does_not_recheck(self):
        calls = []
        vs.analyze(LINES, WORDS, STARTS, DURS, heard_for(), lambda lid, t: calls.append(lid) or ([], {}), log=lambda x: None)
        self.assertEqual(calls, [])

    def test_the_voice_clips_are_found_in_index_html(self):
        html = '<audio id="vo0" class="clip" src="assets/voice/n01_hook.mp3" data-start="0.3" data-duration="7.06" data-volume="1.48" data-track-index="2"></audio>'
        self.assertEqual(vs.voice_starts(html), ({"n01_hook": 0.3}, {"n01_hook": 7.06}))

    def test_devanagari_matching_ignores_nukta_and_punctuation(self):
        self.assertEqual(vs.sim("फ़तेह!", "फतेह"), 1.0)
        self.assertGreater(vs.sim("फ़तह", "फतेह"), 0.5)


if __name__ == "__main__":
    unittest.main()
