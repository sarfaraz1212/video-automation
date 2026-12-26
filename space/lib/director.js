// Draws the film: picks the Scene of a time, updates it, renders one frame. Every frame is a pure function of film time, because frames are rendered out of order.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import data from './data.js';
import { SS, clamp01, makeKit, preload } from './space.js';
import { outline } from './frame.js';
import { gradePass } from './grade.js';

const W = 1080, H = 1920, DIP = 0.25, OPEN = 0.5, CLOSE = 1.2;      // the film opens from black and ends in it
const makers = {};
export const scene = (id, make) => { makers[id] = make; };

// an error from a Scene's code says which Scene
const named = (s, f) => {
  try { return f(); } catch (e) { throw new Error(`scene ${s.id}: ${e.message}`); }
};

export async function start(custom = {}) {
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  const { timeline } = data;
  const store = await preload(data, renderer, custom);
  const built = timeline.scenes.map((s) => {
    const k = makeKit(s, timeline.look, store);
    return { s, k, update: named(s, () => makers[s.id](k).update) };
  });
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  // Drawn SS times too large and scaled down by the last pass: smooth edges. Multisampling is not used, the GPU resolves it differently from run to run.
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(SS);
  composer.setSize(W, H);
  const pass = new RenderPass(built[0].k.scene, built[0].k.camera);
  composer.addPass(pass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), timeline.look.bloom, 0.5, 1.2));      // only real light blooms
  const grade = gradePass();
  composer.addPass(grade);

  // the words fade in and out, from film time alone like everything else
  const texts = [...document.querySelectorAll('.say, .hint')].map((el) => ({ el: el.firstElementChild, a: +el.dataset.start, b: +el.dataset.start + +el.dataset.duration, pulse: el.classList.contains('hint') }));

  // everything but the drawing: the Scene of this time, updated, its camera and its bodies placed
  function place(t) {
    const i = Math.max(0, built.findLastIndex((x) => x.s.start <= t));
    const { s, k, update } = built[i];
    const b = (n) => clamp01((t - s.sentences[n].start) / (s.sentences[n].end - s.sentences[n].start));
    k.camera.clearViewOffset();
    for (const f of k.frames) f(t - s.start);
    named(s, () => update(t - s.start, b));
    k.scene.updateMatrixWorld(true);
    k.camera.updateMatrixWorld(true);
    for (const f of k.after) f();      // what needs the places update() has just set
    return i;
  }

  // where the Sun stands on the frame and whether it is seen: a flare for a star in view and not behind a planet
  function flare(k) {
    if (!k.sun) return 0;
    const at = k.sun.getWorldPosition(new THREE.Vector3()), eye = k.camera.position, to = at.clone().sub(eye), far = to.length();
    to.normalize();
    const q = at.clone().project(k.camera);
    if (q.z >= 1) return 0;
    let seen = clamp01(1.6 - 1.6 * Math.max(Math.abs(q.x), Math.abs(q.y)) / 1.1);
    for (const body of k.bodies.values()) {
      if (body.object === k.sun) continue;
      const centre = body.object.getWorldPosition(new THREE.Vector3()).sub(eye), along = centre.dot(to);
      const radius = body.radius * body.object.getWorldScale(new THREE.Vector3()).x;
      if (along > 0 && along < far) seen *= clamp01((Math.sqrt(Math.max(0, centre.lengthSq() - along * along)) - radius) / (0.08 * radius) + 0.5);
    }
    grade.uniforms.sun.value.set((q.x + 1) / 2, (q.y + 1) / 2);
    return seen;
  }

  function at(t, measuring = false) {      // measuring: without the film's own fade from and to black, which is not motion
    for (const x of texts) x.el.style.opacity = clamp01((t - x.a) / 0.5) * clamp01((x.b - t) / 0.4) * (x.pulse ? 0.8 + 0.2 * Math.sin(5 * t) : 1);
    const i = place(t), { s, k } = built[i], next = built[i + 1];
    const fadeIn = s.transition === 'dip' ? clamp01((t - s.start) / DIP) : 1;
    const fadeOut = next?.s.transition === 'dip' ? clamp01((s.end - t) / DIP) : 1;
    const film = measuring ? 1 : Math.min(clamp01(t / OPEN), clamp01((timeline.duration - 1 / 30 - t) / CLOSE));
    grade.uniforms.fade.value = Math.min(fadeIn, fadeOut, film);
    grade.uniforms.frame.value = Math.round(t * 30);
    grade.uniforms.flare.value = flare(k);
    pass.scene = k.scene;
    pass.camera = k.camera;
    composer.render();
    return built[i];
  }

  window.addEventListener('hf-seek', (e) => at(e.detail.time));
  window.__space = tools(canvas, timeline, at, place, built, grade);
  at(window.__hfThreeTime || 0);
}

