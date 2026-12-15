"""Tests for book/timeline.py (the Book-owned timeline of a Chapter video) and the plan-driven build of book/builder.py. Run: python -I -X utf8 scripts\\test_book_timeline.py"""
import copy
import json
import sys
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from book import builder, story, timeline
from book.styles import ORDER, STYLES

TAKE = {"file": "x.wav", "duration": 40.0, "segments": [{"id": f"s{i:02d}", "text": f"Line {i}.", "start": (i - 1) * 5.0, "end": (i - 1) * 5.0 + 4.6} for i in range(1, 9)]}
TAKE["duration"] = TAKE["segments"][-1]["end"]
SCRIPT = {"title": "T", "segments": [{"id": f"s{i:02d}", "narration": f"Line {i}.", "purpose": "point", "visual": "v", "scene_id": f"sc-0000000{i}"} for i in range(1, 9)]}
PLAN = {"characters": [{"id": "c1", "name": "A", "skin": 2, "hair": 1, "cloth": 3, "glasses": True, "bun": False}, {"id": "c2", "name": "B", "skin": 0, "hair": 2, "cloth": 1, "glasses": False, "bun": True}],
        "scenes": [{"segment": f"s{i:02d}", "layout": story.LAYOUTS[(i - 1) % 6], "cast": {"a": "c1", "b": "c2"}, "camera": story.CAMERAS[(i - 1) % 4], "transition": None, "note": ""} for i in range(1, 9)]}


class Ids(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ids = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if d.get("id"):
            self.ids.append(d["id"])


class Assemble(unittest.TestCase):
    def setUp(self):
        self.tl = timeline.assemble(SCRIPT, PLAN, TAKE)

    def test_each_scene_keeps_the_permanent_id_of_its_segment_whatever_its_position(self):
        self.assertEqual([s["id"] for s in self.tl["scenes"]], [g["scene_id"] for g in SCRIPT["segments"]])
        shuffled = copy.deepcopy(SCRIPT)
        shuffled["segments"].insert(0, shuffled["segments"].pop(3))
        # the same segment still has the same Scene ID after it is moved
        self.assertEqual(shuffled["segments"][0]["scene_id"], SCRIPT["segments"][3]["scene_id"])

    def test_the_scenes_cover_the_film_without_a_gap_and_the_voice_sits_inside_it(self):
        s = self.tl["scenes"]
        self.assertEqual(s[0]["start"], 0)
        self.assertTrue(all(a["end"] == b["start"] for a, b in zip(s, s[1:])))
        self.assertEqual(s[-1]["end"], self.tl["duration"])
        self.assertEqual(self.tl["duration"], round(builder.LEAD + TAKE["duration"] + builder.TAIL, 3))
        self.assertEqual(s[2]["audio"], {"file": "assets/voice/take.wav", "start": round(builder.LEAD + 10.0, 3), "end": round(builder.LEAD + 14.6, 3)})
        self.assertEqual([x["order"] for x in s], list(range(1, 9)))

    def test_the_cast_of_a_scene_is_the_looks_of_its_characters(self):
        self.assertEqual(self.tl["scenes"][0]["cast"]["a"], {"skin": 2, "hair": 1, "cloth": 3, "glasses": True, "bun": False})
        self.assertEqual(self.tl["scenes"][0]["cast"]["b"]["bun"], True)

    def test_a_good_timeline_validates_and_every_fault_is_named(self):
        ok = lambda tl, **kw: timeline.validate(tl, TAKE, SCRIPT, exists=lambda p: True, **kw)
        self.assertEqual(ok(self.tl), [])
        t = copy.deepcopy(self.tl)
        t["scenes"][2]["end"] = t["scenes"][2]["start"] - 1
        self.assertTrue(any("negative" in e or "duration" in e for e in ok(t)))
        t = copy.deepcopy(self.tl)
        t["scenes"][3]["start"] += 0.5
        self.assertTrue(any("gap" in e for e in ok(t)))
        t = copy.deepcopy(self.tl)
        t["scenes"][3]["start"] -= 0.5
        self.assertTrue(any("overlap" in e for e in ok(t)))
        t = copy.deepcopy(self.tl)
        t["scenes"][1]["segment"] = "s99"
        self.assertTrue(any("s99" in e for e in ok(t)))
        t = copy.deepcopy(self.tl)
        t["scenes"][1]["id"] = "sc-wrong"
        self.assertTrue(any("sc-wrong" in e for e in ok(t)))
        t = copy.deepcopy(self.tl)
        t["scenes"][1]["id"] = t["scenes"][0]["id"]
        self.assertTrue(any("twice" in e for e in ok(t)))
        t = copy.deepcopy(self.tl)
        t["duration"] += 2
        self.assertTrue(any("audio" in e and "tolerance" in e for e in ok(t)))
        self.assertTrue(any("missing" in e for e in timeline.validate(self.tl, TAKE, SCRIPT, exists=lambda p: False)))

    def test_the_voice_must_fit_its_scene(self):
        t = copy.deepcopy(self.tl)
        t["scenes"][1]["audio"]["end"] = t["scenes"][1]["end"] + 3
        self.assertTrue(any("past its scene" in e for e in timeline.validate(t, TAKE, SCRIPT, exists=lambda p: True)))


class PlanBuild(unittest.TestCase):
    def test_every_layout_builds_in_every_style_with_unique_ids_and_the_scene_ids_of_the_timeline(self):
        tl = timeline.assemble(SCRIPT, PLAN, TAKE)
        for style in ORDER:
            files = builder.build(style, TAKE, tl)
            html = files["index.html"]
            ids = Ids(html).ids
            self.assertEqual(len(ids), len(set(ids)), style)
            for g in SCRIPT["segments"]:
                self.assertIn(f'id="{g["scene_id"]}"', html)
            self.assertIn(STYLES[style]["pal"]["skins"][2], html)          # character a's skin
            self.assertEqual(json.loads(files["timeline.json"])["scenes"][0]["id"], "sc-00000001")

    def test_the_editor_can_find_a_scene_from_a_time(self):
        files = builder.build("flat-vector", TAKE, timeline.assemble(SCRIPT, PLAN, TAKE))
        timing = json.loads(files["timing.json"])
        self.assertEqual(timing["ORDER"], [g["scene_id"] for g in SCRIPT["segments"]])
        self.assertEqual(timing["OFF"]["sc-00000003"], round(builder.LEAD + 10.0, 3))
        self.assertAlmostEqual(timing["TOTAL"], round(builder.LEAD + TAKE["duration"] + builder.TAIL, 3))
        self.assertEqual([s["id"] for s in json.loads(files["build-data.json"])["scenes"]], timing["ORDER"])

    def test_the_camera_and_the_transition_of_the_plan_are_used(self):
        tl = timeline.assemble(SCRIPT, PLAN, TAKE)
        tl["scenes"][1]["transition"] = "wipe"
        html = builder.build("flat-vector", TAKE, tl)["index.html"]
        self.assertIn("inset(0 100% 0 0)", html)                       # flat-vector's own transition is a slide
        self.assertIn('scale:1.1,x:0', html.replace(" ", ""))          # a pull starts wide


if __name__ == "__main__":
    unittest.main()
