// Promoted from 20261209-220500-guru-gobind-singh-ji new/chamkaur.mjs on 2026-12-10 by scripts/promote_blocks.py; pending approval (kit/blocks.json).
// The new drawings of the Chamkaur scene (the kit has no mud-brick wall seen from the roof, no hill under the garhi, no top-down garhi for the board,
// no bow, no scroll with a rising line of script, no kalgi standard, no crows, no torch post and no Sikh palette).
// Everything that stands has its foot on y = 0 of its own group (or on the base y it is given) and is sized against the height table:
// a jawan at k = 1 is 254 px tall (FIG('jawan', 1) = 1), a wall is 3-4 men, a gate about 1.6 men, a torch post a little over one man.
// The Sikh Gurus, the Sahibzade and the Panj Pyare are never drawn: a kalgi stands on its own staff and stands for the Sahibzade.
import { r1, r2, rng, OL, jawan, man, ik, SH, P } from '../../rig.mjs';
import { LEGEND } from '../../war.mjs';
import { fortJamrud } from '../../nalwa/props.mjs';
import { footing } from '../forts.mjs';

const JAWAN = 254;
const DIM = {
  wall: { men: 3 },                         // the roof stands about three men above the ground at the gate
  gate: { h: 1.6 * JAWAN },                 // a gate is 1.6 men tall at k = 1
  kalgi: { baseY: 0, h: 330 + 190 },        // a kalgi standard: staff 330 plus plume 190, a little over two men at k = 1
  spear: { baseY: 0, h: 400 },
  torch: { baseY: 0, h: 300 },
  desk: { baseY: 0, h: 250 },
  crow: { w: 70 },
};

// ---------------- the two sides of the board (the film's legend has only the Dogra and Himalayan sides) ----------------
export function sides() {
  LEGEND.sikh = { fill: '#f0902a', edge: '#b8243a', name: 'गढ़ी के सिख' };     // warm saffron with a crimson inner edge: the hero's side
  LEGEND.mughal = { fill: '#3a8a52', name: 'मुग़ल फ़ौज' };                    // one cool colour for the host
}

// ---------------- the Sikh palettes and the two soldier wrappers ----------------
const BASE = { skin: '#c98e64', skinSh: '#a8704a', armband: false, band: '#c9ccd6', shoe: '#3a2418', hw: 'pagriPlain', hair: '#1a1410', beard: '#1a1410', beardHi: '#3a3030',
  beardType: 'full', stache: 'plain', stacheCol: '#1a1410', lid: 5, browW: 8, neck: false };
export const SIKH = [
  { ...BASE, cloth: '#2a4a8a', clothSh: '#1f3a6a', border: '#e0b040', torso: '#2a4a8a', sleeve: '#2a4a8a', legs: '#e8e0cc', belt: '#e8902a', sash: '#e8902a', crown: '#1f3a8a', crownSh: '#142a66' },
  { ...BASE, cloth: '#efe6d0', clothSh: '#d6c8a8', border: '#2a4a8a', torso: '#efe6d0', sleeve: '#efe6d0', legs: '#efe6d0', belt: '#2a4a8a', sash: '#2a4a8a', crown: '#f0902a', crownSh: '#c8701a' },
  { ...BASE, cloth: '#e8902a', clothSh: '#c8701a', border: '#1f3a8a', torso: '#e8902a', sleeve: '#e8902a', legs: '#efe6d0', belt: '#1f3a8a', sash: '#1f3a8a', crown: '#1f3a8a', crownSh: '#142a66' },
];
export const sikhMan = (id, i, k, o = {}) => man(id, SIKH[i % 3], 'man', k, o);
const COAT = ['#2a4a8a', '#ece4d0', '#e8902a', '#33569a', '#d8d0bc'], CAP = ['#1f3a8a', '#f0902a', '#1f3a8a', '#f0902a', '#1f3a8a'];
export const sikh = (id, x, y, k, flip, weapon, i, o = {}) => jawan(id, x, y, k, flip, 'dogra', weapon, { coat: COAT[i % 5], capCol: CAP[(i + 2) % 5], phase: i % 2 === 1, ...o });
const MG_COAT = ['#3a5a3e', '#4a4a38', '#2f4a4a', '#5a4a3a', '#44603e'], MG_CAP = ['#e8e0d0', '#c8b8a0', '#d8ccb8', '#bcae94'];
export const mughal = (id, x, y, k, flip, weapon, i, o = {}) => jawan(id, x, y, k, flip, 'balti', weapon, { coat: MG_COAT[i % 5], capCol: MG_CAP[(i + 1) % 4], phase: i % 2 === 1, ...o });

