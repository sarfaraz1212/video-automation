"""Tests for build_examples.py (prompts\\scenes\\*.md from the films' sources). Run from E:\\video automation: python -I -X utf8 scripts\\test_build_examples.py"""
import json, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import build_examples as BE

SRC = """export const SCENES = (ctx) => {
  // ======================= 1. HOOK =======================
  {
    const [S, w] = open('hook');
    // A — the silhouette in a gust
    const A = shot(S, 'A', 0, tB, { cam: [1.2, 540, 1500], layers: [
      sky(),
    ] });
    gust(S, 0.5);
    // B — the map
    const B = shot(S, 'B', tB, tD, { layers: [
      map(),
    ] });
  }
  // ======================= 2. WAZIR =======================
  {
    const [S, w] = open('wazir');
    // B — Kahlur: he walks away
    const B = shot(S, 'B', tB, tD, { cam: [1.15, 540, 1500], layers: [ jawan('x') ] });
    // D — a fight
    const D = groundFight(S, 'D', tD, tE, {
      hero: true,
    });
  }
};
"""


class ShotRanges(unittest.TestCase):
    def setUp(self):
        self.r = BE.shot_ranges(SRC)

    def test_every_shot_is_found_under_its_scene(self):
        self.assertEqual({k: sorted(v) for k, v in self.r.items()}, {"hook": ["A", "B"], "wazir": ["B", "D"]})

    def test_the_range_runs_from_the_shot_comment_to_the_line_before_the_next_one(self):
        a = self.r["hook"]["A"]
        self.assertEqual((a["first"], a["last"]), (5, 9))
        self.assertTrue(SRC.splitlines()[a["first"] - 1].strip().startswith("// A —"))

    def test_the_last_shot_of_a_scene_ends_before_the_scene_closes(self):
        d = self.r["wazir"]["D"]
        self.assertEqual(SRC.splitlines()[d["last"] - 1].strip(), "});")

    def test_the_comment_text_and_the_camera_are_read(self):
        self.assertEqual(self.r["hook"]["A"]["comment"], "the silhouette in a gust")
        self.assertEqual(self.r["hook"]["A"]["cam"], "[1.2, 540, 1500]")
        self.assertEqual(self.r["hook"]["B"]["cam"], "")


class ShotRangesLooseComment(unittest.TestCase):
    def test_code_between_the_comment_and_the_shot_call_belongs_to_the_shot(self):
        src = "\n".join(["const SCENES = () => {", "  {", "    const [S, w] = open('hook');", "    // A — the first", "    const A = shot(S, 'A', 0, 1, {});",
                         "    // B — the map", "    const M = campaignMap('x');", "    const at = (n) => M.pt(n);", "    const B = shot(S, 'B', 1, 2, {});", "  }", "};"])
        r = BE.shot_ranges(src)["hook"]
        self.assertEqual((r["A"]["first"], r["A"]["last"]), (4, 5))
        self.assertEqual((r["B"]["first"], r["B"]["last"]), (6, 9))
        self.assertEqual(r["B"]["comment"], "the map")


class Excerpt(unittest.TestCase):
    def test_a_range_longer_than_25_lines_is_cut_to_25(self):
        self.assertEqual(BE.clip_range(10, 60), (10, 34))
        self.assertEqual(BE.clip_range(10, 20), (10, 20))

    def test_long_lines_are_cut_with_a_marker_and_the_marker_is_understood_when_checking(self):
        line = "x" * 300
        cut = BE.cut_line(line)
        self.assertTrue(cut.endswith(" …"))
        self.assertLess(len(cut), 215)
        self.assertTrue(BE.line_matches(cut, line))
        self.assertTrue(BE.line_matches("  abc  ", "  abc"))
        self.assertFalse(BE.line_matches("abd", "abc"))

    def test_the_block_names_found_in_some_code(self):
        code = "const A = shot(S, 'A', 0, 1, { layers: [ jawan('x', 1, 2, 1), pennant('p'), notABlock('z') ] });"
        self.assertEqual(BE.blocks_in(code, {"jawan", "pennant", "shot", "contactShadow"}), ["jawan", "pennant", "shot"])


class Naming(unittest.TestCase):
    def test_frame_and_strip_names_carry_the_example_and_the_film_time(self):
        self.assertEqual(BE.frame_name("zorawar-v6", 12, "battle-beat-ground", 38.7), "prompts/refs/frames/zorawar-v6-ex12-battle-beat-ground-0038.jpg")
        self.assertEqual(BE.strip_name("zorawar-v6", 12, "battle-beat-ground"), "prompts/refs/frames/zorawar-v6-ex12-battle-beat-ground-strip.jpg")

    def test_six_strip_times_spread_evenly_inside_the_range(self):
        ts = BE.strip_times(10.0, 16.0)
        self.assertEqual(len(ts), 6)
        self.assertGreater(ts[0], 10.0)
        self.assertLess(ts[-1], 16.0)
        self.assertEqual(ts, sorted(ts))

    def test_two_single_frames_a_third_and_two_thirds_in_unless_given(self):
        self.assertEqual(BE.single_times({"t": [10.0, 16.0]}), [12.0, 14.0])
        self.assertEqual(BE.single_times({"t": [10.0, 16.0], "frames": [11.0, 15.0]}), [11.0, 15.0])


class Markdown(unittest.TestCase):
    def ex(self):
        return {"n": 1, "slug": "hook-question", "title": "hook question", "film": "zorawar-v6", "scene": "hook", "t": [0.0, 3.2],
                "shows": "the silhouette", "served": "भारत का नेपोलियन?", "why": ["a", "b", "c"], "rules": ["L26", "L30"],
                "shots": [{"name": "A", "t0": 0.0, "t1": 3.24, "text": "the silhouette in a gust", "cam": "[1.2, 540, 1500]", "transition": "gust"}],
                "code": {"file": "kit/fixtures/zorawar/scenes.mjs", "first": 57, "last": 60, "lines": ["    // A — x", "    const A = shot(S, 'A'"]},
                "blocks": ["jawan"], "strip": "prompts/refs/frames/zorawar-v6-ex01-hook-question-strip.jpg", "singles": ["prompts/refs/frames/zorawar-v6-ex01-hook-question-0001.jpg"]}

    def test_the_example_has_all_the_parts_the_task_lists(self):
        md = BE.example_md(self.ex(), {"L26": "first frame is a thumbnail"})
        for part in ("## 1. hook question", "**Shows:**", "**Served the line:**", "**Shot list**", "**Blocks:**", "**Code**", "<!-- src: kit/fixtures/zorawar/scenes.mjs:57-60 -->",
                     "![strip]", "**Why it works**", "**Rules it satisfies:**", "L26", "L30"):
            self.assertIn(part, md)

    def test_the_why_is_three_lines(self):
        md = BE.example_md(self.ex(), {})
        why = md.split("**Why it works**")[1].split("**Rules")[0]
        self.assertEqual(len([l for l in why.splitlines() if l.startswith("- ")]), 3)

    def test_a_second_group_gets_a_link_not_a_copy(self):
        link = BE.link_md(self.ex(), "hook.md")
        self.assertIn("hook-question", link)
        self.assertIn("hook.md", link)
        self.assertNotIn("**Code**", link)


if __name__ == "__main__":
    unittest.main()
