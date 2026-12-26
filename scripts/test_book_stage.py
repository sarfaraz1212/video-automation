"""Tests for book/puppet_art.py, book/stage.py and book/theatre.py (the shadow-puppet theatre). Run from E:\\video automation: python -I -X utf8 scripts\\test_book_stage.py"""
import json
import re
import sys
import unittest
import xml.dom.minidom as minidom
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from book import puppet_art as art
from book import stage, theatre

NARRATION = "The king invited the guests to a grand feast and the court gave applause."
STAGE = {"set": "palace",
         "actors": [{"id": "king", "role": "king", "at": "center-right", "face": "left"}, {"id": "noble", "role": "noble", "at": "offstage-left"}],
         "props": [{"id": "throne", "kind": "throne", "at": "right"}, {"id": "feast", "kind": "feast", "at": "center", "scale": 0.8}],
         "beats": [{"at": "guests", "who": "noble", "do": "enter", "to": "left"}, {"at": "feast", "who": "feast", "do": "appear"}, {"at": "applause", "who": "king", "do": "raise"}]}
SPOKEN = [(w, round(0.5 * i, 2)) for i, w in enumerate(NARRATION.rstrip(".").split())]       # a word every half second


def svg_ok(markup):
    minidom.parseString('<svg xmlns="http://www.w3.org/2000/svg">' + markup + "</svg>")


class Art(unittest.TestCase):
    def test_every_role_prop_and_backdrop_is_well_formed_svg(self):
        for role in art.ROLES:
            svg_ok(art.puppet("p", role))
        for kind in art.PROPS:
            svg_ok(art.prop("q", kind))
        for kind in art.BACKDROPS:
            svg_ok(art.backdrop(kind))

    def test_every_moving_part_of_a_puppet_has_its_id_and_its_joint_offset(self):
        svg = art.puppet("k", "king")
        for part in art.JOINTS:
            self.assertIn(f'id="k{part}"', svg)
        self.assertEqual(art.pivots("k")["#k-armR"], "40px 0px")                 # the shoulder is 40 units right of the box's left edge, on its top edge
        self.assertEqual(art.pivots("k")["#k-up"], "150px 470px")                # the hip: 150 right of the left edge, 470 below the top edge

    def test_the_joint_of_each_part_sits_on_its_ghost_box(self):
        for part, ((x0, y0, x1, y1), (jx, jy)) in art.JOINTS.items():
            self.assertTrue(x0 <= jx <= x1 and y0 <= jy <= y1, part)

    def test_costumes_differ_by_role(self):
        self.assertNotEqual(art.puppet("a", "king"), art.puppet("a", "soldier"))


class Checks(unittest.TestCase):
    def test_a_sound_stage_has_no_errors(self):
        self.assertEqual(stage.check_stage(STAGE, NARRATION), [])

    def test_each_fault_is_named(self):
        bad = json.loads(json.dumps(STAGE))
        bad["beats"][0]["at"] = "dragon"                  # not spoken
        bad["beats"][1]["do"] = "enter"                   # a prop cannot enter
        bad["beats"][2]["who"] = "ghost"                  # nobody of that id
        bad["set"] = "moon base"
        errs = " | ".join(stage.check_stage(bad, NARRATION))
        for want in ("dragon", "prop", "ghost", "moon base"):
            self.assertIn(want, errs)

    def test_walking_needs_a_place_and_pointing_needs_somebody(self):
        s = json.loads(json.dumps(STAGE))
        del s["beats"][0]["to"]
        s["beats"].append({"at": "court", "who": "king", "do": "point", "to": "nobody"})
        errs = " | ".join(stage.check_stage(s, NARRATION))
        self.assertIn("enter needs", errs)
        self.assertIn("point needs", errs)

    def test_too_few_beats_or_too_many_actors_are_refused(self):
        s = json.loads(json.dumps(STAGE))
        s["beats"] = s["beats"][:1]
        self.assertTrue(any("beats" in e for e in stage.check_stage(s, NARRATION)))
        s = json.loads(json.dumps(STAGE))
        s["actors"] = [{"id": f"a{i}", "role": "commoner", "at": "left"} for i in range(5)]
        self.assertTrue(any("actors" in e for e in stage.check_stage(s, NARRATION)))


