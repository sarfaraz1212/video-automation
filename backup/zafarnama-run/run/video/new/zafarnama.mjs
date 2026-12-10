// New drawings for the zafarnama scene: the things the kit does not have (the letter, its seal and pen, the holy book on its stand,
// the two kalgi lights, a whole mud wall, the Mughal skyline, the tent room, rugs, a low table, a brass lamp, birds and arrows).
// Every id starts with `zafarnama-`. A thing that stands has its base on the y it is given; the big grounded things carry
// data-k="cut-ok", small props carry data-k="prop".
import { rng, r1, r2, OL } from '../kit.mjs';

const ol = (w = 4) => `class="ol" style="stroke-width:${w}"`;

// one line of Persian-looking script, written from the right end to the left, on the baseline y = 0: humps, dips, tall strokes and dots
export function calli(seed, xR, xL, amp = 9) {
  const R = rng(seed);
  let x = xR, d = `M${r1(x)},0`;
  while (x > xL + 24) {
    const w = 14 + R() * 28, t = R();
    if (t < 0.5) d += ` q${r1(-w / 2)},${r1(-amp * (0.6 + R()))} ${r1(-w)},0`;
    else if (t < 0.76) d += ` q${r1(-w / 2)},${r1(amp * (0.7 + R() * 0.6))} ${r1(-w)},0`;
    else if (t < 0.9) { const h = amp * (2 + R() * 2); d += ` l0,${r1(-h)} m0,${r1(h)} l${r1(-w)},0`; }
    else d += ` m${r1(-w)},0`;
    x -= w;
    if (R() < 0.2) d += ` m0,${r1(-amp * 2.4)} l-1,0 m1,${r1(amp * 2.4)}`;
  }
  return d;
}

