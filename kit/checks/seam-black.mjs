// T02: no black or empty frame at any seam. At every first and last frame of a scene, every shot seam and every shot start the probe
// measured the frame: the mean brightness must be at least 12 (pure black is 0), and a frame that is nearly one flat colour
// (brightness spread under 3) that is dark (mean under 40) counts as empty. The film's own last frame may fade to black.
// (Calibrated on v6: its darkest seam frame is 20.6, a whip through the night sky.)
export const id = 'seam-black';
export const ledger = ['T02'];
export const needs = ['probe'];
export const FLOOR = 12, FLAT_STD = 3, FLAT_MEAN = 40;

export function run({ build, probe }) {
  const last = build.order[build.order.length - 1];
  const out = [];
  for (const b of probe.bright) {
    if (b.scene === last && b.why === 'last') continue;
    if (b.mean < FLOOR) out.push(`${b.scene}: a black frame at ${b.t.toFixed(2)} s (${b.why}; mean brightness ${b.mean}, floor ${FLOOR})`);
    else if (b.std !== undefined && b.std < FLAT_STD && b.mean < FLAT_MEAN) out.push(`${b.scene}: an empty frame at ${b.t.toFixed(2)} s (${b.why}; one flat dark colour: mean ${b.mean}, spread ${b.std})`);
  }
  return out;
}
