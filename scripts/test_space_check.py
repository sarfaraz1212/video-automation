"""Tests for space/check.py. The second half runs the real probe (headless Chrome) on copies of the test card, each with one fault put into it.
Run from E:\\video automation: python -I -X utf8 scripts\\test_space_check.py"""
import json
import shutil
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg
from space import assets, builder, check, timeline

FIXTURE = ROOT / "space" / "fixtures" / "testcard"
CFG = envcfg.load()
MARS, EARTH = "sc-00000001", "sc-00000002"
CODE = {i: (FIXTURE / "scenes" / f"{i}.js").read_text(encoding="utf-8") for i in (MARS, EARTH)}


def put(scene, old, new):
    code = CODE[scene]
    assert old in code, old
    return {scene: code.replace(old, new)}


# name: (the Scenes changed, the Scene named, a word of the fault, hard or soft)
FAULTS = {
    "cut texture": ({}, MARS, "WebGL", "hard"),
    "accumulated rotation": (put(MARS, "mars.rotation.y = 0.35 * t;", "mars.rotation.y += 0.01;"), MARS, "different picture", "hard"),
    "chance": (put(MARS, "mars.rotation.y = 0.35 * t;", "mars.rotation.y = Math.random();"), MARS, "different picture", "hard"),
    "throws": (put(EARTH, "earth.rotation.y = 0.3 * t;", "earth.nothing.y = 1;"), EARTH, "Cannot set properties", "hard"),
    "black": ({MARS: "import { scene } from '../lib/director.js';\nscene('sc-00000001', (k) => { k.planet('mars'); return { update() { k.camera.position.set(0, 0, 8); } }; });\n".replace(
        "k.planet('mars');", "k.planet('mars', { atmosphere: false }).visible = false;")}, MARS, "blank", "hard"),
    "out of the frame": (put(MARS, "k.camera.lookAt(0, -0.2, 0);", "k.camera.lookAt(9, 0, 0);"), MARS, "outside the frame", "hard"),
    "still": ({MARS: "import { scene } from '../lib/director.js';\nscene('sc-00000001', (k) => { k.stars(); k.sunlight(); k.planet('mars'); return { update() { k.camera.position.set(0, 0, 7); } }; });\n"},
              MARS, "hardly moves", "soft"),
    "wrong size": (put(EARTH, "radius: 0.2727", "radius: 0.5"), EARTH, "not to scale", "hard"),
}


class Static(unittest.TestCase):
    def errors(self, code):
        return " | ".join(check.static_errors(code, MARS, CFG))

    def test_the_test_cards_scenes_pass(self):
        for sid, code in CODE.items():
            self.assertEqual(check.static_errors(code, sid, CFG), [])

    def test_each_fault_is_named(self):
        good = CODE[MARS]
        self.assertIn("not valid JavaScript", self.errors(good + "}"))
        self.assertIn("exactly once", self.errors(good.replace("'sc-00000001'", "'sc-other'")))
        self.assertIn("exactly once", self.errors(good + "scene('sc-00000001', () => ({}));\n"))
        self.assertIn("not three", self.errors("import * as T from 'three';\n" + good))
        for word, line in [("Math.random", "const a = Math.random();"), ("Date", "const d = new Date();"), ("import(", "const m = import('x');"),
                           ("window", "const w = window.a;"), ("Function(", "const f = Function('1');")]:
            self.assertIn(word, self.errors(good + line))

    def test_words_in_comments_and_strings_are_not_code(self):
        self.assertEqual(self.errors(CODE[MARS] + "// Math.random, the window\nconst s = 'Date of the document';\n"), "")