// ---------------------------------------------------------------- the wax seal (whole, hairline-cracked or broken in two)
// centre (x, y), radius r. State: 'whole' | 'cracked' (the two halves still touch) | 'broken' (gap px between the halves).
// ids: <id> the group, <id>-a and <id>-b the halves (move them apart to break it), <id>-gl a glint.
export function waxSeal(id, x, y, r, o = {}) {
  const state = o.state || 'whole', gap = o.gap ?? (state === 'broken' ? r * 0.28 : 0);
  const R = rng(o.seed || 17), pts = [];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, rr = r * (0.92 + R() * 0.14); pts.push([r1(Math.cos(a) * rr), r1(Math.sin(a) * rr)]); }
  const blob = `M${pts.map((p) => p.join(',')).join(' L')} Z`;
  const petals = [0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="0" cy="${r1(-r * 0.36)}" rx="${r1(r * 0.13)}" ry="${r1(r * 0.27)}" transform="rotate(${i * 60})" fill="#7a1010" opacity="0.85"/>`).join('');
  const seal = `<path d="${blob}" fill="#a82222" class="ol" style="stroke-width:${r1(Math.max(2.5, r * 0.09))}"/><path d="${blob}" fill="none" stroke="#d85a48" stroke-width="${r1(r * 0.08)}" transform="scale(0.8)" opacity="0.8"/>
      <circle r="${r1(r * 0.62)}" fill="none" stroke="#6a0c0c" stroke-width="${r1(Math.max(2, r * 0.06))}"/>${petals}<circle r="${r1(r * 0.1)}" fill="#6a0c0c"/>`;
  const zig = `${r1(r * 0.08)},${-r * 1.3} ${r1(-r * 0.2)},${r1(-r * 0.5)} ${r1(r * 0.16)},${r1(-r * 0.05)} ${r1(-r * 0.12)},${r1(r * 0.45)} ${r1(r * 0.1)},${r1(r * 1.3)}`;
  const crackLine = `<polyline points="${zig}" fill="none" stroke="#2b1a14" stroke-width="${r1(Math.max(2, r * 0.07))}" stroke-linejoin="round"/>`;
  const gl = `<path id="${id}-gl" d="M${r1(-r * 0.45)},${r1(-r * 0.5)} l${r1(r * 0.14)},${r1(r * 0.04)}" stroke="#ffe9c8" stroke-width="${r1(Math.max(3, r * 0.1))}" stroke-linecap="round" opacity="0.8"/>`;
  if (state === 'whole') return `<g transform="translate(${r1(x)},${r1(y)})" data-k="prop"><g id="${id}">${seal}${gl}</g></g>`;
  const half = (side) => `<clipPath id="${id}-c${side}"><polygon points="${zig} ${side === 'a' ? `${-r * 2},${r * 1.3} ${-r * 2},${-r * 1.3}` : `${r * 2},${r * 1.3} ${r * 2},${-r * 1.3}`}"/></clipPath>`;
  return `<g transform="translate(${r1(x)},${r1(y)})" data-k="prop"><g id="${id}"><defs>${half('a')}${half('b')}</defs>
      <g id="${id}-a"><g transform="translate(${r1(-gap / 2)},0)"><g clip-path="url(#${id}-ca)">${seal}</g>${crackLine}</g></g>
      <g id="${id}-b"><g transform="translate(${r1(gap / 2)},0)"><g clip-path="url(#${id}-cb)">${seal}</g>${crackLine}</g></g>${gl}</g></g>`;
}

// ---------------------------------------------------------------- the open letter (a sheet with rods and lines of script)
// o: { x, y, w, h, rot, lines, seed, head (a gold heading band with the title lines), gold (index of a line to underline in gold),
//      ttl (a big gold title across the sheet), ink }. Lines are <id>-l<i> (path pathLength=1, so a stroke-dashoffset 1 -> 0 writes it),
// the heading <id>-hd, the gold underline <id>-gl, the title <id>-ttl. The sheet's group is <id>.
export function scrollSheet(id, o = {}) {
  const { x = 540, y = 1300, w = 900, h = 560, rot = 0, lines = 7, seed = 11, head = false, gold = -1, ttl = false, ink = '#2a1a12', paper = '#f0e0b8' } = o;
  const top = -h / 2 + (head ? 200 : 78), bot = h / 2 - 76;
  const yAt = (i) => r1(lines === 1 ? 0 : top + (i * (bot - top)) / (lines - 1));
  let ls = '';
  for (let i = 0; i < lines; i++) ls += `<path id="${id}-l${i}" d="${calli(seed + i * 7, w / 2 - 80, -w / 2 + 80 + (i % 3) * 26, h > 500 ? 10 : 8)}" transform="translate(0,${yAt(i)})" pathLength="1" fill="none" stroke="${ink}" stroke-width="${h > 500 ? 6 : 5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hd = head ? `<g id="${id}-hd"><rect x="${-w * 0.3}" y="${-h / 2 + 50}" width="${w * 0.6}" height="120" rx="22" fill="#e8c860" class="ol" style="stroke-width:4"/><rect x="${-w * 0.3 + 12}" y="${-h / 2 + 62}" width="${w * 0.6 - 24}" height="96" rx="16" fill="none" stroke="#9a6a14" stroke-width="3"/>
      <path d="M${-w * 0.3 + 16},${-h / 2 + 112} L${-w * 0.3 - 22},${-h / 2 + 110} M${w * 0.3 - 16},${-h / 2 + 112} L${w * 0.3 + 22},${-h / 2 + 110}" stroke="#9a6a14" stroke-width="5" stroke-linecap="round"/>
      <path id="${id}-hd1" d="${calli(seed + 91, w * 0.3 - 50, -w * 0.3 + 50, 13)}" transform="translate(0,${-h / 2 + 96})" pathLength="1" fill="none" stroke="#5a3a08" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <path id="${id}-hd2" d="${calli(seed + 93, w * 0.22, -w * 0.22, 11)}" transform="translate(0,${-h / 2 + 138})" pathLength="1" fill="none" stroke="#5a3a08" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>` : '';
  const [gA, gB] = o.goldSpan || [0, 1];
  const gx0 = r1(w / 2 - 70 - (w - 140) * gA), gx1 = r1(w / 2 - 70 - (w - 140) * gB);
  const gl = gold >= 0 ? `<g id="${id}-gl"><path d="M${gx0},${yAt(gold) + 22} L${gx1},${yAt(gold) + 22}" stroke="#ffb030" stroke-width="34" stroke-linecap="round" opacity="0.45"/><path id="${id}-gll" d="M${gx0},${yAt(gold) + 22} L${gx1},${yAt(gold) + 22}" pathLength="1" stroke="#ffd45a" stroke-width="13" stroke-linecap="round"/><path d="M${gx0},${yAt(gold) + 22} L${gx1},${yAt(gold) + 22}" stroke="#fff4c0" stroke-width="4" stroke-linecap="round" opacity="0.8"/></g>` : '';
  const tt = ttl ? `<g id="${id}-ttl"><path d="${calli(seed + 55, w * 0.34, -w * 0.34, 26)}" transform="translate(0,${r1(h * 0.02)})" fill="none" stroke="#ffb030" stroke-width="40" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"/>
      <path d="${calli(seed + 55, w * 0.34, -w * 0.34, 26)}" transform="translate(0,${r1(h * 0.02)})" fill="none" stroke="#ffd45a" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${calli(seed + 55, w * 0.34, -w * 0.34, 26)}" transform="translate(0,${r1(h * 0.02)})" fill="none" stroke="#fff6cc" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>` : '';
  const rod = (sx) => `<g transform="translate(${sx},0)"><rect x="-22" y="${-h / 2 - 14}" width="44" height="${h + 28}" rx="20" fill="#c8963a" class="ol"/><rect x="-10" y="${-h / 2 - 4}" width="9" height="${h + 8}" rx="4" fill="#f0cc78" opacity="0.8"/><circle cx="0" cy="${-h / 2 - 16}" r="15" fill="#8a5a1a" class="ol" style="stroke-width:3"/><circle cx="0" cy="${h / 2 + 16}" r="15" fill="#8a5a1a" class="ol" style="stroke-width:3"/></g>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${rot})" data-k="cut-ok"><g id="${id}">
      <rect x="${-w / 2 + 8}" y="${-h / 2 + 18}" width="${w}" height="${h}" rx="8" fill="rgba(20,10,6,0.38)"/>
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="8" fill="${paper}" class="ol"/>
      <rect x="${-w / 2}" y="${-h / 2}" width="46" height="${h}" fill="rgba(120,80,30,0.2)"/><rect x="${w / 2 - 46}" y="${-h / 2}" width="46" height="${h}" fill="rgba(120,80,30,0.2)"/>
      <rect x="${-w / 2 + 52}" y="${-h / 2 + 30}" width="${w - 104}" height="${h - 60}" fill="none" stroke="#b8862a" stroke-width="5"/><rect x="${-w / 2 + 62}" y="${-h / 2 + 40}" width="${w - 124}" height="${h - 80}" fill="none" stroke="#b8862a" stroke-width="2"/>
      ${rod(-w / 2 - 6)}${rod(w / 2 + 6)}${hd}${ls}${gl}${tt}</g></g>`;
}

