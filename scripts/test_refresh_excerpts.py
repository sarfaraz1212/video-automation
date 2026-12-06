"""Tests for refresh_excerpts.py. Run from E:\\video automation: python -I -X utf8 scripts\\test_refresh_excerpts.py"""
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import prompts_check as PC
import refresh_excerpts as RE

SOURCE_OLD = "// head\nexport function shot() {\n  return 1;\n}\n// tail\n"
SOURCE_NEW = "// head\n// a new line\n// another\nexport function shot() {\n  return 2;   // changed\n}\n// tail\n"
MD = """# s

**Code** (`kit/engine.mjs:2-4`, v6): a shot

<!-- src: kit/engine.mjs:2-4 -->
```js
export function shot() {
  return 1;
}
```

Seen in zorawar.
"""


class Refresh(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp(prefix="refresh-"))
        (self.root / "kit").mkdir()
        (self.root / "prompts").mkdir()
        (self.root / "kit" / "engine.mjs").write_text(SOURCE_OLD, encoding="utf-8")
        self.md = self.root / "prompts" / "s.md"
        self.md.write_text(MD, encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def test_a_current_excerpt_is_left_alone(self):
        self.assertEqual(RE.refresh(self.root), [])
        self.assertEqual(self.md.read_text(encoding="utf-8"), MD)

    def test_an_excerpt_whose_lines_moved_is_found_and_rewritten(self):
        (self.root / "kit" / "engine.mjs").write_text(SOURCE_NEW, encoding="utf-8")
        self.assertTrue(PC.check_code(self.root, [self.md]), "the excerpt is stale before the refresh")
        changed = RE.refresh(self.root)
        self.assertEqual(changed, ["prompts/s.md: kit/engine.mjs 2-4 -> 4-6"])
        text = self.md.read_text(encoding="utf-8")
        self.assertIn("<!-- src: kit/engine.mjs:4-6 -->", text)
        self.assertIn("(`kit/engine.mjs:4-6`, v6)", text)
        self.assertIn("  return 2;   // changed", text)
        self.assertNotIn("return 1;", text)
        self.assertEqual(PC.check_code(self.root, [self.md]), [])

    def test_an_excerpt_that_cannot_be_found_is_reported_not_guessed(self):
        (self.root / "kit" / "engine.mjs").write_text("// nothing like it\nconst x = 1;\nconst y = 2;\n", encoding="utf-8")
        changed = RE.refresh(self.root)
        self.assertEqual(len(changed), 1)
        self.assertIn("cannot find", changed[0])
        self.assertEqual(self.md.read_text(encoding="utf-8"), MD)

    def test_a_long_line_is_cut_the_way_the_builder_cuts_it(self):
        long_line = "  const x = '" + "a" * 300 + "';"
        (self.root / "kit" / "engine.mjs").write_text("// head\nexport function shot() {\n" + long_line + "\n}\n", encoding="utf-8")
        RE.refresh(self.root)
        self.assertEqual(PC.check_code(self.root, [self.md]), [])
        self.assertIn(" …", self.md.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
