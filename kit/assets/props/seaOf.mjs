// Synced from 20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh new/s04.mjs on 2026-12-13 by scripts/sync_assets.py; pending approval.
// What s04 needs that the kit lacks (Anandpur, Vaisakhi 1699):
//  - the khanda, the straight double-edged sword that stirred the first Amrit in the iron bata (the kit's khanda block is only the emblem):
//    a broad blade that widens a little to a blunt rounded tip, a brass reinforcing plate at the forte, a cross-guard with langets,
//    a wrapped grip, a basket knuckle-guard and a disc pommel with a spike;
//  - the coast of the subcontinent for the parchment map of Hindustan (the kit's campaign map has rivers and ranges but no sea).
// The khanda is sized against a man from FIG() (a khanda is about 1 m long, a man 1.75 m), like the bata in cast.mjs.
import { FIG, RIG, OL, r1, r2, r3 } from '../../rig.mjs';

// native size at k = 1: tip at y = 0, the spike of the pommel at y = -KHANDA.len (units)
const KHANDA = { len: 960, blade: 720, tipW: 74, forteW: 58 };
// beside a man drawn at jawan scale manK, a khanda (about 1.0 m) is this k
const khandaK = (manK = 1) => r3((FIG('jawan', manK) * RIG.jawanH * 1.0 / 1.75) / KHANDA.len);

// ---- the khanda; (x, y) is the tip of the blade (in the water, or on the ground), the sword stands up from it ----
// o.rot: lean in degrees (+ leans the hilt to the right); o.ring: a ripple ring round the tip where it meets the water.
// Animate: <id> (gsap x / y: the stir), <id>-r (attr transform rotate(a): the lean), <id>-gl (the gleam on the blade), <id>-rg (the ring).
const khandaSword = (id, x, y, k = 1, o = {}) => {
  const L = KHANDA.blade, tw = KHANDA.tipW / 2, fw = KHANDA.forteW / 2;
  const steel = '#c9ced8', steelD = '#8e95a3', edge = '#f4f7fb', brass = '#d4a640', brassD = '#9a7420';
  // the blade: rounded blunt tip at 0, straight sides narrowing a little to the forte at -L
  const blade = `<path d="M${-tw},-26 Q${-tw},0 0,0 Q${tw},0 ${tw},-26 L${fw},${-L} L${-fw},${-L} Z" fill="${steel}" class="ol"/>
    <path d="M${-tw + 9},-30 L${-fw + 8},${-L + 10} M${tw - 9},-30 L${fw - 8},${-L + 10}" stroke="${edge}" stroke-width="6" opacity="0.85"/>
    <path d="M0,-40 L0,${-L + 20}" stroke="${steelD}" stroke-width="7" stroke-linecap="round"/>
    <path d="M-8,-46 L-6,${-L + 30} M8,-46 L6,${-L + 30}" stroke="${steelD}" stroke-width="2.5" opacity="0.6"/>`;
  // the reinforcing plate over the forte: brass, pointed below, with engraved lines
  const plate = `<path d="M${-fw - 4},${-L} L${-fw - 2},${-L + 150} L0,${-L + 200} L${fw + 2},${-L + 150} L${fw + 4},${-L} Z" fill="${brass}" class="ol" style="stroke-width:4"/>
    <path d="M${-fw + 8},${-L + 20} L${-fw + 10},${-L + 136} L0,${-L + 172} L${fw - 10},${-L + 136} L${fw - 8},${-L + 20}" fill="none" stroke="${brassD}" stroke-width="3"/>
    ${[40, 80, 120].map((d) => `<circle cx="0" cy="${-L + d}" r="6" fill="${brassD}"/>`).join('')}`;
  // the hilt: cross-guard with langets, grip, basket guard to the disc pommel, spike
  const g0 = -L, gr0 = g0 - 22, gr1 = gr0 - 140, pm = gr1 - 14;
  const hilt = `<path d="M-66,${g0 + 2} L66,${g0 + 2} L58,${g0 - 22} L-58,${g0 - 22} Z" fill="${brass}" class="ol" style="stroke-width:4"/>
    <path d="M-16,${g0 + 2} L0,${g0 + 40} L16,${g0 + 2} Z" fill="${brass}" class="ol" style="stroke-width:3"/>
    <path d="M-60,${g0 - 10} C-110,${g0 - 50} -96,${pm + 30} -30,${pm + 6}" fill="none" stroke="${OL}" stroke-width="22" stroke-linecap="round"/>
    <path d="M-60,${g0 - 10} C-110,${g0 - 50} -96,${pm + 30} -30,${pm + 6}" fill="none" stroke="${brass}" stroke-width="13" stroke-linecap="round"/>
    <rect x="-17" y="${gr1}" width="34" height="${gr0 - gr1}" rx="10" fill="#3a2418" class="ol" style="stroke-width:4"/>
    ${[...Array(7)].map((_, i) => `<path d="M-15,${r1(gr1 + 14 + i * 19)} L15,${r1(gr1 + 24 + i * 19)}" stroke="#7a5236" stroke-width="5"/>`).join('')}
    <ellipse cx="0" cy="${pm}" rx="48" ry="15" fill="${brass}" class="ol" style="stroke-width:4"/><path d="M-40,${pm - 2} Q0,${pm + 10} 40,${pm - 2}" fill="none" stroke="${brassD}" stroke-width="3"/>
    <path d="M-7,${pm - 12} L0,${-KHANDA.len} L7,${pm - 12} Z" fill="${brass}" class="ol" style="stroke-width:3"/>`;
  const gleam = `<path id="${id}-gl" d="M${-tw + 14},-60 L${-fw + 12},${-L + 40} L${-fw + 24},${-L + 40} L${-tw + 26},-60 Z" fill="#ffffff" opacity="0.5"/>`;
  const ring = o.ring ? `<ellipse id="${id}-rg" cx="0" cy="0" rx="62" ry="12" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.8"/>` : '';
  return `<g id="${id}"><g transform="translate(${r1(x)},${r1(y)}) scale(${r3(k)})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="${KHANDA.len}">
    ${ring}<g id="${id}-r" transform="rotate(${r1(o.rot || 0)})">${blade}${gleam}${plate}${hilt}</g></g></g>`;
};

