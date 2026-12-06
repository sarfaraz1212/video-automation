"""Tests for prompts_check.py. Run from E:\\video automation: python -I -X utf8 scripts\\test_prompts_check.py"""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import prompts_check as PC

INDEX = """# Prompts

| scene kind | worked examples | topic files | transitions | block cards |
|---|---|---|---|---|
| hook | `scenes\\hook.md` | `style\\style.md` | `style\\transitions.md` | `text` |
"""
STYLE = """# style

<!-- topic:begin (x) -->
## How the films drew it

**Blocks:** `shot`, `sky`

<!-- src: kit/engine.mjs:2-4 -->
```js
export function shot() {
  return 1;
}
```

## Frames

**Good**

![a good frame](../refs/frames/a.jpg)
a good frame (zorawar-v6 at 1.0 s)
<!-- topic:end -->

<!-- ledger:begin (x) -->
- **L01** a rule.
<!-- ledger:end -->
"""
ENGINE = "// engine\nexport function shot() {\n  return 1;\n}\n"
LEDGER = {"version": 1, "entries": [{"id": "L01", "rule": "a rule", "prompts_file": "style/style.md"}]}
BLOCKS = {"blocks": {"shot": {}, "sky": {}}, "helpers": ["FIG"], "groups": {"text": {"card": "kit/blocks/text.md"}}}


def make_root(files=None):
    root = Path(tempfile.mkdtemp())
    base = {
        "prompts/INDEX.md": INDEX, "prompts/style/style.md": STYLE, "prompts/style/transitions.md": "# t\n",
        "prompts/scenes/hook.md": "# hook\n", "prompts/refs/frames/a.jpg": "x", "kit/engine.mjs": ENGINE,
        "kit/blocks/text.md": "# text\n", "prompts/notes-ledger.json": json.dumps(LEDGER), "kit/blocks.json": json.dumps(BLOCKS),
    }
    base.update(files or {})
    for rel, text in base.items():
        if text is None:
            continue
        p = root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
    return root


class Clean(unittest.TestCase):
    def test_a_consistent_prompts_folder_has_no_problems(self):
        root = make_root()
        self.addCleanup(shutil.rmtree, root)
        self.assertEqual(PC.check(root), [])


class Frames(unittest.TestCase):
    def test_a_missing_frame_is_a_problem(self):
        root = make_root({"prompts/refs/frames/a.jpg": None})
        self.addCleanup(shutil.rmtree, root)
        out = PC.check(root)
        self.assertTrue(any("frame" in p and "a.jpg" in p for p in out), out)


class Code(unittest.TestCase):
    def test_a_missing_source_file_is_a_problem(self):
        root = make_root({"kit/engine.mjs": None})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("kit/engine.mjs" in p and "does not exist" in p for p in PC.check(root)))

    def test_an_excerpt_that_no_longer_matches_its_lines_is_a_problem(self):
        root = make_root({"kit/engine.mjs": "// engine\nexport function shot() {\n  return 2;\n}\n"})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("kit/engine.mjs:2-4" in p and "differs" in p for p in PC.check(root)))

    def test_a_range_past_the_end_of_the_file_is_a_problem(self):
        root = make_root({"prompts/style/style.md": STYLE.replace("2-4", "2-40")})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("kit/engine.mjs:2-40" in p for p in PC.check(root)))

    def test_a_long_source_line_cut_at_200_characters_still_matches(self):
        long = "  const x = '" + "a" * 300 + "';"
        src = "// engine\nexport function shot() {\n" + long + "\n}\n"
        cut = long[:200].rstrip() + " …"
        style = STYLE.replace("  return 1;", cut)
        root = make_root({"kit/engine.mjs": src, "prompts/style/style.md": style})
        self.addCleanup(shutil.rmtree, root)
        self.assertEqual(PC.check(root), [])


class CodeEnds(unittest.TestCase):
    def test_an_excerpt_whose_last_source_line_is_blank_still_matches(self):
        src = "// engine\nexport function shot() {\n  return 1;\n\n"
        style = STYLE.replace("export function shot() {\n  return 1;\n}\n```", "export function shot() {\n  return 1;\n\n```")
        root = make_root({"kit/engine.mjs": src, "prompts/style/style.md": style})
        self.addCleanup(shutil.rmtree, root)
        self.assertEqual(PC.check(root), [])