// ranks: rows [[y, k, x0, n, dx], ...] (from denseRanks), one group per rank, make(id, row, i, x, y, k) draws a man
export function ranksOf(pre, rows, make) {
  return rows.map(([y, k, x0, n, dx], r) => `<g id="${pre}-r${r}">${[...Array(n)].map((_, i) => make(`${pre}-${r}-${i}`, r, i, r1(x0 + i * dx), y, k)).join('')}</g>`).join('');
}

// ---------------- the mud wall seen from the roof: a deck with a back parapet, a plastered face down to the ground, gates ----------------
// yTop = front edge of the deck (where the men's feet are, plus a little), base = where the wall meets the ground, gates [{ x, w, h }]
export function mudWall(id, o) {
  const { x0 = -500, x1 = 1600, yTop, base, deckD = 100, brick = '#b8865a', brickSh = '#946a44', top = '#c89868', gates = [], merlonH = 34, seed = 5, doors = true } = o;
  const R = rng(seed);
  let s = `<g id="${id}"><linearGradient id="${id}-sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a0c04" stop-opacity="0.3"/></linearGradient>`;
  s += `<rect x="${x0}" y="${yTop}" width="${x1 - x0}" height="${base - yTop}" fill="${brick}" class="ol"/>`;
  for (let i = 0; i < 9; i++) s += `<ellipse cx="${r1(x0 + R() * (x1 - x0))}" cy="${r1(yTop + 40 + R() * (base - yTop - 80))}" rx="${r1(70 + R() * 130)}" ry="${r1(24 + R() * 40)}" fill="${R() < 0.5 ? top : brickSh}" opacity="${r2(0.14 + R() * 0.14)}"/>`;
  for (let i = 0; i < 7; i++) { const px = x0 + R() * (x1 - x0), py = yTop + 60 + R() * Math.max(10, base - yTop - 160); s += `<rect x="${r1(px)}" y="${r1(py)}" width="${r1(60 + R() * 90)}" height="${r1(34 + R() * 50)}" rx="10" fill="${R() < 0.5 ? '#d8b080' : brickSh}" opacity="0.22"/>`; }
  for (let i = 0; i < 4; i++) { const px = x0 + 120 + R() * (x1 - x0 - 240), py = yTop + 70 + R() * Math.max(10, base - yTop - 220); s += `<path d="M${r1(px)},${r1(py)} l0,56 l18,0 l0,-56 Q${r1(px + 9)},${r1(py - 16)} ${r1(px)},${r1(py)} Z" fill="#2a1a10" class="ol" style="stroke-width:3"/>`; }
  let courses = '';
  for (let yy = yTop + 34, row = 0; yy < base; yy += 34, row++) {
    courses += `<path d="M${x0},${yy} L${x1},${yy}" stroke="${brickSh}" stroke-width="2.5" opacity="0.65"/>`;
    for (let x = x0 + (row % 2) * 70 + R() * 30; x < x1; x += 140) courses += `<path d="M${r1(x)},${yy - 34} L${r1(x)},${yy}" stroke="${brickSh}" stroke-width="2" opacity="0.5"/>`;
  }
  s += courses + `<rect x="${x0}" y="${yTop}" width="${x1 - x0}" height="${base - yTop}" fill="url(#${id}-sh)"/>`;
  // the deck: a lighter slab of beaten mud, its back edge crowned by the parapet
  s += `<path d="M${x0},${yTop} L${x1},${yTop} L${x1},${yTop - deckD} L${x0},${yTop - deckD} Z" fill="${top}" class="ol" style="stroke-width:3"/><path d="M${x0},${yTop - 4} L${x1},${yTop - 4}" stroke="#e8cc9c" stroke-width="5" opacity="0.8"/>`;
  for (let k = 1; k < 4; k++) s += `<path d="M${x0},${r1(yTop - (deckD * k) / 4)} L${x1},${r1(yTop - (deckD * k) / 4)}" stroke="${brickSh}" stroke-width="2" opacity="0.28"/>`;
  for (let x = x0 + 10; x < x1; x += 74) s += `<rect x="${x}" y="${yTop - deckD - merlonH}" width="44" height="${merlonH + 6}" fill="${top}" class="ol" style="stroke-width:3"/><path d="M${x + 4},${yTop - deckD - merlonH + 4} L${x + 40},${yTop - deckD - merlonH + 4}" stroke="#e8cc9c" stroke-width="3" opacity="0.7"/>`;
  for (const g of gates) {
    // a round-headed arch: the springing line sh is half a width under the apex, so the head is a true semicircle
    const arch = (a, b) => `M${a},${base} L${a},${r1(base - g.h + (b - a) / 2)} A${r1((b - a) / 2)},${r1((b - a) / 2)} 0 0 1 ${b},${r1(base - g.h + (b - a) / 2)} L${b},${base} Z`;
    const l = g.x - g.w / 2, r = g.x + g.w / 2;
    s += `<path d="${arch(l - 18, r + 18)}" fill="${brickSh}" class="ol"/><path d="${arch(l, r)}" fill="#2a1a10" class="ol"/>`;
    if (doors) {
      s += `<path d="${arch(l + 8, r - 8)}" fill="#7a4a24" class="ol" style="stroke-width:3"/><path d="M${g.x},${r1(base - g.h + 10)} L${g.x},${base}" stroke="#2a1a10" stroke-width="5"/>`;
      for (const f of [0.22, 0.44, 0.66, 0.88]) s += `<path d="M${r1(l + 8 + (g.w - 16) * f / 2)},${r1(base - g.h * 0.72)} L${r1(l + 8 + (g.w - 16) * f / 2)},${base}" stroke="#5a3418" stroke-width="3"/><path d="M${r1(r - 8 - (g.w - 16) * f / 2)},${r1(base - g.h * 0.72)} L${r1(r - 8 - (g.w - 16) * f / 2)},${base}" stroke="#5a3418" stroke-width="3"/>`;
      s += `<path d="M${l + 8},${r1(base - g.h * 0.42)} L${r - 8},${r1(base - g.h * 0.42)} M${l + 8},${r1(base - g.h * 0.16)} L${r - 8},${r1(base - g.h * 0.16)}" stroke="#4a2a14" stroke-width="9"/><circle cx="${g.x - 20}" cy="${r1(base - g.h * 0.3)}" r="8" fill="#e0b040" class="ol" style="stroke-width:2"/><circle cx="${g.x + 20}" cy="${r1(base - g.h * 0.3)}" r="8" fill="#e0b040" class="ol" style="stroke-width:2"/>`;
    }
  }
  s += `<path d="M${x0},${base + 8} L${x1},${base + 8}" stroke="rgba(24,14,8,0.34)" stroke-width="22" stroke-linecap="round"/></g>`;
  return s;
}

