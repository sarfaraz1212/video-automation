"""Tests for book/story.py (the schemas and checks of the Chapter video's analysis, script and scene plan). Run: python -I -X utf8 scripts\\test_book_story.py"""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from book import story

CHAPTER = ("Never outshine the master. Always make those above you feel comfortably superior. In your desire to please or impress them, do not go too far in displaying your talents "
           "or you might accomplish the opposite: inspire fear and insecurity. Make your masters appear more brilliant than they are and you will attain the heights of power. ") * 3


def seg(i, purpose="point", words=40, text=None):
    ws = [f"word{i}x{k}" for k in range(words)]
    if purpose == "hook":
        ws[7] += "."                  # the hook is a short first sentence
    return {"id": f"s{i:02d}", "narration": text or " ".join(ws), "purpose": purpose, "visual": "a person at a desk"}


def script(n=8, **kw):
    purposes = ["hook"] + ["point"] * (n - 2) + ["conclusion"]
    return {"title": "Never outshine", "segments": [seg(i + 1, purposes[i], **kw) for i in range(n)]}


GOOD_ANALYSIS = {"central_idea": "Do not make your superiors feel threatened.", "concepts": ["insecurity", "flattery", "talent"], "examples": [{"text": "A courtier and a king", "illustrative": False}], "takeaways": ["Shine quietly", "Credit the master"]}


class Estimates(unittest.TestCase):
    def test_seconds_come_from_the_word_count_and_the_fixed_pauses(self):
        s = script(4, words=26)               # 104 words, 3 pauses
        self.assertAlmostEqual(story.estimate_seconds(s), 104 / story.WORDS_PER_SECOND["English"] + 3 * 0.35, places=2)

    def test_hindi_is_counted_by_its_own_rate_and_its_words_are_whole_words(self):
        s = script(4, words=27)
        s["segments"][0]["narration"] = "क्या होगा अगर सब कुछ खो जाए? " + "शब्द " * 23
        self.assertEqual(len(story.words("क्या होगा अगर")), 3)
        self.assertGreater(story.estimate_seconds(s, "Hindi"), story.estimate_seconds(s, "English"))      # the Hindi voice is slower
        self.assertEqual(story.check_script(script(8, words=48), CHAPTER, "Hindi"), [])

    def test_a_script_over_the_limit_is_invalid_and_the_target_is_about_150_seconds(self):
        self.assertTrue(any("179" in e for e in story.check_script(script(8, words=100), CHAPTER)))
        self.assertEqual(story.check_script(script(8, words=48), CHAPTER), [])
        self.assertTrue(140 <= story.target_words() / story.WORDS_PER_SECOND["English"] <= 160)


class Script(unittest.TestCase):
    def test_a_sound_script_has_no_errors(self):
        self.assertEqual(story.check_script(script(), CHAPTER), [])

    def test_bad_shapes_are_each_named(self):
        bad = script()
        bad["segments"][3]["purpose"] = "rant"
        bad["segments"][4]["narration"] = " "
        del bad["segments"][5]["visual"]
        errs = " | ".join(story.check_script(bad, CHAPTER))
        for want in ("s04", "s05", "s06"):
            self.assertIn(want, errs)

    def test_the_script_opens_with_a_hook_and_ends_with_a_conclusion_or_takeaway(self):
        s = script()
        s["segments"][0]["purpose"] = "point"
        self.assertTrue(any("hook" in e for e in story.check_script(s, CHAPTER)))
        s = script()
        s["segments"][-1]["purpose"] = "point"
        self.assertTrue(any("conclusion" in e for e in story.check_script(s, CHAPTER)))

    def test_the_hook_is_one_short_line(self):
        s = script()
        s["segments"][0]["narration"] = " ".join(["word"] * 30) + ". Then more."
        self.assertTrue(any("hook" in e and "18" in e for e in story.check_script(s, CHAPTER)))
        s["segments"][0]["narration"] = "What if the fastest way to lose everything is to impress the wrong person? " + " ".join(["word"] * 40)
        self.assertEqual([e for e in story.check_script(s, CHAPTER) if "hook" in e], [])

    def test_a_long_passage_copied_from_the_chapter_is_rejected(self):
        s = script()
        s["segments"][2]["narration"] = "Make your masters appear more brilliant than they are and you will attain the heights of power and keep it for life"
        self.assertTrue(any("copies" in e and "s03" in e for e in story.check_script(s, CHAPTER)))
        s["segments"][2]["narration"] = "Make your masters look brilliant and you will rise."
        self.assertEqual(story.check_script(s, CHAPTER), [])

    def test_too_few_or_too_many_segments_are_rejected(self):
        self.assertTrue(story.check_script(script(3, words=40), CHAPTER))
        self.assertTrue(story.check_script(script(20, words=10), CHAPTER))

    def test_scene_ids_are_made_once_and_never_change(self):
        s = story.assign_ids(script())
        ids = [x["scene_id"] for x in s["segments"]]
        self.assertEqual(len(set(ids)), len(ids))
        self.assertTrue(all(i.startswith("sc-") for i in ids))
        self.assertEqual([x["scene_id"] for x in story.assign_ids(s)["segments"]], ids)

    def test_trimming_drops_example_segments_from_the_end_until_it_fits(self):
        s = script(10, words=24)
        for i in (3, 5, 7):
            s["segments"][i]["purpose"] = "example"
        out = story.trim(s, limit=story.estimate_seconds(s) - 8)
        self.assertEqual([x["id"] for x in out["segments"] if x["purpose"] == "example"], ["s04", "s06"])     # one example dropped, the last one
        self.assertIsNone(story.trim(script(10, words=24), limit=10))                                          # nothing left to drop: the stage stops


