// Helpers the checks share. Times are film seconds unless a name says otherwise.
export const r2 = (n) => Math.round(n * 100) / 100;

// every shot of the film with its film-time window and its scene
export function shots(build) {
  return build.scenes.flatMap((S) => S.shots.map((sh) => ({ ...sh, scene: S.id, a: S.off + sh.t0, b: S.off + sh.t1 })));
}

// every in-scene transition in film time
export function transitions(build) {
  return build.scenes.flatMap((S) => S.transitions.map((t) => ({ ...t, scene: S.id, at: S.off + t.t })));
}

export const words = (text) => String(text).trim().split(/\s+/).filter(Boolean);

// "scene shot A" for messages
export const where = (scene, shot) => `${scene} shot ${shot}`;

// ---- the probe (probe.json from kit/probe.mjs) ----
// every row of every sample as an object: { t, scene, why, i (element number in its scene), el, k, id, x0, y0, x1, y1, op (0-1), rot (deg), fx, fy }
export function* probeRows(probe, whys = null) {
  for (const s of probe.samples) {
    if (whys && !whys.includes(s.why)) continue;
    const els = probe.els[s.scene];
    for (const r of s.rows) {
      const el = els[r[0]];
      yield { t: s.t, scene: s.scene, why: s.why, i: r[0], el, k: el.k, id: el.id, x0: r[1], y0: r[2], x1: r[3], y1: r[4], op: r[5] / 100, rot: r[6] / 10, fx: r[7], fy: r[8] };
    }
  }
}

// the frame a probe was taken in (portrait unless probe.json says otherwise)
export const frameOf = (probe) => (probe && probe.frame) || { w: 1080, h: 1920 };

// the share of a box (0-1) that lies outside the frame (1080 x 1920 unless given); bottomFree: the box may run off the bottom (a pole planted below the frame)
export function outside(row, { bottomFree = false, frame = { w: 1080, h: 1920 } } = {}) {
  const y1 = bottomFree ? Math.min(row.y1, frame.h) : row.y1;
  const area = (row.x1 - row.x0) * (y1 - row.y0);
  if (area <= 0) return 0;
  const ix = Math.max(0, Math.min(row.x1, frame.w) - Math.max(row.x0, 0)), iy = Math.max(0, Math.min(y1, frame.h) - Math.max(row.y0, 0));
  return Math.max(0, 1 - (ix * iy) / area);
}

// the names "scene id" for messages
export const label = (row) => `${row.scene}: ${row.k.filter((x) => x !== 'cut-ok').join(' ')} ${row.id || '(no id)'}`;