// ---------------- the garhi on its low hill: earth mound, plinth, the Jamrud-family fort standing on it ----------------
// returns { svg, roof } where roof gives the y of the wall top, the bastion roofs and the burj roof (world coordinates)
export function garhiHill(id, cx, base, k, o = {}) {
  const half = 500 * k, soil = o.soil || '#8a6a48', soilHi = o.soilHi || '#a8825a', soilSh = o.soilSh || '#6a4e34', fieldY = o.fieldY ?? base + 150;
  const prof = [[cx - half - 520, fieldY + 24], [cx - half - 250, fieldY + 4], [cx - half - 80, base + 60], [cx - half - 22, base + 2], [cx - half, base], [cx + half, base], [cx + half + 22, base + 2], [cx + half + 80, base + 60], [cx + half + 250, fieldY + 4], [cx + half + 520, fieldY + 24]];
  const poly = `M${prof.map((p) => p.map(r1).join(',')).join(' L')} L${r1(prof[prof.length - 1][0])},${fieldY + 400} L${r1(prof[0][0])},${fieldY + 400} Z`;
  const R = rng(o.seed || 31);
  let tufts = '';
  for (let i = 0; i < 16; i++) { const x = cx - half - 360 + R() * (2 * half + 720), side = x < cx - half || x > cx + half; if (!side) continue; const gy = prof.reduce((a, p, j) => (j && x <= p[0] && x >= prof[j - 1][0] ? prof[j - 1][1] + ((p[1] - prof[j - 1][1]) * (x - prof[j - 1][0])) / (p[0] - prof[j - 1][0] || 1) : a), fieldY); tufts += `<path d="M${r1(x)},${r1(gy + 10)} l-5,-22 M${r1(x)},${r1(gy + 10)} l1,-26 M${r1(x)},${r1(gy + 10)} l7,-20" stroke="#6a6a3a" stroke-width="4" stroke-linecap="round"/>`; }
  const svg = `<g id="${id}-hill"><path d="${poly}" fill="${soil}" class="ol"/><path d="M${r1(cx + half)},${base} L${r1(cx + half + 80)},${base + 60} L${r1(cx + half + 250)},${fieldY + 4} L${r1(cx + half + 520)},${fieldY + 24} L${r1(cx + half + 520)},${fieldY + 400} L${r1(cx + half - 60)},${fieldY + 400} Z" fill="${soilSh}" opacity="0.55"/>
      <path d="M${r1(cx - half - 22)},${base + 6} L${r1(cx - half - 80)},${base + 62} L${r1(cx - half - 250)},${fieldY + 8}" fill="none" stroke="${soilHi}" stroke-width="10" stroke-linecap="round" opacity="0.7"/>${tufts}
      ${footing(prof, cx - half, cx + half, base, { wall: o.wall || '#a07a54', dark: o.dark || '#7a5a3c', ledge: 14, id: `${id}-fp` })}
      ${fortJamrud(id, cx, base, k)}</g>`;
  return { svg, roof: { wall: r1(base - 300 * k), bastion: r1(base - 362 * k), burj: r1(base - 560 * k), left: r1(cx - half), right: r1(cx + half), cx, base } };
}

