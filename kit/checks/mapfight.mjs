// L01: a fight on the campaign map has 10+ soldiers a side, 4+ falls, lasts 2.0 s or more, and burns the place when the story says it burned.
// (The build's `battle hold` check already refuses a ground-fight shot that cuts away from the map fight.)
export const id = 'mapfight';
export const ledger = ['L01'];
export const needs = [];

export function run({ build }) {
  const out = [];
  for (const S of build.scenes) {
    for (const m of S.mapFights) {
      const w = `${S.id}: map fight ${m.id} at ${(S.off + m.t0).toFixed(2)} s`;
      if (m.atk < 10 || m.def < 10) out.push(`${w} has ${m.atk} and ${m.def} soldiers, needs 10 a side`);
      if (m.falls < 4) out.push(`${w} has ${m.falls} falls, needs 4`);
      if (m.t1 - m.t0 < 2.0 - 1e-9) out.push(`${w} lasts ${(m.t1 - m.t0).toFixed(2)} s, needs 2.0 s`);
      if (m.burnNeeded && !m.burn) out.push(`${w}: the place burned in the story but nothing burns on the map`);
    }
  }
  return out;
}
