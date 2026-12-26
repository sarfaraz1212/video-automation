// Zorawar Singh v3: battle boards, campaign maps and swarms (WAR-SCENES-GUIDE.md §3, §4, §6, §10).
// Conventions follow engine.mjs: scene-prefixed ids (the caller passes them), raw GSAP through S.J(), attribute
// transforms only (never GSAP transformOrigin + scale on SVG).
import { readFileSync } from 'node:fs';
import { r1, r2, r3, rng, seedOf, norm, OL, toon, PAL, P } from './rig.mjs';

// one colour per side for the whole film
export const LEGEND = {
  us: { fill: '#f0902a', edge: '#b8243a', name: 'डोगरा फ़ौज' },
  ladakh: { fill: '#2f7f6f', name: 'लद्दाख़' },
  balti: { fill: '#7a7a3a', name: 'बाल्टिस्तान' },
  tibet: { fill: '#4a6a9a', name: 'तिब्बत' },
};
const DARK = '#1e120c';
const REG = new Map(); // per-element facts needed later (arrow lengths, swarm centroids)

// ---------------- units ----------------
// kind: infantry (X) | cavalry (one diagonal) | guns (dot) | supplies (bar) | light (small square, X) | elephants (head and trunk) | archers (bow)
export function unit(id, side, kind, x, y, rot = 0, k = 1, face = null) {   // face: the card's own drawing, instead of the plain map symbol
  const c = LEGEND[side], light = kind === 'light', w = light ? 60 : 150, h = light ? 60 : 96, hw = w / 2, hh = h / 2;
  const sym = kind === 'cavalry' ? `M${-hw},${hh} L${hw},${-hh}`
    : kind === 'supplies' ? `M${-hw},${r1(hh * 0.45)} L${hw},${r1(hh * 0.45)}`
    : kind === 'guns' ? '' : kind === 'elephants' ? 'M2,-4 Q34,-6 30,18 Q28,32 46,28'
    : kind === 'archers' ? 'M-14,-32 Q38,0 -14,32 Z'
    : `M${-hw},${-hh} L${hw},${hh} M${-hw},${hh} L${hw},${-hh}`;
  REG.set(id, { x, y, rot, k });
  return `<g id="${id}" data-k="board" transform="translate(${x},${y}) rotate(${rot})"><g id="${id}-k" transform="scale(${k})"><g id="${id}-sh">${face ?? `
    <rect x="${-hw + 8}" y="${-hh + 10}" width="${w}" height="${h}" rx="5" fill="rgba(30,16,8,0.28)"/>
    <rect x="${-hw}" y="${-hh}" width="${w}" height="${h}" rx="5" fill="${c.fill}" stroke="${OL}" stroke-width="6"/>
    ${c.edge ? `<rect x="${-hw + 8}" y="${-hh + 8}" width="${w - 16}" height="${h - 16}" fill="none" stroke="${c.edge}" stroke-width="6"/>` : ''}
    ${sym ? `<path d="${sym}" stroke="${DARK}" stroke-width="${light ? 5 : 6}" fill="none"/>` : `<circle r="${r1(hh * 0.36)}" fill="${DARK}"/>`}${kind === 'elephants' ? `<circle cx="-10" cy="-4" r="22" fill="${DARK}"/>` : ''}`}
  </g></g></g>`;
}
const tr = (x, y, r) => `translate(${r1(x)},${r1(y)}) rotate(${r1(r)})`;
// move a unit (attribute transform, short rotation); from defaults to where it was last placed
export function place(S, id, t, d, to, ease = 'power1.inOut') {
  const f = REG.get(id);
  if (!f) throw new Error('place: unknown unit ' + id);
  const [x, y, r = f.rot] = to, rr = f.rot + norm(r - f.rot);
  S.J(`tl.fromTo('#${id}', { attr: { transform: '${tr(f.x, f.y, f.rot)}' } }, { attr: { transform: '${tr(x, y, rr)}' }, duration: ${r2(d)}, ease: '${ease}', immediateRender: false }, ${r2(t)});`);
  Object.assign(f, { x, y, rot: rr });
}
// slots for n blocks
export function formation(n, shape, cx, cy, o = {}) {
  const gap = o.gap || 170, out = [];
  if (shape === 'line') {
    const rows = o.rows || 1, per = Math.ceil(n / rows);
    for (let i = 0; i < n; i++) { const row = Math.floor(i / per), inRow = Math.min(per, n - row * per); out.push([r1(cx + (i - row * per - (inRow - 1) / 2) * gap), r1(cy + row * (o.rowGap || 118)), o.rot || 0]); }
  } else if (shape === 'column') {
    const cols = o.cols || 1;
    for (let i = 0; i < n; i++) out.push([r1(cx + ((i % cols) - (cols - 1) / 2) * gap), r1(cy + Math.floor(i / cols) * (o.rowGap || 112)), o.rot || 0]);
  } else if (shape === 'wedge') {
    for (let i = 0; i < n; i++) { const row = Math.ceil(i / 2), side = i % 2 ? -1 : 1; out.push([r1(cx + (i ? side * row * gap * 0.62 : 0)), r1(cy + row * (o.rowGap || 105)), o.rot || 0]); }
  } else if (shape === 'ring' || shape === 'horseshoe') {
    const R = o.r || 280, a0 = o.a0 ?? 0, a1 = o.a1 ?? 360, closed = Math.abs(a1 - a0) >= 360;
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (closed ? n : n - 1), ar = (a * Math.PI) / 180; out.push([r1(cx + Math.cos(ar) * R), r1(cy + Math.sin(ar) * R * (o.squash || 1)), r1(norm(a + 90))]); }
  } else throw new Error('formation: ' + shape);
  return out;
}
// where blocks meet: dust, crossed swords, shaking blocks, a sound
export function clash(S, x, y, t, dur = 1.2, ids = [], o = {}) {
  const id = `${S.id}-cl${S.fx++}`, R = rng(seedOf(id));
  if (S.beats && o.beat !== false) S.beats.push({ kind: 'clash', t: r2(t), ids: ids.slice(), silent: !!o.silent });   // v6: the build checks the battle hold from these
  let dust = '';
  for (let i = 0; i < 6; i++) dust += `<circle cx="${r1((R() - 0.5) * 190)}" cy="${r1((R() - 0.5) * 90)}" r="${r1(34 + R() * 34)}" fill="url(#smokeG)"/>`;
  const sword = (a) => `<g transform="rotate(${a})"><path d="M-7,-62 L0,-80 L7,-62 L6,22 L-6,22 Z" fill="#eef2f8" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><rect x="-22" y="22" width="44" height="12" rx="5" fill="#e0b040" stroke="${OL}" stroke-width="4"/><rect x="-6" y="34" width="12" height="24" fill="#5a3a22" stroke="${OL}" stroke-width="4"/></g>`;
  const s = `<g id="${id}" opacity="0" transform="translate(${x},${y})"><g id="${id}-d" transform="scale(0.4)">${dust}</g><g id="${id}-s" transform="scale(0)"><circle r="66" fill="#fff6dc" stroke="${OL}" stroke-width="5"/>${sword(40)}${sword(-40)}</g></g>`;
  S.J(`tl.set('#${id}', { opacity: 1 }, ${r2(t)}); tl.fromTo('#${id}-d', { attr: { transform: 'scale(0.4)' }, opacity: 0.95 }, { attr: { transform: 'scale(1.5)' }, opacity: 0.25, duration: ${r2(dur)}, ease: 'power2.out', immediateRender: false }, ${r2(t)});
      tl.fromTo('#${id}-s', { attr: { transform: 'scale(0)' } }, { attr: { transform: 'scale(${o.k || 1})' }, duration: 0.25, ease: 'back.out(2.4)', immediateRender: false }, ${r2(t)}); tl.to('#${id}', { opacity: 0, duration: 0.3 }, ${r2(t + dur - 0.3)});`);
  for (const u of ids) S.J(`tl.fromTo('#${u}-sh', { x: -5 }, { x: 5, duration: 0.05, ease: 'none', yoyo: true, repeat: ${Math.max(1, Math.round(dur / 0.05) - 1)}, immediateRender: false }, ${r2(t)}); tl.set('#${u}-sh', { x: 0 }, ${r2(t + dur)});`);
  if (S.sfx && !o.silent) { S.sfx('slash', t, 0.45); S.sfx('volley', t, 0.14, { len: Math.min(1.4, dur), fout: 0.4 }); }
  return s;
}
// a block takes losses: it shrinks and pales; k = 0 removes it
export function loss(S, id, t, k = 0.7, d = 0.6) {
  const f = REG.get(id);
  S.J(`tl.fromTo('#${id}-k', { attr: { transform: 'scale(${f.k})' }, opacity: ${f.op ?? 1} }, { attr: { transform: 'scale(${r2(f.k * (k || 0.3))})' }, opacity: ${k ? 0.6 : 0}, duration: ${d}, ease: 'power1.inOut', immediateRender: false }, ${r2(t)});`);
  f.k = r2(f.k * (k || 0.3)); f.op = k ? 0.6 : 0;
}

