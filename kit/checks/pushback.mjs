// L03: advancing armies push the others back. Every clash on a board is followed by a pushBack within 0.3 s in the same scene.
export const id = 'pushback';
export const ledger = ['L03'];
export const needs = [];
export const WITHIN = 0.3;

export function run({ build }) {
  const out = [];
  for (const S of build.scenes) {
    const pb = S.beats.filter((b) => b.kind === 'pushBack');
    for (const c of S.beats.filter((b) => b.kind === 'clash')) {
      if (!pb.some((p) => p.t >= c.t - 0.01 && p.t - c.t <= WITHIN)) out.push(`${S.id}: the clash at ${(S.off + c.t).toFixed(2)} s has no pushBack within ${WITHIN} s (the defender must jolt and give ground)`);
    }
  }
  return out;
}
