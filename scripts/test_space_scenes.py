"""Tests for space/scenes.py with a fake model and a fake probe (node --check is real). Run from E:\\video automation: python -I -X utf8 scripts\\test_space_scenes.py"""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg
from space import scenes, timeline

CFG = envcfg.load()
LOOK = {"mood": "calm", "palette": ["#0b1020"], "stars": 0.5, "bloom": 0.3}
BODIES = {"ship": {"id": "ship", "source": "custom", "build": "a cone on a tube", "size_km": None}}


def code(sid, note="k.chase();"):
    return f"```js\nimport {{ scene }} from '../lib/director.js';\nscene('{sid}', (k) => {{ {note} return {{ update() {{}} }}; }});\n```"


BODY_CODE = "```js\n// a ship\nexport default (k) => new k.THREE.Group();\n```"


class Model:
    def __init__(self, *replies):
        self.replies, self.prompts = list(replies), []

    def __call__(self, prompt):
        self.prompts.append(prompt)
        return self.replies.pop(0) if len(self.replies) > 1 else self.replies[0]


def probe(motion=5.0, bright=200):
    def run(project, start, end, cfg):
        sid = json.loads((Path(project) / "timeline.json").read_text(encoding="utf-8"))["scenes"][0]["id"]
        return {"errors": [], "sameInAnyOrder": True, "differ": [], "sentences": [
            {"scene": sid, "sentence": "s01", "dark": 0, "bright": bright, "mean": 30, "motion": motion, "bodies": {"ship": {"x": 0.5, "y": 0.4, "front": True, "r": 0.2, "radius": 1, "at": [0, 0, 0]}}}]}
    return run


