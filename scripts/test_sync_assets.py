"""Tests for sync_assets.py. Run from E:\\video automation: python -I -X utf8 scripts\\test_sync_assets.py"""
import json, sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import blocks as B
import sync_assets as S
import test_promote_blocks as T

CAMEL = """import { jawan } from '../kit.mjs';
// camel (animals): a one-hump camel
export function camel(id, x, y, o = {}) {
  return `<g id="${id}" transform="translate(${x},${y})"><circle r="20"/></g>`;
}
// panjPyare (people): never to be drawn
export function panjPyare(id) { return `<g id="${id}"/>`; }
"""
GOOD = """export function camel(id, x, y, o = {}) {
  const h = o.headScale && o.headScale !== 1 ? ` scale(${o.headScale})` : '';
  return `<g id="${id}" transform="translate(${x},${y})${h}"><circle r="20"/></g>`;
}"""


def model(code, options=("headScale",)):
    return lambda prompt, cfg: json.dumps({"code": code, "options": list(options)})


def down(prompt, cfg):
    raise OSError("Ollama is not running")


class Sync(unittest.TestCase):
    add_scene = T.Promote.add_scene

    def setUp(self):
        T.Promote.setUp(self)
        run = self.root / "pipeline" / "runs" / "r1" / "video"
        self.film = run
        run.mkdir(parents=True)
        (run / "film.json").write_text('{"id": "t"}', encoding="utf-8")
        (run / "storyboard.json").write_text(json.dumps({"scenes": [{"id": "s1"}, {"id": "s2"}]}), encoding="utf-8")
        self.add_scene("s1", CAMEL, "const A = mk('A', 0, 1, {});\n  camel('c', 1, 2); panjPyare('p');\n")
        self.id = "r1:new/s1.mjs:camel"

    def states(self):
        return {e["name"]: e["state"] for e in S.listing(self.root, self.cfg)}

    def add(self, ask):
        return S.add([self.id], self.root, self.cfg, ask)[0]

    def asset(self):
        return (self.root / "kit" / "assets" / "animals" / "camel.mjs").read_text(encoding="utf-8")

    def test_list_states(self):
        self.assertEqual(self.states(), {"camel": "new", "panjPyare": "blocked"})
        self.add_scene("s1", CAMEL, "camel('c', 1, 2);\n", clean=False)
        self.assertEqual(self.states()["camel"], "needs-confirm")
        self.add_scene("s1", CAMEL, "camel('c', 1, 2);\n", test=T.FAIL)
        self.assertEqual(self.states()["camel"], "blocked")

    def test_add_once_then_it_is_in_the_library(self):
        r = self.add(down)
        self.assertTrue(r["ok"], r["message"])
        self.assertEqual(B.exports_of(self.asset()), ["camel"])
        self.assertEqual(B.check(self.root), [])
        self.assertEqual(self.states()["camel"], "in-library")
        before = self.asset()
        self.assertTrue(self.add(down)["ok"])
        self.assertEqual(self.asset(), before)

    def test_a_good_edit_is_kept(self):
        r = self.add(model(GOOD))
        self.assertIn("with headScale", r["message"])
        self.assertIn("o.headScale", self.asset())

    def test_bad_edits_leave_the_drawing_as_it_was(self):
        changed = GOOD.replace('r="20"', 'r="25"')
        smuggled = GOOD.replace("const h =", "const p = process.env; const h =")
        for code, why in ((changed, "plain drawing"), (smuggled, "more than the function"), (GOOD + "\nconsole.log(1);", "more than the function")):
            self.setUp()
            r = self.add(model(code))
            self.assertTrue(r["ok"], r["message"])
            self.assertIn(why, r["message"])
            self.assertNotIn("headScale", self.asset())


if __name__ == "__main__":
    unittest.main()