// Where the Sun lights this body from, seen from the camera: 0 full face, 180 full night.
function phase(k, centre) {
  const toSun = new THREE.Vector3();
  let found = false;
  k.scene.traverse((o) => {
    if (found || !(o.isDirectionalLight || o.isPointLight) || !o.visible || o.intensity < 1) return;
    found = true;
    o.getWorldPosition(toSun);
    if (o.isPointLight) toSun.sub(centre);
  });
  return found ? (toSun.angleTo(k.camera.position.clone().sub(centre)) * 180) / Math.PI : 0;
}

// The planet's outline on the frame, in pixels, and how far its centre is off the camera's axis (degrees): off the axis a sphere is drawn egg-shaped.
function framed(k, body) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of outline(body, k.camera.position)) {
    const q = p.project(k.camera), x = ((q.x + 1) / 2) * W, y = ((1 - q.y) / 2) * H;
    if (q.z >= 1) return null;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const centre = body.object.getWorldPosition(new THREE.Vector3()), to = centre.clone().sub(k.camera.position);
  return { x0, y0, x1, y1, off: (to.angleTo(k.camera.getWorldDirection(new THREE.Vector3())) * 180) / Math.PI, phase: phase(k, centre) };
}

// What lib/probe.mjs asks for: numbers about the picture, never the picture itself.
function tools(canvas, timeline, at, place, built, grade) {
  const copy = (w, h) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d', { willReadFrequently: true });
    return () => { g.drawImage(canvas, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  };
  const small = copy(54, 96), full = copy(W, H), half = copy(270, 480);
  const light = (t) => {
    const x = at(t, true), d = small(), v = [];
    for (let i = 0; i < d.length; i += 4) v.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    return { x, v };
  };
  const onScreen = (k, body) => {
    const p = body.object.getWorldPosition(new THREE.Vector3()), q = p.clone().project(k.camera), d = p.distanceTo(k.camera.position);
    const r = body.radius * body.object.getWorldScale(new THREE.Vector3()).x;
    return { x: (q.x + 1) / 2, y: (1 - q.y) / 2, front: q.z < 1, r: (r / (d * Math.tan(THREE.MathUtils.degToRad(k.camera.fov / 2)))) * (H / W) / 2, radius: r, at: p.toArray() };
  };
  const clipped = () => {      // the share of pixels burnt to white
    const d = half();
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] >= 250 && d[i + 1] >= 250 && d[i + 2] >= 250) n++;
    return (4 * n) / d.length;
  };
  return {
    // the planet Scenes, ten times a second: the worst outline of the planet (with its rings), and jumps of the camera frame by frame
    framing: () => built.filter(({ s }) => s.close || s.purpose === 'travel').map(({ s, k }) => {
      const worst = { scene: s.id, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, fill: 1e9, off: 0, night: 0, behind: false, at: s.start };
      let n = 0, nights = 0;
      for (let t = s.start; ; t = Math.min(t + 0.1, s.end - 1 / 60)) {
        place(t);
        const body = k.bodies.get(s.subject), f = body && framed(k, body);
        if (!f) worst.behind = true;
        else {
          const over = Math.max(60 - f.x0, 570 - f.y0, f.x1 - 1020, f.y1 - 1790);
          if (over > (worst.over ?? -1e9)) Object.assign(worst, { over, at: t });
          worst.x0 = Math.min(worst.x0, f.x0); worst.y0 = Math.min(worst.y0, f.y0); worst.x1 = Math.max(worst.x1, f.x1); worst.y1 = Math.max(worst.y1, f.y1);
          worst.fill = Math.min(worst.fill, Math.max((f.x1 - f.x0) / 960, (f.y1 - f.y0) / 1220));
          worst.off = Math.max(worst.off, f.off);
          n++;
          if (f.phase > 115) nights++;
        }
        if (t >= s.end - 1 / 60) break;
      }
      worst.night = n ? nights / n : 0;
      return worst;
    }),
    jumps: () => {      // a frame whose camera turns or moves far more than the frames around it, within a Scene and where a flight hands over
      const out = [];
      const see = (t) => {
        const i = place(t), { s, k } = built[i];
        const body = k.bodies.get(s.subject), centre = body ? body.object.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
        const view = k.camera.view?.enabled ? [k.camera.view.offsetX / W, k.camera.view.offsetY / H] : [0, 0];
        return { at: k.camera.position.clone(), look: k.camera.getWorldDirection(new THREE.Vector3()), reach: k.camera.position.distanceTo(centre) || 1, view };
      };
      const step = (a, b) => a.look.angleTo(b.look) + a.at.distanceTo(b.at) / a.reach + Math.hypot(a.view[0] - b.view[0], a.view[1] - b.view[1]);
      built.forEach(({ s }, i) => {
        const frames = [], n = Math.floor((s.end - s.start) * 30) - 1;
        for (let j = 0; j <= n; j++) frames.push(see(s.start + j / 30 + 1e-4));
        const v = frames.slice(1).map((f, j) => step(frames[j], f));
        for (let j = 1; j < v.length - 1; j++) if (v[j] > 2.5 * Math.max(v[j - 1], v[j + 1]) + 0.012) out.push({ scene: s.id, t: s.start + j / 30, size: v[j] });
        if (s.arrive && i) {      // the close-up starts from where its flight ended
          const a = see(s.start - 1 / 30 + 1e-4), b = see(s.start + 1e-4), size = step(a, b);
          if (size > 0.02) out.push({ scene: s.id, t: s.start, size });
        }
      });
      return out;
    },
    sentences: () => timeline.scenes.flatMap((s) => s.sentences.map((n) => {
      grade.uniforms.grain.value = 0;      // grain is not motion and not detail
      const first = light(n.start + 0.05), last = light(n.end - 0.05), mid = light((n.start + n.end) / 2);
      const { k } = mid.x, burnt = clipped();
      grade.uniforms.grain.value = 1;
      const words = [...document.querySelectorAll('.say > div')].filter((el) => Number(el.style.opacity) > 0.5).map((el) => el.getBoundingClientRect().bottom);
      return {
        clipped: burnt, textBottom: Math.max(0, ...words),
        scene: s.id, sentence: n.id, dark: Math.min(...mid.v), bright: Math.max(...mid.v), mean: mid.v.reduce((a, c) => a + c, 0) / mid.v.length,
        motion: first.v.reduce((a, c, i) => a + Math.abs(c - last.v[i]), 0) / first.v.length,
        bodies: Object.fromEntries([...k.bodies].map(([id, body]) => [id, onScreen(k, body)])),
      };
    })),
    hash: async (t) => {
      at(t);
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', full()));
      return [...h.slice(0, 8)].map((v) => v.toString(16).padStart(2, '0')).join('');
    },
  };
}