// ---------------- the garhi from above, for the board: a mud compound with four corner bastions and a gate on its north side ----------------
export function garhiTop(id, cx, cy, w, h, o = {}) {
  const x0 = cx - w / 2, y0 = cy - h / 2, x1 = cx + w / 2, y1 = cy + h / 2, t = 26, g = o.gate || 70;
  const bast = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([bx, by]) => `<circle cx="${bx}" cy="${by}" r="40" fill="#9a7650" stroke="${OL}" stroke-width="5"/><circle cx="${bx}" cy="${by}" r="26" fill="#b8905e"/>`).join('');
  const hut = (hx, hy, hw, hh) => `<rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" rx="4" fill="#7a5a3a" stroke="${OL}" stroke-width="3"/><rect x="${hx + 6}" y="${hy + 6}" width="${hw - 12}" height="${hh - 12}" fill="#9a7a52"/>`;
  return `<g id="${id}" data-k="prop cut-ok"><ellipse cx="${cx + 10}" cy="${cy + 14}" rx="${w / 2 + 60}" ry="${h / 2 + 50}" fill="rgba(30,16,8,0.22)"/>
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="10" fill="#9a7650" stroke="${OL}" stroke-width="6"/>
    <rect x="${x0 + t}" y="${y0 + t}" width="${w - 2 * t}" height="${h - 2 * t}" fill="#d0b080" stroke="${OL}" stroke-width="3"/>
    ${hut(x0 + t + 14, y0 + t + 14, 70, 52)}${hut(x1 - t - 84, y1 - t - 70, 70, 52)}
    <rect x="${cx - g / 2}" y="${y0 - 4}" width="${g}" height="${t + 8}" fill="#d0b080"/><path d="M${cx - g / 2},${y0 - 4} L${cx - g / 2 - 22},${y0 - 30} M${cx + g / 2},${y0 - 4} L${cx + g / 2 + 22},${y0 - 30}" stroke="#5a3418" stroke-width="12" stroke-linecap="round"/>
    ${bast}</g>`;
}

