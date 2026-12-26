// Framing a planet: where the camera stands so that the whole planet (with its rings) is inside the frame, below the words, and on the camera's own
// axis. A sphere on the axis is drawn exactly round; the picture is moved on the frame by shifting the lens (camera.setViewOffset), never by turning away.
import * as THREE from 'three';

export const W = 1080, H = 1920, FOV = 35;
export const FOCAL = H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));      // in pixels
export const SAFE = { left: 60, right: 1020, top: 570, bottom: 1790 };         // the words end above 540; check.py's box is a little wider than this
// Where a travel flight leaves the camera and the close-up after it begins: degrees round the planet and above its equator, and the size (1: as large as fits).
export const JOIN = { saturn: { az: 0, el: 19.3, size: 0.8 }, uranus: { az: 40.9, el: 8.6, size: 0.8 }, other: { az: 0, el: 0, size: 0.62 } };

const DEG = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** World points on the outline of a registered body seen from `eye`: the rim of its sphere and the outer edge of its rings. */
export function outline({ object, radius, ring }, eye) {
  object.updateWorldMatrix(true, true);
  const e = eye.clone().applyMatrix4(object.matrixWorld.clone().invert()), D = Math.max(e.length(), radius * 1.001);
  const n = e.clone().normalize(), a = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
  const b = new THREE.Vector3().crossVectors(n, a), c = n.clone().multiplyScalar((radius * radius) / D), r = radius * Math.sqrt(1 - (radius / D) ** 2);
  const out = [];
  for (let i = 0; i < 90; i++) {      // where the lines from the eye touch the sphere (an ellipsoid, once the body's own matrix is applied)
    const x = i * 4 * DEG;
    out.push(c.clone().addScaledVector(a, r * Math.cos(x)).addScaledVector(b, r * Math.sin(x)).applyMatrix4(object.matrixWorld));
  }
  if (ring) {
    const R = ring.geometry.parameters.outerRadius;
    for (let i = 0; i < 180; i++) out.push(new THREE.Vector3(R * Math.cos(i * 2 * DEG), R * Math.sin(i * 2 * DEG), 0).applyMatrix4(ring.matrixWorld));
  }
  return out;
}

/** The camera that shows `body` whole. from: direction from the planet to the camera. size 0.3..1: share of the largest picture that fits. at, side 0..1: where
 *  in the free room below the words it stands (0.5 the middle). roll: the picture turned, radians. Returns {position, quaternion, offset}. */
export function pose(body, { from, size = 0.9, at = 0.5, side = 0.5, roll = 0 }) {
  body.object.updateWorldMatrix(true, true);
  const centre = body.object.getWorldPosition(new THREE.Vector3()), u = from.clone().normalize();
  const up = Math.abs(u.y) > 0.999 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(u, new THREE.Vector3(), up));
  quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
  const inverse = quaternion.clone().invert(), position = new THREE.Vector3(), q = new THREE.Vector3();
  const R = body.radius * body.object.getWorldScale(new THREE.Vector3()).x, reach = R * (body.ring ? body.ring.geometry.parameters.outerRadius / body.radius : 1);
  const want = clamp(size, 0.3, 1), boxW = SAFE.right - SAFE.left, boxH = SAFE.bottom - SAFE.top;
  let d = reach * 8, x0, y0, x1, y1;
  const measure = () => {      // the outline on a frame whose centre is where the camera looks
    position.copy(centre).addScaledVector(u, d);
    x0 = y0 = Infinity;
    x1 = y1 = -Infinity;
    for (const p of outline(body, position)) {
      q.copy(p).sub(position).applyQuaternion(inverse);
      const x = (FOCAL * q.x) / -q.z, y = (-FOCAL * q.y) / -q.z;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  };
  for (let i = 0; i < 12; i++) {
    measure();
    const s = Math.max((x1 - x0) / boxW, (y1 - y0) / boxH) / want;
    if (Math.abs(s - 1) < 1e-4) break;
    d = Math.max(reach * 1.3, d * s);
  }
  measure();
  const px = SAFE.left - x0 + clamp(side, 0, 1) * (boxW - (x1 - x0)), py = SAFE.top - y0 + clamp(at, 0, 1) * (boxH - (y1 - y0));
  return { position: position.clone(), quaternion, offset: [W / 2 - px, H / 2 - py] };
}

export function apply(camera, { position, quaternion, offset }) {
  camera.position.copy(position);
  camera.quaternion.copy(quaternion);
  camera.setViewOffset(W, H, offset[0], offset[1], W, H);
}

// a smooth curve through (times, values): monotone between keys (no overshoot), slope `first` and `last` times the outer secants at the ends
function curve(times, values, first, last) {
  const secant = values.slice(1).map((v, i) => (v - values[i]) / (times[i + 1] - times[i]));
  const slope = values.map((_, i) => {
    if (i === 0) return (secant[0] || 0) * first;
    if (i === values.length - 1) return (secant[i - 1] || 0) * last;
    const p = secant[i - 1], n = secant[i];
    return p * n > 0 ? (2 * p * n) / (p + n) : 0;
  });
  return (t) => {
    const end = values.length - 1;
    if (t <= times[0]) return values[0];
    if (t >= times[end]) return values[end] + slope[end] * (t - times[end]);
    let i = 0;
    while (t > times[i + 1]) i++;
    const h = times[i + 1] - times[i], x = (t - times[i]) / h, x2 = x * x, x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * values[i] + (x3 - 2 * x2 + x) * h * slope[i] + (3 * x2 - 2 * x3) * values[i + 1] + (x3 - x2) * h * slope[i + 1];
  };
}

/** The framing at time `t` of a path of keys {t, az, el | from, size, at, side, roll}. `still`: the path starts from rest (a flight handed it over). */
export function along(keys, t, still) {
  const list = [...keys].sort((a, b) => a.t - b.t);
  let az = null, el = 0;
  const rows = list.map((key) => {
    if (key.from) {
      const v = key.from.isVector3 ? key.from : new THREE.Vector3(...key.from), a = Math.atan2(v.x, v.z) / DEG;
      az = az === null ? a : a + 360 * Math.round((az - a) / 360);      // the short way round from the key before
      el = Math.asin(v.y / v.length()) / DEG;
    } else {
      az = key.az ?? az ?? 0;
      el = key.el ?? el;
    }
    return { t: key.t, az, el, size: key.size ?? 0.9, at: key.at ?? 0.5, side: key.side ?? 0.5, roll: key.roll ?? 0 };
  });
  const times = rows.map((r) => r.t), v = (name) => curve(times, rows.map((r) => r[name]), still ? 0 : 0.5, 0.5)(t);
  const a = v('az') * DEG, e = clamp(v('el'), -89, 89) * DEG;
  return { from: new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), size: v('size'), at: v('at'), side: v('side'), roll: v('roll') };
}
