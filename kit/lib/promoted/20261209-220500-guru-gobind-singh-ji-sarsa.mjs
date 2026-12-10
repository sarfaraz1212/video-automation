// Promoted from 20261209-220500-guru-gobind-singh-ji new/sarsa.mjs on 2026-12-10 by scripts/promote_blocks.py; pending approval (kit/blocks.json).
// The new drawings of the Sarsa scene (the kit has no night river, far-bank trees, reeds, floating turban, round shield, covered lamp
// or a map scale in true kilometres). Every one stands on y = 0 of its own group (the ground or the waterline) and is sized against the
// height table: a jawan at k = 1 is 254 px tall (FIG('jawan', 1) = 1), so a tree is about three men, a lamp under half a man.
import { r1, r2, rng, OL } from '../../rig.mjs';

const JAWAN = 254;
export const DIM = {
  tree: { baseY: 0, h: 3.2 * JAWAN },                   // at k = 1; the far bank passes k = 0.2-0.3
  reeds: { baseY: 0, h: 0.55 * JAWAN },
  coveredLamp: { baseY: 0, h: 112, w: 80 },
  heldCloth: { w: 190, drop: 66 },                      // a cloak held by two hands over the lamps: under a man across
  dhal: { r: 46 },                                      // a round shield seen face-on: 0.36 of a man across
  turbanFloat: { w: 104 },                              // as wide as a jawan's pagri (-52 .. 52)
  slab: { baseY: 0 },
};

// ---------------- far-bank trees (kikar / acacia): a trunk and a spread canopy of blobs, trunk foot on y ----------------
// k is the jawan scale of the depth they stand at; x0..x1 the stretch; gap in men
export function trees(seed, y, k, o = {}) {
  const R = rng(seed), x0 = o.x0 ?? -700, x1 = o.x1 ?? 1800, col = o.col || '#0b1426', col2 = o.col2 || '#111e38';
  let s = '';
  for (let x = x0 + R() * 60; x < x1; x += DIM.tree.h * k * (0.45 + R() * 0.7) * (o.gap || 1)) {
    const h = DIM.tree.h * k * (0.7 + R() * 0.6), w = h * (0.7 + R() * 0.35), th = h * 0.52, tw = h * 0.03;
    let can = '';
    const n = 6 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const cx = (R() - 0.5) * w * 0.8, cy = -th - R() * (h - th) * 0.8, r = h * (0.13 + R() * 0.12);
      can += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${i % 3 === 2 ? col2 : col}"/>`;
    }
    s += `<g transform="translate(${r1(x)},${r1(y)})"><path d="M${r1(-tw * 1.6)},0 L${r1(-tw)},${r1(-th)} L${r1(tw)},${r1(-th)} L${r1(tw * 1.6)},0 Z" fill="${col}"/><path d="M0,${r1(-th)} L${r1(-w * 0.28)},${r1(-th - h * 0.2)} M0,${r1(-th)} L${r1(w * 0.26)},${r1(-th - h * 0.16)}" stroke="${col}" stroke-width="${r1(Math.max(2, tw * 0.8))}"/>${can}</g>`;
  }
  return s;
}

// ---------------- night cloud: long soft ellipses with a lit rim on top (the kit's cloudBank is a row of round bubbles) ----------------
export function cloudBand(seed, y, n, o = {}) {
  const R = rng(seed), x0 = o.x0 ?? -700, x1 = o.x1 ?? 1800, col = o.col || '#18233f', hi = o.hi || '#2c3d68', op = o.op ?? 0.92;
  let s = '';
  for (let i = 0; i < n; i++) {
    const cx = x0 + ((x1 - x0) * (i + R() * 0.7)) / n, cy = y + (R() - 0.5) * (o.h || 60), rx = (o.rx || 150) * (0.6 + R() * 0.8), ry = rx * (0.16 + R() * 0.12);
    s += `<ellipse cx="${r1(cx - 6)}" cy="${r1(cy - ry * 0.4)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${hi}" opacity="${r2(op * 0.5)}"/><ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${col}" opacity="${op}"/>`;
  }
  return s;
}