// ---------------- a kalgi on its staff: a gold plume on a jewelled cap, a soft light round it (it stands for a Sahibzada; no figure) ----------------
// the group's origin is where the staff meets the ground; its own transform is translate(x,y) scale(k) so it can be moved with an attr tween
export function kalgiStaff(id, x, y, k) {
  const H = 330;
  const feather = (a, len, w, col) => `<path d="M0,${-H - 22} C${r1(-w)},${r1(-H - 22 - len * 0.45)} ${r1(-w * 0.7 + a)},${r1(-H - 22 - len * 0.85)} ${r1(a)},${r1(-H - 22 - len)} C${r1(w * 0.9 + a * 0.6)},${r1(-H - 22 - len * 0.7)} ${r1(w * 0.6)},${r1(-H - 22 - len * 0.35)} 0,${-H - 22} Z" fill="${col}" class="ol" style="stroke-width:3"/>`;
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok"><ellipse cx="0" cy="4" rx="54" ry="10" fill="rgba(24,14,8,0.4)"/>
    <circle id="${id}-gl" cx="0" cy="${-H - 90}" r="250" fill="url(#glowGold)" opacity="0.95"/>
    <path d="M-34,2 L-20,-30 L20,-30 L34,2 Z" fill="#6a4a2a" class="ol" style="stroke-width:3"/>
    <rect x="-6" y="${-H}" width="12" height="${H - 28}" rx="4" fill="#5a3a1e" class="ol" style="stroke-width:3"/>
    ${[-70, -150, -230].map((yy) => `<rect x="-9" y="${yy}" width="18" height="12" rx="4" fill="#e0b040" class="ol" style="stroke-width:2"/>`).join('')}
    ${feather(-46, 150, 36, '#e8b030')}${feather(46, 150, 36, '#e8b030')}${feather(0, 196, 32, '#f6d060')}
    <path d="M-14,${-H} L14,${-H} L22,${-H - 26} L-22,${-H - 26} Z" fill="#e0b040" class="ol" style="stroke-width:3"/>
    <path d="M0,${-H - 40} Q-8,${-H - 100} -2,${-H - 170} M-14,${-H - 36} Q-34,${-H - 90} -34,${-H - 130} M14,${-H - 36} Q34,${-H - 90} 34,${-H - 130}" fill="none" stroke="#fff3c0" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/>
    <ellipse cx="0" cy="${-H - 14}" rx="9" ry="12" fill="#c8283a" class="ol" style="stroke-width:2"/></g>`;
}
// a steel spear standing upright beside the first kalgi, a glint on its head
export function steelSpear(id, x, y, k) {
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok"><ellipse cx="0" cy="4" rx="30" ry="8" fill="rgba(24,14,8,0.4)"/>
    <rect x="-5" y="-400" width="10" height="400" rx="3" fill="#6a4a2a" class="ol" style="stroke-width:3"/>
    <path d="M-16,-396 L0,-470 L16,-396 L6,-384 L-6,-384 Z" fill="#e4e9f2" class="ol" style="stroke-width:3"/><path d="M0,-462 L0,-392" stroke="#9aa6b8" stroke-width="3"/>
    <rect x="-9" y="-392" width="18" height="14" rx="4" fill="#e0b040" class="ol" style="stroke-width:2"/>
    <path id="${id}-gl" d="M0,-478 L5,-462 L22,-458 L5,-454 L0,-438 L-5,-454 L-22,-458 L-5,-462 Z" fill="#ffffff" opacity="0.9"/></g>`;
}

