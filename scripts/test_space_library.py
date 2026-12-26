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


CHASE = """Promise.all([import('./space.js'), import('three')]).then(([{ makeKit }, THREE]) => {
  const k = makeKit({ start: 0, end: 4, sentences: [] }, { stars: 0.5 }, { catalogue: {}, textures: {}, models: { ship: new THREE.Mesh(new THREE.BoxGeometry(5, 0.7, 3.3), new THREE.MeshStandardMaterial()) } });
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


JOIN = """Promise.all([import('./space.js'), import('three')]).then(([{ makeKit }, THREE]) => {
  const store = { catalogue: { stars: { files: { map: 's' } }, venus: { files: { map: 'v' } } }, textures: { s: null, v: null }, models: { ship: new THREE.Mesh(new THREE.BoxGeometry(5, 0.7, 3.3), new THREE.MeshStandardMaterial()) } };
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
  const lens = k.camera.projectionMatrix.elements.slice();
  const near = makeKit({ start: 7, end: 17, sentences: [], subject: 'venus', arrive: true }, { stars: 0 }, store);
  near.planet('venus');
  near.shot('venus', [{ t: 0, az: 90, el: 30, size: 1 }, { t: 10, az: 20, el: 0, size: 1 }], 0);
  near.camera.updateMatrixWorld(true);
  const join = near.camera.matrixWorld.elements.slice(), joinLens = near.camera.projectionMatrix.elements.slice();
  k.camera.clearViewOffset();
  k.view([0, 0, 5], 0.65);
  const low = (1 - new k.THREE.Vector3().project((k.camera.updateMatrixWorld(true), k.camera)).y) / 2;
  const over = k.over('venus', 0, -90, 4).toArray(), swung = k.swing([0, 0, 8], [4, 0, 0], 0.5).toArray();
  console.log(JSON.stringify({ first, middle, last, join, lens, joinLens, low, over, swung }));
});"""


# The outline of a planet and its rings, measured here by brute force, not by the code under test.
FRAME = """Promise.all([import('./space.js'), import('three')]).then(([{ makeKit }, THREE]) => {
  const store = { catalogue: { venus: { files: { map: 'v' } }, jupiter: { files: { map: 'v' }, tilt_deg: 3.1 }, saturn: { files: { map: 'v', ring: 'v' }, tilt_deg: 26.7 },
    uranus: { files: { map: 'v' }, tilt_deg: 97.8 } }, textures: { v: null } };
  const bounds = (k, id) => {
    const body = k.bodies.get(id), object = body.object, pts = [];
    object.updateWorldMatrix(true, true); k.camera.updateMatrixWorld(true);
    for (let i = 0; i < 4000; i++) {
      const y = 1 - 2 * (i + 0.5) / 4000, a = i * 2.399963, q = Math.sqrt(1 - y * y);
      pts.push(new THREE.Vector3(q * Math.cos(a), y, q * Math.sin(a)).applyMatrix4(object.matrixWorld));
    }
    if (body.ring) {
      const R = body.ring.geometry.parameters.outerRadius;
      for (let i = 0; i < 720; i++) pts.push(new THREE.Vector3(R * Math.cos(i * Math.PI / 360), R * Math.sin(i * Math.PI / 360), 0).applyMatrix4(body.ring.matrixWorld));
    }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, front = true;
    for (const p of pts) {
      const n = p.clone().project(k.camera), x = (n.x + 1) * 540, y = (1 - n.y) * 960;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); front = front && n.z < 1;
    }
    const to = object.getWorldPosition(new THREE.Vector3()).sub(k.camera.position);
    return { x0, y0, x1, y1, front, off: to.angleTo(k.camera.getWorldDirection(new THREE.Vector3())) * 180 / Math.PI };
  };
  const out = [];
  for (const id of ['venus', 'jupiter', 'saturn', 'uranus']) {
    const k = makeKit({ start: 0, end: 10, sentences: [], subject: id }, { stars: 0 }, store);
    k.planet(id);
    if (id === 'saturn' || id === 'uranus') k.rings(id);
    for (const az of [0, 75, 160, 290]) for (const el of [-60, 0, 22, 88]) for (const [size, at, side, roll] of [[1, 0.5, 0.5, 0], [1, 0, 0, 1.0], [0.6, 1, 1, -2.3]]) {
      k.frame(id, { az, el, size, at, side, roll });
      out.push({ id, az, el, size, ...bounds(k, id) });
    }
  }
  // a keyed path: smooth from frame to frame, and whole at every one
  const k = makeKit({ start: 0, end: 8, sentences: [], subject: 'saturn' }, { stars: 0 }, store);
  k.planet('saturn'); k.rings('saturn');
  const keys = [{ t: 0, az: 0, el: 30, size: 0.7 }, { t: 3, az: 90, el: 4, size: 1, roll: 1.1 }, { t: 5, from: [1, 0.1, -0.3], size: 0.8 }, { t: 8, az: 200, el: 25, size: 1 }];
  const path = [];
  for (let i = 0; i <= 240; i++) {
    k.shot('saturn', keys, i / 30);
    const b = bounds(k, 'saturn');
    path.push({ ...b, at: k.camera.position.toArray(), look: k.camera.getWorldDirection(new THREE.Vector3()).toArray() });
  }
  console.log(JSON.stringify({ out, path }));
});"""


class Framing(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run([envcfg.load()["node"], "-e", FRAME], cwd=ROOT / "space" / "lib", capture_output=True, text=True, encoding="utf-8", timeout=60)
        assert r.returncode == 0, r.stderr[-800:]
        cls.g = json.loads(r.stdout)

    def whole(self, b, at):
        self.assertTrue(b["front"] and b["x0"] >= 54 and b["x1"] <= 1026 and b["y0"] >= 560 and b["y1"] <= 1800, (at, b))
        self.assertLess(b["off"], 0.01, at)      # on the camera's axis: a sphere is drawn round, never egg-shaped

    def test_the_whole_planet_and_its_rings_stand_below_the_words_from_every_side(self):
        for b in self.g["out"]:
            self.whole(b, (b["id"], b["az"], b["el"], b["size"]))
            fill = max((b["x1"] - b["x0"]) / 960, (b["y1"] - b["y0"]) / 1220)
            self.assertAlmostEqual(fill, b["size"], delta=0.03, msg=str(b))

    def test_a_keyed_path_is_whole_at_every_frame_and_never_jumps(self):
        path = self.g["path"]
        for i, b in enumerate(path):
            self.whole(b, i)
        turn = [sum((a - b) ** 2 for a, b in zip(p["look"], q["look"])) ** 0.5 for p, q in zip(path, path[1:])]
        for i in range(1, len(turn) - 1):      # no pop: a frame's turn is never far from its neighbours'
            self.assertLess(turn[i], 1.5 * max(turn[i - 1], turn[i + 1]) + 0.004, i)


class Library(unittest.TestCase):
    def test_the_ship_flies_in_and_out_on_a_leg_that_ends_where_the_close_up_begins(self):
        r = subprocess.run([envcfg.load()["node"], "-e", JOIN], cwd=ROOT / "space" / "lib", capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        g = json.loads(r.stdout)
        self.assertGreater(g["first"]["shipY"], 1)                       # below the frame: it comes back into view
        self.assertTrue(0.62 < g["middle"]["shipY"] < 0.76 and g["middle"]["shipSize"] > 0, g["middle"])
        self.assertEqual(g["last"]["shipSize"], 0)                       # gone ahead before the close-up
        self.assertEqual(g["last"]["spin"], 0)
        for a, b in zip(g["last"]["camera"] + g["lens"], g["join"] + g["joinLens"]):
            self.assertAlmostEqual(a, b, 4)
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