// goldHead: the head of a Guru Sahib's arrow, drawn over the end of the shaft. (0,0) = the point, pointing +x, about 56 long:
// a steel leaf blade with a gold tip, and one gold ring where the head joins the shaft. Only those two are gold (the history).
export function goldHead(x = 0, y = 0, o = {}) {
  const hi = '#ffe27a', mid = '#f0b429', lo = '#b97d0e', line = '#2a2f36', gline = '#5a3a06';
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${r1(o.angle || 0)})" stroke-linejoin="round">
    <path d="M-44,-4.5 L-28,-6 L-28,6 L-44,4.5 Z" fill="#7f8b98" stroke="${line}" stroke-width="2.5"/>
    <path d="M6,0 C-5,-4 -14,-13 -23,-13 C-29,-12 -27,-5 -30,0 Z" fill="#dbe3ea" stroke="${line}" stroke-width="3"/>
    <path d="M6,0 C-5,4 -14,13 -23,13 C-29,12 -27,5 -30,0 Z" fill="#7f8b98" stroke="${line}" stroke-width="3"/>
    <path d="M6,0 C2,-1.6 -4,-5.5 -10,-9 L-10,0 Z" fill="${hi}" stroke="${gline}" stroke-width="1.5"/>
    <path d="M6,0 C2,1.6 -4,5.5 -10,9 L-10,0 Z" fill="${lo}" stroke="${gline}" stroke-width="1.5"/>
    <path d="M-28,0 L-10,0" stroke="${line}" stroke-width="2"/><path d="M-22,-8 Q-17,-7.5 -12,-5.5" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M-37,-8 L-31,-8 L-31,8 L-37,8 Z" fill="${mid}" stroke="${gline}" stroke-width="2.5"/><path d="M-35,-6 L-35,6" stroke="${hi}" stroke-width="2"/></g>`;
}

