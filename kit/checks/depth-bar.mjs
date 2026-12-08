// L38: the pace and richness of Zorawar v6, the bar. Per 10 s of film: 2.5+ shots, 2.5+ texts, 5+ sound cues. Every scene keeps half of that
// (1.5 shots, 1.25 texts, 2.5 cues per 10 s, rounded up to whole items). Every shot has a camera move.
// (Calibrated on v6: the film has 3.0 shots, 3.4 texts and 12.9 cues per 10 s; its quietest scene has 1.5, 2.6 and 2.6.)
import { shots } from './lib.mjs';

export const id = 'depth-bar';
export const ledger = ['L38'];
export const needs = [];
export const FILM = { shots: 2.5, texts: 2.5, cues: 5 };
export const SCENE = { shots: 1.5, texts: 1.25, cues: 2.5 };

export function run({ build, timing }) {
  const out = [];
  const per10 = (n, d) => (n / d) * 10;
  const cues = (timing.CUES || []);
  const total = { shots: 0, texts: 0, cues: 0 };
  for (const S of build.scenes) {
    const n = { shots: S.shots.length, texts: S.texts.length, cues: cues.filter((c) => c.scene === S.id).length };
    for (const k of Object.keys(n)) {
      total[k] += n[k];
      const need = Math.ceil((SCENE[k] * S.dur) / 10 - 1e-9);
      if (n[k] < need) out.push(`${S.id}: ${n[k]} ${k} in ${S.dur.toFixed(1)} s, needs ${need} (${SCENE[k]} per 10 s)`);
    }
  }
  // a build of some scenes (--only) cannot speak for the film's own pace
  for (const k of Object.keys(total)) if (!build.partial && per10(total[k], build.total) < FILM[k]) out.push(`the film has ${per10(total[k], build.total).toFixed(2)} ${k} per 10 s, needs ${FILM[k]}`);
  for (const sh of shots(build)) if (!sh.moves) out.push(`${sh.scene} shot ${sh.name} has no camera move (cam or truck)`);
  return out;
}