// ---------------- a cloak held up by two raised hands over the lamps: narrow at the hands (cx, topY), draping out and down ----------------
export function heldCloth(id, cx, topY, w, drop, col = '#2a3f78') {
  const t = 14, b = topY + drop;
  return `<g id="${id}" data-k="prop cut-ok"><path d="M${cx - t},${topY} L${cx + t},${topY} C${r1(cx + w * 0.3)},${r1(topY + drop * 0.3)} ${r1(cx + w * 0.5)},${r1(topY + drop * 0.7)} ${r1(cx + w * 0.5)},${b} Q${r1(cx + w * 0.25)},${b + 16} ${cx},${b - 4} Q${r1(cx - w * 0.25)},${b + 16} ${r1(cx - w * 0.5)},${b} C${r1(cx - w * 0.5)},${r1(topY + drop * 0.7)} ${r1(cx - w * 0.3)},${r1(topY + drop * 0.3)} ${cx - t},${topY} Z" fill="${col}" class="ol"/>
      <path d="M${cx - 6},${topY + 8} Q${r1(cx - w * 0.14)},${r1(topY + drop * 0.6)} ${r1(cx - w * 0.22)},${b - 4} M${cx + 6},${topY + 8} Q${r1(cx + w * 0.14)},${r1(topY + drop * 0.6)} ${r1(cx + w * 0.22)},${b - 4}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="4"/>
      <path d="M${r1(cx - w * 0.47)},${b - 8} Q${r1(cx - w * 0.25)},${b + 6} ${cx},${b - 12} Q${r1(cx + w * 0.25)},${b + 6} ${r1(cx + w * 0.47)},${b - 8}" fill="none" stroke="#e0b040" stroke-width="5"/></g>`;
}

// ---------------- reeds and tall grass: blades rooted on y ----------------
export function reeds(seed, y, x0, x1, k, col = '#0d1a18', o = {}) {
  const R = rng(seed);
  let s = '';
  for (let x = x0; x < x1; x += (o.gap || 38) * k * (0.6 + R() * 0.9)) {
    const n = 4 + Math.floor(R() * 4);
    for (let i = 0; i < n; i++) {
      const len = DIM.reeds.h * k * (0.45 + R() * 0.55), bend = (R() - 0.5) * len * 0.55, bx = x + (R() - 0.5) * 22 * k;
      s += `<path d="M${r1(bx)},${y} Q${r1(bx + bend * 0.3)},${r1(y - len * 0.55)} ${r1(bx + bend)},${r1(y - len)}" fill="none" stroke="${i % 2 ? col : o.col2 || '#14262a'}" stroke-width="${r1((3 + R() * 2.5) * Math.max(k, 0.6))}" stroke-linecap="round"/>`;
    }
    if (R() < 0.25) { const len = DIM.reeds.h * k * 0.9, bx = x + 8 * k; s += `<path d="M${r1(bx)},${y} L${r1(bx + 4)},${r1(y - len)}" stroke="${col}" stroke-width="${r1(3 * Math.max(k, 0.6))}"/><ellipse cx="${r1(bx + 4)}" cy="${r1(y - len - 14 * k)}" rx="${r1(6 * Math.max(k, 0.6))}" ry="${r1(18 * Math.max(k, 0.6))}" fill="#2a2018"/>`; }
  }
  return s;
}

