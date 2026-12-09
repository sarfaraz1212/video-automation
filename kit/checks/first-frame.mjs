// L26: the first frame of the film works as a thumbnail: it is not black and it shows a person or animal big enough to read (a `fig` at least
// 250 px tall, inside the sides). (Calibrated on v6: its first frame has a mean brightness of 158 and a 638 px figure.)
import { probeRows, frameOf } from './lib.mjs';

export const id = 'first-frame';
export const ledger = ['L26'];
export const needs = ['probe'];
export const MIN_MEAN = 40, MIN_FIG = 250;

export function run({ build, probe }) {
  if (build.partial && !build.partial.first) return [];      // a build of some scenes without the film's first one
  const first = build.order[0], frame = frameOf(probe);
  const out = [];
  const b = probe.bright.find((x) => x.scene === first && x.why === 'first');
  if (!b) return [`the probe has no reading of the first frame of ${first}`];
  if (b.mean < MIN_MEAN) out.push(`the first frame is dark (mean brightness ${b.mean}, needs ${MIN_MEAN}): a thumbnail must not be black`);
  const figs = [...probeRows(probe, ['first'])].filter((r) => r.scene === first && r.k.includes('fig') && r.op >= 0.5 && r.y1 - r.y0 >= MIN_FIG && r.x0 >= 0 && r.x1 <= frame.w);
  if (!figs.length) out.push(`the first frame shows no person or animal at least ${MIN_FIG} px tall inside the frame: a thumbnail needs a face or eyes`);
  return out;
}
