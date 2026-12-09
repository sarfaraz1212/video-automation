// L24: nothing important above y 170 or below y 1330 (the Shorts interface covers them). Every text box lies inside 170-1330.
export const id = 'safe-zone';
export const ledger = ['L24'];
export const needs = [];
export const TOP = 170, BOTTOM = 1330;

export function run({ timing, build }) {
  if (build && build.frame && build.frame.name !== 'portrait') return [];   // the Shorts interface zones belong to the portrait frame
  const out = [];
  for (const x of timing.TEXTS || []) {
    if (x.top < TOP) out.push(`${x.scene}: "${x.text}" starts at y ${x.top}, above ${TOP}`);
    if (x.top + x.h > BOTTOM) out.push(`${x.scene}: "${x.text}" ends at y ${x.top + x.h}, below ${BOTTOM}`);
  }
  return out;
}