// ---------------- arrows: drawn first, then the blocks follow ----------------
function smooth(pts, n = 22) { // Catmull-Rom through the points, as a dense polyline (so the dash length is exact)
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => r1(0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3))));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
export function arrow(id, pts, side, w = 34) {
  const p = smooth(pts), end = p[p.length - 1], back = p[Math.max(0, p.length - 8)];
  const ang = r1((Math.atan2(end[1] - back[1], end[0] - back[0]) * 180) / Math.PI);
  let len = 0;
  for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  len = Math.ceil(len) + 2;
  REG.set(id, { len });
  const d = 'M' + p.map((q) => q.join(',')).join(' L'), c = LEGEND[side] || { fill: side };
  const H = w * 2.1;
  const line = (suf, col, sw) => `<path id="${id}-${suf}" d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="butt" stroke-linejoin="round" stroke-dasharray="${len} ${len}" stroke-dashoffset="${len}"/>`;
  return `<g id="${id}">${line('o', DARK, r1(w * 1.35))}${line('i', c.fill, w)}
    <g transform="translate(${end[0]},${end[1]}) rotate(${ang})"><g id="${id}-h" transform="scale(0)"><path d="M${r1(H * 0.95)},0 L${r1(-H * 0.2)},${r1(-H * 0.7)} L${r1(H * 0.08)},0 L${r1(-H * 0.2)},${r1(H * 0.7)} Z" fill="${c.fill}" stroke="${DARK}" stroke-width="${r1(w * 0.2)}" stroke-linejoin="round"/></g></g></g>`;
}
export function drawArrow(S, id, t, d = 0.7, o = {}) {
  const { len } = REG.get(id);
  S.J(`tl.fromTo(['#${id}-o', '#${id}-i'], { attr: { 'stroke-dashoffset': ${len} } }, { attr: { 'stroke-dashoffset': 0 }, duration: ${r2(d)}, ease: '${o.ease || 'power1.inOut'}', immediateRender: false }, ${r2(t)});
      tl.fromTo('#${id}-h', { attr: { transform: 'scale(0)' } }, { attr: { transform: 'scale(1)' }, duration: 0.22, ease: 'back.out(2.2)', immediateRender: false }, ${r2(t + d - 0.08)});`);
  if (S.sfx && !o.silent) S.sfx('whoosh', t, 0.28);
}

// ---------------- labels ----------------
export function label(id, x, y, text, size = 80, o = {}) {
  return `<g transform="translate(${x},${y})"><g id="${id}" transform="scale(0)" opacity="0"><text text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="${size}" fill="${o.fill || '#ffffff'}" stroke="${o.stroke || '#22140c'}" stroke-width="${o.sw || 10}" stroke-linejoin="round" paint-order="stroke">${text}</text></g></g>`;
}
export function labelIn(S, id, t, d = 0.3) {
  S.J(`tl.fromTo('#${id}', { attr: { transform: 'scale(0)' }, opacity: 0 }, { attr: { transform: 'scale(1)' }, opacity: 1, duration: ${d}, ease: 'back.out(1.9)', immediateRender: false }, ${r2(t)});`);
}

