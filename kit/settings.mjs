// Zorawar Singh v2: settings in flat vector art. Everything is drawn in frame coordinates (1080 x 1920) but extends well
// past the frame (x -700 .. 1780) so parallax trucks and cranes never show an edge.
import { rng, r1, r2, OL } from './rig.mjs';
import { hillFort, dzong, taklakot, footing, groundAt, spurFort, contactShadow, dograFort, DOGRA_PROFILE, toWorld, toLocal } from './lib/forts.mjs';
export { hillFort, dzong, taklakot, footing, groundAt, spurFort, contactShadow, dograFort, DOGRA_PROFILE, toWorld, toLocal };   // v4: forts live in lib/forts.mjs (FORTS-GUIDE.md)

export function sky(id, stops, y0 = -800, y1 = 2000) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(0,${y0}) scale(1,${y1 - y0})">${stops.map((c, i) => `<stop offset="${r1((i / (stops.length - 1)) * 100) / 100}" stop-color="${c}"/>`).join('')}</linearGradient>
      <rect x="-900" y="-1400" width="2900" height="4200" fill="url(#${id})"/>`;
}
export function stars(n, seed, yMax, yMin = -900) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${r1(-600 + R() * 2300)}" cy="${r1(yMin + R() * (yMax - yMin))}" r="${r1(1 + R() * 2.4)}" fill="#ffffff" opacity="${(0.3 + R() * 0.6).toFixed(2)}"/>`;
  return s;
}
export function sun(x, y, r = 120, id = '') { return `<g ${id ? `id="${id}"` : ''}><circle cx="${x}" cy="${y}" r="${r * 3}" fill="url(#sunG)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff6dc"/></g>`; }
export function moon(x, y, r = 70, id = '') {
  return `<g ${id ? `id="${id}"` : ''}><circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#moonG)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#eef0f6"/>
    <path d="M${x - r * 0.5},${y - r * 0.3} q${r * 0.3},${-r * 0.3} ${r * 0.55},0 q${-r * 0.1},${r * 0.35} ${-r * 0.55},0 Z" fill="#c8ccd8" opacity="0.8"/>
    <circle cx="${x + r * 0.3}" cy="${y + r * 0.25}" r="${r * 0.22}" fill="#c8ccd8" opacity="0.75"/><circle cx="${x - r * 0.25}" cy="${y + r * 0.45}" r="${r * 0.12}" fill="#c8ccd8" opacity="0.7"/>
    <circle cx="${x + r * 0.45}" cy="${y - r * 0.4}" r="${r * 0.08}" fill="#b8bcc8"/></g>`;
}
// a mountain range with faceted shadow sides and jagged snow caps
export function peaks(seed, base, o = {}) {
  const R = rng(seed), x0 = o.x0 ?? -800, x1 = o.x1 ?? 1880, n = o.n || 6, hMin = o.hMin || 300, hMax = o.hMax || 700;
  const rock = o.rock || '#5a6a84', shade = o.shade || '#3e4c64', snowC = o.snow || '#f4f8ff', snowS = o.snowS || '#c8d8ee', line = o.line ?? 0.45;
  const pk = [], vl = [];
  const w = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) vl.push([x0 + i * w + (i && i < n ? (R() - 0.5) * w * 0.3 : 0), base - R() * (o.valley || 60)]);
  for (let i = 0; i < n; i++) pk.push([vl[i][0] + (vl[i + 1][0] - vl[i][0]) * (0.35 + R() * 0.3), base - hMin - R() * (hMax - hMin)]);
  if (o.big !== undefined) { const b = o.big; pk[b][1] = base - hMax * (o.bigK || 1.25); }
  let d = `M${x0},${base + 2400} L${r1(vl[0][0])},${r1(vl[0][1])}`;
  for (let i = 0; i < n; i++) d += ` L${r1(pk[i][0])},${r1(pk[i][1])} L${r1(vl[i + 1][0])},${r1(vl[i + 1][1])}`;
  d += ` L${x1},${base + 2400} Z`;
  let s = `<path d="${d}" fill="${rock}"/>`;
  for (let i = 0; i < n; i++) {
    const [px, py] = pk[i], [rx, ry] = vl[i + 1], [lx, ly] = vl[i];
    s += `<path d="M${r1(px)},${r1(py)} L${r1(rx)},${r1(ry)} L${r1(px + (rx - px) * 0.3)},${base + 2400} L${r1(px)},${base + 2400} Z" fill="${shade}"/>`;
    if (line > 0) {
      const f = line * (0.8 + R() * 0.4);
      const a = [px + (lx - px) * f, py + (ly - py) * f], b = [px + (rx - px) * f, py + (ry - py) * f];
      let z = '';
      const k = 5;
      for (let j = 1; j < k; j++) { const t = j / k; z += ` L${r1(b[0] + (a[0] - b[0]) * t)},${r1(b[1] + (a[1] - b[1]) * t + (j % 2 ? 40 + R() * 50 : -10))}`; }
      s += `<path d="M${r1(px)},${r1(py)} L${r1(b[0])},${r1(b[1])}${z} L${r1(a[0])},${r1(a[1])} Z" fill="${snowC}"/>`;
      s += `<path d="M${r1(px)},${r1(py)} L${r1(b[0])},${r1(b[1])} L${r1(px + (b[0] - px) * 0.3)},${r1(b[1] + 30)} Z" fill="${snowS}"/>`;
    }
  }
  return s;
}
// rolling snowfields (or grass / earth) from y down
export function field(seed, y, fill, o = {}) {
  const R = rng(seed);
  let d = `M-900,${y + 3000} L-900,${y}`;
  for (let x = -900; x <= 2000; x += 180) d += ` Q${x + 90},${r1(y - (o.amp ?? 40) * R())} ${x + 180},${r1(y + (R() - 0.5) * (o.amp ?? 40))}`;
  d += ` L2000,${y + 3000} Z`;
  return `<path d="${d}" fill="${fill}"/>${o.hi ? `<path d="M-900,${y + 30} Q540,${y - 40} 2000,${y + 30}" fill="none" stroke="${o.hi}" stroke-width="6" opacity="0.6"/>` : ''}`;
}
export function cloudBank(x0, x1, y, h, n, seed, fill, top, rmin = 70, rmax = 150) {
  const R = rng(seed), pts = [];
  for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * (i / (n - 1)) + (R() - 0.5) * 60, y + (R() - 0.5) * h, rmin + R() * (rmax - rmin)]);
  return pts.map(([x, yy, r]) => `<circle cx="${r1(x)}" cy="${r1(yy - 9)}" r="${r1(r)}" fill="${top}"/>`).join('') + pts.map(([x, yy, r]) => `<circle cx="${r1(x)}" cy="${r1(yy)}" r="${r1(r - 2)}" fill="${fill}"/>`).join('');
}
// ice crevasses on a glacier
export function crevasses(seed, y0, y1, n = 8) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const x = -400 + R() * 1900, y = y0 + R() * (y1 - y0), w = 120 + R() * 220; s += `<path d="M${r1(x)},${r1(y)} q${r1(w / 2)},${r1(14 + R() * 10)} ${r1(w)},0 q${r1(-w / 2)},${r1(-4)} ${r1(-w)},0 Z" fill="#6a8cb4"/><path d="M${r1(x)},${r1(y)} q${r1(w / 2)},6 ${r1(w)},0" stroke="#3e5a80" stroke-width="3" fill="none"/>`; }
  return s;
}
export function rocks(seed, pts, col = '#5a5a64', snowcap = true) {
  const R = rng(seed);
  return pts.map(([x, y, k]) => `<g transform="translate(${x},${y}) scale(${k})"><path d="M-80,0 L-60,-60 L-10,-90 L50,-70 L80,0 Z" fill="${col}" class="ol"/><path d="M-10,-90 L50,-70 L80,0 L20,0 Z" fill="rgba(0,0,0,.2)"/>${snowcap ? `<path d="M-60,-60 L-10,-90 L50,-70 L40,-52 Q10,-64 -16,-60 Q-40,-50 -60,-60 Z" fill="#f4f8ff"/>` : ''}</g>`).join('');
}
// poplars (Ladakh), deodars (Kishtwar), birches (Russia)
export const poplar = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-6" y="-60" width="12" height="60" fill="#5a3a22"/><path d="M0,-330 C34,-260 36,-120 0,-50 C-36,-120 -34,-260 0,-330 Z" fill="#c8a038" class="ol" style="stroke-width:3"/><path d="M0,-300 C14,-240 16,-140 0,-70" stroke="#a88020" stroke-width="4" fill="none"/></g>`;
export const deodar = (x, y, k, snowy = false) => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-8" y="-50" width="16" height="50" fill="#4a2e1a"/>${[0, 1, 2, 3].map((i) => `<path d="M${-110 + i * 22},${-40 - i * 70} L0,${-150 - i * 70} L${110 - i * 22},${-40 - i * 70} Z" fill="#2e5a3e" class="ol" style="stroke-width:3"/>${snowy ? `<path d="M${-70 + i * 14},${-80 - i * 70} L0,${-150 - i * 70} L${70 - i * 14},${-80 - i * 70} Q0,${-100 - i * 70} ${-70 + i * 14},${-80 - i * 70} Z" fill="#f4f8ff"/>` : ''}`).join('')}</g>`;
export const birch = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><path d="M-10,0 L-6,-520 L6,-520 L10,0 Z" fill="#e8e8ec" class="ol" style="stroke-width:3"/><path d="M-8,-80 L4,-84 M-7,-200 L6,-204 M-7,-320 L5,-318 M-6,-420 L5,-424" stroke="${OL}" stroke-width="5"/>
  <path d="M0,-380 L-80,-470 M0,-300 L70,-400 M-60,-450 L-90,-520 M50,-380 L80,-450" stroke="#3a3238" stroke-width="5" stroke-linecap="round"/></g>`;

// ---- Kahlur (Bilaspur): green Shivalik hills, terraces, the Sutlej, a slate-roofed stone house and a small shikhara ----
export function kahlur(pre) {
  return `${sky(`${pre}-sky`, ['#6ab0e8', '#a8d4f0', '#f4e2b8'])}
      ${sun(860, 380, 90)}
      ${peaks(41, 900, { rock: '#8aa0b8', shade: '#7088a4', snow: '#f4f8ff', hMin: 120, hMax: 260, n: 7, line: 0.35 })}
      ${field(42, 1040, '#5a8a4a', { amp: 90 })}${field(43, 1200, '#4a7a3e', { amp: 70 })}
      <path d="M-900,1380 Q200,1300 540,1360 T2000,1330 L2000,1450 Q540,1470 -900,1460 Z" fill="#6a9ab8"/><path d="M-200,1400 Q300,1380 800,1405" stroke="#a8d0e8" stroke-width="5" fill="none"/>
      ${field(44, 1440, '#6a9a4e', { amp: 30 })}
      ${[0, 1, 2, 3].map((i) => `<path d="M-900,${1520 + i * 70} Q540,${1490 + i * 70} 2000,${1525 + i * 70}" fill="none" stroke="#4e7a3a" stroke-width="5"/>`).join('')}
      <g transform="translate(200,1250) scale(0.9)"><path d="M-40,0 L-40,-120 L0,-220 L40,-120 L40,0 Z" fill="#d8ccb0" class="ol"/><path d="M0,-220 L0,-250" stroke="${OL}" stroke-width="4"/><path d="M0,-250 L28,-240 L0,-230 Z" fill="#f0962a"/></g>
      <g transform="translate(800,1618) scale(1.65)"><rect x="-170" y="-170" width="340" height="170" fill="#a89478" class="ol"/>${[[-130, -150], [-60, -150], [10, -150], [80, -150], [-130, -100], [-60, -100], [10, -100], [80, -100], [-130, -50], [10, -50], [80, -50]].map(([x, y]) => `<rect x="${x}" y="${y}" width="56" height="34" fill="none" stroke="#7a6a54" stroke-width="3"/>`).join('')}
        <path d="M-200,-170 L0,-280 L200,-170 Z" fill="#5a6470" class="ol"/><path d="M-160,-192 L160,-192 M-110,-220 L110,-220 M-60,-248 L60,-248" stroke="#3e4650" stroke-width="4"/>
        <rect x="-40" y="-110" width="80" height="110" fill="#5a3418" class="ol"/><rect x="100" y="-130" width="44" height="44" fill="#2a1e1a" class="ol" style="stroke-width:3"/></g>`;
}
// ---- Jammu: a palace front with cusped arches, a jharokha balcony and chhatris over a parade ground ----
export function jammu(pre) {
  const arch = (x, y, w, h) => `<path d="M${x},${y} L${x},${y - h + w / 2} Q${x},${y - h} ${x + w / 2},${y - h - w * 0.2} Q${x + w},${y - h} ${x + w},${y - h + w / 2} L${x + w},${y} Z" fill="#4a2a1e" class="ol" style="stroke-width:3"/>`;
  const chhatri = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-50" y="-80" width="12" height="80" fill="#e8d8b8" class="ol" style="stroke-width:3"/><rect x="38" y="-80" width="12" height="80" fill="#e8d8b8" class="ol" style="stroke-width:3"/><path d="M-66,-80 L66,-80 L56,-96 L-56,-96 Z" fill="#e8d8b8" class="ol" style="stroke-width:3"/><path d="M-54,-96 C-54,-170 54,-170 54,-96 Z" fill="#f0e4c8" class="ol" style="stroke-width:3"/><path d="M0,-150 L0,-180" stroke="#e0b040" stroke-width="6"/></g>`;
  let arches = '';
  for (let i = 0; i < 9; i++) arches += arch(-480 + i * 220, 1560, 110, 220) + arch(-480 + i * 220, 1240, 110, 150);
  return `${sky(`${pre}-sky`, ['#4a8ad0', '#9ac8ec', '#f8e0b0'])}
      ${peaks(51, 820, { rock: '#7a90b0', shade: '#62789a', hMin: 100, hMax: 220, n: 6, line: 0.3 })}
      <rect x="-700" y="1000" width="2600" height="640" fill="#d8c4a0" class="ol"/>
      <rect x="-700" y="1000" width="2600" height="40" fill="#c8a878"/><path d="M-700,1290 L1900,1290" stroke="#b89868" stroke-width="10"/>
      ${arches}
      <g transform="translate(540,1090)"><path d="M-170,0 L170,0 L150,-160 L-150,-160 Z" fill="#e8d8b8" class="ol"/><path d="M-190,0 L190,0 L190,22 L-190,22 Z" fill="#c8a878" class="ol"/>${[-110, -40, 30, 100].map((x) => arch(x - 20, -10, 40, 120)).join('')}<path d="M-160,-160 C-160,-280 160,-280 160,-160 Z" fill="#f0e4c8" class="ol"/><path d="M0,-250 L0,-300" stroke="#e0b040" stroke-width="8"/></g>
      ${chhatri(-200, 1000, 1.2)}${chhatri(1280, 1000, 1.2)}${chhatri(140, 1000, 0.9)}${chhatri(940, 1000, 0.9)}
      <rect x="-900" y="1640" width="2900" height="800" fill="#c8a878"/><path d="M-900,1640 L2000,1640" stroke="#a88a5a" stroke-width="8"/>`;
}
// ---- Leh: the nine-storey palace on the ridge, the Tsemo gompa above, flat-roofed town and chortens below ----
export function leh(pre, o = {}) {
  const tier = (w, h, y) => `<path d="M${-w / 2},${y} L${-w / 2 + 12},${y - h} L${w / 2 - 12},${y - h} L${w / 2},${y} Z" fill="#c8b898" class="ol"/>`;
  let pal = '';
  const tiers = [[520, 110], [480, 100], [440, 90], [400, 90], [360, 80]];
  let yy = 0;
  for (const [w, h] of tiers) {
    pal += tier(w, h, yy);
    for (let x = -w / 2 + 50; x < w / 2 - 40; x += 62) pal += `<rect x="${x}" y="${yy - h + 30}" width="30" height="36" fill="#4a2e22"/><rect x="${x - 4}" y="${yy - h + 24}" width="38" height="8" fill="#7a3a2a"/>`;
    yy -= h;
  }
  pal += `<path d="M-180,${yy} L180,${yy} L174,${yy - 26} L-174,${yy - 26} Z" fill="#7a3a2a" class="ol" style="stroke-width:3"/>`;
  const house = (x, y, w, h) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="#e8e0d0" class="ol" style="stroke-width:3"/><rect x="${x - 4}" y="${y - h - 10}" width="${w + 8}" height="12" fill="#6a4a32"/><rect x="${x + w / 2 - 10}" y="${y - h + 20}" width="20" height="22" fill="#3a2a22"/>`;
  let town = '';
  const R = rng(61);
  for (let i = 0; i < 16; i++) town += house(-600 + i * 150 + R() * 40, 1560 + (i % 3) * 30, 90 + R() * 40, 70 + R() * 40);
  return `${sky(`${pre}-sky`, o.sky || ['#1a4a9a', '#4a8ad8', '#bcdcf4'])}
      ${o.sun ? sun(o.sun[0], o.sun[1], 90) : ''}
      ${peaks(62, 900, { rock: '#8a7a78', shade: '#6a5c5c', hMin: 260, hMax: 560, n: 6 })}
      <path d="M-900,1500 L-300,1250 L100,1060 L420,980 L640,980 L900,1140 L1300,1300 L2000,1500 L2000,2600 L-900,2600 Z" fill="#a8906a" class="ol"/>
      <path d="M420,980 L640,980 L900,1140 L700,2600 L420,2600 Z" fill="rgba(0,0,0,.12)"/>
      ${footing([[100, 1060], [420, 980], [640, 980]], 90, 580, 1080, { wall: '#c8b898', dark: '#9a8a68', ledge: 20, ledgeCol: '#9a8a68' })}<g transform="translate(330,1080) scale(0.95)">${pal}</g>
      <g transform="translate(700,760) scale(0.55)"><path d="M-200,400 L-60,0 L60,0 L200,400 Z" fill="#a8906a"/><rect x="-80" y="-120" width="160" height="120" fill="#f2eee4" class="ol"/><rect x="-80" y="-120" width="160" height="22" fill="#9a2a2a"/></g>
      ${o.flags ? `<path d="M770,700 L330,1080" stroke="none"/>` : ''}
      ${field(63, 1540, '#c8b28a', { amp: 20 })}
      ${town}
      ${[[-250, 1720], [880, 1740], [1180, 1700]].map(([x, y]) => `<g transform="translate(${x},${y}) scale(0.35)"><rect x="-150" y="-60" width="300" height="60" fill="#f4f2ec" class="ol"/><path d="M-90,-60 C-96,-170 96,-170 90,-60 Z" fill="#f8f6f0" class="ol"/><path d="M-26,-150 L-12,-300 L12,-300 L26,-150 Z" fill="#d8b040" class="ol"/></g>`).join('')}
      ${[-420, -320, 980, 1120, 1240].map((x, i) => poplar(x, 1640 + (i % 2) * 40, 0.8)).join('')}
      ${field(64, 1800, '#b8a07a', { amp: 16 })}`;
}
// ---- Skardu: Kharpocho fort on a rocky spur above the Indus. v4 (Razz image 5): the spur has a flat top and the fort's
// footing is cut into it (lib/forts.mjs spurFort), so the walls can never hang in the air. ----
export const SKARDU_SPUR = [[-200, 1700], [-60, 1300], [60, 1060], [150, 930], [200, 905], [600, 905], [660, 935], [820, 1200], [960, 1500], [1100, 1700]];
export function skardu(pre, o = {}) {
  const sp = spurFort(400, 0.7, SKARDU_SPUR, { wall: '#b8a888', top: '#ccbc9c', flag: o.flag });
  return `${sky(`${pre}-sky`, o.sky || ['#2a3e6a', '#7a8ab8', '#e8c8a8'])}
      ${peaks(71, 880, { rock: '#7a6e6a', shade: '#5a5050', hMin: 300, hMax: 640, n: 5 })}
      <path d="M-900,1700 Q540,1600 2000,1700 L2000,1900 L-900,1900 Z" fill="#7a9ab8"/><path d="M-400,1720 Q400,1660 1200,1720" stroke="#b8d4ec" stroke-width="6" fill="none"/>
      ${sp.rock}
      <path d="M80,1060 L200,1100 L160,1300 L300,1500" stroke="#4a403a" stroke-width="5" fill="none"/>
      ${sp.fort}
      ${field(72, 1880, '#c8b8a0', { amp: 20 })}`;
}
// ---- Reasi / Kishtwar (v6, note 3): the Dogra fort on a wooded hill. Every prop stands on a ground line it is given: trees and houses are
// placed with y = ground(x) + depth, never in the air. ----
const cloud = (x, y, k, tint = '#ffffff', under = '#eadbe2', o = 0.92) => `<g transform="translate(${x},${y}) scale(${k})" opacity="${o}"><ellipse cx="10" cy="6" rx="150" ry="26" fill="${under}"/><circle cx="-70" cy="-12" r="38" fill="${tint}"/><circle cx="-22" cy="-32" r="52" fill="${tint}"/><circle cx="42" cy="-20" r="42" fill="${tint}"/><circle cx="92" cy="-4" r="30" fill="${tint}"/><ellipse cx="10" cy="0" rx="146" ry="22" fill="${tint}"/></g>`;
const pineT = (x, y, k, c = '#2f5a3c', lit = '#4a7a4c') => `<g transform="translate(${r1(x)},${r1(y)}) scale(${r1(k * 100) / 100})"><rect x="-4" y="-18" width="8" height="20" fill="#4a3220"/>${[0, 1, 2].map((i) => `<path d="M${-34 + i * 7},${-14 - i * 38} L0,${-70 - i * 38} L${34 - i * 7},${-14 - i * 38} Z" fill="${c}" class="ol" style="stroke-width:3"/>`).join('')}<path d="M-4,-120 L0,-146 L5,-120 Z" fill="${lit}"/></g>`;
const leafT = (x, y, k, c = '#3f6a3a', lit = '#5e8a48') => `<g transform="translate(${r1(x)},${r1(y)}) scale(${r1(k * 100) / 100})"><rect x="-5" y="-44" width="10" height="46" fill="#4a3220"/><circle cx="0" cy="-70" r="36" fill="${c}" class="ol" style="stroke-width:3"/><circle cx="-26" cy="-52" r="25" fill="${c}" class="ol" style="stroke-width:3"/><circle cx="28" cy="-54" r="27" fill="${c}" class="ol" style="stroke-width:3"/><circle cx="-8" cy="-82" r="18" fill="${lit}"/></g>`;
// a ground line made of a few waves: { svg: the filled hill, at(x): its height at x }, so anything can stand exactly on it
function ridgeLine(seed, y, amp, fill) {
  const R = rng(seed), a = R() * 6, b = R() * 6, pts = [];
  for (let x = -900; x <= 2000; x += 30) pts.push([x, r1(y + amp * (0.55 * Math.sin(x / 270 + a) + 0.35 * Math.sin(x / 96 + b)))]);
  return { svg: `<path d="M${pts.map((p) => p.join(',')).join(' L')} L2000,${y + 3000} L-900,${y + 3000} Z" fill="${fill}"/>`, at: (x) => groundAt(pts, x), pts };
}
// n trees standing on `prof` between x0 and x1, `dy` below its line; back to front
function forestOn(prof, seed, n, x0, x1, dy0, dy1, k0, k1, cols, skip) {
  const R = rng(seed), items = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), d = dy0 + R() * (dy1 - dy0), y = (typeof prof === 'function' ? prof(x) : groundAt(prof, x)) + d;
    if (skip && skip(x, y)) continue;
    const k = k0 + (k1 - k0) * ((d - dy0) / Math.max(1, dy1 - dy0)) * (0.8 + R() * 0.4);
    items.push({ y, svg: R() < 0.5 ? pineT(x, y + 2, k, cols[0], cols[1]) : leafT(x, y + 2, k * 0.9, cols[2], cols[3]) });
  }
  return items.sort((a, b) => a.y - b.y);
}
// a pahari house: whitewashed stone, a slate (or tile) pitched roof, a dark door and a window; it stands on y
const pahari = (x, y, k, roof = '#6a727c') => `${contactShadow(x, y, 104 * k)}<g transform="translate(${r1(x)},${r1(y)}) scale(${k})"><rect x="-52" y="-72" width="104" height="72" fill="#eadfc4" class="ol" style="stroke-width:3.5"/><path d="M20,-72 L52,-72 L52,0 L20,0 Z" fill="rgba(80,50,20,.14)"/><path d="M-66,-68 L0,-124 L66,-68 Z" fill="${roof}" class="ol" style="stroke-width:3.5"/><path d="M-44,-80 L0,-116 M44,-80 L0,-116" stroke="rgba(0,0,0,.2)" stroke-width="3"/><path d="M-18,0 L-18,-34 Q0,-48 18,-34 L18,0 Z" fill="#4a2e1c"/><rect x="26" y="-56" width="16" height="18" fill="#2a1e1a"/><rect x="-42" y="-56" width="14" height="16" fill="#2a1e1a"/></g>`;
// the Reasi view: the world is drawn once; the shot crane-ups through the layers (depths in the array)
export const REASI = { x: 540, y: 1330, k: 0.62 };
export function reasi(pre) {
  const { x: FX, y: FY, k: FK } = REASI;
  // the hill's ground line in the world: the fort's hilltop from DOGRA_PROFILE, long wooded flanks on both sides
  const wp = [[-700, 1730], [-260, 1590], [-40, 1440], ...toWorld(DOGRA_PROFILE.slice(2, 11), FX, FY, FK), [1130, 1420], [1330, 1590], [1800, 1730]];
  const hillAt = (x) => groundAt(wp, x), gateX = FX + 215 * FK, gateY = hillAt(FX + 215 * FK);
  // L0: sky, low sun, soft clouds, birds
  const L0 = `${sky(`${pre}-sky`, ['#3a72c4', '#7fb6e8', '#f3d9a8', '#fbe0b0'])}${sun(210, 960, 56)}
      <ellipse cx="300" cy="900" rx="420" ry="26" fill="rgba(255,226,176,.55)"/>
      <g id="${pre}-clouds">${cloud(120, 470, 1.25, '#fffaf0', '#f1d6c8')}${cloud(700, 380, 1.1)}${cloud(930, 640, 0.9, '#fff4e4', '#f1d6c8')}${cloud(430, 700, 0.8, '#fff4e4', '#f1d6c8', 0.8)}${cloud(-160, 760, 0.9, '#fffaf0', '#f1d6c8', 0.8)}</g>
      <g id="${pre}-birds">${[[760, 600, 1], [830, 560, 0.8], [890, 625, 0.9], [210, 600, 0.9], [270, 560, 0.75]].map(([bx, by, bk], i) => `<g transform="translate(${bx},${by}) scale(${bk})"><g id="${pre}-bd${i}"><path d="M-17,2 Q-9,-12 0,0 Q9,-12 17,2" stroke="#2a2630" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`).join('')}</g>`;
  // L1: the Pir Panjal, hazy blue with snow, the haze thickest at its foot
  const L1 = `${peaks(77, 1060, { rock: '#b4c6de', shade: '#a0b6d4', snow: '#fbfdff', snowS: '#dfe9f6', hMin: 200, hMax: 400, n: 8, line: 0.5, valley: 80 })}
      <defs><linearGradient id="${pre}-hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dcb4" stop-opacity="0"/><stop offset="1" stop-color="#f6dcb4" stop-opacity="0.9"/></linearGradient></defs>
      <rect x="-900" y="700" width="2900" height="400" fill="url(#${pre}-hz)"/>`;
  // L2: two ridges of wooded hills in haze, trees standing on the ridge lines
  const r1_ = ridgeLine(91, 975, 42, '#a2bcb4'), r2_ = ridgeLine(92, 1052, 48, '#74a083');
  const t1 = forestOn(r1_.at, 93, 34, -300, 1400, 2, 2, 0.2, 0.2, ['#6f9a8c', '#8ab4a4', '#6f9a8c', '#8ab4a4']).map((t) => t.svg).join('');
  const t2 = forestOn(r2_.at, 94, 30, -300, 1400, 2, 2, 0.34, 0.34, ['#3f7050', '#5a8a5c', '#3f7050', '#5a8a5c']).map((t) => t.svg).join('');
  const L2 = `${r1_.svg}${t1}<rect x="-900" y="940" width="2900" height="90" fill="#f6dcb4" opacity="0.2"/>${r2_.svg}${t2}`;
  // L3: the fort hill: green flanks lit from the left, terraces, a zigzag path to the gate, the fort, trees and a few houses at its foot
  const ter = [0, 1, 2, 3].map((i) => { let d = ''; for (let x = -200; x <= 1280; x += 80) d += `${d ? ' L' : 'M'}${x},${r1(hillAt(x) + 64 + i * 68 + Math.sin(x / 70 + i) * 5)}`; return `<path d="${d}" fill="none" stroke="#3c5c2e" stroke-width="9" opacity="0.5" transform="translate(0,7)"/><path d="${d}" fill="none" stroke="#8cb060" stroke-width="7" opacity="0.8"/>`; }).join('');
  const zig = [[gateX, gateY + 8], [560, gateY + 50], [770, gateY + 104], [470, gateY + 160], [720, gateY + 222], [400, gateY + 286], [630, gateY + 350], [330, gateY + 410]];
  const path = zig.slice(1).map((p, i) => `<path d="M${r1(zig[i][0])},${r1(zig[i][1])} L${r1(p[0])},${r1(p[1])}" stroke="#8a6a44" stroke-width="${r1(13 + i * 1.8)}" stroke-linecap="round" fill="none"/>`).join('') + zig.slice(1).map((p, i) => `<path d="M${r1(zig[i][0])},${r1(zig[i][1])} L${r1(p[0])},${r1(p[1])}" stroke="#dcc592" stroke-width="${r1(8 + i * 1.8)}" stroke-linecap="round" fill="none"/>`).join('');
  const fort = dograFort(FX, FY, FK, { rock: 'none', profile: toLocal(wp, FX, FY, FK), flag: `${pre}-flag`, wall: '#bf9a6c' });
  const HOMES = [[130, 1610, 0.62, '#6a727c'], [250, 1628, 0.7, '#b5583a'], [880, 1612, 0.66, '#6a727c'], [980, 1636, 0.72, '#b5583a'], [360, 1650, 0.6, '#6a727c']];
  // trees keep clear of the gate road and out of the way of the houses (no tree in front of a house's door)
  const skipGate = (x, y) => (Math.abs(x - gateX) < 120 && y < gateY + 190) || x < 80 || x > 1000 || HOMES.some(([hx, hy]) => Math.abs(x - hx) < 90 && y > hy - 30 && y < hy + 110);
  const cols = ['#2f5a3c', '#4a7a4c', '#3f6a3a', '#5e8a48'];
  const apron = forestOn(hillAt, 98, 26, 70, 1010, 12, 44, 0.62, 0.76, cols, skipGate);     // the lush belt right under the wall, as in the photographs
  const trees = [...apron, ...forestOn(hillAt, 95, 58, 60, 1020, 46, 360, 0.7, 1.25, cols, skipGate)];
  const homes = HOMES.map(([x, y, k, c]) => ({ y, svg: pahari(x, y, k, c) }));
  const front = [...trees, ...homes].sort((a, b) => a.y - b.y).map((t) => t.svg).join('');
  const L3 = `<path d="M${wp.map((p) => p.join(',')).join(' L')} L1800,2400 L-700,2400 Z" fill="#5f8248" class="ol"/>
      <path d="M${wp.map((p) => p.join(',')).join(' L')} L1800,2400 L-700,2400 Z" fill="url(#${pre}-lit)"/>${ter}${path}${fort}${front}
      <defs><linearGradient id="${pre}-lit" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1080" y2="0"><stop offset="0" stop-color="#fff0c0" stop-opacity="0.26"/><stop offset="0.55" stop-color="#fff0c0" stop-opacity="0"/><stop offset="1" stop-color="#1a2a10" stop-opacity="0.2"/></linearGradient></defs>`;
  // L4: the Chenab with the low sun on it, the near bank, boulders, reeds, a boat
  const R = rng(5); let glints = '';
  for (let i = 0; i < 30; i++) { const near = i < 14, x = near ? 40 + R() * 420 : -60 + R() * 1260, y = 1726 + R() * 118; glints += `<path d="M${r1(x)},${r1(y)} h${r1(22 + R() * 60)}" stroke="${near ? '#fff2c8' : '#ffffff'}" stroke-width="${r1(3.5 + R() * 3)}" stroke-linecap="round" opacity="${r2(0.45 + R() * 0.45)}"/>`; }
  const L4 = `<defs><linearGradient id="${pre}-rv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86bcd8"/><stop offset="1" stop-color="#3a7ca8"/></linearGradient></defs>
      <path d="M-900,1712 Q-300,1694 300,1716 T1100,1708 T2000,1700 L2000,1900 L-900,1900 Z" fill="url(#${pre}-rv)"/>
      <path d="M-900,1712 Q-300,1694 300,1716 T1100,1708 T2000,1700" fill="none" stroke="#4a6a3a" stroke-width="7" opacity="0.7"/>
      <g id="${pre}-gl">${glints}</g>
      <g transform="translate(760,1790)"><path d="M-84,-8 Q-70,16 0,18 Q70,16 84,-8 Q0,0 -84,-8 Z" fill="#6a4426" class="ol" style="stroke-width:3.5"/><path d="M-60,-8 L60,-8" stroke="#8a5e34" stroke-width="5"/></g>
      ${field(96, 1872, '#46763a', { amp: 26, hi: '#7aa850' })}
      ${rocks(97, [[140, 1960, 0.9], [940, 1990, 1.1]], '#7a7468', false)}
      ${[60, 200, 880, 1010].map((x, i) => `<g transform="translate(${x},${1878 + (i % 2) * 22})" stroke="#3e6a30" stroke-width="5" stroke-linecap="round" fill="none"><path d="M0,0 L-12,-46 M0,0 L2,-58 M0,0 L14,-44"/></g>`).join('')}`;
  return { layers: [[0, L0], [0.12, L1], [0.3, L2], [0.8, L3], [1, L4]], ids: { flag: `${pre}-flag`, birds: `${pre}-birds`, flaps: [0, 1, 2, 3, 4].map((i) => `${pre}-bd${i}`), clouds: `${pre}-clouds`, glints: `${pre}-gl` }, gate: [r1(gateX), r1(gateY)], hill: wp };
}
// the Dogra fort on its own wooded hill, for a far layer (Kishtwar): hill, trees on its flanks, then the fort standing in it
export function dograHill(x, y, k, o = {}) {
  const wp = toWorld(DOGRA_PROFILE, x, y, k), at = (xx) => groundAt(wp, xx);
  const trees = forestOn(at, o.seed || 31, o.n || 22, x - 540 * k, x + 540 * k, 50 * k, 300 * k, 0.28, 0.52, ['#2a4a34', '#3f6a44', '#34603a', '#4a7a46'], (xx) => Math.abs(xx - (x + 215 * k)) < 90 * k).map((t) => t.svg).join('');
  const hill = `<path d="M${wp.map((p) => p.join(',')).join(' L')} L${wp[wp.length - 1][0]},${r1(y + 900 * k)} L${wp[0][0]},${r1(y + 900 * k)} Z" fill="${o.rock || '#4a5e3a'}" class="ol"/><path d="M${wp[0][0]},${wp[0][1]} L${wp[2][0]},${wp[2][1]} L${wp[3][0]},${wp[3][1]} L${wp[3][0] + 30},${r1(y + 900 * k)} L${wp[0][0]},${r1(y + 900 * k)} Z" fill="rgba(255,230,160,.12)"/>`;
  return `${hill}${dograFort(x, y, k, { ...o, rock: 'none', profile: DOGRA_PROFILE })}${trees}`;
}
// ---- Mount Kailash: a steep snow pyramid with rock strata and the central gully down its south face ----
export function kailash(x, y, k) {
  const strata = [[-392, 118], [-322, 168], [-250, 222], [-178, 278], [-104, 338], [-44, 398]];
  return `<g transform="translate(${x},${y}) scale(${k})">
      <path d="M-540,0 L-372,-150 L-300,-182 L-176,-398 L-108,-448 L-52,-546 L0,-574 L56,-548 L116,-446 L180,-402 L300,-196 L396,-142 L540,0 Z" fill="#6a6478" class="ol"/>
      <path d="M0,-574 L56,-548 L116,-446 L180,-402 L300,-196 L396,-142 L540,0 L96,0 L28,-262 Z" fill="#514c62"/>
      <path d="M-196,-364 L-176,-398 L-108,-448 L-52,-546 L0,-574 L56,-548 L116,-446 L180,-402 L206,-358 L158,-372 L132,-336 L86,-398 L44,-360 L6,-414 L-34,-352 L-78,-396 L-118,-332 L-150,-380 Z" fill="#f8fbff" class="ol" style="stroke-width:4"/>
      <path d="M0,-574 L56,-548 L116,-446 L180,-402 L206,-358 L158,-372 L132,-336 L86,-398 L44,-360 L6,-414 Z" fill="#d2dff0"/>
      ${strata.map(([yy, w], i) => `<path d="M${-w},${yy + 6} L${r1(-w * 0.55)},${yy - 6} L${r1(-w * 0.2)},${yy + 4} L${r1(w * 0.28)},${yy - 8} L${r1(w * 0.62)},${yy + 2} L${w},${yy - 2}" fill="none" stroke="#eef4fc" stroke-width="${13 - i}" stroke-linecap="round" stroke-linejoin="round" opacity="${i % 2 ? 0.75 : 0.95}"/>`).join('')}
      <path d="M-4,-482 L-20,-386 L-2,-330 L-26,-232 L-6,-150 L-30,-52 L6,-58 L16,-160 L2,-236 L20,-326 L6,-388 L14,-480 Z" fill="#f8fbff" class="ol" style="stroke-width:3"/>
    </g>`;
}
export function lake(y, h = 260, col = '#2a7ac8', hi = '#8ac4f0') {
  return `<path d="M-900,${y} Q540,${y - 30} 2000,${y} L2000,${y + h} Q540,${y + h + 30} -900,${y + h} Z" fill="${col}"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M${-300 + i * 380},${y + 40 + i * 50} l220,0" stroke="${hi}" stroke-width="6" stroke-linecap="round" opacity="0.8"/>`).join('')}`;
}
// ---- a palace hall: carved wooden pillars, plain silk hangings, butter lamps (Leh tribute, treaty) ----
export function hall(pre, o = {}) {
  const pillar = (x) => `<rect x="${x - 26}" y="700" width="52" height="1000" fill="#8a3a2a" class="ol"/><path d="M${x - 70},700 L${x + 70},700 L${x + 50},660 L${x - 50},660 Z" fill="#c89a3a" class="ol"/><path d="M${x - 26},900 L${x + 26},900 M${x - 26},1100 L${x + 26},1100" stroke="#c89a3a" stroke-width="8"/>`;
  return `<rect x="-900" y="-1400" width="2900" height="4200" fill="${o.wall || '#5a2a22'}"/>
      <rect x="-900" y="560" width="2900" height="110" fill="#3a1a16"/>${[...Array(14)].map((_, i) => `<rect x="${-900 + i * 210}" y="580" width="120" height="70" fill="${['#2a6fd0', '#2f9a4a', '#d23a2a', '#f2c230'][i % 4]}" opacity="0.7"/>`).join('')}
      ${[-300, 160, 920, 1380].map((x) => pillar(x)).join('')}
      ${[-80, 1160].map((x) => `<rect x="${x - 90}" y="720" width="180" height="420" fill="${o.hang || '#c8a040'}" class="ol"/><rect x="${x - 70}" y="740" width="140" height="380" fill="none" stroke="#8a2a2a" stroke-width="8"/>`).join('')}
      <rect x="-900" y="1700" width="2900" height="900" fill="${o.floor || '#7a4a2e'}"/><path d="M-900,1700 L2000,1700" stroke="#3a1a10" stroke-width="10"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M-900,${1760 + i * 60} L2000,${1760 + i * 60}" stroke="#6a3e24" stroke-width="4"/>`).join('')}`;
}
// ---- Russia 1812: grey winter dusk, a birch wood, deep snow ----
export function russia(pre) {
  let trees = '';
  const R = rng(81);
  for (let i = 0; i < 12; i++) trees += birch(-700 + i * 230 + R() * 60, 1320 + R() * 60, 0.8 + R() * 0.4);
  return `${sky(`${pre}-sky`, ['#2a2e3e', '#5a6070', '#a8aab4'])}
      ${field(82, 1100, '#8a92a4', { amp: 50 })}
      <g opacity="0.6">${trees.replace(/#e8e8ec/g, '#b8bcc8')}</g>
      ${field(83, 1330, '#d8dce6', { amp: 30 })}
      ${trees}
      ${field(84, 1560, '#eceef4', { amp: 26, hi: '#ffffff' })}`;
}