// ---------------------------------------------------------------- the rolled letter, tied with a cord and sealed
// centre (x, y), length len, radius r. ids: <id>, <id>-seal.
export function rolledScroll(id, o = {}) {
  const { x = 540, y = 1500, len = 300, r = 26, rot = 0 } = o;
  const end = (sx) => `<ellipse cx="${sx}" cy="0" rx="${r1(r * 0.34)}" ry="${r}" fill="#e6d2a0" class="ol" style="stroke-width:3"/><ellipse cx="${sx}" cy="0" rx="${r1(r * 0.16)}" ry="${r1(r * 0.62)}" fill="none" stroke="#9a7a3a" stroke-width="2.5"/><ellipse cx="${sx}" cy="0" rx="${r1(r * 0.07)}" ry="${r1(r * 0.28)}" fill="none" stroke="#9a7a3a" stroke-width="2"/>`;
  const cord = (cx) => `<rect x="${cx - 8}" y="${-r - 4}" width="16" height="${2 * r + 8}" rx="4" fill="#a8242a" class="ol" style="stroke-width:2.5"/><path d="M${cx - 2},${-r - 2} L${cx - 2},${r + 2}" stroke="#e8c050" stroke-width="3"/>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${rot})" data-k="prop"><g id="${id}">
      <rect x="${-len / 2}" y="${-r}" width="${len}" height="${2 * r}" rx="${r1(r * 0.4)}" fill="#f0e0b8" class="ol"/>
      <path d="M${-len / 2 + 12},${-r + 8} L${len / 2 - 12},${-r + 8}" stroke="#fff8e0" stroke-width="6" stroke-linecap="round" opacity="0.8"/><path d="M${-len / 2 + 12},${r - 9} L${len / 2 - 12},${r - 9}" stroke="#bfa062" stroke-width="7" stroke-linecap="round" opacity="0.7"/>
      ${end(-len / 2)}${end(len / 2)}${cord(-len * 0.2)}${cord(len * 0.2)}
      <path d="M${-len * 0.2},${r} q-10,${r1(r * 0.9)} -4,${r1(r * 1.6)} M${len * 0.2},${r} q10,${r1(r * 0.9)} 4,${r1(r * 1.6)}" stroke="#a8242a" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${waxSeal(`${id}-seal`, r1(len * 0.2), 0, r1(r * 0.78), { state: 'whole', seed: 5 })}
    </g></g>`;
}

