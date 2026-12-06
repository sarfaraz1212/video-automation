// L36: every visible action has a sound. A clash, a push-back, a ground fight or a map fight has a cue within 0.1 s of its start,
// unless the film marked it silent on purpose (`silent: true` on clash or pushBack).
import { shots } from './lib.mjs';

export const id = 'cues';
export const ledger = ['L36', 'C04'];
export const needs = [];
export const WITHIN = 0.1;

export function run({ build, timing }) {
  const out = [];
  const at = (timing.CUES || []).map((c) => c.at);
  const has = (t) => at.some((a) => Math.abs(a - t) <= WITHIN + 1e-9);
  for (const S of build.scenes) {
    for (const b of S.beats) if (!b.silent && !has(S.off + b.t)) out.push(`${S.id}: a ${b.kind} at ${(S.off + b.t).toFixed(2)} s has no sound within ${WITHIN} s`);
    const byId = Object.fromEntries(S.shots.map((s) => [s.sid, s]));
    for (const f of S.fights) { const sh = byId[f.sid]; if (sh && !has(S.off + sh.t0)) out.push(`${S.id}: the ground fight ${f.sid} at ${(S.off + sh.t0).toFixed(2)} s has no sound within ${WITHIN} s`); }
    for (const m of S.mapFights) if (!has(S.off + m.t0)) out.push(`${S.id}: the map fight ${m.id} at ${(S.off + m.t0).toFixed(2)} s has no sound within ${WITHIN} s`);
  }
  return out;
}