class Analysis(unittest.TestCase):
    def test_a_good_analysis_passes_and_missing_parts_are_named(self):
        self.assertEqual(story.check_analysis(GOOD_ANALYSIS), [])
        errs = " | ".join(story.check_analysis({"central_idea": "", "concepts": [], "examples": [{"text": "x"}], "takeaways": "no"}))
        for want in ("central_idea", "concepts", "illustrative", "takeaways"):
            self.assertIn(want, errs)


class Plan(unittest.TestCase):
    def good(self, s):
        return {"characters": [{"id": "c1", "name": "The advisor", "skin": 1, "hair": 0, "cloth": 2, "glasses": True, "bun": False}, {"id": "c2", "name": "The ruler", "skin": 0, "hair": 1, "cloth": 0}],
                "scenes": [{"segment": x["id"], "layout": story.LAYOUTS[i % len(story.LAYOUTS)], "cast": {"a": "c1", "b": "c2"}, "camera": "push", "transition": None, "note": ""} for i, x in enumerate(s["segments"])]}

    def test_a_plan_with_a_scene_for_every_segment_passes(self):
        s = script()
        self.assertEqual(story.check_plan(self.good(s), s), [])

    def test_a_missing_or_extra_scene_a_bad_layout_and_an_unknown_character_are_named(self):
        s = script()
        p = self.good(s)
        p["scenes"].pop(2)
        p["scenes"][0]["layout"] = "explosion"
        p["scenes"][1]["cast"]["a"] = "c9"
        errs = " | ".join(story.check_plan(p, s))
        for want in ("s03", "explosion", "c9"):
            self.assertIn(want, errs)

    def test_there_is_a_layout_for_the_visuals_the_art_can_draw(self):
        self.assertEqual(set(story.LAYOUTS), {"idea", "map", "city", "share", "talk", "walk"})


class Ask(unittest.TestCase):
    def test_json_is_found_inside_chatter_and_fences(self):
        self.assertEqual(story.parse_json('Sure!\n```json\n{"a": 1}\n```\nDone'), {"a": 1})
        with self.assertRaises(ValueError):
            story.parse_json("no json here")

    def test_a_valid_reply_is_used_at_once(self):
        calls = []
        obj, n = story.ask_json(lambda p: calls.append(p) or json.dumps(GOOD_ANALYSIS), "prompt", story.check_analysis)
        self.assertEqual((obj, n, len(calls)), (GOOD_ANALYSIS, 1, 1))

    def test_an_invalid_reply_gets_one_correction_prompt_naming_the_errors(self):
        replies = iter(['{"central_idea": ""}', json.dumps(GOOD_ANALYSIS)])
        prompts = []
        obj, n = story.ask_json(lambda p: prompts.append(p) or next(replies), "first prompt", story.check_analysis)
        self.assertEqual((obj, n), (GOOD_ANALYSIS, 2))
        self.assertIn("central_idea", prompts[1])
        self.assertIn("first prompt", prompts[1])

    def test_still_invalid_after_the_correction_stops_with_the_errors(self):
        with self.assertRaises(ValueError) as e:
            story.ask_json(lambda p: "{}", "p", story.check_analysis)
        self.assertIn("central_idea", str(e.exception))


if __name__ == "__main__":
    unittest.main()
