// The deep sky of every Scene: a photograph of the Milky Way (ESO/S. Brunier, the `stars` entry), a few real distant galaxies, and two layers of
// stars. The photograph and the far stars keep their place on the frame and drift only a little as the camera goes round, so that the Milky Way is in
// every Scene; the near stars stand still in space and give the parallax. Everything comes from the camera, so a frame is a pure function of its time.
import * as THREE from 'three';

const DEG = Math.PI / 180, W = 1080, H = 1920;
// For each place: the galactic longitude in the middle of the frame (0 the bright core), the band's slope on screen and how far below the middle it
// lies (degrees), and where the two distant galaxies stand (degrees right and up of the middle). Neighbouring Scenes differ.
const VIEWS = {
  mercury: [-8, 42, 4, [-6.5, -14.5], [7.5, 5.5]], venus: [-52, -36, 5, [7, -14], [-8, 6]], earth: [28, 56, 6, [-7, -15], [8, 4]],
  mars: [-28, -52, 3, [6.5, -15], [-8, 3]], jupiter: [62, 34, 8, [-7.5, -13.5], [8, 6]], saturn: [14, -28, 9, [7.5, -14.5], [-7.5, 5]],
  uranus: [-66, 60, 2, [-7, -14], [8.5, -2]], neptune: [44, -58, 6, [7, -15], [-8.5, 1]], ending: [4, 24, 5, [-7.5, -14], [8, -1]],
};
const view = (name) => {
  if (VIEWS[name]) return VIEWS[name];
  let h = 0;
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [(h % 120) - 60, (h % 2 ? 1 : -1) * (28 + (h % 31)), 3 + (h % 6), [-7, -14], [8, 4]];
};

