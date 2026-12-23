// The 3D library a Scene is written with (described for the writer in API.md). Nothing here keeps state between frames: motion comes from t.
import * as THREE from 'three';

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, x) => a + (b - a) * x;
export const ease = (x) => x * x * (3 - 2 * x);
export const rng = (seed) => () => {            // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Loads every file the film's bodies need, before the first frame. */
export async function preload({ catalogue }, renderer) {
  const loader = new THREE.TextureLoader(), textures = {};
  await Promise.all(Object.values(catalogue).flatMap((c) => Object.values(c.files || {})).filter((f) => /\.(jpg|png)$/.test(f)).map(async (f) => {
    const t = await loader.loadAsync(`assets/files/${f}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures[f] = t;
  }));
  return { catalogue, textures };
}

/** The `k` of one Scene. */
export function makeKit(s, look, store) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1080 / 1920, 0.01, 5000);
  camera.position.set(0, 0, 6);
  const k = { THREE, scene, camera, look, duration: s.end - s.start, sentences: s.sentences, bodies: new Map(), frames: [], clamp01, lerp, ease, rng };
  k.onFrame = (f) => { k.frames.push(f); };
  k.body = (id, object, radius) => { k.bodies.set(id, { object, radius }); if (!object.parent) scene.add(object); return object; };
  k.sunlight = ({ from = [5, 2, 4], intensity = 3, color = 0xffffff } = {}) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(...from);
    scene.add(l, new THREE.AmbientLight(0x8899bb, 0.03));
    return l;
  };
  k.stars = ({ density = look.stars } = {}) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2000, 64, 32), new THREE.MeshBasicMaterial({ map: store.textures[store.catalogue.stars.files.map], side: THREE.BackSide, color: new THREE.Color().setScalar(density), depthWrite: false }));
    scene.add(m);
    return m;
  };
  k.planet = (id, { radius = 1 } = {}) => {
    const c = store.catalogue[id];
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), new THREE.MeshStandardMaterial({ map: store.textures[c.files.map], roughness: 1 }));
    m.scale.setScalar(radius);
    m.rotation.z = THREE.MathUtils.degToRad(c.tilt_deg || 0);
    return k.body(id, m, 1);
  };
  return k;
}
