// L08: an army on the ground is dense. At the start of every shot that shows 12 or more soldiers (jawans and horses, not named figures):
//   3+ ranks (distinct ground rows, 25 px apart), the line reaches past both frame edges, and the back rank is not bigger than the front one.
// A shot the film lists in film.json kitChecks.march ({ scene, shot }) is a march and needs 40+ figures as well.
// (Calibrated on v6: every shot of 12+ soldiers has 3+ ranks and reaches both edges except the last stand in toyo shot F, a small band on one
// hill, which its film.json waives. v6's marches have 37-300 figures; its 37 in tibet shot D is a column, not listed as a march.)
import { probeRows } from './lib.mjs';

export const id = 'ranks';
export const ledger = ['L08'];
export const needs = ['probe'];
export const MIN_GROUP = 12, MIN_RANKS = 3, MARCH_FIGS = 40, ROW = 25;

export function run({ probe, film }) {
  const marches = ((film && film.kitChecks && film.kitChecks.march) || []).map((m) => `${m.scene}|${m.shot}`);
  // A landscape film shows the crowd the portrait film already drew (and checked, make_film builds that first) through a window: the portrait army
  // is 1080 wide, so it need not reach the edges of a 1920 frame, and a shot that crops it shows fewer soldiers. Nothing here is true of it.
  if (probe.frame && probe.frame.name !== 'portrait') return [];
  const out = [];
  for (const s of probe.samples) {
    if (s.why !== 'shot') continue;
    const figs = s.rows.map((r) => ({ el: probe.els[s.scene][r[0]], x0: r[1], x1: r[3], y0: r[2], y1: r[4], fy: r[8], op: r[5] })).filter((f) => f.el.k.includes('fig') && !f.el.k.includes('named') && f.op >= 50);
    const name = s.shot || '';
    const isMarch = marches.includes(`${s.scene}|${name}`);
    if (figs.length < MIN_GROUP && !isMarch) continue;
    const where = `${s.scene}${name ? ` shot ${name}` : ''} at ${s.t.toFixed(2)} s`;
    const rows = [...new Set(figs.map((f) => Math.round(f.fy / ROW)))].sort((a, b) => a - b);
    if (rows.length < MIN_RANKS) out.push(`${where}: ${figs.length} soldiers in ${rows.length} ranks, needs ${MIN_RANKS}+`);
    const minX = Math.min(...figs.map((f) => f.x0)), maxX = Math.max(...figs.map((f) => f.x1));
    if (minX > 10 || maxX < 1070) out.push(`${where}: the ranks run from x ${minX} to ${maxX}, they must reach past both frame edges (0 and 1080)`);
    const height = (row) => { const g = figs.filter((f) => Math.round(f.fy / ROW) === row); return g.reduce((a, f) => a + (f.y1 - f.y0), 0) / g.length; };
    if (rows.length >= 2 && height(rows[0]) > height(rows[rows.length - 1]) * 1.05) out.push(`${where}: the back rank is bigger than the front rank, depth is wrong`);
    if (isMarch && figs.length < MARCH_FIGS) out.push(`${where}: a march with ${figs.length} soldiers, needs ${MARCH_FIGS}+`);
  }
  return out;
}
