// Draws the film: picks the Scene of a time, updates it, renders one frame. Every frame is a pure function of film time, because frames are rendered out of order.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import data from './data.js';
import { SS, clamp01, makeKit, preload } from './space.js';

const W = 1080, H = 1920, DIP = 0.25;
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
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
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), timeline.look.bloom, 0.6, 0.9));
  composer.addPass(new OutputPass());

  // the words fade in and out, from film time alone like everything else
  const texts = [...document.querySelectorAll('.say, .hint')].map((el) => ({ el: el.firstElementChild, a: +el.dataset.start, b: +el.dataset.start + +el.dataset.duration, pulse: el.classList.contains('hint') }));

  function at(t) {
    for (const x of texts) x.el.style.opacity = clamp01((t - x.a) / 0.5) * clamp01((x.b - t) / 0.4) * (x.pulse ? 0.8 + 0.2 * Math.sin(5 * t) : 1);
    const i = Math.max(0, built.findLastIndex((x) => x.s.start <= t));
    const { s, k, update } = built[i], next = built[i + 1];
    const b = (n) => clamp01((t - s.sentences[n].start) / (s.sentences[n].end - s.sentences[n].start));
    for (const f of k.frames) f(t - s.start);
    named(s, () => update(t - s.start, b));
    k.scene.updateMatrixWorld(true);
    k.camera.updateMatrixWorld(true);
    for (const f of k.after) f();      // what needs the places update() has just set
    const fadeIn = s.transition === 'dip' ? clamp01((t - s.start) / DIP) : 1;
    const fadeOut = next?.s.transition === 'dip' ? clamp01((s.end - t) / DIP) : 1;
    renderer.toneMappingExposure = Math.min(fadeIn, fadeOut);
    pass.scene = k.scene;
    pass.camera = k.camera;
    composer.render();
    return built[i];
  }

  window.addEventListener('hf-seek', (e) => at(e.detail.time));
  window.__space = tools(canvas, timeline, at);
  at(window.__hfThreeTime || 0);
}

// What lib/probe.mjs asks for: numbers about the picture, never the picture itself.
function tools(canvas, timeline, at) {
  const copy = (w, h) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d', { willReadFrequently: true });
    return () => { g.drawImage(canvas, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  };
  const small = copy(54, 96), full = copy(W, H);
  const light = (t) => {
    const x = at(t), d = small(), v = [];
    for (let i = 0; i < d.length; i += 4) v.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    return { x, v };
  };
  const onScreen = (k, body) => {
    const p = body.object.getWorldPosition(new THREE.Vector3()), q = p.clone().project(k.camera), d = p.distanceTo(k.camera.position);
    const r = body.radius * body.object.getWorldScale(new THREE.Vector3()).x;
    return { x: (q.x + 1) / 2, y: (1 - q.y) / 2, front: q.z < 1, r: (r / (d * Math.tan(THREE.MathUtils.degToRad(k.camera.fov / 2)))) * (H / W) / 2, radius: r, at: p.toArray() };
  };
  return {
    sentences: () => timeline.scenes.flatMap((s) => s.sentences.map((n) => {
      const first = light(n.start + 0.05), last = light(n.end - 0.05), mid = light((n.start + n.end) / 2);
      const { k } = mid.x;
      return {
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
