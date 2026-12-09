// C05: every text the script puts on screen has a box at its time. For every entry of timing.json TEXTS the probe must find, in a frame
// inside its window, a text element with that text, at least 20 x 20 px, opaque (50 %+) and inside the frame. A text that falls between
// two sampled frames (shorter than the 0.5 s step) is not judged. (Calibrated on v6: every one of its 60 texts is found.)
import { probeRows, frameOf } from './lib.mjs';

export const id = 'text-render';
export const ledger = ['C05'];
export const needs = ['probe'];
const squash = (s) => String(s).replace(/\s+/g, '');

export function run({ timing, probe }) {
  const out = [], frame = frameOf(probe);
  const byScene = new Map();
  for (const r of probeRows(probe)) if (r.k.includes('text')) { (byScene.get(r.scene) || byScene.set(r.scene, []).get(r.scene)).push(r); }
  const sampled = new Map();                                       // scene -> the sample times
  for (const s of probe.samples) (sampled.get(s.scene) || sampled.set(s.scene, new Set()).get(s.scene)).add(s.t);
  for (const x of timing.TEXTS || []) {
    const window = [...(sampled.get(x.scene) || [])].filter((t) => t >= x.t + 0.05 && t <= x.e - 0.05);
    if (!window.length) continue;
    const want = squash(x.text);
    const seen = (byScene.get(x.scene) || []).some((r) => window.includes(r.t) && squash(probe.els[r.scene][r.i].txt || '') === want
      && r.x1 - r.x0 >= 20 && r.y1 - r.y0 >= 20 && r.op >= 0.5 && r.x0 >= -2 && r.x1 <= frame.w + 2 && r.y0 >= 0 && r.y1 <= frame.h);
    if (!seen) out.push(`${x.scene}: the text "${x.text}" (${x.t.toFixed(2)}-${x.e.toFixed(2)} s) has no visible box inside the frame at any sampled time`);
  }
  return out;
}
