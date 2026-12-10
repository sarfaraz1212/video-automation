"""Tests for block_search.py, on the real catalogue. Run from E:\\video automation: python -I -X utf8 scripts\\test_block_search.py"""
import json
import subprocess
import sys
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import block_search as S

ROOT = Path(__file__).resolve().parent.parent
KEYS = {"id", "kind", "group", "status", "signature", "draws", "module", "lines", "card", "score"}


def ids(query, n=8):
    return [h["id"] for h in S.search(query, n=n)]


class BlockSearchTests(unittest.TestCase):
    def test_every_block_id_finds_itself_first(self):
        blocks = json.loads((ROOT / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"]
        missed = [b for b in blocks if ids(b, 1) != [b]]
        self.assertEqual(missed, [])

    def test_words_and_synonyms_find_the_right_things(self):
        self.assertIn("hillFort", ids("hill fort", 3))
        self.assertIn("nalwaThrone", ids("throne", 5))
        self.assertIn("P.swordUp", ids("raise sword", 5))
        self.assertIn("jog", ids("walk", 5))
        self.assertEqual(S.search("zzzz"), [])

    def test_lamp_is_first(self):
        self.assertEqual(ids("lamp", 1), ["lamp"])

    def test_normalising(self):
        self.assertEqual(S.words("hillFort"), ["hill", "fort"])
        self.assertEqual(S.words("the marching soldiers"), ["march", "soldier"])

    def test_group_filter(self):
        hits = S.search("fort", group="forts-and-ground")
        self.assertTrue(hits and all(h["group"] == "forts-and-ground" for h in hits))

    def test_cli_json_has_every_key(self):
        out = subprocess.run([sys.executable, "-I", "-X", "utf8", str(ROOT / "scripts" / "block_search.py"), "fort", "--json"],
                             capture_output=True, text=True, encoding="utf-8", cwd=str(ROOT))
        self.assertEqual(out.returncode, 0, out.stderr)
        hits = json.loads(out.stdout)
        self.assertTrue(hits)
        for h in hits:
            self.assertEqual(set(h), KEYS)
        none = subprocess.run([sys.executable, "-I", "-X", "utf8", str(ROOT / "scripts" / "block_search.py"), "zzzz"],
                              capture_output=True, text=True, encoding="utf-8", cwd=str(ROOT))
        self.assertEqual((none.returncode, none.stdout), (0, ""))

    def test_fast(self):
        S._INDEX.clear()
        t = time.perf_counter()
        S.index()
        for q in ["hill fort", "throne", "raise sword", "walk", "lamp", "flag", "horse rider", "army march", "letter", "tent",
                  "fire", "cloud", "river", "text title", "camera zoom", "smoke", "sun", "crowd", "kalgi", "zzzz"]:
            S.search(q)
        self.assertLess(time.perf_counter() - t, 2.0)


if __name__ == "__main__":
    unittest.main()