// ---------------- emblem cards ----------------
// side 'us': the general's face in a round medallion beside a Dogra swallow-tail pennant; opponents: a plain banner
export function card(id, x, y, side, name) {
  const c = LEGEND[side], nm = name || c.name;
  const text = `<text x="0" y="132" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="40" fill="#fff8ec" stroke="#22140c" stroke-width="9" stroke-linejoin="round" paint-order="stroke">${nm}</text>`;
  let art;
  if (side === 'us') {
    const s = 0.46;
    art = `<g transform="translate(64,-6)"><rect x="-5" y="-96" width="10" height="182" fill="#5a3a1e" stroke="${OL}" stroke-width="3"/><path d="M5,-92 L118,-76 L88,-54 L118,-32 L5,-22 Z" fill="#f0962a" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M5,-70 L82,-62 L66,-55 L82,-46 L5,-44 Z" fill="#b8243a"/></g>
      <g transform="translate(-34,0)"><clipPath id="${id}-cp"><circle r="86"/></clipPath><circle r="86" fill="#f6e2b8"/><g clip-path="url(#${id}-cp)">${toon(`${id}-z`, PAL.zorawar, { X: 0, Y: r1(566 * s), s, arms: P.rest(), noShadow: true })}</g><circle r="86" fill="none" stroke="#e0b040" stroke-width="10"/><circle r="92" fill="none" stroke="${OL}" stroke-width="4"/></g>`;
  } else {
    art = `<rect x="-62" y="-96" width="10" height="182" fill="#4a2e1a" stroke="${OL}" stroke-width="3"/><circle cx="-57" cy="-100" r="10" fill="#e0b040" stroke="${OL}" stroke-width="3"/><path d="M-52,-88 L72,-84 L72,40 L-52,44 Z" fill="${c.fill}" stroke="${OL}" stroke-width="5" stroke-linejoin="round"/><path d="M-52,-88 L72,-84 L72,-66 L-52,-70 Z M-52,26 L72,22 L72,40 L-52,44 Z" fill="#e8e0d0"/>${[-40, -12, 16, 44].map((xx, i) => `<path d="M${xx},41 L${xx + 12},74 L${xx + 24},41 Z" fill="${i % 2 ? '#e8e0d0' : c.fill}" stroke="${OL}" stroke-width="2"/>`).join('')}`;
  }
  return `<g id="${id}" transform="translate(${x},${y})">${art}${text}</g>`;
}

// ---------------- swarms: dots for a siege ring, a crush or a rout ----------------
// shape: (R) => [x, y], a point inside the shape drawn from the seeded generator R
export function swarm(id, side, n, shape, seed = 5, o = {}) {
  const R = rng(seed), pts = [];
  for (let i = 0; i < n; i++) pts.push(shape(R));
  const cx = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n;
  const K = 14, groups = [...Array(K)].map(() => []);
  for (const p of pts) groups[Math.min(K - 1, Math.floor(((Math.atan2(p[1] - cy, p[0] - cx) + Math.PI) / (Math.PI * 2)) * K))].push(p);
  const c = LEGEND[side];
  const clusters = groups.map((g, i) => {
    const gx = g.reduce((a, p) => a + p[0], 0) / (g.length || 1), gy = g.reduce((a, p) => a + p[1], 0) / (g.length || 1);
    return { id: `${id}-c${i}`, dx: cx - gx, dy: cy - gy, svg: `<g id="${id}-c${i}">${g.map(([x, y]) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${o.r || 9}" fill="${c.fill}" stroke="${OL}" stroke-width="2"/>`).join('')}</g>` };
  });
  REG.set(id, { clusters, cx, cy });
  return `<g id="${id}">${clusters.map((c2) => c2.svg).join('')}</g>`;
}
// clusters crowd toward the centre by factor k (0..1) and jostle
export function squeeze(S, id, t, d, k = 0.35, o = {}) {
  const { clusters } = REG.get(id);
  clusters.forEach((c, i) => S.J(`tl.fromTo('#${c.id}', { x: 0, y: 0 }, { x: ${r1(c.dx * k)}, y: ${r1(c.dy * k)}, duration: ${r2(d)}, ease: 'power1.inOut', immediateRender: false }, ${r2(t + (i % 5) * 0.05)});`));
  if (o.fade) S.J(`tl.fromTo('#${id}', { opacity: 1 }, { opacity: ${o.fade}, duration: ${r2(d)}, immediateRender: false }, ${r2(t)});`);
}

// ---------------- painted ground for boards and maps ----------------
export function ground(seed, kind = 'plateau', rect = [-900, -400, 2900, 2800]) {
  const R = rng(seed), [x, y, w, h] = rect;
  const base = { plateau: ['#c9b48a', '#b89f72', '#d8c69e'], snow: ['#e8eef5', '#b8c6d6', '#f6f9fc'], valley: ['#8fa08a', '#7c8e78', '#a2b29c'] }[kind];
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${base[0]}"/>`;
  for (let i = 0; i < 60; i++) { const cx = x + R() * w, cy = y + R() * h, rx = 70 + R() * 190; s += `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(rx * (0.35 + R() * 0.3))}" fill="${base[1 + (i % 2)]}" opacity="${r2(0.28 + R() * 0.3)}"/>`; }
  for (let i = 0; i < 150; i++) s += `<circle cx="${r1(x + R() * w)}" cy="${r1(y + R() * h)}" r="${r1(2 + R() * 4)}" fill="#5a4a36" opacity="${r2(0.12 + R() * 0.18)}"/>`;
  return s;
}
// a ridge: soft brown mounds with white caps along a polyline; size k
export function ridge(seed, pts, k = 1, o = {}) {
  const R = rng(seed), spots = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / (46 * k)));
    for (let j = 0; j < n; j++) { const t = j / n; spots.push([ax + (bx - ax) * t + (R() - 0.5) * 34 * k, ay + (by - ay) * t + (R() - 0.5) * 34 * k, k * (0.75 + R() * 0.55)]); }
  }
  spots.sort((a, b) => a[1] - b[1]);
  return spots.map(([cx, cy, s]) => `<g transform="translate(${r1(cx)},${r1(cy)}) scale(${r2(s)})"><path d="M-48,16 L-8,-38 L4,-28 L14,-36 L50,16 Z" fill="${o.rock || '#9a7e5c'}" stroke="#5a4430" stroke-width="3" stroke-linejoin="round"/><path d="M4,-28 L14,-36 L50,16 L12,16 Z" fill="${o.shade || '#7a6044'}"/><path d="M-8,-38 L4,-28 L14,-36 L25,-18 L12,-21 L4,-12 L-6,-22 L-20,-20 Z" fill="${o.cap || '#f6f9fc'}"/></g>`).join('');
}
// a river: dark bank, blue water, light edge; pts in board coordinates
export function water(pts, w = 40, id = '') {
  const d = 'M' + smooth(pts, 14).map((q) => q.join(',')).join(' L');
  return `<g ${id ? `id="${id}"` : ''}><path d="${d}" fill="none" stroke="#6a5a40" stroke-width="${w + 14}" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/><path d="${d}" fill="none" stroke="#3d7ca0" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#9cccdf" stroke-width="${r1(Math.max(3, w * 0.22))}" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/></g>`;
}
export function northArrow(x, y) { return `<g transform="translate(${x},${y})"><circle r="46" fill="#f6ecd2" stroke="${OL}" stroke-width="4"/><path d="M0,-34 L13,12 L0,2 L-13,12 Z" fill="#b8243a" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><text y="36" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="30" fill="${OL}">उ</text></g>`; }

