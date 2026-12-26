// The 3D library a Scene is written with (described for the writer in API.md). Nothing here keeps state between frames: motion comes from t.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { JOIN, along, apply, pose } from './frame.js';
import { makeShip, shipEnv } from './ship.js';
import { makeSky, points } from './sky.js';

export const SS = 2;      // the picture is drawn this many times too large (director.js): sizes in pixels are multiplied by it
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, x) => a + (b - a) * x;
export const ease = (x) => x * x * (3 - 2 * x);
export const rng = (seed) => () => {            // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Loads every file the film's bodies need, before the first frame. A missing or damaged file is an error. */
export async function preload({ catalogue }, renderer, custom = {}) {
  const loader = new THREE.TextureLoader(), textures = {}, models = {};
  const draco = new DRACOLoader().setDecoderPath('lib/addons/libs/draco/gltf/'), gltf = new GLTFLoader().setDRACOLoader(draco);
  const jobs = [];
  for (const [id, c] of Object.entries(catalogue)) {
    for (const [key, f] of Object.entries(c.files || {})) {
      if (/\.glb$/.test(f)) jobs.push(gltf.loadAsync(`assets/files/${f}`).then((g) => { models[id] = g.scene; }));
      else jobs.push(loader.loadAsync(`assets/files/${f}`).then((t) => {
        t.colorSpace = key === 'clouds' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        if (c.kind === 'sky') t.wrapS = THREE.RepeatWrapping;      // the panorama goes all the way round
        textures[f] = t;
      }));
    }
  }
  await Promise.all(jobs);
  draco.dispose();
  return { catalogue, textures, models, custom, shipEnv: models.ship ? shipEnv(renderer) : null };
}

const NOISE = `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, v = 0.0; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; } return v; }
`;

const WORLD_VERTEX = `varying vec3 vWorld; varying vec3 vLocal; varying vec2 vUv;
void main() { vUv = uv; vLocal = position; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const glow = (fragment, uniforms, extra = {}) => new THREE.ShaderMaterial({
  uniforms, vertexShader: WORLD_VERTEX, fragmentShader: `varying vec3 vWorld; varying vec3 vLocal; varying vec2 vUv;\n${fragment}`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...extra,
});

/** A soft rim around a sphere: the air of a planet, or the corona of a star. `shell` is its outer radius in sphere radii.
 *  Worked out in the body's own space, where it is a unit sphere: a flattened planet gets a flattened rim. */
function halo(object, { color, strength, height, shell, lit, sunFrom, after }) {
  const u = { eye: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3() }, color: { value: new THREE.Color(color) },
    strength: { value: strength }, height: { value: height }, shell: { value: shell }, lit: { value: lit ? 1 : 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(shell, 96, 48), glow(`
    uniform vec3 eye, sun, color; uniform float strength, height, shell, lit;
    void main() {
      vec3 rd = normalize(vLocal - eye);
      float tc = -dot(eye, rd); vec3 near = eye + rd * tc;
      float b = length(near);
      vec3 n = b >= 1.0 ? near / b : normalize(eye + rd * (tc - sqrt(max(0.0, 1.0 - b * b))));
      float a = b >= 1.0 ? exp(-(b - 1.0) / height) * (1.0 - smoothstep(mix(1.0, shell, 0.5), shell, b)) : exp(-(1.0 - b) / (height * 2.5));
      float day = mix(1.0, smoothstep(-0.25, 0.45, dot(n, sun)), lit);
      gl_FragColor = vec4(color * strength * a * day, 1.0);
    }`, u));
  after.push(() => {
    object.updateWorldMatrix(true, true);
    const inverse = object.matrixWorld.clone().invert(), centre = object.getWorldPosition(new THREE.Vector3()), camera = after.camera;
    u.eye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    sunFrom(centre, u.sun.value).transformDirection(inverse);
  });
  object.add(m);
  return m;
}

// One patch for every planet: city lights only on the night side, a glint on open sea, and the shadow of its rings.
function patch(material, u) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = `uniform float airless, nightOnly, seaGlint, ringOn, ringIn, ringOut, planetR; uniform vec3 planetC, ringN; uniform sampler2D ringMap;\n${shader.fragmentShader}`
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (seaGlint > 0.5 && diffuseColor.b > diffuseColor.r * 1.6 && diffuseColor.b > diffuseColor.g * 1.15) roughnessFactor = 0.45;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 sunV = vec3(0.0, 0.0, 1.0);
        #if NUM_DIR_LIGHTS > 0
          sunV = directionalLights[0].direction;
        #elif NUM_POINT_LIGHTS > 0
          sunV = normalize(pointLights[0].position + vViewPosition);
        #endif
        if (airless > 0.5) {      // Lommel-Seeliger mixed with Lambert: a full disc stays bright to its edge
          float mu0 = max(dot(normal, sunV), 0.0), mu = max(dot(normal, normalize(vViewPosition)), 0.0);
          reflectedLight.directDiffuse *= 0.88 * mix(1.0, 2.0 / max(mu0 + mu, 0.55), 0.6);
        }
        if (nightOnly > 0.5) totalEmissiveRadiance *= 1.0 - smoothstep(-0.12, 0.12, dot(normalize(vNormal), sunV));
        if (ringOn > 0.5) {
          vec3 p = -vViewPosition - planetC;
          float tHit = -dot(p, ringN) / dot(sunV, ringN);
          float rr = length(p + sunV * tHit) / planetR;
          if (tHit > 0.0 && rr > ringIn && rr < ringOut) {
            float shade = 1.0 - 0.75 * texture2D(ringMap, vec2((rr - ringIn) / (ringOut - ringIn), 0.5)).a;
            reflectedLight.directDiffuse *= shade; reflectedLight.directSpecular *= shade;
          }
        }`);
  };
}

