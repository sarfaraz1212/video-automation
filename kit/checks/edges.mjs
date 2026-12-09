// L21 + C11: nothing the viewer should read is cut by the frame edge when the camera rests.
// "Rest" = the frame 0.3 s into every shot and the frame 0.3 s before it ends (the end of its camera move).
//   flag     the cloth is fully inside 0-1080 x 0-1920 (2 % slack)
//   pole     the pole and its cloth are inside the sides and the top; a pole planted below the frame is fine
//   prop     at most 20 % of its box is outside, unless it is tagged cut-ok (tents, chortens, sacks: big grounded things)
//   named    at the end of the camera move a named person (a `fig named`) has at most 35 % of its box outside
// (Calibrated on v6, the bar: its props are cut by up to 12 % and its named figures by up to 30.4 % of their boxes, which include spears,
// shields and shadows. The v5 cairn that Razz flagged was 50 % outside. The one flag v6 lets in from the right edge is waived in its film.json.)
import { probeRows, outside, label, frameOf } from './lib.mjs';

export const id = 'edges';
export const ledger = ['L21', 'C11'];
export const needs = ['probe'];
export const LIMIT = { flag: 0.02, pole: 0.02, prop: 0.2, named: 0.35 };

export function run({ probe }) {
  const frame = frameOf(probe);
  const found = new Map();
  const note = (key, text, t) => { const f = found.get(key); if (f) f.n++; else found.set(key, { text, t, n: 1 }); };
  for (const r of probeRows(probe, ['shot', 'end'])) {
    if (r.op < 0.5) continue;
    let kind = null, frac = 0;
    if (r.k.includes('flag')) { kind = 'flag'; frac = outside(r, { frame }); }
    else if (r.k.includes('pole')) { kind = 'pole'; frac = outside(r, { bottomFree: true, frame }); }
    else if (r.k.includes('named') && r.why === 'end') { kind = 'named'; frac = outside(r, { frame }); }
    else if (r.k.includes('prop') && !r.k.includes('cut-ok')) { kind = 'prop'; frac = outside(r, { frame }); }
    if (!kind || frac <= LIMIT[kind]) continue;
    note(`${kind}|${r.scene}|${r.id}`, `${label(r)} is ${Math.round(frac * 100)} % outside the frame (limit ${Math.round(LIMIT[kind] * 100)} %)`, r.t);
  }
  return [...found.values()].map((f) => `${f.text}, first at ${f.t.toFixed(2)} s${f.n > 1 ? ` (${f.n} frames)` : ''}`);
}