// ---------------- the river as a band across the frame ----------------
// y0 (far shore line) .. y1 (near bank). Ripples are long thin strokes that get longer and darker towards the viewer; the moon's reflection
// is a stack of short bars under o.moon; o.flood adds white foam, dark swirls and standing waves. Groups <id>-r (ripples) and <id>-f (foam)
// are there for the scene to slide with `move`.
export function riverBand(id, y0, y1, o = {}) {
  const R = rng(o.seed || 7), H = y1 - y0, top = o.top || '#2c4670', mid = o.mid || '#14243f', deep = o.deep || '#0a1426', hi = o.hi || '#7fa0cc';
  let s = `<linearGradient id="${id}-g" x1="0" y1="0" x2="0" y2="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(0,${y0}) scale(1,${H})"><stop offset="0" stop-color="${top}"/><stop offset="0.35" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient>`;
  s += `<rect x="-900" y="${y0}" width="2900" height="${H}" fill="url(#${id}-g)"/>`;
  let rip = '';
  for (let i = 0; i < (o.n || 90); i++) {
    const t = Math.pow(R(), 1.3), yy = y0 + 8 + t * (H - 14), len = 50 + t * 260 * (0.5 + R()), amp = 3 + t * 9, x = -800 + R() * 2700;
    rip += `<path d="M${r1(x)},${r1(yy)} q${r1(len * 0.25)},${r1(-amp)} ${r1(len * 0.5)},0 t${r1(len * 0.5)},0" fill="none" stroke="${hi}" stroke-width="${r1(2 + t * 4)}" stroke-linecap="round" opacity="${r2(0.18 + (1 - t) * 0.3)}"/>`;
  }
  s += `<g id="${id}-r">${rip}</g>`;
  if (o.moon !== undefined) {
    let m = '';
    for (let i = 0; i < 16; i++) { const t = i / 15, yy = y0 + 14 + t * (H * 0.82), w = 40 + t * 130 * (0.6 + R() * 0.6); m += `<rect x="${r1(o.moon - w / 2 + (R() - 0.5) * 30)}" y="${r1(yy)}" width="${r1(w)}" height="${r1(3 + t * 5)}" rx="3" fill="#eef2fb" opacity="${r2(0.5 - t * 0.28)}"/>`; }
    s += `<g id="${id}-m">${m}</g>`;
  }
  let foam = '';
  if (o.flood) {
    for (let i = 0; i < (o.foam || 120); i++) {
      const t = R(), yy = y0 + 10 + t * (H - 20), len = 40 + t * 200 * (0.4 + R()), x = -800 + R() * 2700, w = 3 + t * 9;
      foam += `<path d="M${r1(x)},${r1(yy)} q${r1(len * 0.3)},${r1(-6 - t * 10)} ${r1(len * 0.6)},${r1(R() * 6 - 3)}" fill="none" stroke="#f2f6fb" stroke-width="${r1(w)}" stroke-linecap="round" opacity="${r2(0.35 + R() * 0.5)}"/>`;
    }
    for (let i = 0; i < (o.pads ?? 8); i++) { const t = R(), yy = y0 + 20 + t * (H - 40), x = -800 + R() * 2700, rx = 30 + t * 110 * (0.5 + R()); foam += `<ellipse cx="${r1(x)}" cy="${r1(yy)}" rx="${r1(rx)}" ry="${r1(rx * 0.22)}" fill="#e8eef6" opacity="${r2(0.1 + R() * 0.14)}"/>`; }
  }
  s += `<g id="${id}-f">${foam}</g>`;
  return `<g id="${id}">${s}</g>`;
}

// ---------------- a round shield (dhal) seen face-on, centre at (0, 0); the scene spins <id> and slides <id>-mv ----------------
export function dhal(id, x, y, k) {
  const bosses = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<circle cx="${r1(Math.cos(a) * 27)}" cy="${r1(Math.sin(a) * 27)}" r="5" fill="#e0b040" stroke="${OL}" stroke-width="2"/>`; }).join('');
  return `<g id="${id}-mv"><g transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok"><g id="${id}"><circle r="${DIM.dhal.r}" fill="#1e1a1a" class="ol"/><circle r="38" fill="none" stroke="#c9a040" stroke-width="5"/><circle r="20" fill="#2c2424" stroke="#7a6030" stroke-width="3"/>${bosses}<circle r="9" fill="#e0b040" class="ol" style="stroke-width:3"/></g></g></g>`;
}

// ---------------- a turban floating in the white water: a coil of cloth and a loose tail, afloat at y = 0 ----------------
export function turbanFloat(id, x, y, k, col = '#2a4a8a') {
  return `<g id="${id}-mv"><g transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok"><g id="${id}">
      <ellipse cx="10" cy="14" rx="86" ry="18" fill="#eef3fa" opacity="0.75"/>
      <path d="M30,-6 C78,-34 118,10 168,-16 C150,12 92,26 40,12 Z" fill="${col}" class="ol" style="stroke-width:4"/>
      <ellipse cx="0" cy="0" rx="52" ry="32" fill="${col}" class="ol"/>
      <path d="M-44,-4 Q0,-24 44,-4 M-48,6 Q0,-12 48,6 M-38,-14 Q0,-30 38,-14" fill="none" stroke="rgba(0,0,0,.26)" stroke-width="4"/>
      <ellipse cx="0" cy="-6" rx="26" ry="13" fill="#0e1a30" opacity="0.7"/></g></g></g>`;
}

