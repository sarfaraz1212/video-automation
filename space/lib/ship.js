// The spaceship of every film: the `ship` entry of the catalogue (a textured model by Mark Bai, CC BY 4.0), with its own reflections, deep glowing
// nozzles, a thin exhaust plume and navigation lights. Nose +x, top +y, longest side 2 (as every custom Body).
import * as THREE from 'three';

// in the model's own units: the main nozzle and the two small thrusters beside it
const MAIN = { at: [-2.4, 0.268, -0.023], r: 0.15, length: 4.2, power: 1 };
const SIDES = [-0.298, 0.252].map((z) => ({ at: [-2.2, 0.262, z], r: 0.045, length: 1.3, power: 0.6 }));

/** What the hull reflects, in camera space (-z ahead): one warm key behind and above, cool rims ahead, a soft light from below. */
export function shipEnv(renderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.012, 0.016, 0.028), side: THREE.BackSide })));
  for (const [color, radius, at] of [[[11, 9.6, 8], 1.3, [5, 6, 5]], [[1.6, 2.6, 5.4], 2.4, [-9, 1.5, -6]], [[1.1, 1.5, 2.6], 2.2, [9, 0.5, -7]],
    [[0.5, 0.45, 0.42], 5, [0, -10, -3]], [[2.6, 2.7, 3.2], 2.6, [1, 9, -3]], [[1.5, 1.45, 1.5], 3.0, [-6, 4, 8]]]) {
    const panel = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color) }));
    panel.position.set(...at);
    env.add(panel);
  }
  const pmrem = new THREE.PMREMGenerator(renderer), map = pmrem.fromScene(env, 0.03).texture;
  pmrem.dispose();
  return map;
}

// looking into the engine: a small hot core, vanes and a lit inner rim in deep blue; never a flat white disc
const NOZZLE_GLOW = `varying vec2 vUv; uniform float power, time;
  void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x);
    float vanes = 0.55 + 0.45 * smoothstep(-0.3, 0.6, sin(a * 14.0 + 9.0 * r));
    vec3 c = vec3(0.45, 0.75, 1.0) * 1.7 * exp(-r * r * 22.0);
    c += vec3(0.04, 0.2, 0.75) * 0.9 * (1.0 - smoothstep(0.1, 0.9, r)) * vanes;
    c += vec3(0.15, 0.45, 1.0) * 0.8 * exp(-pow((r - 0.82) * 11.0, 2.0));
    gl_FragColor = vec4(c * power * (0.93 + 0.07 * sin(time * 31.0)) * (1.0 - smoothstep(0.92, 1.0, r)), 1.0); }`;
const PLUME_VERTEX = `varying vec3 vN, vView; varying float vAlong;
  void main() { vAlong = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vView = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
// thin and half transparent, with faint standing shock bands near the nozzle; vAlong is 0 at the nozzle, 1 at the tip
const PLUME = `varying vec3 vN, vView; varying float vAlong; uniform float time, power; uniform vec3 color;
  void main() { float facing = abs(dot(normalize(vN), normalize(vView)));
    float bands = 1.0 + 0.45 * sin(vAlong * 70.0 - 1.5) * exp(-vAlong * 7.0) + 0.1 * sin(vAlong * 34.0 - time * 41.0);
    float a = pow(clamp(1.0 - vAlong, 0.0, 1.0), 3.0) * smoothstep(0.0, 0.75, facing) * bands;
    gl_FragColor = vec4(color * power * a, 1.0); }`;

const additive = (material) => Object.assign(material, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

export function makeShip(k, store) {
  if (!store.models?.ship) throw new Error('no ship model in this film');
  const model = store.models.ship.clone(true), materials = [];
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model), span = box.getSize(new THREE.Vector3()), tips = [], p = new THREE.Vector3();
  model.traverse((m) => {
    if (!m.isMesh) return;
    m.material = m.material.clone();
    Object.assign(m.material, { envMap: store.shipEnv ?? null, envMapIntensity: 1.5, emissiveIntensity: 0.5 });
    materials.push(m.material);
    for (let i = 0; i < m.geometry.attributes.position.count; i += 1) {      // the two wing tips, for the navigation lights
      p.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld);
      if (!tips[0] || p.z < tips[0].z) tips[0] = p.clone();
      if (!tips[1] || p.z > tips[1].z) tips[1] = p.clone();
    }
  });

  const flames = [], glows = [];
  for (const n of [MAIN, ...SIDES]) {
    const glow = new THREE.Mesh(new THREE.CircleGeometry(n.r * 0.92, 40), additive(new THREE.ShaderMaterial({
      uniforms: { power: { value: n.power }, time: { value: 0 } }, fragmentShader: NOZZLE_GLOW,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    })));
    glow.rotation.y = -Math.PI / 2;
    glow.position.set(n.at[0] + 0.04, n.at[1], n.at[2]);
    model.add(glow);
    const flame = new THREE.Group();      // base at the nozzle, pointing back
    flame.position.set(...n.at);
    for (const [wide, long, color, power] of [[1.1, 1, [0.05, 0.2, 1.0], 0.75], [0.5, 0.4, [0.3, 0.65, 1.0], 0.9]]) {
      const cone = new THREE.ConeGeometry(n.r * wide, n.length * long, 40, 24, true).rotateZ(Math.PI / 2).translate((-n.length * long) / 2, 0, 0);
      const u = { time: { value: 0 }, power: { value: power * n.power }, color: { value: new THREE.Color(...color) } };
      flame.add(new THREE.Mesh(cone, additive(new THREE.ShaderMaterial({ uniforms: u, vertexShader: PLUME_VERTEX, fragmentShader: PLUME }))));
    }
    model.add(flame);
    flames.push(flame);
    glows.push(glow);
  }

  const lamp = (color, at, size = 0.016) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color) }));
    m.position.copy(at);
    model.add(m);
    return m;
  };
  // nose is +x, so the right wing (starboard, green) is +z
  lamp([4, 0.12, 0.08], tips[0]);
  lamp([0.1, 3.2, 0.9], tips[1]);
  const strobe = lamp([3, 3, 3.4], new THREE.Vector3(-1.9, 0.56, -0.02), 0.009);

  k.onFrame((t) => {
    flames.forEach((f, i) => {
      f.scale.x = 1 + 0.07 * Math.sin(23 * t + i) + 0.04 * Math.sin(37 * t + 2 * i);
      for (const c of f.children) c.material.uniforms.time.value = t + i;
    });
    glows.forEach((g, i) => { g.material.uniforms.time.value = t + i; });
    strobe.visible = t % 1.4 < 0.09;
  });
  // the reflections belong to the view: turned with the camera (the renderer negates the angles, so they are given in the reverse order)
  k.after.push(() => {
    const e = new THREE.Euler().setFromQuaternion(k.camera.quaternion, 'XYZ');
    for (const m of materials) m.envMapRotation.set(e.x, e.y, e.z, 'ZYX');
  });

  model.position.copy(box.getCenter(new THREE.Vector3())).negate();
  const unit = new THREE.Group();
  unit.add(model);
  unit.scale.setScalar(2 / Math.max(span.x, span.y, span.z));
  const root = new THREE.Group();
  root.add(unit);
  return root;
}
