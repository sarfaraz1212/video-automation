"""Tests for space/builder.py (the HyperFrames project of a Space film). Run from E:\\video automation: python -I -X utf8 scripts\\test_space_builder.py"""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import assets, builder, timeline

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
    def overlays(self, silent, text, labels=("first", None, "third")):
        sentences = [{"id": f"s{i}", "text": text, "start": i * 4.0, "end": i * 4.0 + 3, "speech": [i * 4.0, i * 4.0 + 3], "label": label} for i, label in enumerate(labels)]
        return builder.overlays({"silent": silent, "scenes": [{"start": 0, "end": 12, "tags": ["What if", "Illustration"], "sentences": sentences}]})

    def test_silent_shows_at_most_five_words_and_voiced_one(self):
        text = "one two three four five six seven."
        silent = self.overlays(True, text, labels=(None,))
        self.assertIn("<span>one two three four five</span>", silent)
        self.assertIn("<span>six seven</span>", silent)
        self.assertEqual(self.overlays(False, text, labels=(None,)).count('class="clip word"'), 7)

    def test_a_label_stays_until_the_next_one_and_tags_cover_the_scene(self):
        html = self.overlays(True, "a b.")
        self.assertIn('id="l0" class="clip label" data-start="0.0" data-duration="8.0"', html)
        self.assertIn('id="l1" class="clip label" data-start="8.0" data-duration="4.0"', html)
        self.assertIn('data-start="0" data-duration="12" data-track-index="5" data-track-kind="graphics"><span>What if · Illustration</span>', html)

    def test_hindi_declares_its_font_and_words_are_escaped(self):
        tl = {"duration": 4, "silent": True, "language": "Hindi", "scenes": [{"id": "sc-1", "start": 0, "end": 4, "tags": [], "sentences": [
            {"id": "s01", "text": "a<b.", "speech": [0, 3], "label": None}]}]}
        html = builder.page(tl, 3.0)
        self.assertIn("NotoSansDevanagari.ttf", html)
        self.assertIn("a&lt;b", html)


class Download(unittest.TestCase):
    def test_a_short_file_is_refused_and_leaves_nothing(self):
        tmp = Path(tempfile.mkdtemp(prefix="sp-"))
        self.addCleanup(shutil.rmtree, tmp, True)
        calls = []

        class Reply:
            headers = {"Content-Length": "9"}

            def __init__(self, *a, **k):
                calls.append(1)

            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

            def read(self):
                return b"\xff\xd9"

        with self.assertRaises(OSError):
            assets.download("http://x/a.jpg", tmp / "a.jpg", opener=Reply)
        self.assertEqual((len(calls), list(tmp.iterdir())), (3, []))


if __name__ == "__main__":
    unittest.main()