// ---------------- a bow, and the archer who draws it (a jawan with an empty weapon hand and a bow laid over him) ----------------
// aim: the man faces right and draws; carry: he holds the bow upright in the hanging hand. Ids: <id>-bw (bow), -s0 (string drawn, arrow nocked), -s1 (string loose)
function archer(id, x, y, k, i, o = {}) {
  const aim = !o.carry, fl = o.flip ? -1 : 1;
  const j = sikh(id, x, y, k, !!o.flip, 'none', i, aim ? { pose: -88, poseL: -78 } : { pose: 6, poseL: 12 });
  const wood = `fill="none" stroke="${OL}" stroke-width="14" stroke-linecap="round"`, woodIn = `fill="none" stroke="#7a4a24" stroke-width="7" stroke-linecap="round"`;
  const bow = aim
    ? `<path d="M124,-292 Q196,-167 124,-42" ${wood}/><path d="M124,-292 Q196,-167 124,-42" ${woodIn}/><g id="${id}-s0"><path d="M124,-292 L38,-160 L124,-42" fill="none" stroke="#efe6cc" stroke-width="3"/><path d="M38,-160 L186,-166" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M38,-160 L186,-166" stroke="#d8c8a0" stroke-width="4" stroke-linecap="round"/><path d="M186,-174 L212,-166 L186,-158 Z" fill="#dfe4ee" class="ol" style="stroke-width:2"/></g><path id="${id}-s1" d="M124,-292 L124,-42" fill="none" stroke="#efe6cc" stroke-width="3" opacity="0"/>`
    : `<path d="M58,-232 Q118,-110 58,12" ${wood}/><path d="M58,-232 Q118,-110 58,12" ${woodIn}/><path d="M58,-232 L58,12" fill="none" stroke="#efe6cc" stroke-width="3"/>`;
  return `${j}<g transform="translate(${r1(x)},${r1(y)}) scale(${r2(fl * k)},${r2(k)})" id="${id}-bw">${bow}</g>`;
}
// an arrow in flight along angle a (degrees, 0 = right), invisible until its tween starts; move it with the id
export const shaft = (id, x, y, a, len = 96) => `<g id="${id}" opacity="0"><g transform="translate(${r1(x)},${r1(y)}) rotate(${a})"><path d="M0,0 L${len},0" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M0,0 L${len},0" stroke="#d8c8a0" stroke-width="4"/><path d="M${len},-9 L${len + 24},0 L${len},9 Z" fill="#dfe4ee" class="ol" style="stroke-width:2"/><path d="M0,0 L-16,-10 M0,0 L-16,10 M12,0 L-4,-10 M12,0 L-4,10" stroke="#f0e8d8" stroke-width="3"/></g></g>`;

// a ladder leaning on the wall face, its top at (x, yTop), leaning out to the left by lean px per 100 down
export function ladder(id, x, yTop, len, lean = 12) {
  const dx = (len * lean) / 100, rails = [-24, 24].map((o) => `<path d="M${x + o},${yTop - 40} L${r1(x + o - dx)},${yTop + len}" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M${x + o},${yTop - 40} L${r1(x + o - dx)},${yTop + len}" stroke="#8a5a2a" stroke-width="8" stroke-linecap="round"/>`).join('');
  let rungs = '';
  for (let yy = yTop; yy < yTop + len; yy += 44) { const f = (yy - yTop) / len; rungs += `<path d="M${r1(x - 24 - dx * f)},${yy} L${r1(x + 24 - dx * f)},${yy}" stroke="#6a4420" stroke-width="7" stroke-linecap="round"/>`; }
  return `<g id="${id}" data-k="prop cut-ok">${rails}${rungs}</g>`;
}