// ---------------- the campaign map (Natural Earth 10 m rivers, public domain) ----------------
// box = [lon0, lon1, lat0, lat1]; rect = [x, y, width] (height follows from the projection x = lon*cos(mid), y = -lat)
export function campaignMap(id, box, rect, file, o = {}) {
  const [lo0, lo1, la0, la1] = box, [x, y, w] = rect;
  const cos = Math.cos((((la0 + la1) / 2) * Math.PI) / 180), s = w / ((lo1 - lo0) * cos), h = r1((la1 - la0) * s);
  const pt = (lat, lon) => [r1(x + (lon - lo0) * cos * s), r1(y + (la1 - lat) * s)];
  const names = o.rivers || { Indus: 20, Shiquan: 20, Sutlej: 14, 'Ghäghara': 10, Chenab: 14, Jhelum: 12, Ravi: 10, Beas: 9, Maquan: 10, Yarkant: 8 };
  const gj = JSON.parse(readFileSync(file, 'utf8'));
  const inBox = ([lon, lat]) => lon > lo0 - 1.5 && lon < lo1 + 1.5 && lat > la0 - 1.5 && lat < la1 + 1.5;
  let rivers = '', found = 0;
  for (const f of gj.features) {
    const want = names[f.properties.name || ''];
    if (!want || !f.geometry) continue;
    const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const ln of lines) {
      const keep = ln.filter(inBox);
      if (keep.length < 2) continue;
      found++;
      const d = 'M' + keep.map(([lon, lat]) => pt(lat, lon).join(',')).join(' L');
      rivers += `<path d="${d}" fill="none" stroke="#6a5a40" stroke-width="${want + 8}" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"/><path d="${d}" fill="none" stroke="#3d7ca0" stroke-width="${want}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#a8d4e4" stroke-width="${r1(Math.max(2, want * 0.25))}" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>`;
    }
  }
  if (!found) throw new Error('campaignMap: no rivers matched in ' + file);
  // ranges as ridged bands (approximate crest lines, lat/lon)
  const RANGES = [
    [[36.3, 74.4], [35.9, 76.0], [35.6, 77.0], [35.2, 78.1], [35.0, 79.4]],                            // Karakoram
    [[35.25, 74.5], [34.6, 75.3], [34.0, 75.9], [33.4, 76.7], [32.8, 77.4], [32.2, 78.1], [31.4, 78.9], [30.8, 79.7], [30.3, 80.2], [29.7, 81.2], [29.1, 82.6], [28.8, 83.9]], // Great Himalaya
    [[34.9, 76.4], [34.45, 77.2], [33.9, 78.0], [33.3, 78.9], [32.7, 79.6]],                             // Ladakh range
    [[33.9, 74.3], [33.2, 75.2], [32.6, 76.2], [32.0, 77.2], [31.4, 77.9]],                              // Pir Panjal
    [[32.1, 80.3], [31.35, 80.9], [31.2, 81.8], [30.8, 82.6], [30.5, 83.8]],                             // Kailash (Gangdise) range
    [[34.6, 79.9], [34.0, 80.6], [33.1, 81.3], [32.6, 82.4]],
  ];
  const ranges = RANGES.map((r, i) => ridge(seedOf(id) + i, r.map(([la, lo]) => pt(la, lo)), o.rangeK || 1)).join('');
  // lakes drawn by hand at their coordinates
  const lake = (lat, lon, rx, ry, rot) => { const [cx, cy] = pt(lat, lon); return `<ellipse cx="${cx}" cy="${cy}" rx="${r1(rx * cos * s)}" ry="${r1(ry * s)}" transform="rotate(${rot} ${cx} ${cy})" fill="#3d7ca0" stroke="#a8d4e4" stroke-width="5"/>`; };
  const pangong = (() => { const P2 = [[33.93, 78.42], [33.8, 78.62], [33.72, 78.9], [33.68, 79.2], [33.6, 79.45], [33.52, 79.75]].map(([la, lo]) => pt(la, lo)); const d = 'M' + smooth(P2, 10).map((q) => q.join(',')).join(' L'); return `<path d="${d}" fill="none" stroke="#a8d4e4" stroke-width="${r1(0.1 * s + 8)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#3d7ca0" stroke-width="${r1(0.1 * s)}" stroke-linecap="round"/>`; })();
  const lakes = pangong + lake(30.65, 81.46, 0.15, 0.13, 0) + lake(30.66, 81.23, 0.07, 0.17, 12);
  const svg = `<g id="${id}">${ground(seedOf(id), o.kind || 'plateau', [x - 900, Math.min(y - 600, -400), w + 1800, Math.max(h + 1400, 2900)])}${ranges}${rivers}${lakes}</g>`;
  return { svg, pt, h, s, rect: [x, y, w, h], box, cos };
}
export const PLACES = { // lat, lon (checked against Wikipedia coordinates, 03-Dec-2026)
  jammu: [32.73, 74.87], kishtwar: [33.32, 75.77], suru: [34.28, 75.97], kargil: [34.56, 76.13], leh: [34.15, 77.58], skardu: [35.29, 75.64],
  chushul: [33.6, 78.65], pangong: [33.72, 78.9], rudok: [33.42, 79.64], gartok: [31.73, 80.34], tirthapuri: [31.13, 80.75], kailash: [31.07, 81.31], manasarovar: [30.65, 81.45], taklakot: [30.29, 81.18],
};

