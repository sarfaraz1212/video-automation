"""Tests for space/builder.py (the HyperFrames project of a Space film). Run from E:\\video automation: python -I -X utf8 scripts\\test_space_builder.py"""
import json
import re
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import builder, timeline

FIXTURE = ROOT / "space" / "fixtures" / "testcard"


def load(name):
    return json.loads((FIXTURE / name).read_text(encoding="utf-8"))


class Build(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sp-"))
        self.tl, self.used = load("timeline.json"), load("assets.json")
        timeline.silent_wav(self.tmp / "voice" / "take.wav", 5.1)
        files = self.tmp / "files"
        (files / "assets" / "files").mkdir(parents=True)
        for entry in self.used["catalogue"].values():
            for name in entry["files"].values():
                (files / "assets" / "files" / name).write_bytes(b"x")
        self.here = self.tmp / "here"
        shutil.copytree(ROOT / "space" / "lib", self.here / "lib")
        shutil.copytree(files / "assets", self.here / "assets")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def build(self):
        with mock.patch.object(builder, "HERE", self.here):
            return builder.build(self.tmp, self.tl, FIXTURE / "scenes", self.used)

    def test_the_project_holds_everything_the_page_asks_for(self):
        project = self.build()
        html = (project / "index.html").read_text(encoding="utf-8")
        self.assertIn('data-duration="6.0" data-width="1080" data-height="1920" data-no-timeline', html)
        self.assertIn("import './scenes/sc-00000002.js';", html)
        self.assertIn('<audio id="vo" class="clip" src="assets/voice/take.wav" data-start="0.3" data-duration="5.1"', html)
        for name in ("lib/director.js", "lib/space.js", "lib/three.module.js", "lib/three.core.js", "lib/addons/loaders/GLTFLoader.js", "scenes/sc-00000001.js",
                     "assets/files/2k_mars.jpg", "assets/voice/take.wav", "lib/data.js", "hyperframes.json", "meta.json", "package.json", "build-data.json"):
            self.assertTrue((project / name).is_file(), name)
        self.assertEqual(json.loads((project / "timeline.json").read_text(encoding="utf-8"))["workspace"], "space")
        self.assertEqual(json.loads((project / "timing.json").read_text())["OFF"], {"sc-00000001": 0, "sc-00000002": 3})
        data = (project / "lib" / "data.js").read_text(encoding="utf-8")
        self.assertEqual(sorted(json.loads(data[len("export default "):-2])["catalogue"]), ["earth", "mars", "moon", "stars"])

    def test_nothing_of_an_earlier_build_stays(self):
        stale = self.build() / "scenes" / "sc-old.js"
        stale.write_text("x")
        self.build()
        self.assertFalse(stale.exists())

    def test_a_missing_asset_is_an_error(self):
        (self.here / "assets" / "files" / "2k_moon.jpg").unlink()
        with self.assertRaises(OSError):
            self.build()


class Words(unittest.TestCase):
    def overlays(self, labels=("Mercury", None), silent=True, text="one two three four five six seven."):
        sentences = [{"id": f"s{i}", "text": text, "start": 0.3 + i * 4, "label": label} for i, label in enumerate(labels)]
        return builder.overlays({"silent": silent, "language": "English", "scenes": [{"start": 0, "end": 9, "tags": ["Not to scale"], "sentences": sentences}]})

    def test_one_whole_text_per_sentence_and_no_captions_voiced_or_silent(self):
        for silent in (True, False):
            html = self.overlays(silent=silent)
            self.assertEqual(html.count('class="clip say"'), 2)
            self.assertEqual(html.count("<span>one two three four five six seven.</span>"), 2)
            self.assertNotIn("captions", html)
            self.assertNotIn('class="clip hint"', html)

    def test_it_stays_until_the_next_sentence_with_its_headline_and_tiny_note(self):
        html = self.overlays()
        self.assertIn('id="s0" class="clip say" data-start="0.3" data-duration="4.0"', html)
        self.assertIn('id="s1" class="clip say" data-start="4.3" data-duration="4.7"', html)
        self.assertEqual(html.count("<b>Mercury</b>"), 1)
        self.assertEqual(html.count("<i>Not to scale</i>"), 2)

    def test_a_travel_leg_shows_the_next_planet_and_the_hold_hint_only(self):
        html = builder.overlays({"language": "English", "scenes": [{"start": 10, "end": 17, "tags": [], "sentences": [], "next": "Venus"}]})
        self.assertIn("<b>Next: Venus</b>", html)
        self.assertIn('class="clip hint"', html)
        self.assertIn("Hold to speed up", html)
        self.assertNotIn("<span>", html.split('class="clip hint"')[0])

    def test_no_box_behind_any_text_and_it_stands_in_the_safe_band(self):
        css = builder.page({"duration": 4, "language": "English", "scenes": []}, 3.0).split("<style>")[1].split("</style>")[0]
        self.assertEqual(css.count("background"), 1)      # the page itself, black
        self.assertNotIn("border-radius", css)
        self.assertIn("text-shadow", css)
        for name in ("say", "hint"):
            self.assertTrue(168 <= int(re.search(r"\." + name + r" \{[^}]*top: (\d+)px", css)[1]) <= 1100, name)

    def test_hindi_declares_its_font_and_words_are_escaped(self):
        tl = {"duration": 4, "language": "Hindi", "scenes": [{"id": "sc-1", "start": 0, "end": 4, "tags": [], "sentences": [
            {"id": "s01", "text": "a<b.", "start": 0.3, "label": None}]}]}
        html = builder.page(tl, 3.0)
        self.assertIn("NotoSansDevanagari.ttf", html)
        self.assertIn("a&lt;b", html)


if __name__ == "__main__":
    unittest.main()