// ---------------- the low desk, the open scroll, and the gold line of script that rises from it ----------------
// the desk top is y; the scroll lies on it, centred on x; k scales both (a scroll about two thirds of a man across at k = 1)
export function deskScroll(id, x, y, k) {
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok">
    <ellipse cx="0" cy="272" rx="440" ry="22" fill="rgba(0,0,0,0.42)"/>
    <path d="M-340,0 L340,0 L322,48 L-322,48 Z" fill="#6a3e1e" class="ol"/><path d="M-340,0 L340,0" stroke="#a8743c" stroke-width="8"/>
    <path d="M-300,48 L-330,260 L-290,260 L-262,48 Z M300,48 L330,260 L290,260 L262,48 Z" fill="#5a3418" class="ol"/>
    <path d="M-262,150 L262,150" stroke="#5a3418" stroke-width="16"/>
    <path d="M-264,-6 L-232,-100 L232,-100 L264,-6 Z" fill="#efe0b8" class="ol"/><path d="M-250,-14 L-224,-90 L224,-90 L250,-14" fill="none" stroke="#d6c28e" stroke-width="3"/>
    ${[-74, -58, -42, -28].map((yy, i) => `<path d="M${-210 + i * 8},${yy} L${210 - i * 8},${yy}" stroke="#6a4a2a" stroke-width="5" stroke-dasharray="${[14, 22, 10, 30][i % 4]} 7 ${[26, 9, 18, 12][i % 4]} 9" opacity="0.8" stroke-linecap="round"/>`).join('')}
    <rect x="-296" y="-112" width="50" height="116" rx="22" fill="#d8b878" class="ol"/><rect x="246" y="-112" width="50" height="116" rx="22" fill="#d8b878" class="ol"/>
    <circle cx="-271" cy="-112" r="17" fill="#e0b040" class="ol" style="stroke-width:3"/><circle cx="271" cy="-112" r="17" fill="#e0b040" class="ol" style="stroke-width:3"/>
    <circle cx="-271" cy="4" r="17" fill="#e0b040" class="ol" style="stroke-width:3"/><circle cx="271" cy="4" r="17" fill="#e0b040" class="ol" style="stroke-width:3"/></g>`;
}
// a line of calligraphic marks rising in an arc above (cx, cy): not any real text, only the look of a line of Persian script in gold
export function goldScript(id, cx, cy, n = 8, seed = 9) {
  const R = rng(seed);
  let s = `<g id="${id}" filter="url(#ghostGold)"><ellipse cx="${cx}" cy="${cy - 40}" rx="330" ry="120" fill="url(#glowGold)" opacity="0.55"/>`;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), x = cx + 270 - f * 540, y = cy - 40 - Math.sin(f * Math.PI) * 110 - f * 40, w = 66 + R() * 50;
    s += `<g id="${id}-g${i}" opacity="0"><g transform="translate(${r1(x - w / 2)},${r1(y)}) rotate(${r1(-6 + f * 12)})"><path id="${id}-p${i}" d="M${r1(w)},0 C${r1(w * 0.82)},-30 ${r1(w * 0.56)},-30 ${r1(w * 0.46)},-6 S${r1(w * 0.2)},20 0,4" fill="none" stroke="#f8d060" stroke-width="12" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/><path d="M${r1(w * 0.9)},26 Q${r1(w * 0.5)},40 ${r1(w * 0.05)},26" fill="none" stroke="#f8d060" stroke-width="7" stroke-linecap="round"/><circle cx="${r1(w * 0.5)}" cy="-50" r="9" fill="#fff4c0"/></g></g>`;
  }
  return s + '</g>';
}
// a moth: two wings and a body, group <id> is what the scene moves
export const moth = (id, x, y) => `<g id="${id}"><g transform="translate(${x},${y})"><path d="M0,0 C-14,-16 -26,-6 -20,6 C-12,8 -4,6 0,0 Z M0,0 C14,-16 26,-6 20,6 C12,8 4,6 0,0 Z" fill="#e8dcc0" stroke="${OL}" stroke-width="2"/><ellipse cx="0" cy="2" rx="3" ry="8" fill="#4a3a2a"/></g></g>`;

// ---------------- crows: group <id> is moved by the scene, the wings <id>-wl / <id>-wr flap ----------------
export function crow(id, x, y, k) {
  return `<g id="${id}"><g transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})"><g id="${id}-wl"><path d="M0,0 C-12,-20 -34,-26 -58,-8 C-38,-12 -18,-4 0,8 Z" fill="#161214" stroke="#0a0608" stroke-width="2"/></g><g id="${id}-wr"><path d="M0,0 C12,-20 34,-26 58,-8 C38,-12 18,-4 0,8 Z" fill="#161214" stroke="#0a0608" stroke-width="2"/></g><ellipse cx="0" cy="6" rx="12" ry="8" fill="#161214"/><circle cx="12" cy="2" r="5" fill="#161214"/><path d="M16,2 L25,4 L16,6 Z" fill="#3a3430"/></g></g>`;
}