// ---- the wooden bridge over the Indus, broken: two stubs on stone piers; the middle span (id) can be tipped into the water ----
export function brokenBridge(id, x, y, k) {
  const planks = (x0, w) => `<rect x="${x0}" y="-26" width="${w}" height="26" fill="#8a5a2e" class="ol"/>${[...Array(Math.floor(w / 34))].map((_, i) => `<path d="M${x0 + 20 + i * 34},-26 L${x0 + 20 + i * 34},0" stroke="#5a3a1c" stroke-width="5"/>`).join('')}<path d="M${x0},-70 L${x0 + w},-70" stroke="#5a3a1c" stroke-width="9"/>${[...Array(Math.floor(w / 70) + 1)].map((_, i) => `<path d="M${x0 + i * 70},-26 L${x0 + i * 70},-72" stroke="#5a3a1c" stroke-width="9"/>`).join('')}`;
  const pier = (xx) => `<path d="M${xx - 54},150 L${xx - 40},0 L${xx + 40},0 L${xx + 54},150 Z" fill="#8a8478" class="ol"/><path d="M${xx - 44},50 L${xx + 44},50 M${xx - 50},100 L${xx + 50},100" stroke="#6a6458" stroke-width="5"/>`;
  return `<g transform="translate(${x},${y}) scale(${k})">${pier(-330)}${pier(330)}${planks(-520, 330)}${planks(190, 330)}
      <g id="${id}">${planks(-190, 380)}</g>
      <path d="M-190,-26 L-176,-8 L-196,4 M190,-26 L174,-12 L198,2" stroke="#3a2412" stroke-width="7" fill="none"/></g>`;
}
// ---- a felled pine trunk used as a crossing log (lying along x, length w) ----
export const logBeam = (x, y, w, k = 1) => `<g transform="translate(${x},${y}) scale(${k})"><rect x="0" y="-20" width="${w}" height="40" rx="18" fill="#7a4e28" class="ol"/><path d="M26,-6 L${w - 30},-8 M40,8 L${w - 60},10" stroke="#5a3818" stroke-width="5" stroke-linecap="round"/><ellipse cx="${w - 6}" cy="0" rx="14" ry="20" fill="#c89a5e" class="ol" style="stroke-width:3"/><ellipse cx="${w - 6}" cy="0" rx="6" ry="9" fill="none" stroke="#8a6030" stroke-width="3"/>${[0.22, 0.51, 0.76].map((f) => `<path d="M${r1(w * f)},-20 l10,-22 l8,22" fill="#7a4e28" class="ol" style="stroke-width:3"/>`).join('')}</g>`;
// ---- the general's talwar planted point-down in the snow. v4 (Razz image 7: "is the sword reversed?" yes): the blade is widest under the guard and tapers to a point buried in the snow ----
// (old note) with his shield leaning on it (the fall is not shown) ----
export function plantedTalwar(x, y, k) {
  return `<g transform="translate(${x},${y}) scale(${k})">
      <ellipse cx="6" cy="8" rx="190" ry="30" fill="rgba(60,80,120,0.32)"/>
      <g transform="rotate(-7)"><path d="M-17,-424 C-18,-300 -14,-130 4,-24 C30,-130 34,-300 22,-424 Z" fill="#e8edf4" class="ol"/><path d="M3,-408 C7,-300 8,-150 4,-52" fill="none" stroke="#9aa6b8" stroke-width="4"/>
        <rect x="-48" y="-446" width="104" height="22" rx="10" fill="#e0b040" class="ol"/><rect x="-10" y="-520" width="28" height="76" rx="10" fill="#6a3a1e" class="ol"/><path d="M-30,-512 Q4,-556 38,-512" fill="none" stroke="#e0b040" stroke-width="13" stroke-linecap="round"/><circle cx="4" cy="-540" r="15" fill="#e0b040" class="ol" style="stroke-width:3"/>
        <path d="M18,-430 C80,-400 76,-320 112,-286 L88,-282 C56,-320 54,-380 18,-406 Z" fill="#f0962a" class="ol" style="stroke-width:3"/></g>
      <g transform="translate(104,-76) rotate(18)"><circle r="104" fill="#1e1a1a" class="ol"/><circle r="84" fill="none" stroke="#c9a040" stroke-width="9"/>${[0, 1, 2, 3].map((i) => `<circle cx="${r1(Math.cos(i * 1.5708 + 0.78) * 44)}" cy="${r1(Math.sin(i * 1.5708 + 0.78) * 44)}" r="13" fill="#e0b040" class="ol" style="stroke-width:3"/>`).join('')}</g>
      <path d="M-170,0 Q-90,-44 -10,-24 Q80,-6 150,-30 Q210,-34 240,12 Q40,44 -190,26 Z" fill="#f4f8fd"/>
    </g>`;
}