// The view of a driving game: screen heights (0 top, 1 bottom) of the way ahead and of the ship, and the most the ship turns out of the view.
const AHEAD = 0.29, LOW = 0.7, TURN = THREE.MathUtils.degToRad(22), HALF_FOV = Math.tan(THREE.MathUtils.degToRad(17.5));

const AIRLESS = new Set(['mercury', 'moon']);
const ATMOSPHERE = { earth: [0x5aa6ff, 0.9], venus: [0xf3d9a4, 0.45], 'venus-surface': [0xd98b4a, 0.5], mars: [0xd99a78, 0.3], jupiter: [0xd9c3a3, 0.18], saturn: [0xe3cf9f, 0.16], uranus: [0x9fe6ee, 0.4], neptune: [0x5f8dff, 0.55] };
const FLAT = { jupiter: 0.935, saturn: 0.902 };      // polar radius over equatorial radius
// [radius, width, opacity] in planet radii. Uranus's rings are a few km wide: drawn wider so that they can be seen.
const RINGS = {
  saturn: { inner: 1.24, outer: 2.33 },
  uranus: { inner: 1.6, outer: 2.06, color: 0x6d7782, bands: [[1.64, 0.01, 0.5], [1.665, 0.01, 0.5], [1.69, 0.01, 0.5], [1.75, 0.014, 0.7], [1.79, 0.014, 0.7], [1.845, 0.01, 0.6], [1.875, 0.012, 0.65], [1.91, 0.012, 0.65], [2.0, 0.035, 1]] },
  other: { inner: 1.5, outer: 2.1, color: 0xb9a184 },
};

function ringTexture({ inner, outer, color, bands }) {
  const n = 2048, data = new Uint8Array(n * 4), c = new THREE.Color(color).convertLinearToSRGB();
  for (let i = 0; i < n; i++) {
    const r = inner + ((i + 0.5) / n) * (outer - inner), x = (i + 0.5) / n;
    const a = bands ? Math.max(0, ...bands.map(([at, w, o]) => o * clamp01(1.5 - Math.abs(r - at) / (w / 2))))
      : 0.35 * Math.min(1, x * 8, (1 - x) * 8) * (0.7 + 0.3 * Math.sin(x * 90) * Math.sin(x * 37));
    data.set([c.r * 255, c.g * 255, c.b * 255, a * 255], i * 4);
  }
  const t = new THREE.DataTexture(data, n, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Smooth 3D noise, 0 to 1, the same for the same seed. */
function valueNoise(seed) {
  const r = rng(seed + 101), table = Array.from({ length: 512 }, r);
  const at = (i, j, l) => table[(i * 73 + j * 179 + l * 283) & 511];
  return (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), a = ease(x - i), b = ease(y - j), c = ease(z - l);
    const face = (w) => lerp(lerp(at(i, j, w), at(i + 1, j, w), a), lerp(at(i, j + 1, w), at(i + 1, j + 1, w), a), b);
    return lerp(face(l), face(l + 1), c);
  };
}

function rockGeometry(detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const f = 1 + 0.28 * Math.sin(5 * v.x + 2 * v.y) * Math.sin(4 * v.y + 3 * v.z) + 0.18 * Math.sin(9 * v.z + 4 * v.x);
    p.setXYZ(i, v.x * f, v.y * f * 0.75, v.z * f);
  }
  g.computeVertexNormals();
  return g;
}