class Judge(unittest.TestCase):
    def test_distances_and_blown_pictures(self):
        tl = {"scenes": [{"id": "s", "start": 0, "subject": "earth", "scale": "true", "sentences": [1], "distances": [{"a": "earth", "b": "moon", "km": 384400}]}]}
        body = lambda x, r: {"x": 0.5, "y": 0.5, "front": True, "r": 0.1, "radius": r, "at": [x, 0, 0]}
        seen = lambda x: {"errors": [], "sameInAnyOrder": True, "differ": [], "sentences": [
            {"scene": "s", "sentence": "s01", "dark": 0, "bright": 255, "mean": 230, "motion": 5, "bodies": {"earth": body(0, 1), "moon": body(x, 0.2727)}}]}
        km = {"earth": 6371, "moon": 1737.4}
        self.assertEqual([f["kind"] for f in check.judge(seen(60.3), tl, km)], ["soft"])
        self.assertIn("distance from earth to moon", check.judge(seen(30), tl, km)[0]["message"])


    def test_a_planet_close_up_shows_the_whole_planet_below_the_words(self):
        tl = {"scenes": [{"id": "s", "start": 0, "subject": "mars", "scale": "none", "close": True, "sentences": [1]}]}
        whole = {"scene": "s", "x0": 80, "y0": 700, "x1": 1000, "y1": 1620, "fill": 0.96, "off": 0, "night": 0, "behind": False, "at": 3, "over": -20}

        def seen(words=520, clipped=0, jumps=(), **framing):
            body = {"x": 0.5, "y": 0.6, "front": True, "r": 0.4, "radius": 1, "at": [0, 0, 0]}
            return {"errors": [], "sameInAnyOrder": True, "differ": [], "framing": [{**whole, **framing}], "jumps": list(jumps), "sentences": [
                {"scene": "s", "sentence": "s01", "dark": 0, "bright": 255, "mean": 30, "motion": 5, "bodies": {"mars": body}, "textBottom": words, "clipped": clipped}]}

        def said(**k):
            return [(f["kind"], f["message"]) for f in check.judge(seen(**k), tl)]

        self.assertEqual(said(), [])
        for fault, word in (({"x1": 1085, "over": 65}, "whole"), ({"y0": 420, "over": 150}, "whole"), ({"behind": True}, "whole"), ({"words": 700}, "words"),
                            ({"fill": 0.4}, "small"), ({"off": 9}, "egg"), ({"clipped": 0.06}, "white"), ({"jumps": [{"scene": "s", "t": 2.5, "size": 0.3}]}, "jumps")):
            got = said(**fault)
            self.assertEqual([k for k, _ in got], ["hard"], (fault, got))
            self.assertIn(word, got[0][1], fault)
        for fault, word in (({"night": 0.9}, "night"), ({"clipped": 0.01}, "white")):
            got = said(**fault)
            self.assertEqual([k for k, _ in got], ["soft"], (fault, got))
            self.assertIn(word, got[0][1], fault)


class Probe(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp(prefix="sp-", dir=CFG["env"]["TMP"]))
        cls.tl = json.loads((FIXTURE / "timeline.json").read_text(encoding="utf-8"))
        used = json.loads((FIXTURE / "assets.json").read_text(encoding="utf-8"))
        assets.fetch(used["catalogue"].values(), log=str)
        km = {i: e["radius_km"] for i, e in used["catalogue"].items() if "radius_km" in e}

        def run(name):
            folder = cls.tmp / name.replace(" ", "-")
            (folder / "scenes").mkdir(parents=True)
            for sid, code in {**CODE, **(FAULTS[name][0] if name in FAULTS else {})}.items():
                (folder / "scenes" / f"{sid}.js").write_text(code, encoding="utf-8")
            timeline.silent_wav(folder / "voice" / "take.wav", 5.1)
            project = builder.build(folder, cls.tl, folder / "scenes", used)
            if name == "cut texture":
                f = project / "assets" / "files" / "2k_mars.jpg"
                f.write_bytes(f.read_bytes()[:400000])
            return check.judge(check.probe(project, 0, 6, CFG), cls.tl, km)

        with ThreadPoolExecutor(4) as pool:
            names = ["good", *FAULTS]
            cls.found = dict(zip(names, pool.map(run, names)))

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def test_the_test_card_passes(self):
        self.assertEqual(self.found["good"], [])

    def test_each_fault_put_into_it_is_found_and_names_its_scene(self):
        for name, (_, scene, word, kind) in FAULTS.items():
            with self.subTest(name):
                hit = [f for f in self.found[name] if f["kind"] == kind and word in f["message"] and scene in f["message"]]
                self.assertTrue(hit, self.found[name])


if __name__ == "__main__":
    unittest.main()
