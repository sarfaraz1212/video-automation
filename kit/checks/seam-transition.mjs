// T01: every seam uses a transition from prompts/style/transitions.md; no hard jump between unrelated shots.
// A shot seam needs an in-scene transition within 0.05 s of the cut (whip, gust, flag wipe, fog); a scene seam needs its haze colour.
// A film can list a hard cut it chose on purpose in film.json: "kitChecks": { "hardCuts": [{ "scene", "from", "to", "reason" }] }.
import { transitions } from './lib.mjs';

export const id = 'seam-transition';
export const ledger = ['T01'];
export const needs = [];

export function run({ build }) {
  const out = [];
  const tr = transitions(build);
  const allowed = (build.kitChecks && build.kitChecks.hardCuts) || [];
  for (const s of build.seams) {
    if (s.kind === 'scene') {
      if (!s.haze) out.push(`${s.from} to ${s.to} at ${s.t.toFixed(2)} s has no haze colour between the scenes`);
      continue;
    }
    if (tr.some((t) => t.scene === s.scene && Math.abs(t.at - s.t) <= 0.05)) continue;
    const ok = allowed.find((h) => h.scene === s.scene && h.from === s.from && h.to === s.to);
    if (ok && ok.reason) continue;
    out.push(`${s.scene} shot ${s.from} to ${s.to} at ${s.t.toFixed(2)} s has no transition (use whip, gust, flagWipe or fog, or list it in kitChecks.hardCuts with a reason)`);
  }
  return out;
}