// ---------------- the parchment frame: a map lying on a dark table (Nalwa v5 look) ----------------
// mat outside a double border, a graticule every 2 degrees with Devanagari degree labels, a compass rose, a km scale bar, a cartouche
const DEV = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);
export function mapFrame(M, id, o = {}) {
  const [x, y, w, h] = M.rect, [lo0, lo1, la0, la1] = M.box;
  const fx = x - 16, fy = y - 16, fw = w + 32, fh = h + 32, T = (t, ax, ay, size, anc = 'middle', fill = '#e8d4a8') => `<text x="${ax}" y="${ay}" text-anchor="${anc}" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="${size}" fill="${fill}">${t}</text>`;
  const mat = `<path d="M-900,-400 H2000 V2800 H-900 Z M${fx},${fy} h${fw} v${fh} h${-fw} Z" fill="#2a1d14" fill-rule="evenodd"/>`;
  let grat = '';
  for (let lon = Math.ceil(lo0 / 2) * 2; lon <= lo1; lon += 2) { const [px] = M.pt(la1, lon); grat += `<path d="M${px},${y} L${px},${y + h}" stroke="#6a4a2a" stroke-width="3" stroke-dasharray="10 14" opacity="0.4"/>${T(DEV(lon) + '°', px, fy - 12, 30)}`; }
  for (let lat = Math.ceil(la0 / 2) * 2; lat < la1; lat += 2) { const [, py] = M.pt(lat, lo0); grat += `<path d="M${x},${py} L${x + w},${py}" stroke="#6a4a2a" stroke-width="3" stroke-dasharray="10 14" opacity="0.4"/>${T(DEV(lat) + '°', fx - 10, py + 10, 30, 'end')}`; }
  const frame = `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="none" stroke="#8a5a2a" stroke-width="8"/><rect x="${fx + 12}" y="${fy + 12}" width="${fw - 24}" height="${fh - 24}" fill="none" stroke="#8a5a2a" stroke-width="3"/>`;
  const cx = x + w - 120, cy = y + 128;
  const compass = `<g transform="translate(${cx},${cy})"><circle r="84" fill="#f2e2bc" fill-opacity="0.85" stroke="#5a3a1a" stroke-width="5"/><circle r="70" fill="none" stroke="#8a5a2a" stroke-width="2"/>
      <path d="M0,-78 L13,0 L0,78 L-13,0 Z M-78,0 L0,-13 L78,0 L0,13 Z" fill="#8a5a2a" stroke="#4a2a10" stroke-width="3" stroke-linejoin="round"/>
      <path d="M0,-78 L13,0 L-13,0 Z" fill="#b8243a" stroke="#4a2a10" stroke-width="3" stroke-linejoin="round"/><path d="M-50,-50 L-6,-6 L6,6 L50,50 M50,-50 L6,-6 L-6,6 L-50,50" stroke="#8a5a2a" stroke-width="4"/>
      <circle r="10" fill="#f2e2bc" stroke="#4a2a10" stroke-width="3"/>${T('उ', 0, -96, 38, 'middle', '#4a2a10')}</g>`;
  const km = (o.kmPx || 1.247), bx = x + 40, by = y + h - 66, n = 100 * km;
  const scale = `<g transform="translate(${bx},${by})"><rect x="0" y="0" width="${r1(n)}" height="14" fill="#f2e2bc" stroke="#4a2a10" stroke-width="3"/><rect x="${r1(n)}" y="0" width="${r1(n)}" height="14" fill="#5a3a1a" stroke="#4a2a10" stroke-width="3"/>
      ${T('०', 0, -10, 32, 'middle', '#4a2a10')}${T('१००', r1(n), -10, 32, 'middle', '#4a2a10')}${T('२०० कि.मी.', r1(2 * n + 16), -10, 32, 'start', '#4a2a10')}</g>`;
  const cart = o.title ? `<g transform="translate(${x + 40},${y + h - 190})"><path d="M0,0 L430,0 L452,34 L430,68 L0,68 L22,34 Z" fill="#8a1e30" stroke="#3a0e16" stroke-width="5" stroke-linejoin="round"/>${T(o.title, 226, 49, 44, 'middle', '#fbe9c0')}</g>` : '';
  return { under: '', over: `${mat}${grat}${frame}${compass}${scale}${cart}` };
}
// a place dot with its name; the name pops in on its word with labelIn(S, `${id}-t`, t)
export function place_(id, x, y, text, o = {}) {
  return `<g transform="translate(${x},${y})"><circle r="${o.r || 15}" fill="#fff8ec" stroke="${OL}" stroke-width="6"/><circle r="${r1((o.r || 15) * 0.36)}" fill="#b8243a"/></g>${label(`${id}-t`, x + (o.dx || 0), y + (o.dy ?? -32), text, o.size || 62)}`;
}
// a stamp slammed on the map (clash marks, the treaty seal)
export function stamp(id, x, y, kind = 'clash', k = 1) {
  const art = kind === 'seal'
    ? `<circle r="92" fill="#b8243a" stroke="${OL}" stroke-width="7"/><circle r="70" fill="none" stroke="#f6d8a0" stroke-width="5" stroke-dasharray="6 8"/><text y="22" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="62" fill="#fff3d8">संधि</text>`
    : `<circle r="40" fill="#fff6dc" stroke="${OL}" stroke-width="5"/>${[40, -40].map((a) => `<g transform="rotate(${a})"><path d="M-4,-34 L0,-45 L4,-34 L3,14 L-3,14 Z" fill="#c8ced8" stroke="${OL}" stroke-width="3.5"/><rect x="-13" y="14" width="26" height="7" fill="#e0b040" stroke="${OL}" stroke-width="3"/></g>`).join('')}`;
  return `<g transform="translate(${x},${y}) scale(${k})"><g id="${id}" transform="scale(2.4)" opacity="0">${art}</g></g>`;
}
export function stampIn(S, id, t, o = {}) {
  S.J(`tl.fromTo('#${id}', { attr: { transform: 'scale(2.4)' }, opacity: 0 }, { attr: { transform: 'scale(1)' }, opacity: 1, duration: 0.22, ease: 'power3.in', immediateRender: false }, ${r2(t - 0.2)});`);
  if (S.sfx && !o.silent) S.sfx(o.sound || 'thud', t, o.vol || 0.4);
}
// the day wheel in a corner: sun and moon never up together (the horizon hides the lower half), and a day count
export function dayWheel(S, id, x, y, days, t0, d) {
  const per = d / days;
  let nums = '';
  for (let i = 1; i <= days; i++) nums += `<text id="${id}-n${i}"${i === days ? '' : ' data-layout-ignore'} y="112" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="64" fill="#fff3c8" stroke="#22140c" stroke-width="10" paint-order="stroke" opacity="0">${i === days ? `${i} दिन` : i}</text>`;
  const svg = `<g id="${id}" transform="translate(${x},${y})" opacity="0"><clipPath id="${id}-cp"><path d="M-92,18 A94,94 0 1 1 92,18 Z"/></clipPath>
    <g clip-path="url(#${id}-cp)"><rect x="-100" y="-100" width="200" height="200" fill="#5aa0e0"/><rect id="${id}-night" x="-100" y="-100" width="200" height="200" fill="#0c1840" opacity="0"/>
      <g transform="translate(0,18)"><g id="${id}-w" transform="rotate(-90)"><circle cx="0" cy="-60" r="22" fill="#ffd84a" stroke="#c8901a" stroke-width="4"/><g transform="translate(0,60)"><circle r="19" fill="#eef0f8"/><circle cx="7" cy="-5" r="15" fill="#0c1840" opacity="0.85"/></g></g></g></g>
    <path d="M-92,18 A94,94 0 1 1 92,18 Z" fill="none" stroke="#e0b040" stroke-width="9"/><path d="M-104,20 L104,20" stroke="#5a4430" stroke-width="12" stroke-linecap="round"/>${nums}</g>`;
  S.J(`tl.fromTo('#${id}', { opacity: 0 }, { opacity: 1, duration: 0.2, immediateRender: false }, ${r2(t0 - 0.2)});
      tl.fromTo('#${id}-w', { attr: { transform: 'rotate(-90)' } }, { attr: { transform: 'rotate(${-90 + 360 * days})' }, duration: ${r2(d)}, ease: 'none', immediateRender: false }, ${r2(t0)});
      tl.fromTo('#${id}-night', { opacity: 0 }, { opacity: 1, duration: ${r3(per / 2)}, ease: 'sine.inOut', yoyo: true, repeat: ${days * 2 - 1}, immediateRender: false }, ${r3(t0 + per / 4)});`);
  for (let i = 1; i <= days; i++) {
    S.J(`tl.set('#${id}-n${i}', { opacity: 1 }, ${r3(t0 + (i - 1) * per)});${i < days ? ` tl.set('#${id}-n${i}', { opacity: 0 }, ${r3(t0 + i * per)});` : ''}`);
    if (S.sfx) S.sfx('thud', t0 + (i - 1) * per, 0.16);
  }
  return svg;
}

