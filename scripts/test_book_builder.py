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

    def test_only_the_word_being_said_is_on_screen(self):
        html = builder.build("woodblock", TAKE)["index.html"]
        words = clips(html, "word")
        spoken = [w for s in TAKE["segments"] for w in s["text"].split()]
        self.assertEqual(len(words), len(spoken))
        for a, b in zip(words, words[1:]):       # a word is never up while the next is: no two words at once
            self.assertLessEqual(float(a["data-start"]) + float(a["data-duration"]), float(b["data-start"]) + 1e-6)
        first = {s["id"]: s for s in TAKE["segments"]}
        for seg, k in (("s02", 7),):             # the first word of segment 2 starts with its speech
            self.assertAlmostEqual(float(words[k]["data-start"]), builder.LEAD + first[seg]["start"], places=2)

    def test_the_words_follow_where_the_speech_really_is(self):
        take = {**TAKE, "segments": [{**s, "speech": [s["start"] + 0.5, s["end"] - 0.5]} for s in TAKE["segments"]]}
        words = clips(builder.build("flat-vector", take)["index.html"], "word")
        self.assertAlmostEqual(float(words[0]["data-start"]), builder.LEAD + 0.5, places=2)

    def test_the_hook_line_is_shown_over_the_opening_segment(self):
        html = builder.build("flat-vector", TAKE)["index.html"]
        hook = clips(html, "hook")
        self.assertEqual(len(hook), 1)
        self.assertEqual((float(hook[0]["data-start"]), round(float(hook[0]["data-start"]) + float(hook[0]["data-duration"]), 2)), (builder.LEAD, round(builder.LEAD + 4.0 + 0.25, 2)))
        self.assertIn("Every city begins as a quiet idea.", html)

    def test_each_scene_animation_is_its_own_stretched_timeline_placed_at_the_scene(self):
        html = builder.build("flat-vector", TAKE)["index.html"]
        self.assertEqual(len(re.findall(r"const st\d+ = gsap.timeline\(\);", html)), 4)
        self.assertIn("tl.add(st2, 4.75);", html)                     # a 4.6 s scene is not stretched: it plays as written
        longer = {**TAKE, "duration": 40.0, "segments": [{**s, "start": s["start"] * 2, "end": s["end"] * 2} for s in TAKE["segments"]]}
        self.assertRegex(builder.build("flat-vector", longer)["index.html"], r"st1\.timeScale\(0\.7\d*\);")   # a 9 s scene is stretched by a third

    def test_the_ink_wash_style_draws_every_inked_line_with_a_pen_and_the_other_styles_do_not(self):
        html = builder.build("ink-wash", TAKE)["index.html"]
        self.assertEqual(len(re.findall(r"getTotalLength", html)), 4)                 # one draw-on per Scene
        self.assertIn('class="dr1"', html)
        self.assertNotRegex(html, r'stroke-dasharray="14 12"[^>]*class="dr')            # a dashed route is left alone
        self.assertRegex(html, r'class="dr\d"[^>]*stroke-dasharray="14 12"|stroke-dasharray="14 12"(?![^>]*dr)')
        self.assertNotIn("getTotalLength", builder.build("flat-vector", TAKE)["index.html"])

    def test_the_speaker_gives_a_beat_on_every_word(self):
        html = builder.build("flat-vector", TAKE)["index.html"]
        self.assertEqual(html.count('-body",{scaleY:1},{scaleY:1.022'), sum(len(s["text"].split()) for s in TAKE["segments"]))

    def test_a_hindi_take_is_marked_and_uses_a_devanagari_font(self):
        take = {**TAKE, "language": "Hindi", "segments": [{**TAKE["segments"][0], "text": "क्या होगा अगर सब खो जाए?"}]}
        html = builder.build("flat-vector", take)["index.html"]
        self.assertIn('<html lang="hi"', html)
        self.assertIn("@font-face", html)
        self.assertIn(builder.DEVANAGARI, html)
        self.assertNotIn("@font-face", builder.build("flat-vector", TAKE)["index.html"])      # English needs no extra font
        self.assertEqual([c for c in re.findall(r'class="clip word"[^>]*><span>([^<]*)', html)], ["क्या", "होगा", "अगर", "सब", "खो", "जाए"])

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