class Scenes(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sp-"))
        timeline.silent_wav(self.tmp / "voice" / "take.wav", 5)
        (self.tmp / "bodies").mkdir()
        (self.tmp / "bodies" / "ship.js").write_text("// a ship\nexport default (k) => new k.THREE.Group();\n", encoding="utf-8")
        self.assets = {"catalogue": {}, "custom": {"ship": self.tmp / "bodies" / "ship.js"}, "voice": self.tmp / "voice" / "take.wav"}
        sc = lambda n: {"id": f"sc-0000000{n}", "order": n, "start": (n - 1) * 3, "end": n * 3, "duration": 3, "purpose": "point", "scale": "none", "distances": [], "subject": "ship",
                        "bodies": ["ship"], "set": f"set {n}", "camera": "c", "transition": "cut", "tags": [],
                        "sentences": [{"id": f"s0{n}", "text": "Go.", "start": (n - 1) * 3 + 0.2, "end": n * 3 - 0.2, "speech": [(n - 1) * 3 + 0.2, n * 3 - 0.2], "beat": "the ship flies", "label": None}]}
        self.tl = {"workspace": "space", "duration": 6, "title": "t", "silent": True, "language": "English", "look": LOOK, "scenes": [sc(1), sc(2)]}

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def write(self, model, i=0, **kw):
        return scenes.write_scene(self.tmp, self.tl, i, BODIES, self.assets, {}, model, CFG, kw.get("probe", probe()))

    def test_a_good_reply_is_saved_and_an_unchanged_scene_is_not_asked_for_again(self):
        model = Model(code("sc-00000001"))
        got = self.write(model)
        self.assertEqual((got["ok"], got["attempts"], got["warnings"]), (True, 1, []))
        self.assertIn("scene('sc-00000001'", (self.tmp / "scenes" / "sc-00000001.js").read_text(encoding="utf-8"))
        self.assertIn("k.chase(", model.prompts[0])
        self.assertNotIn("<<", model.prompts[0])
        self.write(model)
        self.assertEqual(len(model.prompts), 1)
        self.tl["scenes"][1]["camera"] = "another"      # a neighbour's camera is one of its inputs
        self.write(model)
        self.assertEqual(len(model.prompts), 2)

    def test_a_bad_reply_is_sent_back_with_its_faults_named(self):
        model = Model("no code", code("sc-00000001", "k.chase(); Math.random();"), code("sc-00000001"))
        self.assertEqual(self.write(model)["attempts"], 3)
        self.assertIn("exactly one ```js block", model.prompts[1])
        self.assertIn("may not use Math.random", model.prompts[2])
        self.assertIn("The previous code:", model.prompts[2])

    def test_the_third_hard_fault_fails_and_a_soft_one_is_kept_with_a_warning(self):
        model = Model(code("sc-00000001"))
        with self.assertRaisesRegex(ValueError, "blank"):
            self.write(model, probe=probe(bright=0))
        self.assertEqual(len(model.prompts), 3)
        self.assertFalse((self.tmp / "scenes" / "sc-00000001.json").exists())
        got = self.write(Model(code("sc-00000001")), probe=probe(motion=0))
        self.assertEqual(got["attempts"], 3)
        self.assertIn("hardly moves", got["warnings"][0])

    def test_a_planet_close_up_has_no_ship(self):
        self.tl["scenes"][0].update(subject="venus", bodies=["venus"], close=True)
        run = scenes.checker(self.tmp, self.tl, 0, self.assets, {}, CFG, probe(), {})
        said = lambda note: run(f"import {{ scene }} from '../lib/director.js';\nscene('sc-00000001', (k) => {{ {note} return {{ update() {{}} }}; }});\n")[0]
        for note in ("k.chase();", "k.custom('ship');", "k.ship();"):
            self.assertIn("no spaceship", said(note)[0])
        # and its camera is moved by k.shot or k.frame only, which keep the whole planet in the frame
        for note in ("", "k.view([0, 0, 8]); k.shot('venus', [], 0);", "k.shot('venus', [], 0); k.camera.position.set(0, 0, 3);", "k.frame('venus'); k.camera.fov = 70;",
                     "k.shot('venus', [], 0); k.camera.lookAt(1, 0, 0);"):
            self.assertIn("k.shot", said(note)[0], note)
        # reading the camera is fine: what is left is the probe's own finding
        self.assertNotIn("k.shot", " ".join(said("k.shot('venus', [{ t: 0 }], 0); const far = k.camera.position.distanceTo(new k.THREE.Vector3()) === 0;")))

    def test_a_travel_leg_is_written_by_the_program_and_its_neighbours_are_told_the_joins(self):
        leg = {**self.tl["scenes"][0], "id": "sc-go-00000002", "purpose": "travel", "sentences": [], "subject": "venus", "next": "Venus"}
        self.tl["scenes"][1].update(subject="venus", bodies=["venus"], close=True, arrive=True)
        self.tl["scenes"].insert(1, leg)
        model = Model(code("sc-00000001"))
        self.write(model, 1)
        self.assertEqual(model.prompts, [])
        self.assertIn("k.cruise('venus')", (self.tmp / "scenes" / "sc-go-00000002.js").read_text(encoding="utf-8"))
        bodies = {**BODIES, "venus": {"id": "venus", "source": "known"}}
        assets = {**self.assets, "catalogue": {"venus": {"what": "Venus", "kind": "planet"}}}
        after = scenes.scene_prompt(self.tl, 2, bodies, assets)
        self.assertIn("az 0, el 0, size 0.62", after)
        self.assertIn("THE WHOLE PLANET IS IN VIEW", after)
        self.assertIn("there is no spaceship", after)
        self.assertNotIn("A CLOSE-UP", scenes.scene_prompt(self.tl, 0, BODIES, self.assets))

    def test_a_custom_body_is_written_once_and_shared(self):
        model = Model(BODY_CODE)
        for _ in range(2):
            scenes.write_body(self.tmp, "ship", "a cone", LOOK, self.assets, model, CFG, probe())
        self.assertEqual(len(model.prompts), 1)
        self.assertIn("a cone", model.prompts[0])
        writer = Model(code("sc-00000001"), code("sc-00000002"))
        self.write(writer, 0)
        self.write(writer, 1)
        for i in (1, 2):
            project = self.tmp / "try" / f"sc-0000000{i}" / "video" / "project"
            self.assertEqual((project / "bodies" / "ship.js").read_bytes(), (self.tmp / "bodies" / "ship.js").read_bytes())

    def test_a_body_module_without_a_default_export_is_refused(self):
        with self.assertRaisesRegex(ValueError, "export default"):
            scenes.write_body(self.tmp, "ship", "x", LOOK, self.assets, Model("```js\nconst a = 1;\n```"), CFG, probe())


if __name__ == "__main__":
    unittest.main()