// ---------------- a torch post: a pole planted in the ground with a cresset and a flame (the scene flickers #<id> .fl) ----------------
export function torchPost(id, x, y, k) {
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok"><ellipse cx="0" cy="4" rx="40" ry="9" fill="rgba(24,14,8,0.4)"/>
    <circle cx="0" cy="-330" r="190" fill="url(#lampG)" opacity="0.85"/>
    <rect x="-6" y="-300" width="12" height="300" rx="3" fill="#5a3a1e" class="ol" style="stroke-width:3"/>
    <path d="M-26,-296 L26,-296 L16,-270 L-16,-270 Z" fill="#4a4a50" class="ol" style="stroke-width:3"/>
    <g transform="translate(0,-296) scale(0.34)"><g class="fl"><path d="M-110,0 C-130,-80 -70,-120 -80,-210 C-40,-150 -20,-170 -20,-260 C20,-190 50,-170 40,-240 C100,-170 110,-90 110,0 Z" fill="url(#flameG)"/><path d="M-70,0 C-80,-60 -40,-90 -40,-150 C-10,-110 10,-120 10,-180 C40,-130 70,-90 70,0 Z" fill="#ffb84a"/><path d="M-36,0 C-40,-40 -16,-60 -10,-100 C6,-70 30,-50 34,0 Z" fill="#fff1c2"/></g></g></g>`;
}

// ---------------- long flat cloud streaks with a lit rim (the kit's cloudBank is a row of round bubbles) ----------------
export function cloudStreaks(seed, y, n, o = {}) {
  const R = rng(seed), x0 = o.x0 ?? -400, x1 = o.x1 ?? 1500, col = o.col || '#7a5a86', hi = o.hi || '#e8a07c', op = o.op ?? 0.9;
  let s = '';
  for (let i = 0; i < n; i++) {
    const cx = x0 + ((x1 - x0) * (i + R() * 0.8)) / n, cy = y + (R() - 0.5) * (o.h || 120), rx = (o.rx || 230) * (0.6 + R() * 0.9), ry = rx * (0.07 + R() * 0.06);
    s += `<ellipse cx="${r1(cx - 8)}" cy="${r1(cy - ry * 0.5)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${hi}" opacity="${r2(op * 0.55)}"/><ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${col}" opacity="${op}"/><ellipse cx="${r1(cx + rx * 0.3)}" cy="${r1(cy + ry * 1.7)}" rx="${r1(rx * 0.6)}" ry="${r1(ry * 0.6)}" fill="${col}" opacity="${r2(op * 0.7)}"/>`;
  }
  return s;
}

// ---------------- far land: a village and kikar trees as flat silhouettes, rooted on y ----------------
export function farVillage(seed, y, x0, x1, col, k = 1) {
  const R = rng(seed);
  let s = '';
  for (let x = x0; x < x1; x += (70 + R() * 120) * k) {
    if (R() < 0.45) { const w = (46 + R() * 40) * k, h = (30 + R() * 22) * k; s += `<path d="M${r1(x)},${y} L${r1(x)},${r1(y - h)} L${r1(x + w * 0.5)},${r1(y - h - 12 * k)} L${r1(x + w)},${r1(y - h)} L${r1(x + w)},${y} Z" fill="${col}"/>`; x += w; }
    else { const h = (90 + R() * 80) * k, w = h * (0.7 + R() * 0.3); s += `<path d="M${r1(x - 3 * k)},${y} L${r1(x - 2 * k)},${r1(y - h * 0.5)} L${r1(x + 2 * k)},${r1(y - h * 0.5)} L${r1(x + 3 * k)},${y} Z" fill="${col}"/><circle cx="${r1(x - w * 0.22)}" cy="${r1(y - h * 0.62)}" r="${r1(h * 0.26)}" fill="${col}"/><circle cx="${r1(x + w * 0.2)}" cy="${r1(y - h * 0.66)}" r="${r1(h * 0.3)}" fill="${col}"/><circle cx="${x}" cy="${r1(y - h * 0.82)}" r="${r1(h * 0.24)}" fill="${col}"/>`; }
  }
  return s;
}

// ---------------- a small light going through the dark fields: a flame, a glow and the pool of light it throws on the ground ----------------
// the group's origin is the ground under the flame; its own transform is translate(x,y) scale(k) so it moves with an attr tween
export function groundLight(id, x, y, k) {
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok"><ellipse cx="0" cy="6" rx="130" ry="20" fill="rgba(255,190,100,0.28)"/><ellipse cx="0" cy="6" rx="64" ry="10" fill="rgba(255,214,140,0.4)"/>
    <circle cx="0" cy="-34" r="120" fill="url(#lampG)" opacity="0.9"/><path d="M-14,-12 L14,-12 L10,-34 L-10,-34 Z" fill="#6a4a2a" class="ol" style="stroke-width:2"/><g class="fl"><path d="M0,-34 C-9,-48 -4,-64 0,-74 C5,-64 9,-48 0,-34 Z" fill="#ffd36a"/><path d="M0,-36 C-4,-46 -1,-56 0,-62 C2,-56 4,-46 0,-36 Z" fill="#fff6d0"/></g></g>`;
}