// ---------------------------------------------------------------- the reed pen: the nib at (x, y), leaning rot degrees; no hand
export function reedPen(id, x, y, k = 1, rot = 24) {
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${rot}) scale(${k})" data-k="prop"><g id="${id}">
      <path d="M0,0 L-6,-40 L-11,-420 L11,-420 L6,-40 Z" fill="#b88a3c" class="ol" style="stroke-width:4"/>
      <path d="M-3,-60 L-6,-410" stroke="#e8c47a" stroke-width="4" opacity="0.7"/>
      <path d="M-10,-150 L10,-150 M-10,-290 L10,-290" stroke="#6a4a1a" stroke-width="5"/>
      <path d="M0,0 L-6,-40 L6,-40 Z" fill="#1a1210" class="ol" style="stroke-width:3"/>
      <circle id="${id}-ink" cx="0" cy="2" r="5" fill="#1a1210"/></g></g>`;
}

// ---------------------------------------------------------------- tables
// a low table seen from the front and a little from above, ground at y, front edge of the top at y - h, top plane dp deep behind it;
// things that rest on it stand on y - h - dp / 2
export function lowTable(id, x, y, w = 600, h = 130, dp = 70) {
  const L = x - w / 2, Rr = x + w / 2, t = y - h;
  return `<g data-k="cut-ok"><g id="${id}"><ellipse cx="${x}" cy="${y + 6}" rx="${r1(w * 0.58)}" ry="22" fill="rgba(24,14,8,0.34)"/>
      ${[L + 40, Rr - 40].map((lx) => `<path d="M${lx - 24},${y} L${lx - 15},${t + 28} L${lx + 15},${t + 28} L${lx + 24},${y} Z" fill="#5a3418" class="ol"/><path d="M${lx - 18},${y - 34} L${lx + 18},${y - 34}" stroke="#2b1a14" stroke-width="4"/>`).join('')}
      <path d="M${L - 6},${t + 26} L${Rr + 6},${t + 26} L${Rr},${t + 62} L${L},${t + 62} Z" fill="#6a3c1c" class="ol"/>
      ${[...Array(Math.floor(w / 70))].map((_, i) => `<circle cx="${L + 40 + i * 70}" cy="${t + 45}" r="8" fill="none" stroke="#c89a3a" stroke-width="3"/>`).join('')}
      <path d="M${L + 22},${t - dp} L${Rr - 22},${t - dp} L${Rr + 36},${t} L${L - 36},${t} Z" fill="#9a5a2a" class="ol"/>
      <path d="M${L - 36},${t} L${Rr + 36},${t} L${Rr + 30},${t + 28} L${L - 30},${t + 28} Z" fill="#7a4220" class="ol"/>
      <path d="M${x - w * 0.36},${t - dp + 14} L${x + w * 0.36},${t - dp + 14} L${x + w * 0.42},${t - 8} L${x - w * 0.42},${t - 8} Z" fill="#7a1e2c"/>
      <path d="M${x - w * 0.34},${t - dp + 22} L${x + w * 0.34},${t - dp + 22} L${x + w * 0.39},${t - 14} L${x - w * 0.39},${t - 14} Z" fill="none" stroke="#d8a830" stroke-width="3.5"/></g></g>`;
}

// the desk top for a close-up: a dark wood plane from y0 down with grain, a bevel edge and a maroon runner under the paper
export function deskTop(id, y0, o = {}) {
  const R = rng(o.seed || 9), wood = o.wood || '#3a2216', grain = o.grain || '#2a180e', run = o.runner || '#5a1220';
  let g = '';
  for (let i = 0; i < 26; i++) { const yy = r1(y0 + 40 + R() * 900), x0 = r1(-600 + R() * 1800); g += `<path d="M${x0},${yy} q${r1(120 + R() * 160)},${r1((R() - 0.5) * 18)} ${r1(260 + R() * 300)},${r1((R() - 0.5) * 10)}" stroke="${grain}" stroke-width="${r1(3 + R() * 4)}" fill="none" opacity="0.7"/>`; }
  return `<g id="${id}" data-k="cut-ok"><rect x="-900" y="${y0}" width="2900" height="1200" fill="${wood}"/><path d="M-900,${y0} L2000,${y0}" stroke="#8a5a30" stroke-width="12"/><rect x="-900" y="${y0 - 18}" width="2900" height="18" fill="rgba(0,0,0,0.35)"/>
      ${g}<rect x="${o.rx ?? 40}" y="${y0}" width="${o.rw ?? 1000}" height="1200" fill="${run}"/><rect x="${(o.rx ?? 40) + 14}" y="${y0}" width="${(o.rw ?? 1000) - 28}" height="1200" fill="none" stroke="#d8a830" stroke-width="6"/><rect x="${(o.rx ?? 40) + 34}" y="${y0}" width="${(o.rw ?? 1000) - 68}" height="1200" fill="none" stroke="#e8c868" stroke-width="2.5"/>
      ${[...Array(10)].map((_, i) => `<path d="M${(o.rx ?? 40) + 14},${y0 + 90 + i * 110} l${r1((o.rw ?? 1000) / 2 - 14)},44 l${r1((o.rw ?? 1000) / 2 - 14)},-44" fill="none" stroke="#9a2a3a" stroke-width="3" opacity="0.55"/>`).join('')}</g>`;
}

// ---------------------------------------------------------------- the tent room
// the wall of a tent seen from inside: pleated cloth, a scalloped valance, a pole, rope; o.hole = [x0, x1, yTop] cuts an opening
// onto whatever is drawn behind it (the night), with two drapes pulled back (<id>-dl, <id>-dr sway)
export function tentRoom(id, o = {}) {
  const c1 = o.col || '#5a3822', c2 = o.col2 || '#4a2c1a', trim = o.trim || '#a8242a';
  let p = '';
  for (let i = -6; i < 24; i++) p += `<rect x="${i * 100}" y="-400" width="50" height="2100" fill="${i % 2 ? c1 : c2}"/>`;
  let sc = '';
  for (let i = -6; i < 24; i++) sc += `<path d="M${i * 100},330 L${i * 100 + 100},330 L${i * 100 + 100},392 Q${i * 100 + 50},452 ${i * 100},392 Z" fill="${i % 2 ? trim : '#7a1a22'}" class="ol" style="stroke-width:3"/><circle cx="${i * 100 + 50}" cy="384" r="9" fill="#e0b040"/>`;
  const wall = `<g id="${id}" data-k="cut-ok"><g>${p}</g><rect x="-900" y="318" width="2900" height="16" fill="#e0b040"/>${sc}
      <path d="M-900,1620 L2000,1620 L2000,1700 L-900,1700 Z" fill="#2a1a10"/>
      <path d="M0,330 L0,1650 M1080,330 L1080,1650" stroke="rgba(20,10,4,0.18)" stroke-width="40"/></g>`;
  if (!o.hole) return `${wall}${o.pole === false ? '' : `<g data-k="cut-ok"><rect x="${o.poleX ?? 1000}" y="-300" width="46" height="2000" fill="#6a4020" class="ol"/><rect x="${(o.poleX ?? 1000) - 8}" y="440" width="62" height="26" rx="6" fill="#c89a3a" class="ol" style="stroke-width:3"/></g>`}`;
  const [x0, x1, yt] = o.hole;
  const cover = `<path fill-rule="evenodd" d="M-900,-400 L2000,-400 L2000,1700 L-900,1700 Z M${x0},1700 L${x0},${yt + 140} Q${(x0 + x1) / 2},${yt - 40} ${x1},${yt + 140} L${x1},1700 Z" fill="${c1}"/>`;
  return `<g id="${id}" data-k="cut-ok">${cover}<g>${p.replace(/<rect/g, '<rect opacity="0"')}</g>
      <path fill-rule="evenodd" d="M-900,-400 L2000,-400 L2000,1700 L-900,1700 Z M${x0},1700 L${x0},${yt + 140} Q${(x0 + x1) / 2},${yt - 40} ${x1},${yt + 140} L${x1},1700 Z" fill="${c2}" opacity="0.45"/>
      <path d="M${x0},1700 L${x0},${yt + 140} Q${(x0 + x1) / 2},${yt - 40} ${x1},${yt + 140} L${x1},1700" fill="none" stroke="#e0b040" stroke-width="14"/>
      <g transform="translate(${x0},${yt + 100})"><g id="${id}-dl"><path d="M0,0 L-80,40 L-60,${1690 - yt - 100} L0,${1690 - yt - 100} Z" fill="${trim}" class="ol"/><path d="M-40,60 L-30,${1670 - yt - 100}" stroke="#7a1a22" stroke-width="6"/></g></g>
      <g transform="translate(${x1},${yt + 100})"><g id="${id}-dr"><path d="M0,0 L80,40 L60,${1690 - yt - 100} L0,${1690 - yt - 100} Z" fill="${trim}" class="ol"/><path d="M40,60 L30,${1670 - yt - 100}" stroke="#7a1a22" stroke-width="6"/></g></g>
      <path d="M-900,1620 L2000,1620 L2000,1700 L-900,1700 Z" fill="#2a1a10"/></g>`;
}

// a rug on the floor, flat (x0..x1 by y0..y1), with borders and a row of diamonds
export function rug(id, x0, x1, y0, y1, o = {}) {
  const c = o.cols || ['#7a1e2c', '#d8a830', '#1f3a6a'], w = x1 - x0, h = y1 - y0;
  let d = '';
  for (let xx = x0 + 90; xx < x1 - 60; xx += 130) d += `<path d="M${xx},${y0 + h / 2 - 34} L${xx + 44},${y0 + h / 2} L${xx},${y0 + h / 2 + 34} L${xx - 44},${y0 + h / 2} Z" fill="${c[1]}" class="ol" style="stroke-width:3"/><circle cx="${xx}" cy="${y0 + h / 2}" r="9" fill="${c[2]}"/>`;
  return `<g id="${id}" data-k="cut-ok"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${c[0]}" class="ol"/><rect x="${x0 + 18}" y="${y0 + 14}" width="${w - 36}" height="${h - 28}" fill="none" stroke="${c[1]}" stroke-width="7"/><rect x="${x0 + 40}" y="${y0 + 30}" width="${w - 80}" height="${h - 60}" fill="none" stroke="${c[2]}" stroke-width="5"/>${d}</g>`;
}

