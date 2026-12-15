"""Tests for book/captions.py (word timing and the hook line). Run from E:\\video automation: python -I -X utf8 scripts\\test_book_captions.py"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from book import captions


class Times(unittest.TestCase):
    def test_every_word_once_in_order_filling_the_speech_with_no_gap(self):
        got = captions.times("Every city begins as a quiet idea.", 1.0, 5.0)
        self.assertEqual([w for w, _, _ in got], ["Every", "city", "begins", "as", "a", "quiet", "idea"])
        self.assertEqual((got[0][1], got[-1][2]), (1.0, 5.0))
        for (_, _, e), (_, s, _) in zip(got, got[1:]):
            self.assertEqual(e, s)

    def test_a_longer_word_stays_up_longer_and_a_comma_adds_a_pause_to_its_word(self):
        got = {w: e - s for w, s, e in captions.times("a extraordinarily, so a", 0, 10)}
        self.assertGreater(got["extraordinarily"], got["a"] * 3)
        plain = {w: e - s for w, s, e in captions.times("a extraordinarily so a", 0, 10)}
        self.assertGreater(got["extraordinarily"] / sum(got.values()), plain["extraordinarily"] / sum(plain.values()))

    def test_punctuation_is_not_shown_and_hindi_splits_on_spaces(self):
        self.assertEqual([w for w, _, _ in captions.times('"Why?" he asked, quietly.', 0, 3)], ["Why", "he", "asked", "quietly"])
        self.assertEqual([w for w, _, _ in captions.times("क्या होगा अगर, गलत इंसान?", 0, 3)], ["क्या", "होगा", "अगर", "गलत", "इंसान"])

    def test_no_words_no_captions(self):
        self.assertEqual(captions.times("  ", 0, 2), [])


class Hook(unittest.TestCase):
    def test_the_hook_is_the_first_sentence(self):
        self.assertEqual(captions.hook("What if you lose it all? Then read on."), "What if you lose it all?")
        self.assertEqual(captions.hook("क्या होगा अगर सब खो जाए? आगे सुनिए।"), "क्या होगा अगर सब खो जाए?")

    def test_a_long_first_sentence_is_cut(self):
        self.assertEqual(captions.hook("one two three four five six", limit=4), "one two three four…")


if __name__ == "__main__":
    unittest.main()
