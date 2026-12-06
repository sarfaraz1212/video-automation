"""Tests for build_topics.py (the code and frames sections of every prompts topic file). Run from E:\\video automation: python -I -X utf8 scripts\\test_build_topics.py"""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_topics as BT

SRC = """import x from 'y';
// a rank of soldiers
export function denseRanks(o) {
  const a = 1;
  if (a) {
    return 2;
  }
  return a;
}

export const arrowFn = (id, x) => {
  return `<g id="${id}"/>`;
};
export const oneLine = (id) => `<g id="${id}"/>`;
const jog = (sc, t) => { sc.x = t; };
class Scene {
  constructor() {}
}
"""


class SymbolRange(unittest.TestCase):
    def test_a_function_runs_to_its_closing_brace(self):
        self.assertEqual(BT.symbol_range(SRC, "denseRanks"), (3, 9))

    def test_a_const_arrow_function_with_a_body(self):
        self.assertEqual(BT.symbol_range(SRC, "arrowFn"), (11, 13))

    def test_a_one_line_const_is_one_line(self):
        self.assertEqual(BT.symbol_range(SRC, "oneLine"), (14, 14))
        self.assertEqual(BT.symbol_range(SRC, "jog"), (15, 15))

    def test_a_class(self):
        self.assertEqual(BT.symbol_range(SRC, "Scene"), (16, 18))

    def test_a_python_def_runs_to_the_next_line_at_its_own_indent(self):
        py = "\n".join(["import x", "", "", "def plan_gain(a, b):", "    # a comment", "    return a - b", "", "", "def other():", "    pass", ""])
        self.assertEqual(BT.symbol_range(py, "plan_gain"), (4, 6))

    def test_a_range_over_25_lines_is_cut(self):
        big = "export function f() {\n" + "  x();\n" * 40 + "}\n"
        self.assertEqual(BT.symbol_range(big, "f"), (1, 25))

    def test_an_unknown_symbol_is_an_error(self):
        with self.assertRaises(KeyError):
            BT.symbol_range(SRC, "nothing")


class Naming(unittest.TestCase):
    def test_a_topic_frame_name_has_film_topic_kind_and_time(self):
        self.assertEqual(BT.frame_name("zorawar-v3", "soldiers", "bad", 18.0), "prompts/refs/frames/zorawar-v3-soldiers-bad-0018.jpg")
        self.assertEqual(BT.frame_name("akali-v9", "animals", "good", 263.5), "prompts/refs/frames/akali-v9-animals-good-0423.jpg")


    def test_two_frames_in_the_same_second_of_one_topic_get_different_files(self):
        frames = [{"film": "akali-v9", "t": 24.5}, {"film": "akali-v9", "t": 24.7}, {"film": "akali-v9", "t": 40.0}]
        names = BT.unique_frame_names(frames, "transitions", "good")
        self.assertEqual(len(set(names)), 3)
        self.assertEqual(names[2], "prompts/refs/frames/akali-v9-transitions-good-0040.jpg")     # no collision: the plain name
        self.assertTrue(names[0].endswith("-0024-t245.jpg") and names[1].endswith("-0024-t247.jpg"))


class Block(unittest.TestCase):
    TOPIC = {"file": "people/soldiers.md", "blocks": ["denseRanks", "contactShadow"],
             "code": {"file": "kit/lib/armies.mjs", "first": 15, "last": 17, "lines": ["export function denseRanks(o) {", "  return 1;", "}"], "film": "zorawar-v6", "note": "ranks"},
             "good": [{"film": "zorawar-v6", "t": 16.4, "caption": "dense ranks past both edges", "path": "prompts/refs/frames/zorawar-v6-soldiers-good-0016.jpg"}],
             "bad": [{"film": "zorawar-v3", "t": 18.0, "caption": "tilted figures", "ledger": "L07", "path": "prompts/refs/frames/zorawar-v3-soldiers-bad-0018.jpg"}]}

    def test_the_block_has_blocks_code_with_its_source_marker_and_good_and_bad_frames(self):
        md = BT.topic_md(self.TOPIC)
        for part in ("## How the films drew it", "**Blocks:** `denseRanks`, `contactShadow`", "<!-- src: kit/lib/armies.mjs:15-17 -->", "```js",
                     "## Frames", "**Good**", "dense ranks past both edges", "**Bad**", "tilted figures", "L07", "../refs/frames/zorawar-v3-soldiers-bad-0018.jpg"):
            self.assertIn(part, md)

    def test_an_audio_topic_says_why_it_has_no_frames(self):
        t = dict(self.TOPIC, good=[], bad=[], frames_none="audio: nothing to look at; the proof is a measurement")
        md = BT.topic_md(t)
        self.assertIn("<!-- frames: none (audio: nothing to look at; the proof is a measurement) -->", md)

    def test_the_block_is_added_once_before_the_ledger_block_and_replaced_on_a_second_run(self):
        text = "# Soldiers\n\nbody\n\n<!-- ledger:begin (x) -->\n## Rules (ledger)\n<!-- ledger:end -->\n\nSeen in: v4.\n"
        once = BT.with_topic_block(text, "<!-- topic:begin -->\nA\n<!-- topic:end -->")
        self.assertLess(once.index("<!-- topic:begin -->"), once.index("<!-- ledger:begin"))
        twice = BT.with_topic_block(once, "<!-- topic:begin -->\nB\n<!-- topic:end -->")
        self.assertEqual(twice.count("<!-- topic:begin -->"), 1)
        self.assertIn("\nB\n", twice)
        self.assertNotIn("\nA\n", twice)
        self.assertTrue(twice.rstrip().endswith("Seen in: v4."))

    def test_without_a_ledger_block_it_goes_before_seen_in_or_at_the_end(self):
        a = BT.with_topic_block("# T\n\nbody\n\nSeen in: v4.\n", "<!-- topic:begin -->\nA\n<!-- topic:end -->")
        self.assertLess(a.index("<!-- topic:begin -->"), a.index("Seen in"))
        b = BT.with_topic_block("# T\n\nbody\n", "<!-- topic:begin -->\nA\n<!-- topic:end -->")
        self.assertTrue(b.rstrip().endswith("<!-- topic:end -->"))


if __name__ == "__main__":
    unittest.main()