// a rug seen in perspective, running toward the back: narrow wFar at yFar, wide wNear at yNear
export function carpetPersp(id, cx, yFar, yNear, wFar, wNear, o = {}) {
  const c = o.cols || ['#8a1a2a', '#d8a830', '#1f3a6a'];
  const hw = (y) => (wFar + ((wNear - wFar) * (y - yFar)) / (yNear - yFar)) / 2;
  const poly = (y0, y1, ins) => `${r1(cx - hw(y0) + ins)},${y0} ${r1(cx + hw(y0) - ins)},${y0} ${r1(cx + hw(y1) - ins)},${y1} ${r1(cx - hw(y1) + ins)},${y1}`;
  let m = '';
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6, y = yFar + (yNear - yFar) * t * t, s = hw(y) / 130;
    m += `<path d="M${cx},${r1(y - 16 * s)} L${r1(cx + 46 * s)},${r1(y)} L${cx},${r1(y + 16 * s)} L${r1(cx - 46 * s)},${r1(y)} Z" fill="${c[1]}" class="ol" style="stroke-width:2.5"/>`;
  }
  return `<g id="${id}" data-k="cut-ok"><polygon points="${poly(yFar, yNear, 0)}" fill="${c[0]}" class="ol"/><polygon points="${poly(yFar, yNear, 0)}" fill="none"/>
      <polygon points="${poly(yFar + 8, yNear - 10, 16)}" fill="none" stroke="${c[1]}" stroke-width="7"/><polygon points="${poly(yFar + 16, yNear - 24, 34)}" fill="none" stroke="${c[2]}" stroke-width="4"/>${m}</g>`;
}

// ---------------------------------------------------------------- the holy book on its carved stand, closed and wrapped in green cloth
// centre x, the stand's foot at y, scale k (about 340 wide, 190 high at k = 1). id, id-gl a soft glint on the gold border
export function holyBook(id, x, y, k = 1) {
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop"><g id="${id}">
      <ellipse cx="0" cy="4" rx="190" ry="14" fill="rgba(24,14,8,0.34)"/>
      <path d="M-160,0 L-140,-48 L140,-48 L160,0 Z" fill="#6a3c1c" class="ol"/><path d="M-100,0 Q-100,-30 -70,-30 Q-40,-30 -40,0 M40,0 Q40,-30 70,-30 Q100,-30 100,0" fill="#2a1a10" stroke="#c89a3a" stroke-width="3"/>
      <path d="M-150,-48 L-138,-64 L138,-64 L150,-48 Z" fill="#8a4e24" class="ol" style="stroke-width:3"/>
      <path d="M-148,-64 L-122,-170 L170,-170 L146,-64 Z" fill="#2a6a4a" class="ol"/>
      <path d="M-148,-64 L-122,-170 L-100,-170 L-122,-64 Z" fill="rgba(0,0,0,0.18)"/>
      <path d="M-134,-78 L-112,-158 L156,-158 L134,-78 Z" fill="none" stroke="#e0b040" stroke-width="6"/><path d="M-120,-88 L-102,-150 L146,-150 L124,-88 Z" fill="none" stroke="#f4d070" stroke-width="2.5"/>
      <g transform="translate(14,-118)"><path d="M0,-34 L10,-10 L34,0 L10,10 L0,34 L-10,10 L-34,0 L-10,-10 Z M0,-24 L0,24 M-24,0 L24,0" fill="#e8c050" stroke="#8a6a20" stroke-width="3"/><circle r="8" fill="#2a6a4a"/></g>
      <path d="M150,-64 L174,-72 L170,-170 L146,-166 Z" fill="#e8dcc0" class="ol" style="stroke-width:3"/>
      <path id="${id}-gl" d="M-96,-146 l22,0" stroke="#fff4c8" stroke-width="5" stroke-linecap="round" opacity="0.8"/></g></g>`;
}

// ---------------------------------------------------------------- the kalgi light: a jewelled plume of gold light with its glow
// centre of the jewel (x, y), scale k; the plume rises about 330 * k. ids: <id>, <id>-gl (the glow disc, pulse its opacity)
export function kalgi(id, x, y, k = 1) {
  let plume = '';
  for (let i = -5; i <= 5; i++) {
    const a = (i * 9 * Math.PI) / 180, tx = Math.sin(a) * 190, ty = -310 + Math.abs(i) * 22, mx = Math.sin(a) * 60, my = -150;
    plume += `<path d="M0,-34 Q${r1(mx)},${my} ${r1(tx)},${r1(ty)}" fill="none" stroke="#ffe08a" stroke-width="${i === 0 ? 11 : 8}" stroke-linecap="round"/><ellipse cx="${r1(tx)}" cy="${r1(ty)}" rx="9" ry="${r1(17 - Math.abs(i))}" transform="rotate(${r1(i * 9)} ${r1(tx)} ${r1(ty)})" fill="#fff0b8"/>`;
  }
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop"><g id="${id}">
      <circle id="${id}-gl" cx="0" cy="-160" r="330" fill="url(#glowGold)" opacity="0.85"/>
      ${plume}
      <path d="M-34,0 Q0,-62 34,0 Q0,22 -34,0 Z" fill="#e0b040" class="ol" style="stroke-width:3"/><path d="M-5,-34 Q10,-70 4,-96" stroke="#fff2c0" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M0,-52 L11,-30 L0,-10 L-11,-30 Z" fill="#c8283a" class="ol" style="stroke-width:2.5"/></g></g>`;
}

