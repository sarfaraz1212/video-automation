// Akali Phula Singh v9: the people, props and places of the film, ported from tools/akali-generator.mjs (lines 82-470, 606-655) and
// tools/akali-assets.mjs (assets.mjs here). Copied, not imported, so the Akali project is untouched. The only changes: the
// generator's module state (seed, current scene id) sits behind setScope()/reseed(), and the blocks are exported at the bottom.
import { makeAssets, FIG } from './assets.mjs';

const OL = '#2b1a14';
const r1 = (n) => Math.round(n * 10) / 10, r2 = (n) => Math.round(n * 100) / 100;
const deg = (r) => (r * 180) / Math.PI;
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * rnd();
const J = JSON.stringify;

// ---------------- palettes ----------------
const PAL = {
  phula: { skin: '#8a5636', robe: '#17276c', robeD: '#0b1544', sash: '#f0902a', turban: '#182a7a', turbanD: '#0c1850', beard: '#ece8e0', browC: '#e4dfd4', bt: 'hero', hw: 'akali', hero: true, legs: '#0f1a4a', brow: 20, gatra: '#e8b04a', farla: '#f0902a' },
  young: { skin: '#7d5236', robe: '#2346a6', robeD: '#152c6e', sash: '#f0902a', turban: '#1d3a8f', turbanD: '#12286a', beard: null, hw: 'dumalaS', chakkar: 0, legs: '#1a2b5e', brow: 6, gatra: '#e8b04a', farla: '#1d3a8f' },
  naina: { skin: '#8e5e40', robe: '#23409a', robeD: '#152c6e', sash: '#f0b04a', turban: '#1a3480', turbanD: '#102460', beard: '#efebe4', bt: 'long', browC: '#d8d4cc', hw: 'dumala', chakkar: 1, legs: '#1a2b5e', brow: 4, gatra: '#e8b04a', farla: '#f0902a' },
  nihang: { skin: '#8a5c3e', robe: '#2f5cba', robeD: '#1f3f8c', sash: '#f0902a', turban: '#24489e', turbanD: '#173274', beard: '#1c1410', bt: 'full', hw: 'dumalaS', chakkar: 1, legs: '#22325e', brow: 12, gatra: '#e8b04a', farla: '#f0902a' },
  ranjit: { skin: '#c99a70', robe: '#efe2c2', robeD: '#cdb88c', sash: '#c9962a', turban: '#f3e6c4', turbanD: '#cdb07a', beard: '#f2efe8', bt: 'long', browC: '#e8e4dc', hw: 'royal', legs: '#e6dbc0', brow: 2, oneEye: true, pearls: true },
  afghan: { skin: '#b88660', robe: '#2f5a3a', robeD: '#1f3f28', sash: '#7a5a3a', turban: '#3a3a42', turbanD: '#24242a', kulla: '#5a2a2a', beard: '#2a1e18', bt: 'full', hw: 'afghan', legs: '#4a4038', brow: 10 },
  // v5: the Maharaja's chobdars (royal mace-bearers) in the takht scene: maroon jama, saffron dastar, gold staff
  sardar: { skin: '#b98258', robe: '#7a1f2e', robeD: '#5a1420', sash: '#e0b040', turban: '#f0902a', turbanD: '#c86a10', beard: '#1c1410', bt: 'full', hw: 'dumalaS', chakkar: 0, legs: '#efe2c2', brow: 6, farla: '#f0902a' },
};
// arm poses [shoulder, elbow] in degrees (0 = hanging down); A = viewer-left arm, B = viewer-right arm
const L1 = 72, L2 = 76;
function ik(side, tx, ty) {
  const sx = side === 'A' ? -58 : 58, sy = -292, vx = tx - sx, vy = ty - sy;
  const d = Math.min(Math.max(Math.hypot(vx, vy), 30), L1 + L2 - 2);
  const base = deg(Math.atan2(-vx, vy));
  const al = deg(Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const ga = deg(Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
  const s = side === 'A' ? 1 : -1;
  return [r1(base + s * al), r1(-s * (180 - ga))];
}
const POSES = {
  rest: { A: [10, -6], B: [-10, 6] },
  namaste: { A: ik('A', -4, -236), B: ik('B', 4, -236) },
  swordUp: { A: [14, -10], B: [-158, -8] },
  swingDown: { A: [14, -10], B: [-62, -20] },
  point: { A: [12, -6], B: [-102, 4] },
  guard: { A: ik('A', -40, -250), B: [-120, -30] },
  reins: { A: ik('A', -20, -200), B: [-150, -10] },
  drumUp: { A: [150, 30], B: [-150, -30] },
  drumHit: { A: [20, -50], B: [-20, 50] },
  decree: { A: [12, -6], B: [-12, -138] }, // v5 hook: forearm raised, open palm at shoulder height, close to his body (the sword stays down in A)
};

// ---------------- per-composition state ----------------
let CUR = 'x';
const POSE = {};
const u = (n) => `url(#${CUR}-${n})`;
const camT = (k, cx, cy) => `translate(${r2(540 - k * cx)},${r2(960 - k * cy)}) scale(${k})`;
const tube = (len, w, col) => `<path d="M0,0 L0,${len}" stroke="${OL}" stroke-width="${w + 8}" stroke-linecap="round"/><path d="M0,0 L0,${len}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;

// ---------------- props ----------------
function khanda(col) {
  return `<g fill="${col}"><circle r="34" fill="none" stroke="${col}" stroke-width="9"/>
    <path d="M0,-70 L8,-48 L7,26 L0,36 L-7,26 L-8,-48 Z"/><rect x="-16" y="26" width="32" height="8" rx="3"/><rect x="-4" y="33" width="8" height="20" rx="3"/>
    <path d="M-12,58 C-58,50 -74,0 -52,-38 C-60,0 -46,34 -6,48 Z"/><path d="M12,58 C58,50 74,0 52,-38 C60,0 46,34 6,48 Z"/>
    <rect x="-26" y="50" width="20" height="7" rx="3" transform="rotate(-30,-16,54)"/><rect x="6" y="50" width="20" height="7" rx="3" transform="rotate(30,16,54)"/></g>`;
}
function held(item) {
  if (item === 'sword') return ART.talwar();
  if (item === 'spear') return `<path d="M0,-200 L0,240" stroke="#5a3a1e" stroke-width="8"/><path d="M0,-252 L10,-206 L0,-196 L-10,-206Z" fill="#d9dde6" class="ol" style="stroke-width:3"/>`;
  if (item === 'stick') return `<path d="M0,66 L0,196" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M0,66 L0,196" stroke="#8a5a2a" stroke-width="9" stroke-linecap="round"/><circle cy="198" r="13" fill="#f0e2c0" class="ol" style="stroke-width:3"/>`;
  if (item === 'gun') return `<path d="M0,-120 L0,180" stroke="#4a3018" stroke-width="10"/><path d="M0,-200 L0,-110" stroke="#5a5a62" stroke-width="6"/>`;
  // v5: a chobdar's gold staff (chob) with a knob finial
  if (item === 'chob') return `<path d="M0,-150 L0,210" stroke="${OL}" stroke-width="15" stroke-linecap="round"/><path d="M0,-150 L0,210" stroke="#e0b040" stroke-width="8" stroke-linecap="round"/>
    <path d="M-10,-40 L10,-40 M-10,120 L10,120" stroke="#b8862a" stroke-width="5"/><circle cy="-166" r="17" fill="#f0c04a" class="ol" style="stroke-width:3"/><path d="M0,-183 L0,-206" stroke="${OL}" stroke-width="7"/><circle cy="-210" r="6" fill="#f0c04a" class="ol" style="stroke-width:2"/>`;
  return '';
}
function nishan(x, y, s, id) {
  return `<g ${id ? `id="${id}" ` : ''}transform="translate(${x},${y}) scale(${s})"><rect x="-7" y="-700" width="14" height="700" fill="#1f3a8a" class="ol" style="stroke-width:4"/>
    <g transform="translate(0,-740) scale(0.42)">${khanda('#c9ccd6')}</g>
    <g transform="translate(7,-690)"><g class="fl" transform="skewY(0)"><path d="M0,0 Q120,30 250,62 Q130,88 0,136 Z" fill="#f0902a" class="ol"/>
    <g transform="translate(84,64) scale(0.44)">${khanda('#1f3a8a')}</g></g></g></g>`;
}
function banner(x, y, s, col) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-6" y="-560" width="12" height="560" fill="#5a3a1e"/><g transform="translate(6,-550)"><g class="fl" transform="skewY(0)"><path d="M0,0 L-210,40 L0,110 Z" fill="${col}" class="ol"/></g></g></g>`;
}
function puffM(id, x, y, r, kind = 'smoke') {
  return `<g transform="translate(${x},${y})"><g id="${id}" transform="scale(0.3)" opacity="0"><circle r="${r}" fill="${u(kind)}"/><circle cx="${r * 0.6}" cy="${-r * 0.35}" r="${r * 0.75}" fill="${u(kind)}"/><circle cx="${-r * 0.6}" cy="${-r * 0.2}" r="${r * 0.8}" fill="${u(kind)}"/></g></g>`;
}
function flashM(id, x, y, r = 40) {
  return `<g transform="translate(${x},${y})"><g id="${id}" transform="scale(0.2)" opacity="0"><circle r="${r}" fill="${u('flash')}"/><path d="M0,${-r} L${r * 0.18},0 L0,${r} L${-r * 0.18},0Z M${-r},0 L0,${r * 0.18} L${r},0 L0,${-r * 0.18}Z" fill="#fff8d0"/></g></g>`;
}
function diya(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><circle cy="-28" r="46" fill="${u('lamp')}"/><path d="M-26,-8 Q0,14 26,-8 Z" fill="#a0522d" class="ol" style="stroke-width:3"/>
    <path class="flm" d="M0,-10 Q-9,-24 0,-44 Q9,-24 0,-10Z" fill="#ffc040"/></g>`;
}
function hut(x, y, s) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-120" y="-150" width="240" height="150" fill="#c48a52" class="ol"/><rect x="-28" y="-96" width="56" height="96" rx="26" fill="#4a2a16"/>
    <path d="M-150,-142 L0,-250 L150,-142 Z" fill="#d8b060" class="ol"/><path d="M-100,-170 L0,-238 M0,-238 L100,-170 M-60,-150 L0,-238 L60,-150" stroke="#a88438" stroke-width="5" fill="none"/></g>`;
}
function tree(x, y, s) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-18,0 L-12,-200 L12,-200 L18,0Z" fill="#6a4228" class="ol"/>
    ${[[-70, -230, 80], [50, -250, 90], [-10, -320, 95], [90, -170, 60], [-100, -160, 60]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#4f7a34" class="ol"/>`).join('')}</g>`;
}
function tent(x, y, s, c = '#f0e8d6') {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-160,0 L0,-210 L160,0 Z" fill="${c}" class="ol"/><path d="M-160,0 L160,0" stroke="#1f3f9a" stroke-width="14"/><path d="M0,-210 L-40,0 L40,0Z" fill="#3a2a1a"/><path d="M0,-210 L0,-250" stroke="#5a3a1e" stroke-width="8"/></g>`;
}
function stars(n, ymax, w = 1080) { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${r1(rr(-100, w + 100))}" cy="${r1(rr(0, ymax))}" r="${r1(rr(1, 3.2))}" fill="#fff" opacity="${r2(rr(0.3, 0.9))}"/>`; return s; }
function ridge(y, amp, col, w = 1080, step = 90) { let d = `M-500,2400 L-500,${y}`; for (let x = -500; x <= w + 500; x += step) d += ` L${x},${r1(y - rr(0, amp))}`; return `<path d="${d} L${w + 500},2400 Z" fill="${col}"/>`; }
function sky(id, stops, w = 1080) {
  return `<linearGradient id="${CUR}-${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient><rect x="-600" y="-300" width="${w + 1200}" height="2600" fill="${u(id)}"/>`;
}
function motes(n, col, w = 1080) { let s = `<g id="${CUR}-motes">`; for (let i = 0; i < n; i++) s += `<circle cx="${r1(rr(0, w))}" cy="${r1(rr(300, 1700))}" r="${r1(rr(2, 5))}" fill="${col}" opacity="${r2(rr(0.25, 0.7))}"/>`; return s + '</g>'; }

// ---------------- the puppet ----------------
function person(id, o) {
  const P = { ...PAL[o.pal || 'phula'], ...(o.p || {}) };
  const s = o.s || 1, pose = { ...POSES[o.pose || 'rest'] };
  const E = o.ext ?? 110; // v8: leg extension (adult proportions; head centre at 372 + E)
  if (id) POSE['#' + id] = { ...pose, name: o.pose || 'rest' };
  const sikh = P.hw !== 'afghan', e0 = o.eyes || 'O';
  const leg = (x, cls) => o.legs === false ? '' : `<g transform="translate(${x},${-150 - E})"><g class="${cls}" transform="rotate(0)"><rect x="-18" y="0" width="36" height="${140 + E}" rx="10" fill="${P.legs}" class="ol" style="stroke-width:4"/><path d="M-18,${96 + E} L18,${96 + E} M-18,${112 + E} L18,${112 + E}" stroke="${OL}" stroke-width="2.5" opacity="0.5"/><ellipse cx="${x < 0 ? -8 : 8}" cy="${146 + E}" rx="24" ry="11" fill="#2a1a12"/></g></g>`;
  const arm = (side, [a1, a2], item) => `<g transform="translate(${side === 'A' ? -58 : 58},-292)"><g class="a${side}" transform="rotate(${a1})">${tube(L1, 30, P.robe)}<g transform="translate(0,${L1})"><g class="a${side}f" transform="rotate(${a2})">${tube(64, 26, P.robe)}${P.hero ? ART.armlet() : ''}<g class="itm"${o.pose === 'namaste' ? ' opacity="0"' : ''}>${held(item)}</g>
    ${sikh ? '<rect x="-13" y="56" width="26" height="8" rx="3" fill="#c9ccd6" class="ol" style="stroke-width:2"/>' : ''}<circle cy="${L2}" r="15" fill="${P.skin}" class="ol" style="stroke-width:4"/></g></g></g></g>`;
  const eye = (x, kind) => {
    if (P.oneEye && x > 0) return `<g transform="translate(${x},-4)"><path d="M-12,-2 Q0,-6 12,-2" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round"/><path d="M-11,2 Q0,4 11,2" fill="none" stroke="#8a6a50" stroke-width="2" stroke-linecap="round"/></g>`;
    if (kind === 'A') return ART.angryEye(x);
    if (kind === 'C') return `<g transform="translate(${x},-4)"><path d="M-12,0 Q0,8 12,0" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g>`;
    if (kind === 'G') return `<g transform="translate(${x},-4)"><circle r="28" fill="${u('eg')}"/><ellipse rx="12" ry="9" fill="#fff6d0" class="ol" style="stroke-width:3"/><circle r="6.5" fill="#f0a020"/><circle r="3" fill="#2a1408"/><circle cx="2" cy="-2" r="1.6" fill="#fff"/></g>`;
    // v5: o.look = [dx, dy] shifts the pupils (local coordinates; mirrored with flip); absent = the v4 markup exactly
    const [lx, ly] = o.look || [0, 0];
    return `<g transform="translate(${x},-4)"><ellipse rx="12" ry="9" fill="#fff" class="ol" style="stroke-width:3"/><circle${lx || ly ? ` cx="${lx}" cy="${ly}"` : ''} r="5.5" fill="#1a0f0a"/><circle cx="${2 + lx}" cy="${-2 + ly}" r="1.8" fill="#fff"/></g>`;
  };
  const eyes = ['O', 'C', 'G', 'A'].map((k) => `<g class="e${k}" opacity="${k === e0 ? 1 : 0}">${eye(-24, k)}${eye(24, k)}</g>`).join('');
  const bc = P.browC || '#1a1210';
  const brows = `<g class="brA" opacity="${e0 === 'A' ? 1 : 0}">${ART.angryBrows(bc)}</g><g class="brN" opacity="${e0 === 'A' ? 0 : 1}"><g transform="translate(-24,-24)"><path d="M-15,0 L15,0" stroke="${bc}" stroke-width="7" stroke-linecap="round" transform="rotate(${P.brow})"/></g><g transform="translate(24,-24)"><path d="M-15,0 L15,0" stroke="${bc}" stroke-width="7" stroke-linecap="round" transform="rotate(${-P.brow})"/></g></g>`;
  const beard = !P.beard ? '' : P.bt === 'hero' ? `<path d="M-66,-8 Q-88,50 -62,96 Q-56,130 -30,138 Q-20,164 0,170 Q20,164 30,138 Q56,130 62,96 Q88,50 66,-8 Q54,36 32,36 Q0,50 -32,36 Q-54,36 -66,-8Z" fill="${P.beard}" class="ol" style="stroke-width:4"/><path d="M-52,40 Q-58,86 -34,122 M-24,52 Q-30,104 -10,146 M4,56 Q-2,104 6,156 M30,52 Q34,100 18,140 M52,40 Q60,82 40,118" fill="none" stroke="#a8a29a" stroke-width="3.5" stroke-linecap="round"/><path d="M-58,20 Q-48,42 -30,34 Q-16,16 0,24 Q16,16 30,34 Q48,42 58,20 Q52,52 28,45 Q12,35 0,34 Q-12,35 -28,45 Q-52,52 -58,20Z" fill="#f8f6f0" class="ol" style="stroke-width:3"/>` : (P.bt === 'long'
    ? `<path d="M-62,-6 Q-70,74 -30,124 Q0,148 30,124 Q70,74 62,-6 Q52,36 30,38 Q0,52 -30,38 Q-52,36 -62,-6Z" fill="${P.beard}" class="ol" style="stroke-width:4"/>`
    : `<path d="M-62,-6 Q-64,58 -26,88 Q0,104 26,88 Q64,58 62,-6 Q52,36 30,38 Q0,50 -30,38 Q-52,36 -62,-6Z" fill="${P.beard}" class="ol" style="stroke-width:4"/>`)
    + `<path d="M-36,30 Q-16,16 0,25 Q16,16 36,30 Q18,37 0,31 Q-18,37 -36,30Z" fill="${P.beard}" class="ol" style="stroke-width:3"/>`;
  const mouth = `<path class="mN" d="M-9,40 Q0,44 9,40" stroke="#3a1a10" stroke-width="4" fill="none" stroke-linecap="round"/><g class="mO" opacity="0"><path d="M-14,38 Q0,33 14,38 Q13,57 0,58 Q-13,57 -14,38Z" fill="#4a1210" class="ol" style="stroke-width:3"/><path d="M-11,39 Q0,36 11,39 L10,44 Q0,42 -10,44Z" fill="#fff"/></g>`;
  const head = `<g transform="translate(0,-372)"><g class="hdr" transform="translate(0,0) rotate(0)"><circle r="64" fill="${P.skin}" class="ol"/>${eyes}${brows}
    <path d="M0,2 Q8,16 -4,20" fill="none" stroke="${OL}" stroke-width="3"/>${beard}${mouth}${headwear(P)}</g></g>`;
  const torso = `<path d="M-58,-302 Q-70,-250 -76,-206 L76,-206 Q70,-250 58,-302 Q0,-320 -58,-302Z" fill="${P.robe}" class="ol"/><path d="M0,-312 L0,-206" stroke="${P.robeD}" stroke-width="4"/>
    ${P.hero ? ART.heroTorso() : ''}${P.gatra ? `<path d="M46,-300 L-60,-212" stroke="${OL}" stroke-width="18"/><path d="M46,-300 L-60,-212" stroke="${P.gatra}" stroke-width="11"/>` : ''}
    ${P.pearls ? [...Array(9)].map((_, i) => `<circle cx="${-32 + i * 8}" cy="${r1(-300 + Math.sin((i / 8) * Math.PI) * 30)}" r="4.5" fill="#fffaf0" stroke="#b8a888" stroke-width="1"/>`).join('') : ''}
    <path d="M-72,-228 L72,-228 L74,-200 L-74,-200Z" fill="${P.sash}" class="ol" style="stroke-width:4"/>`;
  const hem = o.ext === 0 ? -126 : r1(-126 - E * 0.1);
  const skirt = `${P.hero ? `<g transform="translate(0,${-E})">${ART.heroScabbard()}</g>` : ''}<path d="M-74,${-216 - E} Q-86,${r1((hem - 216 - E) / 2)} -98,${hem} Q0,${hem + 12} 98,${hem} Q86,${r1((hem - 216 - E) / 2)} 74,${-216 - E}Z" fill="${P.robe}" class="ol"/><path d="M-30,${-210 - E} L-40,${hem + 4} M4,${-206 - E} L6,${hem + 5} M36,${-210 - E} L48,${hem + 3}" stroke="${P.robeD}" stroke-width="4" fill="none"/>${P.hero ? `<path d="M-95,${hem - 7} Q0,${hem + 5} 95,${hem - 7}" fill="none" stroke="#e8bc50" stroke-width="10"/>` : ''}<path d="M14,${-204 - E} L38,${-136 - E} L4,${-140 - E}Z" fill="${P.sash}" class="ol" style="stroke-width:3"/>${P.hero ? `<g transform="translate(0,${-E})">${ART.heroBelt()}</g>` : ''}`;
  const upper = `<rect x="-16" y="-332" width="32" height="38" fill="${P.skin}" class="ol" style="stroke-width:4"/>${torso}${head}${arm('A', pose.A, o.itemA)}${arm('B', pose.B, o.item)}`;
  return `<g${id ? ` id="${id}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}><g transform="translate(${o.x},${o.y}) scale(${o.flip ? -s : s},${s})">${leg(-24, 'lgA')}${leg(24, 'lgB')}${skirt}
    <g transform="translate(0,${-215 - E})"><g class="up" transform="rotate(0)"><g transform="translate(0,215)">${upper}</g></g></g></g></g>`;
}
function headwear(P) {
  if (P.hw === 'akali') return ART.akaliDumala(P);
  if (P.hw === 'dumala' || P.hw === 'dumalaS') {
    const k = P.hw === 'dumalaS' ? 0.7 : 1;
    const ring = (y, rx, ry) => `<path d="M${-rx},${y} A${rx},${ry} 0 0 0 ${rx},${y}" fill="none" stroke="${OL}" stroke-width="13"/><path d="M${-rx},${y} A${rx},${ry} 0 0 0 ${rx},${y}" fill="none" stroke="#dfe3ea" stroke-width="7"/>`;
    return `<g transform="scale(1,${k})"><path d="M-4,-200 Q12,-238 44,-248 Q32,-222 14,-198Z" fill="${P.farla}" class="ol" style="stroke-width:3"/>
      <path d="M-70,-8 Q-78,-50 -62,-90 Q-46,-196 0,-202 Q46,-196 62,-90 Q78,-50 70,-8 Q36,-36 0,-34 Q-36,-36 -70,-8Z" fill="${P.turban}" class="ol"/>
      <path d="M-68,-46 Q0,-82 68,-46 M-60,-96 Q0,-126 60,-96 M-44,-146 Q0,-168 44,-146 M-62,-70 Q-10,-120 52,-172" stroke="${P.turbanD}" stroke-width="5" fill="none"/>
      ${P.chakkar >= 1 ? ring(-62, 74, 18) : ''}${P.chakkar >= 2 ? ring(-120, 58, 14) : ''}
      ${P.chakkar >= 1 ? `<g transform="translate(0,-158) scale(0.3)">${khanda('#dfe3ea')}</g>` : ''}</g>`;
  }
  if (P.hw === 'royal') {
    return `<path d="M-74,-6 Q-86,-62 -50,-98 Q0,-120 50,-98 Q86,-62 74,-6 Q36,-30 0,-28 Q-36,-30 -74,-6Z" fill="${P.turban}" class="ol"/>
      <path d="M-70,-40 Q0,-70 70,-40 M-58,-74 Q0,-100 58,-74" stroke="${P.turbanD}" stroke-width="5" fill="none"/>
      ${[...Array(11)].map((_, i) => `<circle cx="${-60 + i * 12}" cy="${r1(-30 - Math.sin((i / 10) * Math.PI) * 26)}" r="4" fill="#fffaf0" stroke="#b8a888" stroke-width="1"/>`).join('')}
      <g transform="translate(16,-84)"><path d="M4,-30 Q34,-90 14,-136 Q26,-84 -4,-32Z" fill="#fffaf2" class="ol" style="stroke-width:3"/><path d="M0,10 Q-14,-12 0,-36 Q14,-12 0,10Z" fill="#f0c04a" class="ol" style="stroke-width:3"/><circle cy="-10" r="6" fill="#c0283a"/></g>`;
  }
  // afghan: dark turban over a kulla, with a shamla tail
  return `<path d="M-46,-62 Q-40,-136 0,-140 Q40,-136 46,-62Z" fill="${P.kulla}" class="ol"/><path d="M58,-46 Q100,4 82,76 L66,72 Q80,12 50,-36Z" fill="${P.turban}" class="ol" style="stroke-width:4"/>
    <path d="M-76,-6 Q-86,-58 -52,-80 Q0,-94 52,-80 Q86,-58 76,-6 Q36,-30 0,-28 Q-36,-30 -76,-6Z" fill="${P.turban}" class="ol"/><path d="M-72,-36 Q0,-68 72,-36 M-62,-62 Q0,-86 62,-62" stroke="${P.turbanD}" stroke-width="5" fill="none"/>`;
}

// ---------------- Maharaja Ranjit Singh (v5): the Nalwa film's puppet ----------------
// Ported from tools/nalwa-generator.mjs: toon() with head()/headBody(), headwear 'royal', beardSvg()/stacheSvg() ('full'), arm()
// and PAL.ranjit (~line 988; seated in its baghmar darbar). The paths, colours and proportions are the Nalwa ones, so both films
// show the same Maharaja: white full beard and moustache, cream jama, cream royal turban with a gold sarpech (green gem) and a
// white kalgi on a gold stem, red juttis, gold sash, belt and cuffs, and his blind left eye (viewer-right) drawn closed and
// relaxed (a skin-coloured lid with a soft crease, not a wink). Feet at 0,0, head centre -532, plume tip about -790.
// v5 regal layers on top of that costume (Razz 02-Dec: "maharaja should look majestic"): pearl strings on the turban and three
// on the chest with an emerald drop, ruby and pearl drops on the sarpech, an ivory shawl with a broad gold border over both
// shoulders (widens his silhouette), a gold-embroidered jama hem, jewelled armlets (a large diamond on the right one) and a
// sheathed talwar in a crimson scabbard with gold fittings at his hip.
// Animation hooks are the Akali engine's classes: .up (bow at the waist), .hdr (head at the neck), .aA/.aAf/.aB/.aBf (A = viewer-
// left arm), .lgA/.lgB, .eO/.eC/.eG, .mN/.mO; arm poses come from RPOSES (Nalwa arm lengths) through POSE[sel].rig = 'rj'.
const RJ = { skin: '#d9a476', skinSh: '#b8845a', cloth: '#f6f0e0', clothSh: '#e0d6c0', border: '#e0b040', sash: '#e0b040', torso: '#f6f0e0',
  sleeve: '#f6f0e0', band: '#e0b040', legs: '#f6f0e0', shoe: '#8a2a1a', belt: '#e0b040', gem: '#2f8a4a', crown: '#f6f0e0', crownSh: '#d8ccb0',
  hair: '#f2eee6', beard: '#f2eee6', beardHi: '#c8c0b0', lid: 5, browW: 7, shawl: '#efe2c4', gold: '#e0b040' };
const RSH = { A: [-74, -430], B: [74, -430] }, RL = 105;
const rTheta = (vx, vy) => deg(Math.atan2(-vx, vy)); // Nalwa thetaOf: 0 = arm hanging down
const rNorm = (a) => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };
function rIk(S, T, pick) { // Nalwa ik() (two equal 105-unit segments)
  const dx = T[0] - S[0], dy = T[1] - S[1], d = Math.min(Math.hypot(dx, dy), 2 * RL - 0.5), phi = Math.atan2(dy, dx), al = Math.acos(d / (2 * RL));
  const cs = [phi + al, phi - al].map((a) => ({ a, E: [S[0] + RL * Math.cos(a), S[1] + RL * Math.sin(a)] }));
  const p = pick(cs[0].E, cs[1].E) ? cs[0] : cs[1];
  const a1 = rTheta(Math.cos(p.a), Math.sin(p.a));
  return [r1(a1), r1(rNorm(rTheta(T[0] - p.E[0], T[1] - p.E[1]) - a1))];
}
const RPOSES = {
  rest: { A: [10, -6], B: [-10, 6] }, // Nalwa restPose()
  namaste: { A: rIk(RSH.A, [-8, -392], (e0, e1) => e0[0] < e1[0]), B: rIk(RSH.B, [8, -392], (e0, e1) => e0[0] > e1[0]) }, // Nalwa namastePose()
};
// pearls along a quadratic curve
function pearlRow(x0, y0, cx, cy, x2, y2, n, r = 4.2) {
  return [...Array(n)].map((_, i) => { const t = i / (n - 1), a = (1 - t) ** 2, b = 2 * (1 - t) * t, q = t * t;
    return `<circle cx="${r1(a * x0 + b * cx + q * x2)}" cy="${r1(a * y0 + b * cy + q * y2)}" r="${r}" fill="#fffaf0" stroke="#a89878" stroke-width="1.5"/>`; }).join('');
}
function rjArm(side, [a1, a2]) {
  const P = RJ, [sx, sy] = RSH[side];
  // v5: jewelled armlet (bazuband); the right one carries a large diamond
  const armlet = `<rect x="-18" y="30" width="36" height="14" rx="5" fill="${P.gold}" class="ol" style="stroke-width:3"/>`
    + (side === 'B' ? `<path d="M-11,37 L-5,29 L5,29 L11,37 L0,47 Z" fill="#eef6ff" class="ol" style="stroke-width:2.5"/><path d="M-5,29 L0,37 L5,29 M-11,37 L11,37" stroke="#9cbde6" stroke-width="1.6" fill="none"/>`
      : `<circle cx="0" cy="37" r="6" fill="#c0283a" class="ol" style="stroke-width:2"/>`);
  return `<g transform="translate(${sx},${sy})"><g class="a${side}" transform="rotate(${a1})">
        <rect x="-15" y="-8" width="30" height="${RL + 16}" rx="15" fill="${P.sleeve}" class="ol"/>${armlet}
        <g transform="translate(0,${RL})"><g class="a${side}f" transform="rotate(${a2})">
          <rect x="-14" y="-8" width="28" height="${RL + 8}" rx="14" fill="${P.sleeve}" class="ol"/>
          <rect x="-15" y="72" width="30" height="9" rx="4" fill="${P.band}" class="ol" style="stroke-width:3"/>
          <circle cx="0" cy="105" r="17" fill="${P.skin}" class="ol"/>
        </g></g></g></g>`;
}
function rjHead(e0, m0, look = 3) { // look: pupil offset (Nalwa: 3 = toward the viewer's right)
  const P = RJ;
  const eye = (x, inner) => `<g transform="translate(${x},-530) scale(1.15)">${inner}</g>`;
  const almond = (fill, k = 1) => `<path d="M${-17 * k},0 Q0,${-13 * k} ${17 * k},0 Q0,${10 * k} ${-17 * k},0 Z" fill="${fill}" class="ol" style="stroke-width:3"/>`;
  const lid = (k = 1) => `<path d="M${-19 * k},-1 Q0,${-15 * k} ${19 * k},-1" fill="none" stroke="${OL}" stroke-width="${P.lid}" stroke-linecap="round"/>`;
  const eO = [-27, 27].map((x) => eye(x, `${almond('#ffffff')}<circle cx="${look}" cy="1" r="6.5" fill="${OL}"/><circle cx="${look + 2}" cy="-1.5" r="2" fill="#ffffff"/>${lid()}`)).join('');
  const eC = [-27, 27].map((x) => eye(x, `<path d="M-17,-2 Q0,9 17,-2" fill="none" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>`)).join('');
  const eG = [-27, 27].map((x) => eye(x, `<circle r="40" fill="${u('eg')}"/>${almond('#fff3b0')}<circle cx="${look}" cy="1" r="7.5" fill="#c8820a"/><circle cx="${look}" cy="1" r="3.6" fill="${OL}"/><circle cx="${look + 2.5}" cy="-2" r="2.2" fill="#ffffff"/>${lid()}`)).join('');
  const op = (k, v) => (k === v ? '' : ' opacity="0"');
  const end = -386; // beardType 'full'
  const beard = `<path d="M-69,-548 C-76,-480 -60,${end + 40} 0,${end} C60,${end + 40} 76,-480 69,-548 L58,-546 C56,-506 44,-488 26,-486 Q0,-494 -26,-486 C-44,-488 -56,-506 -58,-546 Z" fill="${P.beard}" class="ol" opacity="1"/>
      <path d="M-34,-452 Q-30,${r1((end - 452) / 2)} -18,${end + 26} M0,-446 Q4,${r1((end - 446) / 2)} 0,${end + 12} M34,-452 Q30,${r1((end - 452) / 2)} 18,${end + 26}" fill="none" stroke="${P.beardHi}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
      <ellipse cx="0" cy="-470" rx="24" ry="13" fill="${P.skin}"/>`;
  const stache = `<path d="M-44,-474 Q-30,-500 0,-489 Q30,-500 44,-474 Q48,-462 38,-468 Q20,-484 0,-479 Q-20,-484 -38,-468 Q-48,-462 -44,-474 Z" fill="${P.beard}" class="ol" style="stroke-width:2.5"/>`;
  const turban = `<path d="M-80,-566 C-100,-630 -70,-702 0,-708 C70,-702 100,-630 80,-566 Q0,-588 -80,-566 Z" fill="${P.crown}" class="ol"/>
        <path d="M-78,-604 Q0,-636 72,-604 M-70,-642 Q0,-670 64,-646" fill="none" stroke="${P.crownSh}" stroke-width="6" stroke-linecap="round"/>
        ${pearlRow(-60, -596, 0, -614, 60, -596, 13)}${pearlRow(-72, -626, 0, -660, 68, -630, 15, 3.8)}
        <path d="M0,-650 L0,-744" stroke="${OL}" stroke-width="7"/><path d="M0,-650 L0,-744" stroke="${P.gold}" stroke-width="3.5"/>
        ${(P.plumes === 3 ? [-26, 0, 26] : [0]).map((r) => `<path transform="rotate(${r} 0 -742)" d="M0,-742 C34,-790 70,-782 86,-748 C62,-762 34,-758 6,-732 Z" fill="${P.plume || '#ffffff'}" class="ol" style="stroke-width:3"/>`).join('')}
        ${[-11, 0, 11].map((x) => { const y0 = x ? -642 : -620, y1 = x ? -631 : -608; return `<path d="M${x},${y0} L${x},${y1}" stroke="${P.gold}" stroke-width="2"/><circle cx="${x}" cy="${y1 + 4}" r="4.6" fill="#fffaf0" stroke="#a89878" stroke-width="1.5"/>`; }).join('')}
        <path d="M-22,-664 L0,-690 L22,-664 L0,-620 Z" fill="${P.gold}" class="ol" style="stroke-width:3"/>
        <ellipse cx="0" cy="-656" rx="9" ry="12" fill="${P.gem}" class="ol" style="stroke-width:2"/>
        <circle cx="0" cy="-679" r="4" fill="#c0283a"/><circle cx="-13" cy="-663" r="3" fill="#c0283a"/><circle cx="13" cy="-663" r="3" fill="#c0283a"/><circle cx="0" cy="-633" r="3" fill="#fffaf0"/>`;
  return `<g transform="translate(0,-452)"><g class="hdr" transform="HDR"><g transform="translate(0,452)">
      <rect x="-19" y="-466" width="38" height="28" fill="${P.skin}" class="ol"/>
      <circle cx="-66" cy="-524" r="13" fill="${P.skin}" class="ol"/><circle cx="66" cy="-524" r="13" fill="${P.skin}" class="ol"/>
      <ellipse cx="0" cy="-532" rx="68" ry="84" fill="${P.skin}" class="ol"/>
      <path d="M-60,-494 Q0,-444 60,-494 Q42,-456 0,-452 Q-42,-456 -60,-494 Z" fill="${P.skinSh}" opacity="0.45"/>
      <ellipse cx="-44" cy="-500" rx="14" ry="8" fill="#e8707a" opacity="0.28"/><ellipse cx="44" cy="-500" rx="13" ry="8" fill="#e8707a" opacity="0.28"/>
      <path d="M-66,-566 Q0,-616 66,-566 L66,-588 Q0,-630 -66,-588 Z" fill="${P.hair}" class="ol"/>
      <path d="M-2,-522 L-9,-497 Q0,-491 7,-496" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="eO"${op('O', e0)}>${eO}</g><g class="eC"${op('C', e0)}>${eC}</g><g class="eG"${op('G', e0)}>${eG}</g><g class="eA"${op('A', e0)}>${[-27, 27].map((x) => eye(x, ART.angryEye(x < 0 ? -0.01 : 0.01))).join('')}</g>
      ${P.twoEyes ? '' : `<g transform="translate(27,-530) scale(1.15)"><path d="M-19,-2 Q0,-15 19,-2 Q0,12 -19,-2 Z" fill="${P.skin}"/><path d="M-17,0 Q0,3 17,0" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/><path d="M-15,-3 Q0,-7 15,-3" fill="none" stroke="${P.skinSh}" stroke-width="3" stroke-linecap="round"/></g>`}
      <g class="brN" opacity="${e0 === 'A' ? 0 : 1}"><g transform="translate(-28,-556)"><path d="M-21,5 Q0,-8 21,2" fill="none" stroke="${OL}" stroke-width="${P.browW}" stroke-linecap="round"/></g>
      <g transform="translate(28,-556)"><path d="M-21,2 Q0,-8 21,5" fill="none" stroke="${OL}" stroke-width="${P.browW}" stroke-linecap="round"/></g></g>
      <g class="brA" opacity="${e0 === 'A' ? 1 : 0}"><g transform="translate(0,-529) scale(1.12)">${ART.angryBrows(P.beard)}</g></g>
      ${beard}
      <g transform="translate(0,-473)">
        <g class="mN"${op('N', m0)}><path d="M-13,0 Q0,6 13,0" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g>
        <g class="mS"${op('S', m0)}><path d="M-18,-3 Q0,14 18,-3" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g>
        <g class="mO"${op('O', m0)}><path d="M-17,-4 Q0,-8 17,-4 Q15,20 0,22 Q-15,20 -17,-4 Z" fill="#5a1418" class="ol" style="stroke-width:3"/><path d="M-13,-3 Q0,-6 13,-3 L12,3 Q0,1 -12,3 Z" fill="#ffffff"/></g>
      </g>
      ${stache}
      ${turban}
    </g></g></g>`;
}
// o = { x, y, s, pose: 'rest'|'namaste', eyes, mouth, look (pupil x offset, default 3 as in Nalwa), up: waist transform, hdr: head transform, op }
// v7: o.pal (RJ_NALUA / RJ_SHER / custom) overrides the Maharaja's palette for this figure only
function rjToon(id, o) {
  if (!o.pal) return rjToonRaw(id, o);
  const save = { ...RJ };
  Object.assign(RJ, o.pal);
  try { return rjToonRaw(id, o); } finally { for (const k of Object.keys(RJ)) { if (k in save) RJ[k] = save[k]; else delete RJ[k]; } }
}
function rjToonRaw(id, o) {
  const P = RJ, s = o.s || 1, pose = o.pose || 'rest', A = RPOSES[pose];
  POSE['#' + id] = { ...A, name: pose, rig: 'rj' };
  const leg = (cx, cls, k) => `<g transform="translate(${cx},-82)"><g class="${cls}" transform="rotate(0)"><rect x="-15" y="0" width="30" height="74" rx="15" fill="${P.legs}" class="ol"/>
      <ellipse cx="${-3 * k}" cy="74" rx="25" ry="11" fill="${P.shoe}" class="ol"/><path d="M${-29 * k},72 Q${-35 * k},60 ${-23 * k},64" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g></g>`;
  const skirt = `<path d="M-64,-306 L64,-306 L92,-60 Q0,-48 -92,-60 Z" fill="${P.cloth}" class="ol"/>
      <path d="M-22,-292 L-30,-62 M0,-292 L0,-56 M22,-292 L30,-62" stroke="${P.clothSh}" stroke-width="4" fill="none"/>
      <path d="M-86,-104 Q0,-92 86,-104" fill="none" stroke="${P.gold}" stroke-width="5"/>
      <path d="M-90,-80 Q0,-68 90,-80 L92,-60 Q0,-48 -92,-60 Z" fill="${P.border}" class="ol" style="stroke-width:3"/>
      <path d="M-86,-70 Q0,-58 86,-70" fill="none" stroke="#b8282e" stroke-width="3.5" stroke-dasharray="2 10" stroke-linecap="round"/>
      <path d="M-50,-300 L-64,-176 L-40,-176 L-32,-300 Z" fill="${P.sash}" class="ol" style="stroke-width:3"/>`;
  // the shawl: two panels falling from the shoulders outside the torso and skirt (inside the waist bow), gold border + paisley dots
  const panel = (k) => `<g transform="scale(${k},1)"><path d="M-72,-452 Q-108,-448 -114,-404 L-126,-156 Q-110,-144 -86,-152 L-64,-306 L-74,-448 Z" fill="${P.shawl}" class="ol"/>
      <path d="M-104,-420 L-116,-160 Q-104,-152 -90,-156" fill="none" stroke="${P.gold}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M-104,-420 L-116,-160 Q-104,-152 -90,-156" fill="none" stroke="#b8282e" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/></g>`;
  // its front edges over the chest, gold-bordered
  const lapel = (k) => `<g transform="scale(${k},1)"><path d="M-74,-450 Q-56,-456 -48,-442 L-40,-322 L-62,-322 Q-84,-380 -74,-450 Z" fill="${P.shawl}" class="ol" style="stroke-width:4"/>
      <path d="M-49,-440 L-42,-324" stroke="${P.gold}" stroke-width="7"/></g>`;
  const chest = [[40, -450, -404], [46, -447, -386], [52, -444, -366]].map(([x, ye, yl], i) => pearlRow(-x, ye, 0, 2 * yl - ye, x, ye, 11 + 2 * i, 4)).join('')
    + `<path d="M0,-366 L-7,-354 L0,-338 L7,-354 Z" fill="#2f8a4a" class="ol" style="stroke-width:2.5"/>`;
  const sword = `<path d="M44,-314 Q64,-226 98,-130 L84,-124 Q52,-222 30,-312 Z" fill="#8a1a2a" class="ol" style="stroke-width:3.5"/>
      <path d="M41,-292 L56,-296 M51,-246 L66,-252 M76,-170 L90,-176" stroke="${P.gold}" stroke-width="6"/><path d="M84,-124 L98,-130 L100,-118 Q92,-110 86,-114 Z" fill="${P.gold}" class="ol" style="stroke-width:2.5"/>
      <path d="M38,-320 L22,-362" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M38,-320 L22,-362" stroke="${P.gold}" stroke-width="6" stroke-linecap="round"/>
      <path d="M24,-322 L52,-330" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M24,-322 L52,-330" stroke="${P.gold}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="20" cy="-368" r="8" fill="${P.gold}" class="ol" style="stroke-width:2.5"/>`;
  const upper = `${panel(1)}${panel(-1)}
      <path d="M-74,-448 Q-84,-380 -62,-318 L62,-318 Q84,-380 74,-448 Q0,-470 -74,-448 Z" fill="${P.torso}" class="ol"/>
      ${lapel(1)}${lapel(-1)}
      <path d="M-70,-446 L-48,-452 L66,-330 L44,-322 Z" fill="${P.sash}" class="ol" style="stroke-width:3"/>
      <path d="M-40,-452 Q0,-404 40,-452" fill="none" stroke="#f0c04a" stroke-width="7"/><circle cx="0" cy="-420" r="8" fill="#f0c04a" class="ol" style="stroke-width:2"/>
      ${chest}
      <rect x="-66" y="-322" width="132" height="22" rx="6" fill="${P.belt}" class="ol" style="stroke-width:3"/>
      ${sword}
      ${rjHead(o.eyes || 'O', o.mouth || 'N', o.look ?? 3).replace('transform="HDR"', `transform="${o.hdr || 'translate(0,0) rotate(0)'}"`)}
      ${rjArm('A', A.A)}${rjArm('B', A.B)}`;
  return `<g id="${id}"${o.op != null ? ` opacity="${o.op}"` : ''}><g transform="translate(${o.x},${o.y}) scale(${s},${s})">${leg(-27, 'lgA', 1)}${leg(27, 'lgB', -1)}${skirt}
    <g transform="translate(0,-310)"><g class="up" transform="${o.up || 'rotate(0)'}"><g transform="translate(0,310)">${upper}</g></g></g></g></g>`;
}
// a horse in side view facing right (feet at 0,0); legs carry hlf/hlb classes
function horse(o) {
  const h = ART.horseParts(o);
  return `<g transform="translate(${o.x},${o.y}) scale(${o.flip ? -o.s : o.s},${o.s})">${h.far}${h.body}<path d="M-82,-252 Q-30,-270 36,-248 L52,-166 Q-20,-150 -96,-168Z" fill="${o.cloth || '#1f3f9a'}" class="ol"/><path d="M-94,-180 Q-20,-162 50,-178" fill="none" stroke="#e8bc50" stroke-width="8"/>
    ${o.rider ? `<path d="M-30,-240 Q16,-228 22,-200 L8,-112" stroke="${OL}" stroke-width="32" fill="none" stroke-linecap="round"/><path d="M-30,-240 Q16,-228 22,-200 L8,-112" stroke="${o.rider}" stroke-width="23" fill="none" stroke-linecap="round"/>` : ''}${h.near}</g>`;
}
function horseRider(id, x, y, hs, ps, pal, pose, extra = {}) {
  return ART.mounted(id, x, y, hs, { pal, pose, rs: ps / hs, ...extra });
}
// an elephant in side view facing right; legs carry elA/elB; the rider sits in the howdah (lower body hidden)
function elephant(o) {
  const g = o.sil ? '#121834' : '#8c8a92', gd = o.sil ? '#0c1028' : '#6e6c76', st = o.sil ? '#5a78e0' : OL;
  const leg = (x, cls) => `<g transform="translate(${x},-210)"><g class="${cls}" transform="rotate(0)"><rect x="-34" y="0" width="68" height="206" rx="14" fill="${gd}" stroke="${st}" stroke-width="5"/><path d="M-34,190 L34,190" stroke="${st}" stroke-width="4"/></g></g>`;
  const rider = o.rider ? person(o.rider, { x: -30, y: o.ry ?? -336, s: o.rs ?? 0.95, pal: 'phula', pose: o.riderPose || 'swordUp', item: 'sword', eyes: o.riderEyes || 'O' }) : '';
  return `<g transform="translate(${o.x},${o.y}) scale(${o.s})">${leg(-170, 'elA')}${leg(80, 'elB')}${rider}
    <path d="M-246,-300 Q-282,-250 -270,-180" stroke="${st}" stroke-width="10" fill="none"/>
    <ellipse cx="-30" cy="-310" rx="236" ry="160" fill="${g}" stroke="${st}" stroke-width="6"/>
    <path d="M250,-300 Q300,-200 290,-90 Q286,-50 306,-36 L276,-30 Q258,-60 262,-110 Q262,-200 220,-250Z" fill="${g}" stroke="${st}" stroke-width="6"/>
    <circle cx="190" cy="-340" r="104" fill="${g}" stroke="${st}" stroke-width="6"/>
    ${o.sil ? '' : `<path d="M150,-440 Q200,-400 230,-330 L200,-300 Q170,-360 130,-410Z" fill="#f0c04a" opacity="0.85"/><circle cx="214" cy="-380" r="12" fill="#c0283a"/>`}
    <path d="M140,-400 Q70,-400 66,-310 Q72,-230 150,-250 Q120,-320 140,-400Z" fill="${gd}" stroke="${st}" stroke-width="5"/>
    <path d="M232,-262 Q290,-250 318,-206 Q284,-226 236,-238Z" fill="#f8f2e2" stroke="${st}" stroke-width="4"/><circle cx="214" cy="-362" r="7" fill="#120a06"/>
    ${o.sil ? '' : `<path d="M-200,-440 L120,-440 L150,-230 L-236,-230Z" fill="#1f3f9a" class="ol"/><path d="M-236,-250 L150,-250" stroke="#f0c04a" stroke-width="14"/>`}
    ${o.sil ? '' : `<path d="M-130,-520 L70,-520 L84,-430 L-144,-430Z" fill="#b8282e" class="ol"/><path d="M-138,-500 L78,-500 M-140,-470 L80,-470" stroke="#f0c04a" stroke-width="7"/>`}
    ${leg(-120, 'elB')}${leg(130, 'elA')}</g>`;
}
function takht(x, y, s) {
  const arches = (y0, n, w, h, x0, col) => [...Array(n)].map((_, i) => `<path d="M${x0 + i * w + 10},${y0} L${x0 + i * w + 10},${y0 - h + 22} Q${x0 + i * w + w / 2},${y0 - h - 8} ${x0 + i * w + w - 10},${y0 - h + 22} L${x0 + i * w + w - 10},${y0}Z" fill="${col}"/>`).join('');
  const chh = (cx) => `<rect x="${cx - 36}" y="-500" width="72" height="80" fill="#f4efe6" class="ol" style="stroke-width:4"/><path d="M${cx - 44},-500 Q${cx},-570 ${cx + 44},-500Z" fill="#e8b030" class="ol" style="stroke-width:4"/><path d="M${cx},-566 L${cx},-590" stroke="#e8b030" stroke-width="6"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-340" y="-40" width="680" height="40" fill="#e2d8c8" class="ol"/>
    <rect x="-300" y="-260" width="600" height="220" fill="#f6f1e8" class="ol"/>${arches(-50, 5, 120, 150, -300, '#7a5a2a')}
    <rect x="-310" y="-286" width="620" height="26" fill="#e8b030" class="ol" style="stroke-width:4"/>
    <rect x="-270" y="-420" width="540" height="134" fill="#f0c04a" class="ol"/>${arches(-296, 6, 90, 104, -270, '#8a5a1a')}
    <rect x="-280" y="-440" width="560" height="22" fill="#d89a20" class="ol" style="stroke-width:4"/>
    ${chh(-220)}${chh(220)}<path d="M-120,-440 Q-130,-590 0,-626 Q130,-590 120,-440Z" fill="#f0c04a" class="ol"/>
    <path d="M-60,-450 Q-60,-580 0,-620 M60,-450 Q60,-580 0,-620 M0,-450 L0,-620" stroke="#c8901a" stroke-width="5" fill="none"/>
    <circle cx="0" cy="-640" r="14" fill="#f0c04a" class="ol" style="stroke-width:4"/><path d="M0,-654 L0,-700" stroke="#f0c04a" stroke-width="7"/></g>`;
}
function cannon(id, x, y, s, flip, bronze) { return ART.cannon(id, x, y, s, flip, bronze); }
function pyre(id, x, y, s) {
  const logs = [...Array(5)].map((_, i) => `<rect x="-150" y="${-30 - i * 26}" width="300" height="24" rx="10" fill="${i % 2 ? '#7a4a28' : '#6a3e20'}" class="ol" style="stroke-width:4"/>`).join('');
  return `<g transform="translate(${x},${y}) scale(${s})"><circle cy="-220" r="260" fill="${u('lamp')}"/>${logs}<path d="M-140,-152 L140,-152 L130,-176 L-130,-176Z" fill="#f0902a" class="ol" style="stroke-width:4"/>
    <g transform="translate(0,-170)"><g id="${id}" transform="scale(1,1)"><path d="M-130,0 Q-120,-150 -60,-200 Q-70,-120 -20,-90 Q-10,-230 40,-290 Q40,-160 80,-140 Q110,-210 100,-260 Q160,-150 130,0Z" fill="#ff7a1a"/>
    <path d="M-90,0 Q-80,-110 -30,-140 Q-30,-80 10,-70 Q20,-170 50,-200 Q60,-110 90,0Z" fill="#ffc040"/><path d="M-40,0 Q-30,-60 0,-90 Q20,-50 40,0Z" fill="#fff2b0"/></g></g></g>`;
}
function samadh(x, y, s) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-200" y="-30" width="400" height="30" fill="#d8d0c0" class="ol"/><rect x="-160" y="-250" width="320" height="220" fill="#f6f1e8" class="ol"/>
    <path d="M-50,-30 L-50,-150 Q0,-210 50,-150 L50,-30Z" fill="#6a4a2a"/><rect x="-176" y="-276" width="352" height="26" fill="#e8b030" class="ol" style="stroke-width:4"/>
    <path d="M-110,-276 Q-116,-400 0,-430 Q116,-400 110,-276Z" fill="#f6f1e8" class="ol"/><circle cy="-446" r="14" fill="#f0c04a" class="ol" style="stroke-width:4"/><path d="M0,-460 L0,-500" stroke="#f0c04a" stroke-width="7"/></g>`;
}
function baby(x, y, s) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-170,0 L-150,-110 L150,-110 L170,0" fill="none" stroke="#6a3e20" stroke-width="16"/><path d="M-190,-30 Q0,30 190,-30 L170,-150 Q0,-100 -170,-150Z" fill="#8a5a30" class="ol"/>
    <ellipse cx="20" cy="-150" rx="120" ry="52" fill="#f6ead0" class="ol"/><path d="M-30,-180 Q20,-140 120,-170" stroke="#e8c88a" stroke-width="6" fill="none"/>
    <g transform="translate(-92,-170)"><circle r="54" fill="#9a6a48" class="ol"/><circle cx="-26" cy="16" r="12" fill="#c8805a" opacity="0.6"/><circle cx="26" cy="16" r="12" fill="#c8805a" opacity="0.6"/>
    <path d="M-6,-52 Q10,-74 -2,-82 Q-16,-70 0,-62" fill="none" stroke="#1a1210" stroke-width="5"/>
    <g class="eC"><path d="M-26,0 Q-17,6 -8,0 M8,0 Q17,6 26,0" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g>
    <g class="eG" opacity="0"></g><g class="eO" opacity="0"><circle cx="-17" cy="0" r="6" fill="#1a0f0a"/><circle cx="17" cy="0" r="6" fill="#1a0f0a"/><circle cx="-15" cy="-2" r="2" fill="#fff"/><circle cx="19" cy="-2" r="2" fill="#fff"/></g>
    <path d="M-7,24 Q0,30 7,24" stroke="#5a2a1a" stroke-width="4" fill="none"/></g></g>`;
}
// a soldier row: count figures from x0 stepping dx, same scale (one plane)
function row(id, n, x0, dx, y, s, pal, o = {}) {
  let g = `<g id="${id}">`;
  for (let i = 0; i < n; i++) g += person(null, { x: r1(x0 + i * dx + rr(-8, 8)), y: r1(y + rr(-6, 6)), s, pal, item: o.item || 'sword', pose: o.pose, flip: o.flip, p: i % 3 === 1 && pal === 'nihang' ? { turban: '#f0902a', turbanD: '#c86a10', farla: '#1d3a8f' } : undefined });
  POSE['#' + id] = { ...POSES[o.pose || 'rest'], name: o.pose || 'rest' };
  return g + '</g>';
}

// a flock of pigeons over the Takht (flap via .bw scaleY)
function birds(id, n, x0, y0, s = 1) {
  let g = `<g id="${id}">`;
  for (let i = 0; i < n; i++) g += `<g transform="translate(${r1(x0 + rr(-170, 170))},${r1(y0 + rr(-70, 70))}) scale(${r2(s * rr(0.75, 1.1))})"><g class="bw" transform="scale(1,1)"><path d="M-24,0 Q-12,-14 0,0 Q12,-14 24,0 Q12,-4 0,5 Q-12,-4 -24,0Z" fill="#f4f1ea" stroke="${OL}" stroke-width="3"/></g></g>`;
  return g + '</g>';
}
// the war drum (nagara): a copper kettle drum seen from slightly above, blue cloth with a saffron border, laced skin
function nagaraDrum(id, x, y, s) {
  const lace = [...Array(9)].map((_, i) => { const a = -150 + i * 37.5; return `<path d="M${a},-52 L${r1(a * 0.25)},118" stroke="#5a2a12" stroke-width="5"/>`; }).join('');
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-176,-60 Q-180,110 0,150 Q180,110 176,-60Z" fill="#b8642a" class="ol"/>${lace}
    <path d="M-150,-10 Q-120,80 -40,112" stroke="#e8a060" stroke-width="10" fill="none" opacity="0.6"/>
    <path d="M-182,-40 Q0,30 182,-40 L178,20 Q0,92 -178,20Z" fill="#1d3a8f" class="ol" style="stroke-width:4"/><path d="M-180,14 Q0,86 180,14" stroke="#f0902a" stroke-width="10" fill="none"/>
    <g transform="translate(0,48) scale(0.36)">${khanda('#f0902a')}</g>
    <ellipse cx="0" cy="-60" rx="178" ry="46" fill="#5a2a12" class="ol"/><ellipse id="${id}-sk" cx="0" cy="-62" rx="166" ry="40" fill="#efe0c0"/>
    <ellipse cx="-40" cy="-70" rx="70" ry="12" fill="#fff8e6" opacity="0.6"/></g>`;
}
// a steel-ringed medallion portrait (the hook's title card; the legacy bookends it): clip circle + chakkar ring that spins
function medal(pfx, cx, cy, R, inner, stops) {
  const defs = `<clipPath id="${pfx}-mc"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><radialGradient id="${pfx}-mg" cx="0.5" cy="0.38" r="0.75">${stops.map(([o, col]) => `<stop offset="${o}" stop-color="${col}"/>`).join('')}</radialGradient>`;
  const svg = `<g id="${pfx}-med" transform="translate(${cx},${cy}) scale(1) translate(${-cx},${-cy})"><g clip-path="url(#${pfx}-mc)"><rect x="${cx - R}" y="${cy - R}" width="${2 * R}" height="${2 * R}" fill="url(#${pfx}-mg)"/>${inner}</g>
    <g id="${pfx}-mring" transform="rotate(0,${cx},${cy})"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${OL}" stroke-width="50"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#c9ccd6" stroke-width="36"/>
    <circle cx="${cx}" cy="${cy}" r="${R - 12}" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.8"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#7d8496" stroke-width="12" stroke-dasharray="5 30"/>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#fffbe8" stroke-width="22" stroke-dasharray="90 2000" stroke-linecap="round"/></g></g>`;
  return { svg, defs };
}


// ---------------- v7 helpers (Maahir cut) ----------------
// sangat: ordinary devotees in white (plea beat of the tankhah)
PAL.sangat = { skin: '#a87a58', robe: '#efe8d6', robeD: '#cfc4a8', sash: '#f0902a', turban: '#f6f2e8', turbanD: '#d8cfb8', beard: '#cfcbc4', bt: 'full', hw: 'dumalaS', chakkar: 0, legs: '#e8e0cc', brow: 3 };
// Nalwa-rig variants (rjToon o.pal overrides RJ for that figure only): Hari Singh Nalua (red dastar, three black plumes, grey beard,
// gold chest armour, cream shawl, red sleeves) and Shehzada Sher Singh (young: dark beard, blue jama)
// v9: twoEyes - only the Maharaja has the closed blind eye; every other figure on this rig gets two open eyes and a thinner lid
const RJ_NALUA = { twoEyes: true, lid: 2.5, cloth: '#b8282e', clothSh: '#8a1a22', border: '#f0c04a', sash: '#f0902a', torso: '#e0b040', sleeve: '#b8282e', band: '#c9ccd6', legs: '#b8282e', shoe: '#8a2a1a', belt: '#f0c04a',
  crown: '#b8282e', crownSh: '#7a1018', hair: '#8e8e8a', beard: '#8e8e8a', beardHi: '#c8c8c2', shawl: '#f1e6cc', gold: '#f0c04a', plume: '#16100e', plumes: 3, gem: '#f0902a', skin: '#c99068', skinSh: '#a8704a' };
const RJ_SHER = { twoEyes: true, lid: 2.5, cloth: '#2a4aa8', clothSh: '#1a3070', border: '#f0c04a', sash: '#f0902a', torso: '#2a4aa8', sleeve: '#2a4aa8', band: '#c9ccd6', legs: '#2a4aa8', shoe: '#8a2a1a', belt: '#f0c04a',
  crown: '#f3e6c4', crownSh: '#cdb07a', hair: '#1c1410', beard: '#1c1410', beardHi: '#4a3a30', shawl: '#f1e6cc', gold: '#f0c04a', plume: '#ffffff', skin: '#c99068', skinSh: '#a8704a' };
// brass vessels (seva of the tankhah): kind thaal / lota / deg / katori, base-centre at (x,y); shine 0 = used, dull
function brass(x, y, kind, s = 1, shine = 1) {
  const g = shine ? '#e8b848' : '#9a7a3a', gd = shine ? '#b8862a' : '#6a5020', hi = shine ? '#fff0b0' : '#b8a060';
  const body = {
    thaal: `<ellipse cx="0" cy="-8" rx="70" ry="16" fill="${gd}" class="ol" style="stroke-width:4"/><ellipse cx="0" cy="-14" rx="62" ry="12" fill="${g}"/><ellipse cx="-14" cy="-16" rx="30" ry="4" fill="${hi}" opacity="0.7"/>`,
    lota: `<path d="M-26,0 Q-40,-50 -18,-88 L18,-88 Q40,-50 26,0Z" fill="${g}" class="ol" style="stroke-width:4"/><ellipse cx="0" cy="-88" rx="20" ry="7" fill="${hi}" class="ol" style="stroke-width:3"/><path d="M-12,-70 Q-18,-40 -10,-14" stroke="${hi}" stroke-width="5" fill="none" opacity="0.7"/>`,
    deg: `<path d="M-60,0 Q-84,-70 -50,-120 L50,-120 Q84,-70 60,0Z" fill="${g}" class="ol" style="stroke-width:4"/><ellipse cx="0" cy="-120" rx="52" ry="12" fill="${gd}" class="ol" style="stroke-width:3"/><path d="M-40,-96 Q-52,-60 -40,-20" stroke="${hi}" stroke-width="6" fill="none" opacity="0.7"/>`,
    katori: `<path d="M-30,-4 Q-34,-34 -26,-44 L26,-44 Q34,-34 30,-4Z" fill="${g}" class="ol" style="stroke-width:3.5"/><ellipse cx="0" cy="-44" rx="26" ry="6" fill="${hi}" opacity="0.8"/>`,
  }[kind];
  return `<g transform="translate(${x},${y}) scale(${s})">${body}</g>`;
}
// a river band: id-r1 / id-r2 are ripple layers the scene can drift
function river(id, y0, y1, c1 = '#3d6c84', c2 = '#6aa4c0') {
  const rip = (k) => [...Array(14)].map((_, i) => { const x = i * 130 + (k % 2) * 60, y = y0 + 30 + ((i * 53 + k * 37) % Math.max(40, y1 - y0 - 60)); return `<path d="M${x},${y} q20,-10 40,0 q20,10 40,0" fill="none" stroke="#e8f4f8" stroke-width="4" stroke-linecap="round" opacity="0.7"/>`; }).join('');
  return `<g id="${id}"><rect x="-120" y="${y0}" width="1320" height="${y1 - y0}" fill="${c1}"/><rect x="-120" y="${y0}" width="1320" height="${r1((y1 - y0) * 0.35)}" fill="${c2}" opacity="0.55"/><g id="${id}-r1">${rip(0)}</g><g id="${id}-r2">${rip(1)}</g></g>`;
}
// a wooden torch with a flickering flame (flame group id = the id, origin at its base)
function torch(id, x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><circle cy="-250" r="180" fill="${u('lamp')}" opacity="0.75"/><rect x="-7" y="-210" width="14" height="210" fill="#5a3a1e" class="ol" style="stroke-width:3"/>
    <g transform="translate(0,-206)"><g id="${id}" transform="scale(1,1)"><path d="M-26,0 Q-30,-64 0,-124 Q30,-64 26,0Z" fill="#ff8a1a"/><path d="M-14,-2 Q-16,-50 0,-86 Q16,-50 14,-2Z" fill="#ffd060"/></g></g></g>`;
}
// a boat of the Attock bridge of boats (deck planks on a hull)
function boat(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-120,-22 L120,-22 L88,30 L-88,30Z" fill="#7a5230" class="ol" style="stroke-width:4"/><rect x="-136" y="-40" width="272" height="20" fill="#9a6a3a" class="ol" style="stroke-width:3"/><path d="M-100,-40 L-100,-22 M0,-40 L0,-22 M100,-40 L100,-22" stroke="${OL}" stroke-width="3"/></g>`;
}
// a charpai (rope cot); sick = a figure lying under a sheet (camp of the sick, no wound detail)
function cot(x, y, s = 1, sick = true) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-100,0 L-100,-60 M100,0 L100,-60" stroke="${OL}" stroke-width="10" stroke-linecap="round"/>
    <rect x="-112" y="-78" width="224" height="22" rx="8" fill="#a07848" class="ol" style="stroke-width:4"/>${sick ? `<path d="M-90,-80 Q-60,-124 -20,-104 Q40,-94 96,-86 L96,-78 L-90,-78Z" fill="#e8dcc0" class="ol" style="stroke-width:4"/><circle cx="-92" cy="-100" r="24" fill="#8a5c3e" class="ol" style="stroke-width:4"/><path d="M-114,-108 Q-92,-136 -68,-114" fill="#e8e0d0" class="ol" style="stroke-width:3"/>` : ''}</g>`;
}
// an earth-and-stake breastwork (the Afghan morcha at Nowshera)
function morcha(x, y, s) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-320,0 Q-300,-80 -220,-90 Q-110,-122 0,-96 Q120,-132 220,-92 Q300,-82 320,0Z" fill="#8a6a3e" class="ol"/>${[...Array(10)].map((_, i) => `<path d="M${-270 + i * 60},-72 l6,-72 l6,72" fill="#5a3a1e" class="ol" style="stroke-width:3"/>`).join('')}</g>`;
}
function harmandir(pfx, x, y, s) { return ART.harmandir(pfx, x, y, s); }
// v8 asset library (talwar, hero dress, horses, armies, cannon, fort, Darbar Sahib, map)
const ART = makeAssets({ OL, u, khanda, rr, r1, r2, person, rjToon, PAL, cur: () => CUR });

