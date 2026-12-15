"""Tests for book/builder.py (a Book Animation clip as a HyperFrames project). Run from E:\\video automation: python -I -X utf8 scripts\\test_book_builder.py"""
import json
import re
import sys
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from book import builder
from book.styles import ORDER, STYLES

TAKE = {"file": "x.wav", "duration": 20.0, "segments": [
    {"id": "s01", "text": "Every city begins as a quiet idea.", "start": 0.0, "end": 4.0},
    {"id": "s02", "text": "Then someone draws a map, and a crowd arrives.", "start": 4.35, "end": 9.0},
    {"id": "s03", "text": "Walls rise. Roads connect. Strangers become neighbours.", "start": 9.35, "end": 15.0},
    {"id": "s04", "text": "Ideas, like cities, grow when people share them.", "start": 15.35, "end": 20.0}]}


class Tags(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


def clips(html, cls):
    return [a for t, a in Tags(html).tags if cls in (a.get("class") or "").split()]


class Project(unittest.TestCase):
    def test_the_audio_and_the_root_follow_the_take(self):
        files = builder.build("flat-vector", TAKE)
        html = files["index.html"]
        root = next(a for t, a in Tags(html).tags if a.get("id") == "root")
        self.assertEqual(float(root["data-duration"]), round(builder.LEAD + 20.0 + builder.TAIL, 3))
        audio = next(a for t, a in Tags(html).tags if t == "audio")
        self.assertEqual((audio["id"], audio["src"], float(audio["data-start"]), float(audio["data-duration"])), ("vo", "assets/voice/take.wav", builder.LEAD, 20.0))

    def test_one_caption_per_segment_shown_while_it_is_said(self):
        caps = clips(builder.build("woodblock", TAKE)["index.html"], "caption")
        self.assertEqual([float(c["data-start"]) for c in caps], [round(builder.LEAD + s["start"], 3) for s in TAKE["segments"]])
        for c, s in zip(caps, TAKE["segments"]):
            self.assertGreaterEqual(float(c["data-start"]) + float(c["data-duration"]), builder.LEAD + s["end"])

    def test_the_scenes_follow_each_other_in_order_with_no_gap_and_end_with_the_film(self):
        files = builder.build("paper-cut", TAKE)
        scenes = json.loads(files["timeline.json"])["scenes"]
        self.assertEqual([s["id"] for s in scenes], ["sc1", "sc2", "sc3", "sc4"])
        self.assertEqual([s["segment"] for s in scenes], ["s01", "s02", "s03", "s04"])
        self.assertEqual(scenes[0]["start"], 0)
        for a, b in zip(scenes, scenes[1:]):
            self.assertEqual(a["end"], b["start"])                       # no gap, no overlap in the timeline file
        self.assertEqual(scenes[-1]["end"], round(builder.LEAD + 20.0 + builder.TAIL, 3))
        sc = clips(files["index.html"], "scene")
        for s, c in zip(scenes[:-1], sc[:-1]):
            self.assertAlmostEqual(float(c["data-start"]) + float(c["data-duration"]), s["end"] + builder.FADE, places=2)   # the old scene stays under the new one while it comes in

    def test_every_id_is_unique_and_the_timeline_is_registered(self):
        for style in ORDER:
            html = builder.build(style, TAKE)["index.html"]
            ids = [a["id"] for t, a in Tags(html).tags if a.get("id")]
            self.assertEqual(len(ids), len(set(ids)), style)
            self.assertIn('window.__timelines["main"] = tl', html)
            self.assertNotIn("Math.random", html)
            self.assertNotIn("Date.now", html)

    def test_each_style_looks_different_and_uses_its_own_font_and_colours(self):
        pages = {s: builder.build(s, TAKE)["index.html"] for s in ORDER}
        self.assertEqual(len(set(pages.values())), 6)
        for s, html in pages.items():
            self.assertIn(STYLES[s]["font"], html)
            self.assertIn(STYLES[s]["pal"]["sky"], html)

    def test_characters_have_faces_hands_and_clothes_in_every_style(self):
        for style in ORDER:
            html = builder.build(style, TAKE)["index.html"]
            for part in ("-head", "-eyes", "-armL", "-armR", "-legL", "-legR"):
                self.assertIn(f'id="s1a{part}"', html, style)

    def test_the_project_has_what_hyperframes_needs(self):
        files = builder.build("low-poly", TAKE)
        self.assertTrue({"index.html", "hyperframes.json", "meta.json", "package.json", "timeline.json"} <= set(files))
        self.assertIn('data-width="1080"', files["index.html"])
        self.assertIn('data-height="1920"', files["index.html"])

    def test_no_other_gsap_source_or_network_fetch(self):
        html = builder.build("flat-vector", TAKE)["index.html"]
        self.assertEqual(re.findall(r'src="(https?://[^"]+)"', html), ["https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"])
        self.assertNotIn("fetch(", html)


if __name__ == "__main__":
    unittest.main()