/** The `k` of one Scene. */
export function makeKit(s, look, store) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1080 / 1920, 0.01, 5000);
  camera.position.set(0, 0, 6);
  const k = { THREE, scene, camera, look, duration: s.end - s.start, sentences: s.sentences, bodies: new Map(), frames: [], after: [], clamp01, lerp, ease, rng };
  let sun = null;       // the light of the Scene: a star body or the directional light
  k.after.camera = camera;
  const sunFrom = (at, out) => {
    if (sun?.isDirectionalLight) return out.copy(sun.position).normalize();
    if (sun) return sun.getWorldPosition(out).sub(at).normalize();
    return out.set(5, 2, 4).normalize();
  };
  const entry = (id) => {
    const c = store.catalogue[id];
    if (!c) throw new Error(`no asset "${id}" in this film`);
    return c;
  };
  const texture = (id, key = 'map') => store.textures[entry(id).files[key]];
  const add = (o) => { scene.add(o); return o; };

  k.onFrame = (f) => { k.frames.push(f); };
  k.body = (id, object, radius) => { k.bodies.set(id, { object, radius }); if (!object.parent) scene.add(object); return object; };
  k.fly = (pts, x) => {
    const v = pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)));
    return v.length < 2 ? v[0].clone() : new THREE.CatmullRomCurve3(v, false, 'centripetal').getPointAt(clamp01(x));
  };
  const vec = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
  // the camera at `from`, turned to `target`, which then stands at screen height `at`
  k.view = (from, at = 0.5, target = [0, 0, 0]) => {
    camera.clearViewOffset();
    camera.position.copy(vec(from));
    camera.up.set(0, 1, 0);
    camera.lookAt(vec(target));
    camera.rotateX(Math.atan((at - 0.5) * 2 * HALF_FOV));
  };
  const framed = (id) => {
    const body = k.bodies.get(id);
    if (!body) throw new Error(`no body "${id}" to frame: make it first`);
    return body;
  };
  // the planet whole, below the words, from the direction `from` or (az, el) degrees round it and above its equator
  k.frame = (id, options = {}) => { apply(camera, pose(framed(id), along([{ t: 0, ...options }], 0))); };
  // a smooth path of such pictures; a close-up that a flight led to starts exactly where the flight ended
  k.shot = (id, keys, t) => {
    const first = s.arrive ? [{ t: 0, ...(JOIN[id] || JOIN.other) }, ...keys.filter((key) => key.t > 0.05)] : keys;
    apply(camera, pose(framed(id), along(first, t, s.arrive)));
  };
  k.over = (id, lat, lon, distance) => {
    const body = k.bodies.get(id).object, a = THREE.MathUtils.degToRad(lat), b = THREE.MathUtils.degToRad(lon);
    body.updateMatrixWorld(true);
    const centre = body.getWorldPosition(new THREE.Vector3());
    // the same place on the sphere as on its picture: longitude 0 faces +x, east goes towards -z
    const spot = body.localToWorld(new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)));
    return spot.sub(centre).setLength(distance).add(centre);
  };
  k.swing = (a, b, x) => {
    const from = vec(a), to = vec(b), turn = new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
    const length = lerp(from.length(), to.length(), x);
    return from.applyQuaternion(new THREE.Quaternion().slerp(turn, x)).setLength(length);
  };
  k.sunlight = ({ from = [5, 2, 4], intensity = 3, color = 0xffffff } = {}) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(...from);
    sun = l;
    scene.add(l, new THREE.AmbientLight(0x8899bb, 0.03));
    return l;
  };
  k.stars = ({ density = look.stars ?? 0.5 } = {}) => add(makeSky({ name: s.purpose === 'conclusion' ? 'ending' : s.subject, store, rng, density, ss: SS }));
  k.planet = (id, { radius = 1, spin = 0, clouds = true, night = true, atmosphere } = {}) => {
    const c = entry(id);
    const u = { airless: { value: 0 }, nightOnly: { value: 0 }, seaGlint: { value: id === 'earth' ? 1 : 0 }, ringOn: { value: 0 }, ringIn: { value: 0 }, ringOut: { value: 1 }, planetR: { value: 1 },
      planetC: { value: new THREE.Vector3() }, ringN: { value: new THREE.Vector3(0, 1, 0) }, ringMap: { value: null } };
    const material = new THREE.MeshStandardMaterial({ map: texture(id), roughness: 0.95 });
    if (night && c.files.night) {
      Object.assign(material, { emissive: new THREE.Color(0xffffff), emissiveMap: texture(id, 'night'), emissiveIntensity: 1.3 });
      u.nightOnly.value = 1;
    }
    if (AIRLESS.has(id)) Object.assign(material, { bumpMap: texture(id), bumpScale: 1.6 });
    u.airless.value = AIRLESS.has(id) ? 1 : 0;
    patch(material, u);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), material);
    m.scale.set(radius, radius * (FLAT[id] || 1), radius);
    m.rotation.order = 'ZYX';                       // so that rotation.y turns the body about its own tilted axis
    m.rotation.z = THREE.MathUtils.degToRad(c.tilt_deg || 0);
    m.userData.u = u;
    if (clouds && c.files.clouds) {
      const sheet = new THREE.Mesh(new THREE.SphereGeometry(1.006, 192, 96), new THREE.MeshStandardMaterial({ alphaMap: texture(id, 'clouds'), transparent: true, depthWrite: false, roughness: 1 }));
      m.add(sheet);
      k.onFrame((t) => { sheet.rotation.y = 0.012 * t; });
    }
    const air = atmosphere === undefined ? ATMOSPHERE[id] : atmosphere === false ? null : [atmosphere, ATMOSPHERE[id]?.[1] ?? 0.6];
    if (air) halo(m, { color: air[0], strength: air[1], height: 0.012, shell: 1.07, lit: true, sunFrom, after: k.after });
    if (spin) k.onFrame((t) => { m.rotation.y = spin * t; });
    return k.body(id, m, 1);
  };
  k.rings = (id, options = {}) => {
    const planet = k.bodies.get(id)?.object || k.planet(id);
    const c = entry(id), spec = { color: 0xffffff, ...(RINGS[id] || RINGS.other), ...options };
    const { inner, outer } = spec;
    const map = c.files.ring && !options.bands && !options.color ? texture(id, 'ring') : ringTexture(spec);
    const u = { map: { value: map }, inner: { value: inner }, outer: { value: outer }, sun: { value: new THREE.Vector3() }, center: { value: new THREE.Vector3() }, radius: { value: 1 }, normalW: { value: new THREE.Vector3() } };
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 256, 1), glow(`
      uniform sampler2D map; uniform float inner, outer, radius; uniform vec3 sun, center, normalW;
      void main() {
        vec4 c = texture2D(map, vec2((length(vLocal.xy) - inner) / (outer - inner), 0.5));
        vec3 p = vWorld - center; float along = dot(p, sun);
        float shadow = along < 0.0 ? 1.0 - smoothstep(0.985, 1.015, length(p - sun * along) / radius) : 0.0;
        float face = dot(normalW, sun) * dot(normalW, cameraPosition - vWorld);
        float light = (0.85 + 0.7 * abs(dot(normalW, sun))) * (face > 0.0 ? 1.0 : 0.4);
        gl_FragColor = vec4(c.rgb * light * (1.0 - 0.94 * shadow), c.a);
      }`, u, { blending: THREE.NormalBlending, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    const flat = new THREE.Group();                 // undoes the planet's flattening for the ring plane
    flat.scale.y = 1 / (FLAT[id] || 1);
    flat.add(ring);
    planet.add(flat);
    k.bodies.get(id).ring = ring;
    const pu = planet.userData.u;
    pu.ringOn.value = 1;
    pu.ringIn.value = inner;
    pu.ringOut.value = outer;
    pu.ringMap.value = map;
    k.after.push(() => {
      planet.getWorldPosition(u.center.value);
      u.radius.value = planet.getWorldScale(new THREE.Vector3()).x;
      sunFrom(u.center.value, u.sun.value);
      u.normalW.value.set(0, 0, 1).transformDirection(ring.matrixWorld);
      camera.updateMatrixWorld();

      pu.planetC.value.setFromMatrixPosition(planet.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      pu.ringN.value.set(0, 1, 0).transformDirection(planet.matrixWorld).transformDirection(camera.matrixWorldInverse);
      pu.planetR.value = planet.getWorldScale(new THREE.Vector3()).x;
    });
    return ring;
  };
  k.star = (id, { radius = 1, color = 0xffb45e, activity = 0.5 } = {}) => {
    const has = store.catalogue[id]?.files?.map;
    const u = { map: { value: has ? texture(id) : null }, mapped: { value: has ? 1 : 0 }, tint: { value: new THREE.Color(color) }, activity: { value: activity }, time: { value: 0 } };
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), new THREE.ShaderMaterial({
      uniforms: u, vertexShader: WORLD_VERTEX,
      fragmentShader: `varying vec3 vWorld; varying vec3 vLocal; varying vec2 vUv; uniform sampler2D map; uniform float mapped, activity, time; uniform vec3 tint;
        ${NOISE}
        void main() {
          vec3 p = vLocal;
          vec3 warp = vec3(fbm(p * 4.0 + time * 0.07), fbm(p * 4.0 - time * 0.06 + 3.1), 0.0);
          float cells = fbm(p * 22.0 + warp * 2.0 + vec3(0.0, time * 0.18, 0.0));
          float spots = smoothstep(0.62, 0.75, fbm(p * 3.0 + time * 0.02)) * activity;
          vec3 base = mapped > 0.5 ? texture2D(map, vUv + (warp.xy - 0.47) * 0.012).rgb * 1.5 : tint;
          vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
          float mu = abs(dot(n, normalize(cameraPosition - vWorld)));
          vec3 c = base * (0.45 + 1.15 * cells) * (1.0 - 0.6 * spots) * (0.35 + 0.65 * pow(clamp(mu, 0.0, 1.0), 0.55));
          gl_FragColor = vec4(c * 1.25, 1.0);
        }`,
    }));
    m.scale.setScalar(radius);
    k.onFrame((t) => { u.time.value = t; });
    halo(m, { color, strength: 0.55, height: 0.16, shell: 2.2, lit: false, sunFrom, after: k.after });
    const light = new THREE.PointLight(0xfff1e0, 3, 0, 0);       // decay 0: the planets of a film must stay visible
    m.add(light);
    sun = m;
    k.sun = m;
    scene.add(new THREE.AmbientLight(0x8899bb, 0.03));
    return k.body(id, m, 1);
  };
  k.blackhole = (id, { radius = 1, tilt = 0.16 } = {}) => {
    const g = new THREE.Group(), u = { time: { value: 0 } };
    g.scale.setScalar(radius);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const hot = `uniform float time; ${NOISE}
      vec3 disc(float x, float a) {      // x 0 inner .. 1 outer
        float swirl = fbm(vec3(cos(a + time * (0.9 - 0.5 * x)) * 3.0, sin(a + time * (0.9 - 0.5 * x)) * 3.0, x * 14.0));
        vec3 c = mix(vec3(1.0, 0.9, 0.72), vec3(1.0, 0.42, 0.08), smoothstep(0.0, 0.45, x));
        c = mix(c, vec3(0.45, 0.07, 0.01), smoothstep(0.45, 1.0, x));
        return c * (0.25 + 1.6 * swirl * swirl) * pow(clamp(1.0 - x, 0.0, 1.0), 1.4) * smoothstep(0.0, 0.07, x);
      }`;
    const flat = new THREE.Mesh(new THREE.RingGeometry(1.45, 4.2, 256, 32), glow(`${hot}
      void main() {
        float r = length(vLocal.xy), a = atan(vLocal.y, vLocal.x);
        gl_FragColor = vec4(disc((r - 1.45) / 2.75, a) * 2.0 * (1.0 + 0.55 * cos(a)), 1.0);      // one side comes toward us: brighter
      }`, u, { side: THREE.DoubleSide }));
    flat.rotation.x = -Math.PI / 2;
    const disc = new THREE.Group();
    disc.rotation.z = tilt;
    disc.add(flat);
    const lens = new THREE.Mesh(new THREE.RingGeometry(1.0, 2.3, 256, 32), glow(`${hot}
      void main() {
        float r = length(vLocal.xy), a = atan(vLocal.y, vLocal.x), up = sin(a);
        float ring = exp(-pow((r - 1.07) / 0.022, 2.0)) * 2.2;                                     // the thin photon ring
        float wide = up > 0.0 ? mix(0.35, 1.0, up) : mix(0.35, 0.18, -up);                        // the far side of the disc, bent over the top
        vec3 c = disc(clamp((r - 1.14) / wide, 0.0, 1.0), a) * (up > 0.0 ? 1.5 : 0.6) * step(1.14, r);
        gl_FragColor = vec4(c + vec3(1.0, 0.8, 0.55) * ring, 1.0);
      }`, u, { side: THREE.DoubleSide }));
    lens.onBeforeRender = (_r, _s, cam) => { lens.quaternion.copy(cam.quaternion); lens.updateMatrixWorld(); };
    g.add(disc, lens);
    k.onFrame((t) => { u.time.value = t; });
    return k.body(id, g, 1);
  };
  k.nebula = (id, { colors = look.palette?.length > 1 ? look.palette.slice(1) : ['#d0527a', '#4a7fd6', '#e8b070'], seed = 1, size = 3 } = {}) => {
    const r = rng(seed), g = new THREE.Group(), pos = [], col = [], sizes = [], spos = [], scol = [], ssize = [];
    const gauss = () => (r() + r() + r() - 1.5) / 1.5;
    const noise = valueNoise(seed), fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15;
    const tints = colors.map((c) => new THREE.Color(c));
    for (let tries = 0; pos.length < 3 * 26000 && tries < 400000; tries++) {
      const x = 2 * r() - 1, y = 2 * r() - 1, z = (2 * r() - 1) * 0.6, d = Math.hypot(x, y, z);
      const warp = 1.4 * noise(x * 2, y * 2, z * 2);
      const ridge = 1 - Math.abs(2 * fbm(x * 2.2 + warp, y * 2.2 - warp, z * 2.2) - 1);      // thin bright folds
      if (d > 1 || r() > ridge ** 7 * (1 - d * d)) continue;
      pos.push(x, y, z);
      const hue = fbm(x * 1.3 + 7, y * 1.3, z * 1.3) * tints.length * 1.6 % tints.length;
      const c = tints[Math.floor(hue)], dim = 0.35 + 0.65 * ridge ** 4;
      col.push(c.r * dim, c.g * dim, c.b * dim);
      sizes.push(0.02 + 0.11 * r() ** 2);
    }
    for (let i = 0; i < 220; i++) {
      spos.push(gauss(), gauss(), gauss() * 0.6);
      const b = 0.3 + 1.6 * r() ** 5;
      scol.push(b, b, b * 1.1);
      ssize.push(2 + 4 * r() ** 6);
    }
    g.add(points(pos, col, sizes, { attenuate: true, soft: 0.0, opacity: 0.032 }), points(spos, scol, ssize, { soft: 0.3 }));
    g.scale.setScalar(size);
    k.onFrame((t) => { g.rotation.y = 0.015 * t; });
    return k.body(id, g, 1);
  };
  k.galaxy = (id, { arms = 2, seed = 1, size = 3 } = {}) => {
    const r = rng(seed), g = new THREE.Group(), pos = [], col = [], sizes = [], hpos = [], hcol = [], hsize = [];
    const gauss = () => (r() + r() + r() - 1.5) / 1.5;
    for (let i = 0; i < 42000; i++) {
      const bulge = i < 8000;
      const x = bulge ? Math.abs(gauss()) * 0.3 : Math.min(1, -Math.log(1 - r() * 0.95) * 0.34 + 0.05);
      const a = bulge ? r() * 2 * Math.PI : (Math.floor(r() * arms) / arms) * 2 * Math.PI + Math.log(x + 0.05) * 3.6 + gauss() * (i % 3 ? 0.35 : 1.6);
      pos.push(x * Math.cos(a), gauss() * (bulge ? 0.12 : 0.025), x * Math.sin(a));
      const young = !bulge && r() < 0.6, b = (0.15 + 0.85 * r() ** 3) * (bulge ? 0.2 : 0.9);
      const tint = young ? [0.6, 0.75, 1] : [1, 0.85, 0.62];
      col.push(...tint.map((c) => c * b));
      sizes.push(1.4 + 2.4 * r() ** 6);
      if (i % 14 === 0) {
        hpos.push(pos[pos.length - 3], pos[pos.length - 2], pos[pos.length - 1]);
        hcol.push(...(r() < 0.06 ? [1, 0.35, 0.5] : tint));
        hsize.push(0.025 + 0.04 * r());
      }
    }
    g.add(points(hpos, hcol, hsize, { attenuate: true, soft: 0, opacity: 0.07 }), points(pos, col, sizes, { soft: 0.3, opacity: 0.7 }));
    g.scale.setScalar(size);
    k.onFrame((t) => { g.rotation.y = -0.02 * t; });
    return k.body(id, g, 1);
  };
  k.belt = ({ inner = 3, outer = 4.2, count = 1800, seed = 1 } = {}) => {
    const r = rng(seed), mesh = new THREE.InstancedMesh(rockGeometry(1), new THREE.MeshStandardMaterial({ color: 0x8d8072, roughness: 1, flatShading: true }), count);
    const rocks = Array.from({ length: count }, () => {
      const at = inner + (outer - inner) * (r() + r()) / 2;
      return { at, a: r() * 2 * Math.PI, y: (r() + r() - 1) * (outer - inner) * 0.12, s: (outer - inner) * (0.006 + 0.04 * r() ** 4),
        turn: new THREE.Euler(r() * 6, r() * 6, r() * 6), w: 0.12 * (inner / at) ** 1.5, spin: (r() - 0.5) * 1.5 };
    });
    const o = new THREE.Object3D();
    const place = (t) => {
      rocks.forEach((q, i) => {
        o.position.set(q.at * Math.cos(q.a + q.w * t), q.y, -q.at * Math.sin(q.a + q.w * t));
        o.rotation.set(q.turn.x, q.turn.y + q.spin * t, q.turn.z);
        o.scale.setScalar(q.s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(0);
    mesh.frustumCulled = false;
    k.onFrame(place);
    return add(mesh);
  };
  k.orbit = ({ radius = 2, tilt = 0, color = 0x8fa8d8 } = {}) => {
    const pts = Array.from({ length: 360 }, (_, i) => new THREE.Vector3(radius * Math.cos((i * Math.PI) / 180), 0, radius * Math.sin((i * Math.PI) / 180)));
    const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
    line.rotation.z = THREE.MathUtils.degToRad(tilt);
    return add(line);
  };
  k.comet = (id, { size = 0.2, tail = 4 } = {}) => {
    const g = new THREE.Group(), core = new THREE.Mesh(rockGeometry(3), new THREE.MeshStandardMaterial({ color: 0x6b625a, roughness: 1 }));
    core.scale.setScalar(size);
    g.add(core);
    halo(core, { color: 0x9fc4e8, strength: 0.35, height: 0.45, shell: 3.5, lit: false, sunFrom, after: k.after });
    const r = rng(3), streams = [[0x6fa8ff, 0.05, 0, 1], [0xe8d2a8, 0.16, 0.22, 0.75]].map(([color, spread, bend, length]) => {
      const n = 1600, dust = Array.from({ length: n }, () => ({ at: r(), y: (r() + r() - 1) * spread, z: (r() + r() - 1) * spread }));
      const c = new THREE.Color(color), p = points(new Float32Array(n * 3), dust.flatMap(() => [c.r, c.g, c.b]), dust.map(() => size * (0.3 + r())), { attenuate: true, soft: 0, opacity: 0.08 });
      g.add(p);
      return (t) => {
        dust.forEach((q, i) => {
          const x = (q.at + t * 0.12) % 1;
          const width = size * 0.6 + x * tail * length;
          p.geometry.attributes.position.setXYZ(i, x * tail * length, q.y * width + bend * x * x * tail, q.z * width);
          const fade = (1 - x) ** 1.5;
          p.geometry.attributes.color.setXYZ(i, c.r * fade, c.g * fade, c.b * fade);
        });
        p.geometry.attributes.position.needsUpdate = p.geometry.attributes.color.needsUpdate = true;
      };
    });
    const place = (t) => streams.forEach((f) => f(t));
    place(0);
    k.onFrame(place);
    k.after.push(() => {
      g.updateWorldMatrix(true, false);
      const away = sunFrom(g.getWorldPosition(new THREE.Vector3()), new THREE.Vector3()).negate();
      for (const p of g.children) if (p.isPoints) p.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), away);
    });
    return k.body(id, g, size);
  };
  const holder = (id, object, scale, size) => {
    const g = new THREE.Group();
    object.scale.multiplyScalar(scale);
    object.position.multiplyScalar(scale);
    g.add(object);
    return k.body(id, g, size / 2);
  };
  k.model = (id, { size = 1 } = {}) => {
    if (!store.models?.[id]) throw new Error(`no model "${id}" in this film`);
    const o = store.models[id].clone(true);
    o.traverse((m) => {
      if (!m.isMesh) return;
      m.material = m.material.clone();
      // with no surroundings to reflect, a metal surface renders black
      Object.assign(m.material, { metalness: Math.min(m.material.metalness ?? 0, 0.35), roughness: Math.max(m.material.roughness ?? 1, 0.45) });
      m.material.emissive?.copy(m.material.color).multiplyScalar(0.035);
      m.material.emissiveMap = m.material.map;
    });
    const box = new THREE.Box3().setFromObject(o), span = box.getSize(new THREE.Vector3());
    o.position.sub(box.getCenter(new THREE.Vector3()));
    return holder(id, o, size / Math.max(span.x, span.y, span.z), size);
  };
  k.custom = (id, { size = 1 } = {}) => {
    if (!store.custom?.[id]) throw new Error(`no custom Body "${id}" in this film`);
    return holder(id, store.custom[id](k), size / 2, size);
  };
  k.ship = ({ size = 0.25 } = {}) => holder('ship', makeShip(k, store), size / 2, size);
  k.chase = (path, { size = 0.25, distance = 3.5 } = {}) => {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const ship = k.ship({ size });
    // a spot light, not a point light: the planets take pointLights[0] to be the sun
    const lamp = new THREE.SpotLight(0xcfe0ff, 0.5, distance * size * 2.5, 0.35, 0.8, 0);
    scene.add(lamp, lamp.target);
    const heading = (x) => curve.getTangentAt(clamp01(x)).normalize(), UP = new THREE.Vector3(0, 1, 0);
    const low = Math.atan((LOW - 0.5) * 2 * HALF_FOV), high = Math.atan((0.5 - AHEAD) * 2 * HALF_FOV);
    return (x, t = 0, look) => {
      const p = curve.getPointAt(clamp01(x)), now = heading(x), lag = heading(x - 0.06);
      // the camera follows a little late, so the ship turns first; `look` keeps a place ahead
      const F = look ? lag.clone().lerp(new THREE.Vector3(...look).sub(p).normalize(), 0.92).normalize() : lag;
      const R = new THREE.Vector3().crossVectors(F, UP).normalize(), U = new THREE.Vector3().crossVectors(R, F);
      const bank = Math.max(-0.5, Math.min(0.5, new THREE.Vector3().crossVectors(lag, heading(x + 0.04)).y * 2.5));
      const H = now.clone(), off = F.angleTo(now);
      if (off > TURN) {
        const axis = new THREE.Vector3().crossVectors(F, now);
        H.copy(F).applyAxisAngle(axis.lengthSq() > 1e-8 ? axis.normalize() : U, TURN);
      }
      const Z = new THREE.Vector3().crossVectors(H, UP).normalize(), Y = new THREE.Vector3().crossVectors(Z, H);
      ship.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(H, Y, Z));
      ship.rotateX(-bank + 0.035 * Math.sin(0.9 * t));
      ship.position.copy(p).addScaledVector(R, size * 0.05 * Math.sin(1.1 * t)).addScaledVector(U, size * 0.035 * Math.sin(1.7 * t));
      const d = distance * size, down = low + high;
      camera.clearViewOffset();
      camera.position.copy(p).addScaledVector(F, -d * Math.cos(down)).addScaledVector(U, d * Math.sin(down));
      camera.up.copy(U).applyAxisAngle(F, -bank * 0.25);
      camera.lookAt(F.clone().multiplyScalar(Math.cos(high)).addScaledVector(U, -Math.sin(high)).add(camera.position));
      lamp.position.copy(camera.position);
      lamp.target.position.copy(p);
    };
  };
  k.cruise = (id, { from = 90 } = {}) => {
    k.stars();
    k.sunlight();
    const planet = k.planet(id, { radius: 1 });
    // turning ends at zero, so that the close-up can begin from the built planet
    k.onFrame((t) => {
      planet.rotation.y = 0.05 * (t - k.duration);
      if (entry(id).files.clouds) planet.children[0].rotation.y = 0.012 * (t - k.duration);
    });
    if (RINGS[id]) k.rings(id);
    // the flight ends where the close-up after it starts
    const join = pose(k.bodies.get(id), along([{ t: 0, ...(JOIN[id] || JOIN.other) }], 0));
    const near = join.position.length(), dir = join.position.clone().normalize();
    const drive = k.chase([1, 0.5, 0].map((f) => dir.clone().multiplyScalar(near + (from - near) * f).toArray()));
    const ship = k.bodies.get('ship').object, full = ship.scale.x, gone = dir.clone().multiplyScalar(1.6);
    // the distance shrinks by the same share each second, so the dot grows steadily and is still moving when it arrives
    const reach = (t) => from * (near / from) ** clamp01(t / k.duration);
    // motes and near stars standing along the way, each drawn as the streak the camera's own speed leaves
    const r = rng(11), side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), top = new THREE.Vector3().crossVectors(side, dir);
    const motes = Array.from({ length: 1100 }, () => {
      const along_ = 3 + (from + 6) * r(), a = r() * 2 * Math.PI, q = 0.35 + 7 * r() ** 1.5;
      const at = dir.clone().multiplyScalar(along_).addScaledVector(side, q * Math.cos(a)).addScaledVector(top, q * Math.sin(a));
      return { at, b: 0.12 + 0.6 * r() ** 4 };
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(motes.length * 6), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(motes.length * 6), 3));
    const streaks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    streaks.frustumCulled = false;
    scene.add(streaks);
    const tail = new THREE.Vector3();
    return (x, t) => {
      const d = reach(t);
      drive((from - d) / (from - near), t, [0, 0, 0]);
      // the ship comes up into view from below, and at the end runs on ahead and out of sight
      const back = 1 - ease(clamp01(t / 1.8)), on = clamp01((t - (k.duration - 2.6)) / 1.8);
      ship.position.addScaledVector(new THREE.Vector3(0, -1, 0.35).applyQuaternion(camera.quaternion), 0.8 * back);
      ship.position.lerp(gone, on * on);
      ship.scale.setScalar(full * (1 - ease(on)));
      ship.visible = on < 1;
      // the camera settles on the picture the close-up starts from
      const settle = ease(clamp01((t - (k.duration - 2.4)) / 2.4));
      if (settle > 0) {
        camera.position.lerp(join.position, settle);
        camera.quaternion.slerp(join.quaternion, settle);
        camera.setViewOffset(1080, 1920, join.offset[0] * settle, join.offset[1] * settle, 1080, 1920);
      }
      const speed = (reach(t - 1 / 18) - d) * (1 - settle), fade = clamp01(t / 0.8) * (1 - settle);
      tail.copy(dir).multiplyScalar(-speed);
      const pos = g.attributes.position, col = g.attributes.color;
      motes.forEach((m, i) => {
        const far = m.at.distanceTo(camera.position), b = m.b * fade * clamp01((far - 0.4) / 1.5) * clamp01(1.3 - far / 45) * clamp01(speed * 6);
        pos.setXYZ(2 * i, m.at.x, m.at.y, m.at.z);
        pos.setXYZ(2 * i + 1, m.at.x + tail.x, m.at.y + tail.y, m.at.z + tail.z);
        col.setXYZ(2 * i, 0.7 * b, 0.82 * b, b);
        col.setXYZ(2 * i + 1, 0, 0, 0);
      });
      pos.needsUpdate = col.needsUpdate = true;
    };
  };
  return k;
}
