// L07: a standing soldier is upright. A soldier whose feet did not move between two sampled frames (0.5 s apart, 3 px) and who leans more than
// 3 degrees in both of them is tilted at rest (the jog was not reset). The lean is read from the soldier's inner .ln group, where jog() sets it.
// (Calibrated on v6: soldiers lean 6-7 degrees while they jog and 0 while they stand; none leans standing still. A soldier that jogs in place
// under a camera that follows would read as standing; v6 has none.)
import { probeRows, label } from './lib.mjs';

export const id = 'rest-tilt';
export const ledger = ['L07'];
export const needs = ['probe'];
export const MAX_LEAN = 3, STILL = 3;

export function run({ probe }) {
  const last = new Map();
  const out = [], seen = new Set();
  for (const r of probeRows(probe, ['grid'])) {
    if (!r.k.includes('fig') || r.k.includes('named')) continue;
    const key = `${r.scene}:${r.i}`;
    const p = last.get(key);
    last.set(key, r);
    if (!p || Math.abs(r.t - p.t - probe.step) > 0.01) continue;
    const still = Math.abs(r.fx - p.fx) < STILL && Math.abs(r.fy - p.fy) < STILL;
    if (still && Math.abs(r.rot) > MAX_LEAN && Math.abs(p.rot) > MAX_LEAN && !seen.has(key)) {
      seen.add(key);
      out.push(`${label(r)} leans ${Math.abs(r.rot).toFixed(1)} degrees while standing still at ${r.t.toFixed(2)} s (limit ${MAX_LEAN})`);
    }
  }
  return out;
}