// ---------------- a covered lamp: a brass lamp under a cloth hood with a few pierced holes, standing on y = 0 ----------------
// the flame inside is class "fl" (flick it); the glow is the lampG circle
export function coveredLamp(id, x, y, k) {
  const holes = [[-18, -58], [0, -74], [18, -58], [-10, -44], [10, -44], [0, -58]].map(([hx, hy]) => `<circle cx="${hx}" cy="${hy}" r="4.5" fill="#fff4c4"/>`).join('');
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok" id="${id}">
      <circle cx="0" cy="-60" r="170" fill="url(#lampG)" opacity="0.8"/>
      <ellipse cx="0" cy="4" rx="46" ry="9" fill="rgba(20,12,8,0.4)"/>
      <path d="M-26,0 L26,0 L18,-14 L-18,-14 Z" fill="#8a5a2a" class="ol" style="stroke-width:3"/>
      <path d="M-34,-24 Q0,-4 34,-24 L28,-14 Q0,0 -28,-14 Z" fill="#d8a830" class="ol" style="stroke-width:3"/>
      <g class="fl"><path d="M0,-30 C-12,-46 -4,-62 0,-72 C4,-62 12,-46 0,-30 Z" fill="#ffd36a"/><path d="M0,-32 C-5,-42 -2,-52 0,-58 C2,-52 5,-42 0,-32 Z" fill="#fff6d0"/></g>
      <path d="M-40,-24 C-44,-104 44,-104 40,-24 Q0,-14 -40,-24 Z" fill="#ead6a4" opacity="0.86" class="ol" style="stroke-width:4"/>
      <path d="M-34,-40 Q0,-30 34,-40 M-30,-56 Q0,-46 30,-56" fill="none" stroke="rgba(120,80,30,.35)" stroke-width="3"/>${holes}
      <circle cx="0" cy="-92" r="6" fill="#c8902a" class="ol" style="stroke-width:3"/></g>`;
}

// ---------------- a low flat stone the lamps stand on; its foot is on y = 0 ----------------
export function stoneSlab(id, x, y, w, h) {
  return `<g transform="translate(${r1(x)},${r1(y)})" id="${id}" data-k="prop cut-ok"><ellipse cx="0" cy="3" rx="${r1(w * 0.58)}" ry="${r1(h * 0.3)}" fill="rgba(10,10,20,0.4)"/>
      <path d="M${-w / 2},0 L${r1(-w / 2 + 8)},${-h} L${r1(w / 2 - 8)},${-h} L${w / 2},0 Z" fill="#4a4e5c" class="ol"/>
      <path d="M${r1(-w / 2 + 8)},${-h} L${r1(w / 2 - 8)},${-h} L${r1(w / 2 - 14)},${r1(-h - 10)} L${r1(-w / 2 + 14)},${r1(-h - 10)} Z" fill="#6a6e7e" class="ol" style="stroke-width:3"/></g>`;
}

// ---------------- a scale bar in true kilometres (the kit's own bar is fixed at 100 / 200 km) ----------------
const DEV = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);
export function kmScale(x, y, kmPx, km = 10) {
  const n = km * kmPx, T = (t, ax, ay, size, anc = 'middle') => `<text x="${ax}" y="${ay}" text-anchor="${anc}" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="${size}" fill="#4a2a10">${t}</text>`;
  return `<g transform="translate(${x},${y})"><rect x="0" y="0" width="${r1(n)}" height="14" fill="#f2e2bc" stroke="#4a2a10" stroke-width="3"/><rect x="${r1(n)}" y="0" width="${r1(n)}" height="14" fill="#5a3a1a" stroke="#4a2a10" stroke-width="3"/>
      ${T('०', 0, -10, 32)}${T(DEV(km), r1(n), -10, 32)}${T(`${DEV(2 * km)} कि.मी.`, r1(2 * n + 16), -10, 32, 'start')}</g>`;
}