class Blocks(unittest.TestCase):
    def test_a_block_that_is_not_in_blocks_json_is_a_problem(self):
        root = make_root({"prompts/style/style.md": STYLE.replace("`shot`, `sky`", "`shot`, `ghost`")})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("ghost" in p and "blocks.json" in p for p in PC.check(root)))

    def test_a_helper_listed_in_blocks_json_is_accepted(self):
        root = make_root({"prompts/style/style.md": STYLE.replace("`shot`, `sky`", "`shot`, `FIG`")})
        self.addCleanup(shutil.rmtree, root)
        self.assertEqual(PC.check(root), [])


    def test_an_empty_blocks_line_does_not_read_the_next_line(self):
        style = STYLE.replace("**Blocks:** `shot`, `sky`", "**Blocks:** \n\n**Code** (`scripts/make_film.py:67-70`)")
        root = make_root({"prompts/style/style.md": style})
        self.addCleanup(shutil.rmtree, root)
        self.assertEqual(PC.check(root), [])

    def test_sfx_is_the_one_name_the_build_gives_every_scene(self):
        root = make_root({"prompts/style/style.md": STYLE.replace("`shot`, `sky`", "`shot`, `sfx`")})
        self.addCleanup(shutil.rmtree, root)
        self.assertEqual(PC.check(root), [])


class Rules(unittest.TestCase):
    def test_a_one_digit_process_id_is_a_valid_id(self):
        ledger = {"version": 1, "entries": LEDGER["entries"] + [{"id": "P5", "rule": "p", "prompts_file": "style/style.md"}]}
        root = make_root({"prompts/notes-ledger.json": json.dumps(ledger), "prompts/style/style.md": STYLE.replace("**L01** a rule.", "**L01** a rule.  \n- **P5** p.")})
        self.addCleanup(shutil.rmtree, root)
        self.assertEqual(PC.check(root), [])

    def test_a_rule_id_in_a_file_that_the_ledger_does_not_have_is_a_problem(self):
        root = make_root({"prompts/style/style.md": STYLE.replace("**L01** a rule.", "**L01** a rule.  \n- **L99** another.")})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("L99" in p and "ledger" in p for p in PC.check(root)))

    def test_a_ledger_rule_missing_from_its_prompts_file_is_a_problem(self):
        ledger = {"version": 1, "entries": LEDGER["entries"] + [{"id": "L02", "rule": "b", "prompts_file": "style/style.md"}]}
        root = make_root({"prompts/notes-ledger.json": json.dumps(ledger)})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("L02" in p and "style/style.md" in p for p in PC.check(root)))

    def test_a_ledger_entry_without_an_id_is_a_problem(self):
        ledger = {"version": 1, "entries": LEDGER["entries"] + [{"rule": "no id", "prompts_file": "style/style.md"}]}
        root = make_root({"prompts/notes-ledger.json": json.dumps(ledger)})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("no id" in p for p in PC.check(root)))

    def test_a_bad_frame_that_cites_an_unknown_rule_is_a_problem(self):
        style = STYLE.replace("a good frame (zorawar-v6 at 1.0 s)", "a bad frame (zorawar-v3 at 2.0 s; rule L77)")
        root = make_root({"prompts/style/style.md": style})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("L77" in p for p in PC.check(root)))


class SceneKinds(unittest.TestCase):
    def test_a_scene_kind_with_no_row_in_the_index_is_a_problem(self):
        root = make_root({"prompts/scenes/battles.md": "# battles\n"})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("battles" in p and "INDEX" in p for p in PC.check(root)))

    def test_a_row_that_names_a_file_that_does_not_exist_is_a_problem(self):
        root = make_root({"prompts/INDEX.md": INDEX.replace("`style\\style.md`", "`style\\nothing.md`")})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("nothing.md" in p for p in PC.check(root)))

    def test_a_block_card_group_that_does_not_exist_is_a_problem(self):
        root = make_root({"prompts/INDEX.md": INDEX.replace("| `text` |", "| `text`, `lava` |")})
        self.addCleanup(shutil.rmtree, root)
        self.assertTrue(any("lava" in p for p in PC.check(root)))


class Cli(unittest.TestCase):
    def test_main_returns_1_with_problems_and_0_without(self):
        good = make_root()
        bad = make_root({"kit/engine.mjs": None})
        self.addCleanup(shutil.rmtree, good)
        self.addCleanup(shutil.rmtree, bad)
        self.assertEqual(PC.main([str(good)]), 0)
        self.assertEqual(PC.main([str(bad)]), 1)


if __name__ == "__main__":
    unittest.main()
