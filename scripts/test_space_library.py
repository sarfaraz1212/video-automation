"""The functions space/lib/API.md documents are the functions a Scene gets on `k`. Run from E:\\video automation: python -I -X utf8 scripts\\test_space_library.py"""
import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg

JS = """import('./space.js').then(({ makeKit }) => {
  const k = makeKit({ start: 0, end: 4, sentences: [] }, { stars: 0.5 }, { catalogue: {}, textures: {} });
  console.log(JSON.stringify(Object.keys(k).filter((n) => typeof k[n] === 'function')));
});"""


CHASE = """import('./space.js').then(({ makeKit }) => {
  const k = makeKit({ start: 0, end: 4, sentences: [] }, { stars: 0.5 }, { catalogue: {}, textures: {}, custom: { ship: (k) => new k.THREE.Group() } });
  const drive = k.chase([[0, 0, 12], [0, 0, 6], [2, 0, 3]], { size: 0.25 });
  const ship = k.bodies.get('ship').object, out = [];
  const state = () => { k.camera.updateMatrixWorld(true); return JSON.stringify([k.camera.matrixWorld.elements, ship.position, ship.quaternion]); };
  for (const [x, look] of [[0, [0, 0, 0]], [0.5, [0, 0, 0]], [1, [0, 0, 0]], [0.9, [-9, 0, 3]], [0.5, undefined]]) {
    drive(x, 1, look);
    const first = state();
    const screen = (p) => { const q = p.clone().project(k.camera); return [(q.x + 1) / 2, (1 - q.y) / 2, q.z < 1]; };
    const turned = new k.THREE.Vector3(1, 0, 0).applyQuaternion(ship.quaternion).angleTo(k.camera.getWorldDirection(new k.THREE.Vector3())) * 180 / Math.PI;
    const r = { ship: screen(ship.position), ahead: look ? screen(new k.THREE.Vector3(...look)) : null, turned, above: k.camera.position.y - ship.position.y };
    drive(0.2, 3); drive(x, 1, look);
    out.push({ ...r, pure: first === state() });
  }
  console.log(JSON.stringify(out));
});"""


JOIN = """import('./space.js').then(({ makeKit }) => {
  const store = { catalogue: { stars: { files: { map: 's' } }, venus: { files: { map: 'v' } } }, textures: { s: null, v: null }, custom: { ship: (k) => new k.THREE.Group() } };
  const k = makeKit({ start: 0, end: 7, sentences: [] }, { stars: 0 }, store);
  const go = k.cruise('venus'), ship = k.bodies.get('ship').object;
  const at = (t) => {
    for (const f of k.frames) f(t);
    go(t / 7, t);
    k.scene.updateMatrixWorld(true); k.camera.updateMatrixWorld(true);
    const q = ship.position.clone().project(k.camera);
    return { camera: k.camera.matrixWorld.elements.slice(), shipY: (1 - q.y) / 2, shipSize: ship.visible ? ship.scale.x : 0, spin: k.bodies.get('venus').object.rotation.y };
  };
  const first = at(0), middle = at(3.5), last = at(7);
  k.view([0, 0, 8], 0.5); k.camera.updateMatrixWorld(true);
  const join = k.camera.matrixWorld.elements.slice();
  k.view([0, 0, 5], 0.65);
  const low = (1 - new k.THREE.Vector3().project((k.camera.updateMatrixWorld(true), k.camera)).y) / 2;
  const over = k.over('venus', 0, -90, 4).toArray(), swung = k.swing([0, 0, 8], [4, 0, 0], 0.5).toArray();
  console.log(JSON.stringify({ first, middle, last, join, low, over, swung }));
});"""


class Library(unittest.TestCase):
    def test_the_ship_flies_in_and_out_on_a_leg_that_ends_where_the_close_up_begins(self):
        r = subprocess.run([envcfg.load()["node"], "-e", JOIN], cwd=ROOT / "space" / "lib", capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        g = json.loads(r.stdout)
        self.assertGreater(g["first"]["shipY"], 1)                       # below the frame: it comes back into view
        self.assertTrue(0.56 < g["middle"]["shipY"] < 0.70 and g["middle"]["shipSize"] > 0, g["middle"])
        self.assertEqual(g["last"]["shipSize"], 0)                       # gone ahead before the close-up
        self.assertEqual(g["last"]["spin"], 0)
        for a, b in zip(g["last"]["camera"], g["join"]):
            self.assertAlmostEqual(a, b, 5)
        self.assertAlmostEqual(g["low"], 0.65, 3)
        for got, want in ((g["over"], [0, 0, 4]), (g["swung"], [4.243, 0, 4.243])):
            for a, b in zip(got, want):
                self.assertAlmostEqual(a, b, 3)

    def test_the_chase_camera_sees_the_ship_from_behind_low_in_the_frame(self):
        r = subprocess.run([envcfg.load()["node"], "-e", CHASE], cwd=ROOT / "space" / "lib", capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        for n, s in enumerate(json.loads(r.stdout)):
            x, y, front = s["ship"]
            self.assertTrue(front and s["pure"], (n, s))
            self.assertTrue(0.38 < x < 0.62 and 0.56 < y < 0.70, (n, s))
            self.assertLess(s["turned"], 40, (n, s))
            self.assertGreater(s["above"], 0, (n, s))
            if s["ahead"] and n < 3:
                self.assertTrue(0.3 < s["ahead"][1] < 0.45, (n, s))


    def test_api_md_and_the_library_name_the_same_functions(self):
        r = subprocess.run([envcfg.load()["node"], "-e", JS], cwd=ROOT / "space" / "lib", capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        documented = re.findall(r"^### `(\w+)\(", (ROOT / "space" / "lib" / "API.md").read_text(encoding="utf-8"), re.M)
        self.assertEqual(len(documented), len(set(documented)))
        self.assertEqual(sorted(documented), sorted(json.loads(r.stdout)))


if __name__ == "__main__":
    unittest.main()