// ---------------- push-back (v4, Razz image 4; WAR-SCENES-GUIDE.md "Push-back and close fights") ----------------
// Where one side advances into another, the other side is pushed BACK: on contact it recoils (a quick jolt), gives
// ground along the advance, twists a little, and may shrink; the attacker takes the ground behind it. An arrow must never
// just arrive at a marker that does not move. Call it in time order for each id (place() remembers each block's last spot).
//   defenders, attackers: unit ids (attackers may be [])    t: contact time
//   o: { dir: [dx, dy] (default attacker centre -> defender centre), dist: 120, d: 0.7, twist: 9, loss: 0.7 (shrink factor),
//        follow: 0.55 (how far the attackers advance, as a fraction of dist), flee: true (they turn and run: 1.6x further) }
export function pushBack(S, defenders, attackers, t, o = {}) {
  const at = (ids) => { const p = ids.map((id) => REG.get(id)); return [p.reduce((a, f) => a + f.x, 0) / p.length, p.reduce((a, f) => a + f.y, 0) / p.length]; };
  let [dx, dy] = o.dir || (attackers.length ? (() => { const a = at(attackers), b = at(defenders); return [b[0] - a[0], b[1] - a[1]]; })() : [0, -1]);
  const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  const dist = (o.dist || 120) * (o.flee ? 1.6 : 1), d = o.d || 0.7, tw = o.twist ?? 9;
  if (S.beats && o.beat !== false) S.beats.push({ kind: 'pushBack', t: r2(t), ids: defenders.concat(attackers), silent: !!o.silent });   // v6: battle hold check
  defenders.forEach((id, i) => {
    const f = REG.get(id), j = o.even ? 1 : 0.85 + (((i * 37) % 10) / 10) * 0.3, side = i % 2 ? 1 : -1;
    const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;                       // a block faces along its own advance; turn away on a rout
    const r1_ = o.flee ? ang : f.rot;
    place(S, id, t, 0.14, [f.x + dx * dist * 0.3, f.y + dy * dist * 0.3, f.rot + side * tw], 'power2.out');      // the jolt on contact
    place(S, id, t + 0.14, d - 0.14, [f.x + dx * dist * j, f.y + dy * dist * j, o.flee ? r1_ : f.rot + side * tw * 0.3], 'power1.out'); // then gives ground
    if (o.loss) loss(S, id, t + 0.1, o.loss, 0.4);
  });
  attackers.forEach((id, i) => {
    const f = REG.get(id), j = (o.follow ?? 0.55) * (o.even ? 1 : 0.9 + (i % 3) * 0.1);
    place(S, id, t + 0.12, d, [f.x + dx * dist * j, f.y + dy * dist * j, f.rot], 'power2.out');
  });
  if (S.sfx && !o.silent) S.sfx('thud', t, 0.3);
}
// the same grammar on the ground: a rank (a group of puppets) is hit and rocks back, then stands upright again.
//   sel: the group selector   dx: the way the knock goes (px, in the group's own frame)   o: { d: 0.5, dip: 12 (deg of lean-back during the hit) }
export function recoil(S, sel, t, dx, o = {}) {
  const d = o.d || 0.5, dip = o.dip ?? 12, s = dx < 0 ? -1 : 1;
  S.J(`tl.fromTo('${sel}', { x: 0 }, { x: ${r1(dx)}, duration: ${r2(d)}, ease: 'power3.out', immediateRender: false }, ${r2(t)});
      tl.fromTo('${sel} .ln', { attr: { transform: 'rotate(0 0 -40)' } }, { attr: { transform: 'rotate(${r1(-s * dip)} 0 -40)' }, duration: 0.14, ease: 'power2.out', immediateRender: false }, ${r2(t)});
      tl.to('${sel} .ln', { attr: { transform: 'rotate(0 0 -40)' }, duration: ${r2(d)}, ease: 'power2.inOut' }, ${r2(t + 0.14)});`);
}