// ================= SCENES =================
const SC = {};

// ======================= the blocks (what the kit exports; each one is a card in kit/blocks/people-and-rig.md etc.) =======================
// scene id for the gradients a block refers to (eye glow, smoke): the generator keeps it in module state, a film sets it per scene
export const akaliScope = (id) => { CUR = id; };
// the random numbers behind crowds, grass and ripples: set again at the start of a scene to get the same picture
export const akaliSeed = (n = 11) => { seed = n; };
// the one height table of the Akali film: how tall each kind of figure stands for the scale H of Akali ji in that depth
export { FIG as AKALI_FIG };

// Akali Phula Singh ji, the Nihang jathedar: deep-blue robe, the three-tier steel and gold dumala, full white beard, saffron sash, regalia and a sheathed talwar
export const akaliPhulaSingh = (id, o = {}) => person(id, { pal: 'phula', ...o });
// young Phula Singh, the boy of the birth scene: plain blue pagri, no beard
export const youngPhula = (id, o = {}) => person(id, { pal: 'young', ...o });
// Naina Singh, his father: blue robe and a single-ring dumala, long white beard
export const nainaSingh = (id, o = {}) => person(id, { pal: 'naina', ...o });
// a nihang of the jatha: blue robe, a small dumala with one chakkar, black beard (every third one in a saffron turban)
export const nihangSikh = (id, o = {}) => person(id, { pal: 'nihang', ...o });
// Akali ji's own headgear alone, in the person rig's head space: pass his palette
export const akaliDumala = (P = PAL.phula) => ART.akaliDumala(P);
// a talwar drawn in forearm space: disc pommel, knuckle guard, curved blade with a bright edge; the fist is at (0,76)
export const akaliTalwar = () => ART.talwar();
// Maharaja Sher Singh in the Nalwa rig (rjToon): blue jama, saffron sash and a jewelled turban
export const sherSingh = (id, o = {}) => rjToon(id, { pal: RJ_SHER, ...o });
// Hari Singh Nalwa in the Nalwa rig as the Akali film draws him (rjToon): red jama, gold torso
export const naluaInAkali = (id, o = {}) => rjToon(id, { pal: RJ_NALUA, ...o });
// a mounted Nihang (or any palette): the rider sits on the saddle, the near leg hangs to a stirrup; o = { pal, pose, item, coat, flip }
export const akaliRider = (id, x, y, s, o = {}) => ART.mounted(id, x, y, s, o);
// the Maharaja, Nalwa or Sher Singh on horseback (rjToon rig clipped at the saddle)
export const akaliRiderRj = (id, x, y, s, o = {}) => ART.mountedRj(id, x, y, s, o);
// rows of riders or foot soldiers, back to front: each row is [y, scale, count, x0, dx]; o.mounted draws horsemen
export const akaliArmy = (pfx, rows, o = {}) => ART.army(pfx, rows, o);
// a far host as small silhouettes: dozens of heads and spear tips
export const akaliThrong = (x0, x1, y, rows, step, col, tip) => ART.throng(x0, x1, y, rows, step, col, tip);
// an elephant in side view facing right with a howdah; o = { x, y, s, rider }
export const akaliElephant = (o) => elephant(o);
// the Akal Takht in white marble and gold, ground line at y
export const akalTakht = (x, y, s) => takht(x, y, s);
// Harmandir Sahib on the sarovar: white marble below, a gilded upper storey (revealed by rect #<pfx>-gc), a fluted dome; base at y, about 720 wide
export const harmandirSahib = (pfx, x, y, s) => ART.harmandir(pfx, x, y, s);
// the buildings round the sarovar: white bungas with arcades, domes, trees
export const akaliBungas = (y, o = {}) => ART.bungas(y, o);
// a brick fort with a gate tower and two round bastions; the wall can break (fortBreak): #<id>-ok intact, #<id>-br broken
export const akaliFort = (id, x, y, s, o = {}) => ART.fort(id, x, y, s, o);
// a stone hill fort drawn in depth: back wall, side walls, keep with a chhatri, front wall and an arched iron gate; front base at y
export const akaliHillFort = (id, x, y, s) => ART.hillFort(id, x, y, s);
// a field cannon facing right on spoked wheels; barrel group #<id>-br slides for recoil; bronze = true for a gold gun
export const akaliCannon = (id, x, y, s, flip, bronze) => ART.cannon(id, x, y, s, flip, bronze);
// a river boat of the bridge of boats
export const akaliBoat = (x, y, s = 1) => boat(x, y, s);
// a band of river drawn in front of a rank of riders; the wavy top is the waterline over the horses' legs
export const akaliWater = (id, wl, bottom, col, foam) => ART.water(id, wl, bottom, col, foam);
