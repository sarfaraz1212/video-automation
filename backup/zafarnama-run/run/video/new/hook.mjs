// New drawings for the hook scene (the kit has none of them). Pure SVG strings in local coordinates:
// every one stands on its own y = 0 (base / feet on the ground line), is placed with translate(x,y) scale(k), and says
// its own size in DIM so the test can compare it with the height table (a jawan is 254 px tall at k = 1).
import { OL, r1, rng, seedOf } from '../kit.mjs';

export const DIM = {
  kalgi: { w: 120, h: 215, baseY: 0 },            // a plume stand, a little under one man
  canopySeat: { w: 460, h: 585, baseY: 0 },       // dais 90 high, seat, canopy about 2.3 men
  thornCloth: { w: 330, h: 255, baseY: 0 },
  scroll: { w: 336, h: 256, baseY: 0 },           // the open scroll on its writing board
  rolled: { w: 190, h: 34, baseY: 0 },            // the sealed farman lying down
};

// ---- a kalgi plume on a small gold stand: it stands for a Sahibzada, who is never drawn ----
// id-gl is the soft gold glow (breathe it), id-pl the plume group
export function kalgi(id, x, y, k = 1) {
  let plume = '';
  [-40, -26, -13, 0, 13, 26, 40].forEach((a, i) => {
    const len = 100 - Math.abs(a) * 0.8 + (i % 2) * 7, rad = (a * Math.PI) / 180;
    const tx = Math.sin(rad) * len, ty = -100 - Math.cos(rad) * len, bend = a * 0.45;
    plume += `<path d="M0,-100 Q${r1(tx * 0.45 - bend - 8)},${r1(-100 - len * 0.55)} ${r1(tx)},${r1(ty)} Q${r1(tx * 0.5 - bend + 9)},${r1(-100 - len * 0.45)} 0,-100 Z" fill="${i % 2 ? '#fff2cc' : '#f6d98a'}" class="ol" style="stroke-width:3"/>`;
    plume += `<path d="M0,-102 Q${r1(tx * 0.45 - bend)},${r1(-100 - len * 0.52)} ${r1(tx * 0.97)},${r1(ty + 6)}" fill="none" stroke="#d8a830" stroke-width="2.4" opacity="0.8"/>`;
  });
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop"><g id="${id}">
      <ellipse cx="0" cy="4" rx="44" ry="9" fill="rgba(24,14,8,0.4)"/>
      <circle id="${id}-gl" cx="0" cy="-130" r="190" fill="url(#glowGold)" opacity="0.85"/>
      <path d="M-34,0 L-24,-22 L24,-22 L34,0 Z" fill="#c9962a" class="ol"/>
      <rect x="-6" y="-72" width="12" height="52" fill="#e0b040" class="ol" style="stroke-width:3"/>
      <g id="${id}-pl">${plume}</g>
      <path d="M0,-134 C36,-114 34,-80 0,-62 C-34,-80 -36,-114 0,-134 Z" fill="#e0b040" class="ol"/>
      <circle cx="0" cy="-98" r="10" fill="#c8283a" class="ol" style="stroke-width:3"/><circle cx="-3" cy="-101" r="3" fill="#ffd0d0"/>
      <circle cx="-20" cy="-92" r="4" fill="#f6f2e8"/><circle cx="20" cy="-92" r="4" fill="#f6f2e8"/><circle cx="0" cy="-122" r="4" fill="#f6f2e8"/>
    </g></g>`;
}

// ---- the letter: an open scroll on a leaning writing board (mode 'open'), or a sealed farman lying down (mode 'rolled') ----
// open: rows of Persian-looking strokes written right to left; each row i is revealed by the rect <id>-cr<i> (x and width tweened):
// scrollSpec(o).rows[i] = { y, xr, xl } in the scroll's local coordinates. o.written = true draws the rows already written.
export function scrollSpec(o = {}) {
  const W = o.w || 300, H = o.h || 230, n = o.lines || 5;
  return { W, H, rows: [...Array(n)].map((_, i) => ({ y: -H + 44 + i * 38, xr: W / 2 - 26, xl: -W / 2 + 26 })) };
}
export function scroll(id, x, y, k = 1, o = {}) {
  const R = rng(seedOf(id));
  if (o.mode === 'rolled') {
    const L = o.len || 190, r = 17;
    return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop"><g id="${id}">
      <ellipse cx="0" cy="3" rx="${r1(L * 0.62)}" ry="9" fill="rgba(24,14,8,0.38)"/>
      <rect x="${-L / 2}" y="${-2 * r}" width="${L}" height="${2 * r}" rx="${r}" fill="#efe2c0" class="ol"/>
      <path d="M${-L / 2 + r},${-2 * r + 7} L${L / 2 - r},${-2 * r + 7}" stroke="#fff8e4" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
      <ellipse cx="${L / 2 - 3}" cy="${-r}" rx="9" ry="${r - 3}" fill="#c8a870" class="ol" style="stroke-width:3"/><path d="M${L / 2 - 3},${-r - 8} Q${L / 2 + 2},${-r} ${L / 2 - 3},${-r + 8}" fill="none" stroke="#8a6a3a" stroke-width="2.5"/>
      <rect x="-13" y="${-2 * r - 3}" width="26" height="${2 * r + 6}" rx="3" fill="#b8243a" class="ol" style="stroke-width:3"/>
      <path d="M-13,${-2 * r + 6} L13,${-2 * r + 6} M-13,${-8} L13,${-8}" stroke="#e0b040" stroke-width="3"/>
      <circle cx="0" cy="${-r}" r="14" fill="#8a1420" class="ol" style="stroke-width:3"/><circle cx="0" cy="${-r}" r="8" fill="none" stroke="#d8505a" stroke-width="2.5"/><circle cx="0" cy="${-r}" r="2.6" fill="#d8505a"/>
      <path d="M0,-4 C-6,10 -4,18 -10,24 M0,-4 C4,10 8,16 6,24" stroke="#b8243a" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g></g>`;
  }
  const { W, H, rows } = scrollSpec(o);
  const stroke = (yy, x0, x1) => {
    let d = `M${r1(x0)},${r1(yy)}`, xx = x0;
    while (xx > x1) {
      const nx = Math.max(x1, xx - (8 + R() * 16)), up = (R() < 0.5 ? -1 : 1) * (4 + R() * 9);
      d += ` Q${r1((xx + nx) / 2)},${r1(yy + up)} ${r1(nx)},${r1(yy)}`; xx = nx;
      if (R() < 0.12) { xx -= 10; d += ` M${r1(xx)},${r1(yy)}`; }
    }
    return d;
  };
  const lines = rows.map((r, i) => `<clipPath id="${id}-cp${i}"><rect id="${id}-cr${i}" x="${o.written ? r.xl - 4 : r.xr}" y="${r.y - 22}" width="${o.written ? r.xr - r.xl + 8 : 0}" height="44"/></clipPath>
      <g clip-path="url(#${id}-cp${i})"><path d="${stroke(r.y, r.xr, r.xl)}" fill="none" stroke="#2a1a14" stroke-width="4.2" stroke-linecap="round"/></g>`).join('');
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop"><g id="${id}">
      <rect x="${-W / 2 - 22}" y="${-H - 30}" width="${W + 44}" height="${H + 30}" rx="6" fill="#6a3e22" class="ol"/>
      <path d="M${-W / 2 - 22},${-H} L${W / 2 + 22},${-H}" stroke="#8a5a30" stroke-width="4"/>
      <rect x="${-W / 2}" y="${-H - 8}" width="${W}" height="${H}" fill="#f6ecd0" class="ol" style="stroke-width:3"/>
      <ellipse cx="0" cy="${-H - 8}" rx="${W / 2 + 6}" ry="14" fill="#e6d6ac" class="ol" style="stroke-width:3"/>
      <ellipse cx="0" cy="${-8}" rx="${W / 2 + 6}" ry="12" fill="#e6d6ac" class="ol" style="stroke-width:3"/>
      <path d="M${-W / 2 + 14},${-H + 12} L${W / 2 - 14},${-H + 12}" stroke="#c8a860" stroke-width="3" opacity="0.7"/>
      ${lines}
      ${o.seal ? `<circle cx="${-W / 2 + 40}" cy="${-30}" r="20" fill="#8a1420" class="ol" style="stroke-width:3"/><circle cx="${-W / 2 + 40}" cy="${-30}" r="11" fill="none" stroke="#d8505a" stroke-width="3"/>` : ''}
    </g></g>`;
}

// ---- the raised cushion seat under a canopy, empty (it stands for the emperor; no figure) ----
export function canopySeat(id, x, y, k = 1) {
  let fringe = '', tass = '';
  for (let i = 0; i < 12; i++) { const cx = -220 + i * 40 + 20; fringe += `<path d="M${cx - 20},-528 Q${cx},-488 ${cx + 20},-528 Z" fill="#e0b040" class="ol" style="stroke-width:3"/>`; }
  for (const cx of [-200, -100, 0, 100, 200]) tass += `<path d="M${cx},-500 L${cx},-466" stroke="#e0b040" stroke-width="4"/><circle cx="${cx}" cy="-460" r="8" fill="#c8283a" class="ol" style="stroke-width:3"/>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok"><g id="${id}">
      <ellipse cx="0" cy="4" rx="250" ry="14" fill="rgba(24,14,8,0.35)"/>
      <rect x="-230" y="-30" width="460" height="30" fill="#d8c8a4" class="ol"/><rect x="-206" y="-60" width="412" height="30" fill="#cdbb94" class="ol"/><rect x="-182" y="-90" width="364" height="30" fill="#e2d4b2" class="ol"/>
      <rect x="-60" y="-90" width="120" height="90" fill="#a8243a"/><path d="M-60,-60 L60,-60 M-60,-30 L60,-30" stroke="#e0b040" stroke-width="3"/>
      <rect x="-190" y="-520" width="12" height="430" fill="#d8a830" class="ol" style="stroke-width:3"/><rect x="178" y="-520" width="12" height="430" fill="#d8a830" class="ol" style="stroke-width:3"/>
      <rect x="-124" y="-224" width="248" height="94" rx="34" fill="#a8243a" class="ol"/><path d="M-100,-206 Q0,-190 100,-206" stroke="#e0b040" stroke-width="4" fill="none"/>
      <rect x="-124" y="-142" width="248" height="52" rx="12" fill="#c8283a" class="ol"/><path d="M-110,-132 L110,-132" stroke="#e0b040" stroke-width="4"/>
      <rect x="-150" y="-186" width="34" height="100" rx="16" fill="#e8dcc0" class="ol" style="stroke-width:3"/><rect x="116" y="-186" width="34" height="100" rx="16" fill="#e8dcc0" class="ol" style="stroke-width:3"/>
      <path d="M-240,-532 L240,-532 L226,-570 Q0,-596 -226,-570 Z" fill="#a8243a" class="ol"/>
      <path d="M-232,-545 Q0,-570 232,-545" stroke="#e0b040" stroke-width="6" fill="none"/>
      ${fringe}${tass}
      <circle cx="0" cy="-596" r="10" fill="#e0b040" class="ol" style="stroke-width:3"/><path d="M0,-606 L0,-585" stroke="#e0b040" stroke-width="5"/>
    </g></g>`;
}

// ---- a wall of cusped Mughal arches in white marble: x0..x1 across, base line yBase, arches h high, n of them ----
// returns the wall panel, the frieze above and the dado below; the arches are dark alcoves with a gold edge
export function mughalArches(id, x0, x1, yBase, h, n = 5) {
  const pitch = (x1 - x0) / n, w = pitch * 0.74, top = yBase - h - 70;
  const cusp = (cx, ww, yb, hh, inset = 0) => {
    const spring = yb - hh * 0.58, rx = ww / 2 - inset, ry = hh * 0.42 - inset;
    const pts = [...Array(7)].map((_, i) => { const a = Math.PI * (1 - i / 6); return [cx + rx * Math.cos(a), spring - ry * Math.sin(a) - (i === 3 ? ry * 0.16 : 0)]; });
    let d = `M${r1(cx - rx)},${r1(yb)} L${r1(cx - rx)},${r1(spring)}`;
    for (let i = 1; i < pts.length; i++) {
      const mx = (pts[i - 1][0] + pts[i][0]) / 2, my = (pts[i - 1][1] + pts[i][1]) / 2, dx = mx - cx, dy = my - spring, m = Math.hypot(dx, dy) || 1;
      d += ` Q${r1(mx + (dx / m) * 14)},${r1(my + (dy / m) * 14)} ${r1(pts[i][0])},${r1(pts[i][1])}`;
    }
    return `${d} L${r1(cx + rx)},${r1(yb)} Z`;
  };
  let a = '';
  for (let i = 0; i < n; i++) {
    const cx = x0 + pitch * (i + 0.5);
    a += `<path d="${cusp(cx, w + 26, yBase - 36, h)}" fill="#f2e8d0" class="ol"/>
      <path d="${cusp(cx, w, yBase - 36, h, 0)}" fill="#4a2230" class="ol" style="stroke-width:3"/>
      <path d="${cusp(cx, w, yBase - 36, h, 12)}" fill="#5e2c38" stroke="#d8a830" stroke-width="5"/>
      <path d="${cusp(cx, w, yBase - 36, h, 40)}" fill="#6e3442" opacity="0.85"/>
      <rect x="${r1(cx - w / 2 + 10)}" y="${r1(yBase - 36 - h * 0.34)}" width="${r1(w - 20)}" height="12" fill="#d8a830" opacity="0.55"/>`;
  }
  let piers = '';
  for (let i = 0; i <= n; i++) { const px = x0 + pitch * i; piers += `<rect x="${r1(px - 20)}" y="${top + 70}" width="40" height="${h + 70 - 36}" fill="#efe4c8" class="ol" style="stroke-width:3"/><path d="M${r1(px - 20)},${top + 70 + 24} L${r1(px + 20)},${top + 70 + 24}" stroke="#d8a830" stroke-width="5"/>`; }
  let frieze = '';
  for (let xx = x0; xx < x1; xx += 60) frieze += `<path d="M${xx},${top + 62} Q${xx + 30},${top + 24} ${xx + 60},${top + 62} Z" fill="#d8a830" opacity="0.85"/>`;
  return `<g id="${id}" data-k="prop cut-ok">
      <rect x="${x0}" y="${top}" width="${x1 - x0}" height="${yBase - top}" fill="#e8dcc0"/>
      <rect x="${x0}" y="${top}" width="${x1 - x0}" height="70" fill="#efe4c8" class="ol" style="stroke-width:3"/>${frieze}
      <rect x="${x0}" y="${top + 66}" width="${x1 - x0}" height="8" fill="#a8243a"/>
      ${a}${piers}
      <rect x="${x0}" y="${yBase - 36}" width="${x1 - x0}" height="36" fill="#cdb98e" class="ol" style="stroke-width:3"/>
    </g>`;
}

// ---- a dead thorn bush with a torn saffron cloth hanging from a thorn (cloth group <id>-cloak, skew it) ----
export function thornCloth(id, x, y, k = 1) {
  const br = ['M0,0 C-10,-60 -50,-120 -96,-196', 'M0,0 C16,-80 6,-160 56,-250', 'M0,0 C60,-40 118,-90 150,-170', 'M-30,-90 C-70,-110 -110,-100 -150,-130', 'M40,-120 C90,-150 100,-210 130,-236'];
  const thorns = [[-60, -150], [-30, -104], [20, -150], [32, -210], [96, -118], [128, -152], [-96, -112], [92, -176], [-130, -126]];
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok"><g id="${id}">
      <ellipse cx="0" cy="4" rx="150" ry="12" fill="rgba(0,0,0,0.4)"/>
      ${br.map((d) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#3a2a1c" stroke-width="8" stroke-linecap="round"/>`).join('')}
      ${thorns.map(([tx, ty], i) => `<path d="M${tx - 5},${ty} L${tx + (i % 2 ? 16 : -16)},${ty - 22} L${tx + 5},${ty} Z" fill="#2a1c10" class="ol" style="stroke-width:2"/>`).join('')}
      <g transform="translate(150,-166)"><g id="${id}-cloak"><path d="M0,0 L34,-4 L40,38 L30,60 L38,96 L22,112 L26,152 L8,130 L4,172 L-10,120 L-18,142 L-20,70 L-10,40 Z" fill="#f0902a" class="ol" style="stroke-width:3"/>
        <path d="M10,10 L8,100 M24,6 L26,90" stroke="#c8701a" stroke-width="3" opacity="0.8"/></g></g>
    </g></g>`;
}

// ---- the inside of a tent in shadow: canvas wall with seams, a scalloped valance, a tied-back flap opening on the night ----
export const TENT = { flap: { x0: 20, x1: 340, y0: 830, y1: 1700 }, floorY: 1700 };
export function tentInterior(id) {
  const f = TENT.flap;
  let seams = '', scal = '', st = '';
  for (let x = -900; x < 2000; x += 230) seams += `<path d="M${x},-1400 L${r1(x + (x - 540) * 0.08)},2800" stroke="#4e2a34" stroke-width="5" opacity="0.8"/>`;
  for (let x = -900; x < 2000; x += 90) scal += `<path d="M${x},780 Q${x + 45},850 ${x + 90},780 Z" fill="#a8243a" class="ol" style="stroke-width:3"/>`;
  const R = rng(seedOf(id));
  for (let i = 0; i < 14; i++) st += `<circle cx="${r1(f.x0 + 20 + R() * (f.x1 - f.x0 - 30))}" cy="${r1(f.y0 + 20 + R() * 300)}" r="${r1(1.4 + R() * 2)}" fill="#fff8e0" opacity="${r1(0.4 + R() * 0.5)}"/>`;
  return `<rect x="-900" y="-1400" width="2900" height="4200" fill="#3c1f28"/>${seams}
      <linearGradient id="${id}-cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0508" stop-opacity="0.92"/><stop offset="1" stop-color="#0c0508" stop-opacity="0"/></linearGradient>
      <rect x="-900" y="-1400" width="2900" height="2200" fill="url(#${id}-cg)"/>
      <rect x="-900" y="770" width="2900" height="14" fill="#a8243a"/><path d="M-900,792 L2000,792" stroke="#e0b040" stroke-width="5"/>${scal}
      <path d="M${f.x0},${f.y0} L${f.x1},${f.y0} L${f.x1 + 40},${f.y1} L${f.x0 - 20},${f.y1} Z" fill="#0a1230" class="ol"/>${st}
      <path d="M${f.x0 - 20},${f.y1} L${f.x1 + 40},${f.y1} L${f.x1 + 40},${f.y1 + 6} L${f.x0 - 20},${f.y1 + 6} Z" fill="#161a2a"/>
      <path d="M${f.x0 - 40},${f.y0 - 20} L${f.x0 + 40},${f.y0} L${f.x0 - 30},${f.y1} L${f.x0 - 80},${f.y1} Z" fill="#6a2430" class="ol"/>
      <path d="M${f.x1 + 70},${f.y0 - 20} L${f.x1 - 10},${f.y0} L${f.x1 + 90},${f.y1} L${f.x1 + 140},${f.y1} Z" fill="#6a2430" class="ol"/>
      <rect x="-900" y="${TENT.floorY}" width="2900" height="1100" fill="#241216"/><path d="M-900,${TENT.floorY} L2000,${TENT.floorY}" stroke="#12080c" stroke-width="8"/>
      <path d="M180,${TENT.floorY + 6} L980,${TENT.floorY + 6} L1090,1930 L70,1930 Z" fill="#7a2230" class="ol"/><path d="M215,${TENT.floorY + 22} L945,${TENT.floorY + 22} L1030,1912 L130,1912 Z" fill="none" stroke="#e0b040" stroke-width="5"/>`;
}

// ---- the open leaves of a hill fort's gate, in hillFort's local coordinates (gate arch x -50..50, base -70, top about -210) ----
export function gateDoors(x, y, k = 1) {
  const leaf = (s) => `<path d="M${s * 50},-70 L${s * 50},-160 L${s * 88},-184 L${s * 88},-58 Z" fill="#5a3418" class="ol" style="stroke-width:4"/><path d="M${s * 58},-76 L${s * 58},-166 M${s * 70},-72 L${s * 70},-172" stroke="#3a200e" stroke-width="3"/>${[-100, -126, -150].map((yy) => `<circle cx="${s * 76}" cy="${yy}" r="3.4" fill="#c9b27a"/>`).join('')}`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop">${leaf(-1)}${leaf(1)}</g>`;
}