/** Points with their own size (pixels, or world units when `attenuate`), colour and brightness. `words` darkens them under the words at the top. */
export function points(positions, colors, sizes, { attenuate = false, soft = 0.15, opacity = 1, words = 0, ss = 2 } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { ss: { value: ss }, soft: { value: soft }, opacity: { value: opacity }, attenuate: { value: attenuate ? 1 : 0 }, words: { value: words } },
    vertexShader: `attribute float size; attribute vec3 color; uniform float attenuate, ss; varying vec3 vColor;
      void main() {
        vColor = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float scale = length(modelMatrix[0].xyz);
        gl_PointSize = ss * (attenuate > 0.5 ? size * scale * projectionMatrix[1][1] * 960.0 / -mv.z : size);
      }`,
    fragmentShader: `uniform float soft, opacity, words, ss; varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0; float a = 1.0 - smoothstep(soft, 1.0, d);
        a *= 1.0 - words * smoothstep(0.66, 0.8, gl_FragCoord.y / (ss * ${H}.0));
        gl_FragColor = vec4(vColor * a * opacity, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}

// a field of stars on a shell: many faint, few bright, in the colours of real stars
function field(random, count, near, far, bright, ss) {
  const pos = [], col = [], size = [];
  const tints = [[0.62, 0.74, 1], [0.8, 0.87, 1], [1, 0.98, 0.96], [1, 0.92, 0.78], [1, 0.8, 0.6], [1, 0.68, 0.5]];
  for (let i = 0; i < count; i++) {
    const y = 2 * random() - 1, a = 2 * Math.PI * random(), q = Math.sqrt(1 - y * y), d = near + (far - near) * random();
    pos.push(d * q * Math.cos(a), d * y, d * q * Math.sin(a));
    const m = random() ** 14, tint = tints[Math.floor(random() * tints.length)];
    col.push(...tint.map((c) => c * (0.05 + 0.22 * random() ** 3 + bright * m)));
    size.push(1.25 + 0.6 * random() + 2.8 * m);
  }
  return points(pos, col, size, { soft: 0.25, words: 0.55, ss });
}

const GALAXIES = [      // the `galaxy-…` entries of the catalogue: where each stands in its own photograph, its share of the width, its half width in the sky (degrees)
  { id: 'galaxy-ngc4666', at: [0.444, 0.49], crop: 0.17, half: 1.25, turn: 0.4, gain: 1.2 },
  { id: 'galaxy-ngc1232', at: [0.626, 0.48], crop: 0.4, half: 0.85, turn: 2.1, gain: 0.55 },
];

/** The sky of one Scene: a group to add to it. */
export function makeSky({ name, store, rng, density, ss }) {
  const group = new THREE.Group(), random = rng(7), photo = store.textures[store.catalogue.stars.files.map];
  const [L, tilt, drop, ...places] = view(name);
  const axis = (x, y, z, a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), a * DEG);
  const composed = axis(1, 0, 0, -drop).multiply(axis(0, 0, 1, tilt)).multiply(axis(0, 1, 0, 90 - L));      // sky -> camera
  const toSkyOf = composed.clone().invert();

  const galaxies = GALAXIES.map((g, i) => {
    const entry = store.catalogue[g.id], map = entry ? store.textures[entry.files.map] : null;
    const [right, above] = places[i];
    const d = new THREE.Vector3(Math.tan(right * DEG), Math.tan(above * DEG), -1).normalize().applyQuaternion(toSkyOf);
    const u = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), v = new THREE.Vector3().crossVectors(u, d);
    const turn = g.turn + L * DEG, c = Math.cos(turn), s = Math.sin(turn), k = Math.tan(g.half * DEG);
    return { map, d, u: u.clone().multiplyScalar(c / k).addScaledVector(v, s / k), v: v.clone().multiplyScalar(c / k).addScaledVector(u, -s / k),
      crop: new THREE.Vector3(g.at[0], 1 - g.at[1], g.crop), gain: map ? g.gain : 0 };
  });

  const toSky = { value: new THREE.Matrix3() };
  const uniforms = { map: { value: photo }, toSky };
  galaxies.forEach((g, i) => Object.assign(uniforms, { [`map${i}`]: { value: g.map }, [`d${i}`]: { value: g.d }, [`u${i}`]: { value: g.u }, [`v${i}`]: { value: g.v },
    [`crop${i}`]: { value: g.crop }, [`gain${i}`]: { value: g.gain } }));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vWorld; uniform sampler2D map, map0, map1; uniform mat3 toSky;
      uniform vec3 d0, u0, v0, crop0, d1, u1, v1, crop1; uniform float gain0, gain1;
      vec4 spline(float v) { vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v; vec4 s = n * n * n;
        vec3 a = vec3(s.x, s.y - 4.0 * s.x, s.z - 4.0 * s.y + 6.0 * s.x); return vec4(a, 6.0 - a.x - a.y - a.z) / 6.0; }
      // cubic B-spline in four taps: the photograph is drawn larger than it is, and plain filtering turns its stars into little diamonds
      vec3 smoothly(sampler2D tex, vec2 uv) {
        vec2 size = vec2(textureSize(tex, 0)), at = uv * size - 0.5, f = fract(at);
        at -= f;
        vec4 x = spline(f.x), y = spline(f.y), s = vec4(x.xz + x.yw, y.xz + y.yw);
        vec4 q = (at.xxyy + vec2(-0.5, 1.5).xyxy + vec4(x.yw, y.yw) / s) / size.xxyy;
        float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
        return mix(mix(textureLod(tex, q.yw, 0.0).rgb, textureLod(tex, q.xw, 0.0).rgb, sx), mix(textureLod(tex, q.yz, 0.0).rgb, textureLod(tex, q.xz, 0.0).rgb, sx), sy);
      }
      vec3 galaxy(sampler2D pic, vec3 dir, vec3 d, vec3 u, vec3 v, vec3 crop, float gain) {
        float along = dot(dir, d);
        if (along < 0.99 || gain <= 0.0) return vec3(0.0);
        vec2 q = vec2(dot(dir, u), dot(dir, v)) / along;
        float r = length(q);
        if (r >= 1.0) return vec3(0.0);
        vec2 size = vec2(textureSize(pic, 0));
        vec3 c = textureLod(pic, crop.xy + q * crop.z * vec2(1.0, size.x / size.y), max(0.0, log2(crop.z * size.x / 70.0))).rgb;
        return max(c - 0.012, 0.0) * gain * (1.0 - smoothstep(0.3, 1.0, r));
      }
      void main() {
        vec3 d = normalize(toSky * normalize(vWorld - cameraPosition));
        vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5);
        // a fourth of a blurred copy keeps the band's glow while its single stars step back
        vec3 c = max(mix(smoothly(map, uv), textureLod(map, uv, 2.0).rgb, 0.25) - 0.0022, 0.0) * 0.72;      // behind the planet and the words
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = max(mix(vec3(l), c, 1.25), 0.0);      // a little more colour, as in a long exposure
        c += galaxy(map0, d, d0, u0, v0, crop0, gain0) + galaxy(map1, d, d1, u1, v1, crop1, gain1);
        c *= 1.0 - 0.6 * smoothstep(0.66, 0.8, gl_FragCoord.y / ${(H * ss).toFixed(1)});      // darker under the words
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  dome.renderOrder = -3;
  dome.frustumCulled = false;

  const far = field(random, Math.round(3500 * (0.3 + density)), 3000, 3000, 1.5, ss);
  const near = field(rng(23), Math.round(1800 * (0.3 + density)), 130, 620, 0.9, ss);
  far.renderOrder = near.renderOrder = -2;

  const world = new THREE.Quaternion(), look = new THREE.Matrix4(), centre = new THREE.Vector3(), forward = new THREE.Vector3(), eye = new THREE.Vector3();
  const place = (camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld);
    forward.set(0, 0, 0.5).applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld).sub(eye).normalize();      // the middle of the frame
    const d = Math.max(eye.length(), 1e-3), az = Math.atan2(eye.x, eye.z), el = Math.asin(THREE.MathUtils.clamp(eye.y / d, -1, 1));
    const drift = new THREE.Quaternion().setFromEuler(new THREE.Euler((4 * Math.sin(2 * el) + 2.5 * Math.sin(Math.min(d, 90) * 0.05)) * DEG, 6 * Math.sin(az) * DEG, 3 * Math.sin(az + 1) * DEG));
    world.setFromRotationMatrix(look.lookAt(centre.set(0, 0, 0), forward, camera.up.set(0, 1, 0))).multiply(drift).multiply(composed);
    toSky.value.setFromMatrix4(look.makeRotationFromQuaternion(world.clone().invert()));
  };
  dome.onBeforeRender = (_r, _s, camera) => {
    place(camera);
    dome.position.setFromMatrixPosition(camera.matrixWorld);
    dome.updateMatrixWorld();
  };
  far.onBeforeRender = (_r, _s, camera) => {
    place(camera);
    far.position.setFromMatrixPosition(camera.matrixWorld);
    far.quaternion.copy(world);
    far.updateMatrixWorld();
  };
  group.add(dome, far, near);
  return group;
}