// ---------------------------------------------------------------- the whole mud wall of Chamkaur's field: base on y, a battered face with a rough parapet
export function mudWall(id, x, y, w, h) {
  const R = rng(w + h);
  let top = '', tex = '', cr = '';
  for (let xx = x - w / 2 + 14; xx < x + w / 2 - 50; xx += 90) top += `<path d="M${r1(xx)},${y - h + 6} Q${r1(xx + 2)},${y - h - 40} ${r1(xx + 28)},${y - h - 44} Q${r1(xx + 56)},${y - h - 40} ${r1(xx + 54)},${y - h + 6} Z" fill="#b08a5e" class="ol" style="stroke-width:4"/>`;
  for (let i = 0; i < 34; i++) { const tx = x - w / 2 + 20 + R() * (w - 40), ty = y - h + 24 + R() * (h - 50); tex += `<path d="M${r1(tx)},${r1(ty)} l${r1(24 + R() * 40)},${r1((R() - 0.5) * 6)}" stroke="${R() < 0.5 ? '#8a6a44' : '#c8a47a'}" stroke-width="${r1(3 + R() * 3)}" stroke-linecap="round" opacity="0.7"/>`; }
  for (let i = 0; i < 3; i++) { const cx = x - w / 2 + 120 + R() * (w - 240); cr += `<path d="M${r1(cx)},${y - h + 10} l${r1(8 + R() * 8)},50 l-10,40 l14,50" stroke="#6a4a2a" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
  return `<g id="${id}" data-k="cut-ok"><ellipse cx="${x}" cy="${y + 8}" rx="${r1(w * 0.55)}" ry="24" fill="rgba(24,14,8,0.4)"/>
      <path d="M${x - w / 2},${y} L${x - w / 2 + 12},${y - h} L${x + w / 2 - 12},${y - h} L${x + w / 2},${y} Z" fill="#b8946a" class="ol"/>${top}
      <path d="M${x - w / 2},${y} L${x - w / 2 + 12},${y - h} L${x - w / 2 + 70},${y - h} L${x - w / 2 + 50},${y} Z" fill="rgba(255,236,200,0.18)"/>
      <path d="M${x + w / 2},${y} L${x + w / 2 - 12},${y - h} L${x + w / 2 - 90},${y - h} L${x + w / 2 - 60},${y} Z" fill="rgba(40,20,8,0.18)"/>${tex}${cr}
      ${[...Array(Math.floor(w / 130))].map((_, i) => `<ellipse cx="${r1(x - w / 2 + 70 + i * 130 + R() * 30)}" cy="${y + 2}" rx="${r1(30 + R() * 20)}" ry="11" fill="#a07a50" class="ol" style="stroke-width:3"/>`).join('')}</g>`;
}

// a hillock: a rounded mound of earth with its top at yTop between x0 and x1 and its feet at yFoot (the profile is returned for footing())
export function hillock(id, x0, x1, yTop, yFoot, col = '#8a6a48', hi = '#a8845a') {
  const w = x1 - x0, flat = w * 0.5, l = x0 + (w - flat) / 2, rgt = x1 - (w - flat) / 2;
  const profile = [[x0 - 40, yFoot], [x0, yFoot - (yFoot - yTop) * 0.12], [l, yTop + 8], [rgt, yTop + 8], [x1, yFoot - (yFoot - yTop) * 0.12], [x1 + 40, yFoot]];
  const line = `M${profile.map((p) => p.join(',')).join(' L')}`;
  const d = `${line} L${x1 + 40},${yFoot + 3000} L${x0 - 40},${yFoot + 3000} Z`;
  return { svg: `<g id="${id}" data-k="cut-ok"><path d="${d}" fill="${col}"/><path d="${line}" fill="none" class="ol"/><path d="M${l},${yTop + 8} L${rgt},${yTop + 8}" stroke="${hi}" stroke-width="10" stroke-linecap="round" opacity="0.8"/>
      <path d="M${x0 + 30},${yFoot - 30} Q${l - 20},${yTop + 90} ${l},${yTop + 24} M${rgt},${yTop + 24} Q${rgt + 40},${yTop + 90} ${x1 - 30},${yFoot - 30}" stroke="${hi}" stroke-width="7" fill="none" opacity="0.5"/></g>`, profile };
}

// ---------------------------------------------------------------- the skyline of a great Mughal city: ramparts, a big dome, minarets, side domes
// centre x, base y, scale k (about 2300 * k wide, 640 * k tall). Windows <id>-w0..: lit arches (set opacity 0 to put a lamp out).
export function skyline(id, o = {}) {
  const { x = 540, y = 1300, k = 1, col = '#4a2a3e', edge = '#e08a58', lit = true } = o;
  const dome = (cx, r, h, fill = col) => `<path d="M${cx - r},0 C${cx - r * 1.12},${-h * 0.45} ${cx - r * 0.45},${-h * 0.8} ${cx},${-h} C${cx + r * 0.45},${-h * 0.8} ${cx + r * 1.12},${-h * 0.45} ${cx + r},0 Z" fill="${fill}" class="ol"/><path d="M${cx - r * 0.95},${-h * 0.2} C${cx - r * 0.9},${-h * 0.5} ${cx - r * 0.4},${-h * 0.78} ${cx - 4},${-h * 0.97}" fill="none" stroke="${edge}" stroke-width="7" opacity="0.7"/><path d="M${cx},${-h} L${cx},${-h - 70}" stroke="${OL}" stroke-width="7"/><circle cx="${cx}" cy="${-h - 76}" r="11" fill="#e0b040" class="ol" style="stroke-width:3"/>`;
  const mina = (cx, h, w = 46) => `<path d="M${cx - w / 2 - 8},0 L${cx - w / 2},${-h} L${cx + w / 2},${-h} L${cx + w / 2 + 8},0 Z" fill="${col}" class="ol"/><path d="M${cx - w / 2 - 8},0 L${cx - w / 2},${-h} L${cx - w / 2 + 12},${-h} L${cx - w / 2 + 2},0 Z" fill="${edge}" opacity="0.5"/>
      ${[0.45, 0.7].map((t) => `<rect x="${cx - w / 2 - 20}" y="${-h * t - 10}" width="${w + 40}" height="20" fill="${col}" class="ol" style="stroke-width:3"/>`).join('')}<path d="M${cx - w / 2 - 14},${-h} L${cx - w / 2 - 14},${-h - 14} L${cx + w / 2 + 14},${-h - 14} L${cx + w / 2 + 14},${-h} Z" fill="${col}" class="ol" style="stroke-width:3"/>
      <path d="M${cx - w / 2},${-h - 14} Q${cx},${-h - 96} ${cx + w / 2},${-h - 14} Z" fill="${col}" class="ol" style="stroke-width:3"/><path d="M${cx},${-h - 70} L${cx},${-h - 112}" stroke="${OL}" stroke-width="5"/><circle cx="${cx}" cy="${-h - 116}" r="8" fill="#e0b040" class="ol" style="stroke-width:2.5"/>`;
  let ramp = `<rect x="-1220" y="-150" width="2440" height="150" fill="${col}" class="ol"/>`;
  for (let xx = -1200; xx < 1200; xx += 56) ramp += `<rect x="${xx}" y="-184" width="34" height="38" fill="${col}" class="ol" style="stroke-width:3"/>`;
  const wins = [[-1040, -70], [-880, -70], [-700, -70], [-560, -70], [-190, -70], [190, -70], [560, -70], [700, -70], [880, -70], [1040, -70], [-330, -230], [330, -230], [-760, -250], [760, -250], [-1000, -230], [1000, -230]];
  const wsvg = lit ? wins.map(([wx, wy], i) => `<g id="${id}-w${i}"><circle cx="${wx}" cy="${wy}" r="40" fill="url(#lampG)"/><path d="M${wx - 12},${wy + 22} L${wx - 12},${wy - 12} Q${wx},${wy - 34} ${wx + 12},${wy - 12} L${wx + 12},${wy + 22} Z" fill="#ffd070"/></g>`).join('') : '';
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="cut-ok"><g id="${id}">
      ${mina(-1130, 330)}${mina(1130, 330)}${dome(-880, 120, 180)}${dome(880, 120, 180)}${dome(-1010, 70, 110)}${dome(1010, 70, 110)}
      ${mina(-680, 420)}${mina(680, 420)}${dome(-470, 150, 250)}${dome(470, 150, 250)}
      <rect x="-240" y="-300" width="480" height="300" fill="${col}" class="ol"/><path d="M-240,-300 L240,-300" stroke="${edge}" stroke-width="8" opacity="0.7"/>
      ${mina(-310, 560, 56)}${mina(310, 560, 56)}${dome(0, 220, 370)}
      ${[-140, 0, 140].map((ax) => `<path d="M${ax - 44},0 L${ax - 44},-150 Q${ax},-230 ${ax + 44},-150 L${ax + 44},0 Z" fill="#241428" class="ol" style="stroke-width:3"/>`).join('')}
      ${ramp}${wsvg}</g></g>`;
}

// ---------------------------------------------------------------- the long shadow: tapering dark bands thrown toward the viewer from the skyline's foot
// origin (x, y) is the foot of the skyline, the sun is behind it at x; L the length; returns a group <id> whose scale-y can be tweened from y
export function longShadow(id, x, y, L = 700, o = {}) {
  const col = o.col || '#150a22', op = o.op ?? 0.5;
  const tow = [[-1130, 56], [-880, 240], [-680, 56], [-470, 300], [-310, 56], [0, 440], [310, 56], [470, 300], [680, 56], [880, 240], [1130, 56]];
  const k = o.k || 0.8;
  const quads = tow.map(([dx, w]) => { const bx = x + dx * k, bw = w * k, fx = x + dx * k * 1.5, fw = bw * 1.35; return `<polygon points="${r1(bx - bw / 2)},${y} ${r1(bx + bw / 2)},${y} ${r1(fx + fw / 2)},${y + L} ${r1(fx - fw / 2)},${y + L}" fill="${col}"/>`; }).join('');
  return `<g id="${id}" opacity="${op}"><rect x="${r1(x - 1300 * k)}" y="${y}" width="${r1(2600 * k)}" height="${r1(L)}" fill="${col}" opacity="0.5"/>${quads}</g>`;
}

// ---------------------------------------------------------------- a raised seat: three marble steps and the base of the seat on top
// centre x, foot of the lowest step y, width w of the lowest step: returns { svg, top } where top is the y of the top step
export function dais(id, x, y, w = 620, steps = 3, h = 30) {
  let s = '';
  for (let i = 0; i < steps; i++) {
    const ww = w - i * w * 0.1, yy = y - (i + 1) * h;
    s += `<rect x="${r1(x - ww / 2)}" y="${yy}" width="${r1(ww)}" height="${h}" fill="${i % 2 ? '#e8dcc0' : '#f0e6cc'}" class="ol" style="stroke-width:3"/><rect x="${r1(x - ww / 2)}" y="${yy}" width="${r1(ww)}" height="7" fill="#e0b040"/>`;
  }
  return { svg: `<g id="${id}" data-k="cut-ok"><ellipse cx="${x}" cy="${y + 6}" rx="${r1(w * 0.58)}" ry="16" fill="rgba(24,14,8,0.4)"/>${s}</g>`, top: y - steps * h };
}

// a bolster cushion (centre x, base y, width w)
export function cushion(id, x, y, w = 300) {
  const h = w * 0.2;
  return `<g id="${id}" data-k="prop"><ellipse cx="${x}" cy="${y + 4}" rx="${r1(w * 0.55)}" ry="12" fill="rgba(24,14,8,0.4)"/>
      <path d="M${x - w / 2},${y} Q${x - w / 2 - 14},${y - h / 2} ${x - w / 2 + 10},${y - h} L${x + w / 2 - 10},${y - h} Q${x + w / 2 + 14},${y - h / 2} ${x + w / 2},${y} Z" fill="#a8243a" class="ol"/>
      <path d="M${x - w / 2 + 30},${y - h + 6} L${x + w / 2 - 30},${y - h + 6}" stroke="#f0c850" stroke-width="5" opacity="0.8"/><path d="M${x - w / 2 + 18},${y - 8} L${x + w / 2 - 18},${y - 8}" stroke="#e0b040" stroke-width="4" stroke-dasharray="3 9"/>
      ${[-1, 1].map((s) => `<circle cx="${x + s * (w / 2 + 4)}" cy="${y - h / 2}" r="9" fill="#e0b040" class="ol" style="stroke-width:3"/><path d="M${x + s * (w / 2 + 4)},${y - h / 2 + 8} l${s * 4},34" stroke="#e0b040" stroke-width="6" stroke-linecap="round"/>`).join('')}</g>`;
}

// ---------------------------------------------------------------- cusped arches for a hall wall (gold outline, dark recess), local to the hall's wall
export function hallArches(id, o = {}) {
  const arch = (cx, w, yb, h) => `<path d="M${cx - w},${yb} L${cx - w},${yb - h * 0.55} Q${cx - w},${yb - h * 0.82} ${cx - w * 0.5},${yb - h * 0.9} Q${cx - w * 0.2},${yb - h} ${cx},${yb - h * 1.1} Q${cx + w * 0.2},${yb - h} ${cx + w * 0.5},${yb - h * 0.9} Q${cx + w},${yb - h * 0.82} ${cx + w},${yb - h * 0.55} L${cx + w},${yb} Z" fill="${o.recess || '#2a1220'}" stroke="#e0b040" stroke-width="12"/><path d="M${cx - w + 22},${yb} L${cx - w + 22},${yb - h * 0.5} Q${cx},${yb - h * 0.95} ${cx + w - 22},${yb - h * 0.5} L${cx + w - 22},${yb}" fill="none" stroke="#b8862a" stroke-width="4" opacity="0.7"/>`;
  return `<g id="${id}" data-k="cut-ok">${arch(540, 250, 1700, 760)}${arch(-20, 110, 1700, 520)}${arch(1100, 110, 1700, 520)}</g>`;
}

// ---------------------------------------------------------------- a brass standing lamp with a flame (class fl) and a glow (class lmp); foot at y
export function lampStand(id, x, y, k = 1) {
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok"><g id="${id}"><ellipse cx="0" cy="4" rx="46" ry="9" fill="rgba(24,14,8,0.36)"/>
      <circle class="lmp" cx="0" cy="-330" r="170" fill="url(#lampG)"/>
      <path d="M-34,0 L-10,-40 L10,-40 L34,0 Z" fill="#c89a3a" class="ol"/><path d="M-7,-40 L-5,-250 L5,-250 L7,-40 Z" fill="#d8aa48" class="ol" style="stroke-width:3"/><circle cx="0" cy="-130" r="14" fill="#c89a3a" class="ol" style="stroke-width:3"/>
      <path d="M-44,-262 Q0,-232 44,-262 L30,-240 Q0,-222 -30,-240 Z" fill="#d8aa48" class="ol" style="stroke-width:3"/>
      <g class="fl" transform="translate(0,-262)"><path d="M0,-6 C-18,-30 -8,-56 0,-76 C8,-56 18,-30 0,-6 Z" fill="#ffd36a"/><path d="M0,-6 C-8,-20 -3,-34 0,-46 C3,-34 8,-20 0,-6 Z" fill="#fff6d0"/></g></g></g>`;
}

// a bird in flight (two wing strokes), centre (x, y), span 36 * k
export function bird(id, x, y, k = 1, col = '#1c1620') {
  return `<g id="${id}"><g transform="translate(${r1(x)},${r1(y)}) scale(${k})"><path d="M-22,2 Q-11,-14 0,0 Q11,-14 22,2" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
}

// an arrow in flight facing right (tip at +x), centre (x, y), length 150 * k, tilted rot degrees
export function arrowFly(id, x, y, k = 1, rot = 0) {
  return `<g id="${id}"><g transform="translate(${r1(x)},${r1(y)}) rotate(${rot}) scale(${k})"><path d="M-80,0 L72,0" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M-80,0 L72,0" stroke="#c8a060" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M72,-9 L100,0 L72,9 Z" fill="#c9ccd6" class="ol" style="stroke-width:3"/><path d="M-80,0 L-96,-12 M-70,0 L-86,-12 M-80,0 L-96,12 M-70,0 L-86,12" stroke="#e8e0d0" stroke-width="5" stroke-linecap="round"/></g></g>`;
}

// a scroll case hung at a saddle: a tube on a strap, centre (x, y), scale k
export function letterCase(id, x, y, k = 1, rot = 14) {
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${rot}) scale(${k})" data-k="prop"><g id="${id}"><path d="M-8,-70 Q-30,-90 -4,-120" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M-8,-70 Q-30,-90 -4,-120" fill="none" stroke="#a8242a" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="-20" y="-76" width="40" height="150" rx="14" fill="#7a4a24" class="ol"/><rect x="-20" y="-76" width="40" height="22" rx="8" fill="#c89a3a" class="ol" style="stroke-width:3"/><rect x="-20" y="52" width="40" height="22" rx="8" fill="#c89a3a" class="ol" style="stroke-width:3"/>
      <path d="M-9,-46 L-9,48" stroke="#b07a44" stroke-width="5" opacity="0.7"/><circle cx="0" cy="-8" r="9" fill="#a82222" class="ol" style="stroke-width:2.5"/></g></g>`;
}