class Acting(unittest.TestCase):
    def setUp(self):
        self.svg, self.setup, self.lines = stage.scene(3, STAGE, SPOKEN, 9.0)
        self.all = "\n".join(self.lines)

    def test_everything_is_placed_before_anything_moves(self):
        svg_ok(self.svg)
        text = "\n".join(self.setup)
        for who in ("s3-king", "s3-noble", "s3-throne", "s3-feast"):
            self.assertIn(f'gsap.set("#{who}"', text)
        self.assertIn('gsap.set("#s3-king-armR",{transformOrigin:"40px 0px"})', text)
        self.assertIn('gsap.set("#s3-feast",{transformOrigin:"340px 580px",x:540,y:1300,scale:0.8,opacity:0})', text)     # it appears on a beat: hidden until then
        self.assertIn("x:-170", text)                                                                                       # the noble waits offstage

    def test_a_beat_happens_when_its_word_is_spoken_a_little_before(self):
        enter = re.search(r'st3\.to\("#s3-noble",\{x:300,duration:([\d.]+),ease:"none"\},([\d.]+)\);', self.all)
        self.assertIsNotNone(enter)
        self.assertAlmostEqual(float(enter.group(2)), 2.0 - stage.LEAD_IN, places=2)            # "guests" is the 5th word: 2.0 s
        appear = re.search(r'st3\.fromTo\("#s3-feast",.*?\},([\d.]+)\);', self.all)
        self.assertAlmostEqual(float(appear.group(1)), 4.0 - stage.LEAD_IN, places=2)           # "feast" is the 9th word: 4.0 s

    def test_the_same_beat_on_another_word_moves_in_time(self):
        late = json.loads(json.dumps(STAGE))
        late["beats"][0]["at"] = "applause"
        _, _, lines = stage.scene(3, late, SPOKEN, 9.0)
        enter = re.search(r'st3\.to\("#s3-noble",\{x:300,duration:[\d.]+,ease:"none"\},([\d.]+)\);', "\n".join(lines))
        self.assertGreater(float(enter.group(1)), 4.0)

    def test_a_walker_turns_towards_where_he_goes_and_swings_his_legs(self):
        self.assertNotIn('st3.set("#s3-noble",{scaleX:-', self.all)                           # coming from the left he faces right
        self.assertRegex(self.all, r'st3\.to\("#s3-noble-legL",\{rotation:26')
        right = json.loads(json.dumps(STAGE))
        right["beats"][0] = {"at": "guests", "who": "king", "do": "walk", "to": "far-right"}      # the king faces left: he turns to walk right
        self.assertIn('st3.set("#s3-king",{scaleX:1.0}', "\n".join(stage.scene(3, right, SPOKEN, 9.0)[2]))

    def test_the_actors_are_never_still(self):
        self.assertRegex(self.all, r'st3\.to\("#s3-king-up",\{y:-5,rotation:1\.4')

    def test_a_beat_cannot_start_after_the_scene_has_ended(self):
        _, _, lines = stage.scene(3, STAGE, [(w, 50.0) for w, _ in SPOKEN], 6.0)
        enter = re.search(r'st3\.to\("#s3-noble",\{x:300,duration:[\d.]+,ease:"none"\},([\d.]+)\);', "\n".join(lines))
        self.assertLessEqual(float(enter.group(1)), 6.0 - 0.8)


class Clips(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def of(self, cls):
        return [a for t, a in self.tags if cls in (a.get("class") or "").split()]


SEGS = [{"id": "s01", "text": "What if the king invited every guest?", "start": 0.0, "end": 4.0, "speech": [0.2, 3.8]},
        {"id": "s02", "text": "The king invited the guests to a grand feast and the court gave applause.", "start": 4.35, "end": 10.0, "speech": [4.5, 9.8]}]
TAKE = {"duration": 10.0, "segments": SEGS, "language": "English"}
TL = {"duration": 11.2, "title": "Never outshine the master", "scenes": [
    {"id": "sc-a", "segment": "s01", "start": 0.0, "end": 4.75, "stage": {**STAGE, "beats": [{"at": "king", "who": "king", "do": "speak"}, {"at": "guest", "who": "noble", "do": "enter", "to": "left"}]}, "camera": "push", "transition": None},
    {"id": "sc-b", "segment": "s02", "start": 4.75, "end": 11.2, "stage": STAGE, "camera": "pan-left", "transition": None}]}


class Theatre(unittest.TestCase):
    def setUp(self):
        self.files = theatre.build("shadow-puppet", TAKE, TL)
        self.html = self.files["index.html"]
        self.c = Clips(self.html)

    def test_one_clip_per_scene_in_order_each_with_its_own_acting_timeline(self):
        scenes = self.c.of("scene")
        self.assertEqual([(s["id"], float(s["data-start"])) for s in scenes], [("sc-a", 0.0), ("sc-b", 4.75)])
        self.assertEqual(len(re.findall(r"const st\d = gsap.timeline\(\);", self.html)), 2)
        self.assertIn("tl.add(st2, 4.75);", self.html)
        self.assertIn('id="s2-king"', self.html)

    def test_only_the_word_being_said_is_shown_on_the_plaque(self):
        words = self.c.of("word")
        self.assertEqual(len(words), sum(len(s["text"].split()) for s in SEGS))
        for a, b in zip(words, words[1:]):
            self.assertLessEqual(float(a["data-start"]) + float(a["data-duration"]), float(b["data-start"]) + 1e-6)

    def test_the_hook_is_on_the_title_plaque_while_it_is_said_then_the_title(self):
        hook, title = [a for a in self.c.of("plaque")]
        self.assertEqual((hook["id"], title["id"]), ("hook", "title"))
        self.assertEqual(float(hook["data-start"]) + float(hook["data-duration"]), float(title["data-start"]))
        self.assertIn("What if the king invited every guest?", self.html)
        self.assertIn("Never outshine the master", self.html)

    def test_the_voice_the_lanterns_and_the_light_are_there(self):
        self.assertIn('id="vo"', self.html)
        self.assertIn('id="lantern0"', self.html)
        self.assertIn("#light", self.html)

    def test_the_editor_can_find_a_scene_from_a_time(self):
        timing = json.loads(self.files["timing.json"])
        self.assertEqual((timing["ORDER"], timing["OFF"]["sc-b"]), (["sc-a", "sc-b"], 4.75))

    def test_hindi_gets_its_font_and_english_needs_none(self):
        self.assertNotIn("@font-face", self.html)
        hi = theatre.build("shadow-puppet", {**TAKE, "language": "Hindi"}, TL)["index.html"]
        self.assertIn("@font-face", hi)
        self.assertIn(theatre.DEVANAGARI, hi)
        self.assertIn('<html lang="hi"', hi)

    def test_the_builder_hands_a_theatre_style_to_the_theatre(self):
        from book import builder
        self.assertEqual(builder.build("shadow-puppet", TAKE, TL)["index.html"], self.html)


if __name__ == "__main__":
    unittest.main()
