// Promoted from 20261209-220500-guru-gobind-singh-ji new/guru.mjs on 2026-12-10 by scripts/promote_blocks.py; pending approval (kit/blocks.json).
// New drawings for the guru scene that the kit lacks. Every drawing stands on the ground line y it is given (data-base) and its
// sizes follow the men at that depth: k is the jawan scale (a man is MAN = 254 px tall at k = 1, FIG('jawan', k)).
import { OL, r1, rng } from '../../rig.mjs';
import { groundAt, lowestGround } from '../forts.mjs';

export const MAN = 254;

// ---- a clay lamp (diya), or with o.big a tall brass lamp on a stand: base on y; flame group <id>-fl (class fl inside), glow <id>-gl ----
// unlit when o.lit is false: the scene lights it by fading <id>-fl and <id>-gl in
export const diya = (id, x, y, k, o = {}) => {
  const lit = o.lit ? 1 : 0, big = !!o.big, lift = big ? 46 : 0, body = big ? '#d8a830' : '#c8683a', dark = big ? '#9a7418' : '#8a4222', hi = big ? '#f6dc7a' : '#e8905a';
  const fs = big ? 1.9 : 1;
  const stand = big ? `<path d="M-46,0 L46,0 L38,-14 L-38,-14 Z" fill="${body}" class="ol" style="stroke-width:3"/><path d="M-9,-14 L-6,-${lift} L6,-${lift} L9,-14 Z" fill="${body}" class="ol" style="stroke-width:3"/><path d="M-30,-${lift - 4} Q-34,-${lift + 6} -22,-${lift + 8} L22,-${lift + 8} Q34,-${lift + 6} 30,-${lift - 4} Z" fill="${dark}" class="ol" style="stroke-width:3"/>` : '';
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="${big ? 190 : 120}">
    <circle id="${id}-gl" cx="0" cy="${-52 - lift}" r="${big ? 230 : 120}" fill="url(#lampG)" opacity="${lit}"/>
    <ellipse cx="0" cy="3" rx="${big ? 54 : 42}" ry="7" fill="rgba(24,14,8,.38)"/>
    ${stand}
    <g transform="translate(0,${-lift})"><path d="M-36,-6 Q-38,-32 0,-36 Q38,-32 36,-6 Q0,8 -36,-6 Z" fill="${body}" class="ol"/>
      <path d="M-30,-14 Q0,-8 30,-14" fill="none" stroke="${hi}" stroke-width="4" opacity="0.7"/>
      <path d="M28,-26 Q50,-30 54,-46 Q42,-30 26,-16 Z" fill="${body}" class="ol" style="stroke-width:3"/>
      <ellipse cx="0" cy="-34" rx="27" ry="6" fill="#4a2210"/>
      <g transform="translate(0,-35) scale(${fs})"><g id="${id}-fl" opacity="${lit}"><g class="fl">
        <path d="M-16,0 C-24,-26 -6,-44 0,-76 C8,-44 24,-26 16,0 Z" fill="url(#flameG)"/>
        <path d="M-8,0 C-12,-14 -2,-26 0,-44 C4,-26 12,-14 8,0 Z" fill="#fff1c2"/></g></g></g></g>
  </g>`;
};

// ---- a long stone ledge: the top slab is at yTop, the front face stands on the ground y = yTop + h ----
export const ledge = (x0, x1, yTop, h, o = {}) => {
  const stone = o.stone || '#a8967c', dark = o.dark || '#6e5e4a', top = o.top || '#c8b698', yb = yTop + h;
  let courses = '', joints = '';
  for (let yy = yTop + h / 3; yy < yb - 4; yy += h / 3) courses += `<path d="M${x0},${r1(yy)} L${x1},${r1(yy)}" stroke="${dark}" stroke-width="4" opacity="0.7"/>`;
  let row = 0;
  for (let yy = yTop; yy < yb - 4; yy += h / 3, row++) for (let xx = x0 + (row % 2 ? 90 : 20); xx < x1; xx += 180) joints += `<path d="M${xx},${r1(yy)} L${xx},${r1(yy + h / 3)}" stroke="${dark}" stroke-width="4" opacity="0.7"/>`;
  return `<g data-k="prop cut-ok" data-base="${yb}" data-h="${h}">
    <path d="M${x0},${yb + 10} L${x1},${yb + 10}" stroke="rgba(18,10,6,.45)" stroke-width="30" stroke-linecap="round"/>
    <rect x="${x0}" y="${yTop}" width="${x1 - x0}" height="${h}" fill="${stone}" class="ol"/>${courses}${joints}
    <path d="M${x0},${yTop - 22} L${x1},${yTop - 22} L${x1 + 14},${yTop} L${x0 - 14},${yTop} Z" fill="${top}" class="ol" style="stroke-width:4"/>
    <path d="M${x0},${yTop - 18} L${x1},${yTop - 18}" stroke="rgba(255,255,255,.35)" stroke-width="4"/>
  </g>`;
};

// ---- the small saffron-draped seat (gaddi): low wooden plinth, saffron cloth over it, a bolster, a folded cloth; base on y ----
export const gaddi = (id, x, y, k) => `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop" data-base="${r1(y)}" data-h="106">
    <ellipse cx="0" cy="3" rx="138" ry="13" fill="rgba(24,14,8,.38)"/>
    <path d="M-104,0 L104,0 L104,-24 L-104,-24 Z" fill="#5a3218" class="ol"/>
    <path d="M-104,-24 L104,-24" stroke="#e0b040" stroke-width="5"/><path d="M-84,-8 L-84,-20 M-28,-8 L-28,-20 M28,-8 L28,-20 M84,-8 L84,-20" stroke="#e0b040" stroke-width="4"/>
    <path d="M-96,-24 Q0,-36 96,-24 L90,-70 Q0,-84 -90,-70 Z" fill="#f0902a" class="ol"/>
    <path d="M-96,-24 L-110,-4 Q0,10 110,-4 L96,-24 Z" fill="#e07a1a" class="ol" style="stroke-width:3"/>
    <path d="M-70,-30 L-76,-60 M-30,-32 L-34,-64 M10,-32 L8,-66 M52,-30 L56,-62" stroke="#b8601a" stroke-width="4" opacity="0.7"/>
    <path d="M-106,-6 L106,-6" stroke="#f6d060" stroke-width="5" stroke-dasharray="3 7" stroke-linecap="round"/>
    <path d="M-80,-72 Q-84,-102 -56,-104 L56,-104 Q84,-102 80,-72 Q0,-62 -80,-72 Z" fill="#f6a838" class="ol"/>
    <path d="M-64,-98 Q0,-90 64,-98" stroke="#d8801a" stroke-width="4" fill="none"/>
    <path d="M-50,-74 L50,-74 L46,-88 L-46,-88 Z" fill="#f8c060" class="ol" style="stroke-width:3"/>
  </g>`;

// ---- the raised cushion seat of the Mughal hall (stone dais, carpet, cushion and bolsters): empty; base on y, 640 k wide ----
export const takhtSeat = (id, x, y, k) => `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop" data-base="${r1(y)}" data-h="236">
    <ellipse cx="0" cy="4" rx="372" ry="18" fill="rgba(24,14,8,.4)"/>
    <rect x="-330" y="-54" width="660" height="54" fill="#ece2cc" class="ol"/>
    <rect x="-296" y="-108" width="592" height="54" fill="#f4ecd8" class="ol"/>
    ${[-240, -80, 80, 240].map((cx) => `<path d="M${cx - 50},-60 L${cx - 50},-90 Q${cx},-110 ${cx + 50},-90 L${cx + 50},-60 Z" fill="#8a2a30" stroke="#c9a040" stroke-width="4"/>`).join('')}
    <path d="M-330,-54 L330,-54" stroke="#c9a040" stroke-width="5"/>
    <path d="M-290,-112 L290,-112 L300,-126 L-300,-126 Z" fill="#7a1e2c" class="ol" style="stroke-width:4"/>
    <path d="M-290,-112 L290,-112" stroke="#e0b040" stroke-width="5"/>
    <path d="M-170,-126 Q-180,-186 -130,-196 L130,-196 Q180,-186 170,-126 Z" fill="#2e6a4a" class="ol"/>
    <path d="M-150,-134 L150,-134" stroke="#e0b040" stroke-width="5"/><path d="M-120,-150 Q0,-160 120,-150 M-110,-172 Q0,-182 110,-172" stroke="#e0b040" stroke-width="3" fill="none" opacity="0.7"/>
    <path d="M-250,-126 Q-262,-160 -230,-168 Q-196,-166 -190,-126 Z" fill="#2e6a4a" class="ol"/><path d="M250,-126 Q262,-160 230,-168 Q196,-166 190,-126 Z" fill="#2e6a4a" class="ol"/>
    <path d="M-224,-138 L-194,-138 M194,-138 L224,-138" stroke="#e0b040" stroke-width="4"/>
  </g>`;

// ---- the farman on the cushion with the seal coming down on it (a hand in a white sleeve, no face) ----
// (x, y) is the middle of the paper on the cushion top; <id>-stamp is the stamp group (tween y), <id>-mark the red impression
export const farman = (id, x, y, k) => `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${k})"><g data-k="prop" data-base="${r1(y)}" data-h="60">
    <path d="M-132,-2 L120,-10 L150,26 L-100,36 Z" fill="rgba(24,14,8,.28)" transform="translate(6,8)"/>
    <path d="M-130,-6 L118,-14 L146,20 L-98,30 Z" fill="#f6ead0" class="ol"/>
    ${[0, 1, 2, 3].map((i) => `<path d="M${-104 + i * 7},${r1(-0 + i * 8)} Q${-40 + i * 7},${r1(-8 + i * 8)} ${20 + i * 5},${r1(-8 + i * 8)} T${100 + i * 4},${r1(-12 + i * 8)}" stroke="#6a5a3a" stroke-width="3" fill="none" stroke-dasharray="14 5 4 6" stroke-linecap="round"/>`).join('')}
    <path d="M-130,-6 L-98,30" stroke="#c8a860" stroke-width="5"/><path d="M118,-14 L146,20" stroke="#c8a860" stroke-width="5"/>
    <ellipse cx="-72" cy="14" rx="26" ry="11" fill="#a8201a" opacity="0" id="${id}-mark"/></g>
    <g transform="translate(-72,14)"><g id="${id}-stamp">
      <g transform="translate(0,-84) rotate(-58)">
        <path d="M14,-30 L1900,-44 L1900,52 L14,30 Z" fill="#f4f0e6" class="ol"/>
        <path d="M120,-30 Q146,0 120,32 M300,-34 Q326,0 300,36 M520,-38 Q544,0 520,40" fill="none" stroke="#d8d0bc" stroke-width="5"/>
        <path d="M14,-30 L56,-32 L56,32 L14,30 Z" fill="#e0b040" class="ol" style="stroke-width:3"/>
      </g>
      <rect x="-9" y="-112" width="18" height="86" rx="6" fill="#c9a040" class="ol" style="stroke-width:3"/>
      <circle cx="0" cy="-120" r="14" fill="#e0b84a" class="ol" style="stroke-width:3"/>
      <path d="M-30,-26 L30,-26 L26,-4 L-26,-4 Z" fill="#c9a040" class="ol" style="stroke-width:3"/>
      <ellipse cx="0" cy="-4" rx="26" ry="7" fill="#a8201a"/>
      <ellipse cx="-4" cy="-84" rx="32" ry="26" fill="#cf9870" class="ol" style="stroke-width:3"/>
      <path d="M-26,-96 Q-12,-100 0,-96 M-28,-84 Q-12,-88 2,-84 M-26,-72 Q-12,-76 0,-72" stroke="#8a5a38" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <ellipse cx="-30" cy="-100" rx="12" ry="8" fill="#cf9870" class="ol" style="stroke-width:3"/>
    </g></g>
  </g>`;

// ---- a Mughal arcade: three cusped arches with a deep recess, on the floor line y (the hall wall behind it) ----
export const arcade = (id, y, top = 760) => {
  const cs = [190, 540, 890], h = y - top;
  const arch = (cx) => `<path d="M${cx - 150},${y} L${cx - 150},${top + 230} Q${cx - 150},${top + 90} ${cx},${top} Q${cx + 150},${top + 90} ${cx + 150},${top + 230} L${cx + 150},${y} Z" fill="#efe2c4" class="ol"/>
    <path d="M${cx - 112},${y} L${cx - 112},${top + 250} Q${cx - 112},${top + 140} ${cx},${top + 84} Q${cx + 112},${top + 140} ${cx + 112},${top + 250} L${cx + 112},${y} Z" fill="#2c2a52"/>
    <path d="M${cx - 112},${top + 250} Q${cx - 112},${top + 140} ${cx},${top + 84} Q${cx + 112},${top + 140} ${cx + 112},${top + 250}" fill="none" stroke="#e0b040" stroke-width="6"/>
    <path d="M${cx - 80},${y} L${cx - 80},${top + 280} Q${cx},${top + 200} ${cx + 80},${top + 280} L${cx + 80},${y}" fill="none" stroke="#4a4a8a" stroke-width="4" opacity="0.8"/>
    <path d="M${cx},${top + 84} L${cx},${top + 150}" stroke="#e0b040" stroke-width="4"/><circle cx="${cx}" cy="${top + 160}" r="9" fill="#e0b040"/>`;
  return `<g id="${id}" data-k="prop cut-ok" data-base="${y}" data-h="${h}">
    <rect x="-900" y="${top - 60}" width="2900" height="${h + 60}" fill="#e2d0aa"/>
    <rect x="-900" y="${top - 70}" width="2900" height="26" fill="#c9a040"/>
    ${cs.map(arch).join('')}
    ${[365, 715].map((cx) => `<rect x="${cx - 24}" y="${top + 200}" width="48" height="${y - top - 200}" fill="#f4ecd8" class="ol"/><path d="M${cx - 34},${top + 200} L${cx + 34},${top + 200} L${cx + 24},${top + 170} L${cx - 24},${top + 170} Z" fill="#c9a040" class="ol" style="stroke-width:3"/>`).join('')}
  </g>`;
};

// ---- the skyline of an old walled city behind its wall: flat roofs, domes and minarets; every building stands on `base` ----
export const cityline = (x0, x1, base, seed, col = '#3a2a44', win = '#ffc870') => {
  const R = rng(seed);
  let s = '', x = x0;
  while (x < x1) {
    const w = 60 + R() * 70, h = 80 + R() * 150, t = R();
    s += `<rect x="${r1(x)}" y="${r1(base - h)}" width="${r1(w)}" height="${r1(h + 80)}" fill="${col}"/>`;
    if (t < 0.3) s += `<path d="M${r1(x + w * 0.12)},${r1(base - h)} Q${r1(x + w / 2)},${r1(base - h - w * 0.8)} ${r1(x + w * 0.88)},${r1(base - h)} Z" fill="${col}"/><path d="M${r1(x + w / 2)},${r1(base - h - w * 0.62)} L${r1(x + w / 2)},${r1(base - h - w * 0.9)}" stroke="${col}" stroke-width="4"/>`;
    else if (t < 0.5) s += `<rect x="${r1(x + w * 0.4)}" y="${r1(base - h - 90)}" width="${r1(w * 0.2)}" height="92" fill="${col}"/><circle cx="${r1(x + w / 2)}" cy="${r1(base - h - 96)}" r="${r1(w * 0.14)}" fill="${col}"/>`;
    else s += `<rect x="${r1(x - 2)}" y="${r1(base - h - 12)}" width="${r1(w + 4)}" height="14" fill="${col}"/>`;
    const nw = Math.floor(w / 28);
    for (let i = 0; i < nw; i++) if (R() < 0.55) s += `<rect x="${r1(x + 10 + i * 26)}" y="${r1(base - h + 16 + R() * (h - 40))}" width="10" height="16" rx="4" fill="${win}" opacity="0.85"/>`;
    x += w - 4;
  }
  return `<g data-k="prop cut-ok" data-base="${base}" data-h="260">${s}</g>`;
};

// ---- whitewashed houses of a hill town on a ground profile [[x, y], ...] (world coordinates): each house stands on the lowest ground under it ----
export const townHouses = (profile, x0, x1, seed, o = {}) => {
  const R = rng(seed), skip = o.skip || [], cols = o.cols || ['#f0e4cc', '#e8d0a8', '#f4ecd8', '#dcc09a'], dark = o.dark || '#7a664a', sc = o.k || 1;
  let s = '', x = x0;
  const placed = [];
  while (x < x1) {
    const w = (44 + R() * 36) * sc, h = (36 + R() * 34) * sc;
    const cx = x + w / 2;
    if (skip.some(([a, b]) => cx + w / 2 > a && cx - w / 2 < b)) { x += w + 8 * sc; continue; }
    const base = lowestGround(profile, cx - w / 2, cx + w / 2, 6);
    placed.push({ cx, w, base });
    const col = cols[Math.floor(R() * cols.length)];
    s += `<rect x="${r1(cx - w / 2)}" y="${r1(base - h)}" width="${r1(w)}" height="${r1(h + 8 * sc)}" fill="${col}" class="ol" style="stroke-width:3"/>
      <rect x="${r1(cx - w / 2 - 3)}" y="${r1(base - h - 8 * sc)}" width="${r1(w + 6)}" height="${r1(9 * sc)}" fill="${dark}" class="ol" style="stroke-width:3"/>
      <path d="M${r1(cx - 7 * sc)},${r1(base)} L${r1(cx - 7 * sc)},${r1(base - 22 * sc)} Q${r1(cx)},${r1(base - 32 * sc)} ${r1(cx + 7 * sc)},${r1(base - 22 * sc)} L${r1(cx + 7 * sc)},${r1(base)} Z" fill="#3a2a22"/>
      <rect x="${r1(cx - w / 2 + 6 * sc)}" y="${r1(base - h + 10 * sc)}" width="${r1(9 * sc)}" height="${r1(12 * sc)}" rx="${r1(4 * sc)}" fill="#3a2a22" opacity="0.8"/>`;
    if (R() < 0.3) s += `<path d="M${r1(cx - w * 0.28)},${r1(base - h - 8 * sc)} Q${r1(cx)},${r1(base - h - 40 * sc)} ${r1(cx + w * 0.28)},${r1(base - h - 8 * sc)} Z" fill="#f6f0e0" class="ol" style="stroke-width:3"/>`;
    x += w + (6 + R() * 10) * sc;
  }
  return { svg: `<g data-k="prop cut-ok">${s}</g>`, placed };
};
export { groundAt };