// ---- the coast of the subcontinent (lat, lon), west to east round the peninsula; and Sri Lanka ----
// traced from public-domain outline maps at the scale of a phone map (a point every 1-2 degrees of coast); no borders of any kind.
const COAST = [
  [25.4, 66.0], [24.85, 66.95], [24.2, 67.4], [23.7, 68.2], [23.3, 68.6], [22.8, 69.2], [22.24, 68.97], [21.64, 69.6], [20.9, 70.37],
  [20.7, 71.0], [21.3, 72.0], [21.7, 72.3], [21.1, 72.65], [20.4, 72.83], [19.0, 72.8], [17.0, 73.3], [15.5, 73.8], [14.8, 74.1],
  [12.9, 74.8], [11.25, 75.77], [9.95, 76.25], [8.5, 76.95], [8.08, 77.55], [8.8, 78.15], [9.3, 79.1], [10.3, 79.85], [11.8, 79.8],
  [13.08, 80.3], [15.0, 80.05], [15.8, 81.0], [16.9, 82.25], [17.7, 83.3], [18.9, 84.6], [19.8, 85.83], [20.3, 86.7], [21.5, 87.0],
  [21.6, 88.2], [22.0, 89.0], [22.3, 90.3], [22.7, 91.4], [22.3, 91.8], [21.4, 92.0], [20.8, 92.3], [20.0, 93.0],
];
const LANKA = [[9.8, 80.1], [9.2, 80.9], [8.5, 81.25], [7.5, 81.8], [6.8, 81.85], [6.1, 81.0], [5.95, 80.5], [6.1, 80.1], [7.0, 79.85], [8.0, 79.75], [9.0, 79.9]];

// the sea over a campaign map M (from the kit's campaignMap): a tinted sea south of the coast, a pale shore line, wave marks
export const seaOf = (M, id, o = {}) => {
  const [lo0, lo1, la0] = M.box, P = (pts) => pts.map(([la, lo]) => M.pt(la, lo).join(',')).join(' L');
  const coast = `M${P(COAST)}`;
  const sea = `${coast} L${P([[la0 - 6, lo1 + 6], [la0 - 6, lo0 - 6], [COAST[0][0], lo0 - 6]])} Z`;
  const lanka = `M${P(LANKA)} Z`;
  const col = o.col || '#a9c4bc', shore = o.shore || '#d6e4d6', line = o.line || '#5a4a30';
  const waves = (o.waves || [[16, 66.5], [12, 69.5], [18.5, 89.0], [14.5, 86.5], [9.5, 72.5], [11.5, 88.5], [8.0, 84.0]]).map(([la, lo]) => {
    const [x, y] = M.pt(la, lo);
    return `<path d="M${r1(x - 26)},${r1(y)} q13,-10 26,0 t26,0" fill="none" stroke="#6f8f8a" stroke-width="4" stroke-linecap="round" opacity="0.7"/>`;
  }).join('');
  return `<g id="${id}"><path d="${sea}" fill="${col}"/><path d="${coast}" fill="none" stroke="${shore}" stroke-width="22" stroke-linejoin="round" opacity="0.7"/>
    <path d="${lanka}" fill="${o.land || '#c9b48a'}"/><path d="${lanka}" fill="none" stroke="${shore}" stroke-width="16" opacity="0.7"/>
    <path d="${coast}" fill="none" stroke="${line}" stroke-width="4" stroke-linejoin="round"/><path d="${lanka}" fill="none" stroke="${line}" stroke-width="4"/>${waves}</g>`;
};

// a light on the map (one of the five, not named yet): a soft glow, a bright core, and a ring that the scene expands
// Animate: <id> (opacity, the whole light), <id>-gl (the glow pulse), <id>-ring (attr r)
const mapLight = (id, x, y, k = 1) => `<g id="${id}" opacity="0"><g transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})">
    <circle id="${id}-gl" r="70" fill="url(#glowGold)"/><circle id="${id}-ring" r="20" fill="none" stroke="#fff2c0" stroke-width="4"/>
    <circle r="13" fill="#fff6d8" stroke="#c8901a" stroke-width="4"/><circle r="5" fill="#ffffff"/></g></g>`;
