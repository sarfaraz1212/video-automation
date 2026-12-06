#!/usr/bin/env node
// Akali Phula Singh: v6 generator (v5 backed up as akali-generator.v5.mjs, v4 as akali-generator.v4.mjs, v3 as akali-generator.v3.mjs).
// v6 (Razz 02-Dec): same picture language as v5, plus the stories he asked to tell — the paak jubaan, the tankhah
// (21 lashes, then 21 days of seva), the Multan sakhi (gold leaf on Darbar Sahib, the Akali cannon), and a descriptive
// Nowshera (Attock, Jehangira, the rebuke, the elephant, Azim Khan). Tradition is marked कहते हैं in the narration.
// v5 (kept): Maharaja Ranjit Singh is the Nalwa film's puppet (rjToon()) and frame 0 is him bowing to Akali Phula Singh.
// Flat SVG puppets + GSAP, one composition per scene.
// Usage: node tools/akali-generator.mjs akali-phula-singh
// Writes <project>/index.html and <project>/compositions/<scene>.html.
// Every scene lasts max(design length, its voice line + padding); visual beats are anchored to the recorded words of the
// ElevenLabs take (W() reads narration/words.json, made by tools/akali-cut-take.py).
// v4 film language (its own, not the Nalwa template): the Akali's two emblems drive every cut.
//   * chakkar iris   - chapter changes close/open through a spinning steel chakkar ring (HyperFrames registry iris-reveal,
//                      OpenMotion ring-mask-reveal: "every cut comes from a shape growing")
//   * nagara cut     - action cuts land hard on a war-drum hit with a shockwave ring and a camera punch (registry beat-accent)
//   * dusk fade      - solemn moments fade through deep Nihang blue (registry fade-through)
//   * light leak     - the hook falls back into the past on a warm leak (registry organic-light-leak-overlay)
//   * handheld rig   - battle scenes ride a closed-form handheld shake with impact kicks (registry camera-shake, ported)
//   * patka keywords - words unfurl on a blue cloth strip with saffron borders, masked not faded
//   * cloth grain    - a frame-stepped grain over every scene instead of floating motes
//   * camera         - vertical tilts and lateral trucks instead of slow push-ins
import fs from 'node:fs';
import { makeAssets, FIG } from './akali-assets.mjs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PROJ = path.resolve(process.argv[2] || 'akali-phula-singh');
const FFPROBE = process.env.FFPROBE || 'C:/Users/admin/AppData/Local/hermes/tools/ffmpeg-9.0.1-win32-x64/bin/ffprobe.exe';
const OL = '#2b1a14';
const r1 = (n) => Math.round(n * 10) / 10, r2 = (n) => Math.round(n * 100) / 100;
const deg = (r) => (r * 180) / Math.PI;
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * rnd();
const J = JSON.stringify;

function probe(f) {
  for (const bin of [FFPROBE, 'ffprobe']) {
    try { return parseFloat(execFileSync(bin, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString()); } catch { /* next */ }
  }
  throw new Error('ffprobe failed on ' + f);
}

// ---------------- sound effects: [file, peak time inside the file, file length] ----------------
const SFX = {
  whoosh: ['sfx_001', 0.16, 0.576], energy: ['sfx_003', 0.72, 1.82], fire: ['sfx_006', 2.07, 5.56], sparkle: ['sfx_007', 0.03, 1.8],
  riser: ['sfx_008', 3.47, 10.03], quake: ['sfx_009', 1.84, 7.24], deep: ['sfx_011', 0.65, 3.16], clash: ['sfx_012', 0.01, 0.73],
  thud: ['sfx_014', 0.05, 0.55], clang: ['sfx_015', 0.04, 1.39], swell: ['sfx_017', 1.99, 2.59], baby: ['sfx_019', 7.03, 10.84],
  spell: ['sfx_023', 0.18, 0.86], charge: ['sfx_024', 0.28, 1.1], neigh: ['sfx_028', 1.0, 2.28], boom: ['sfx_030', 0.1, 0.8],
  unsheath: ['sfx_034', 0.19, 1.01], gate: ['sfx_035', 0.06, 2.12],
  gallop: ['nw_gallop', 1.63, 16.51], volley: ['nw_volley', 1.32, 10.12], musket: ['nw_musket', 0.72, 2.4], cannon: ['nw_cannon', 0.01, 1.62],
  cannon2: ['nw_cannon2', 0.51, 8.42], drums: ['nw_drums', 7.2, 18.69], yell: ['nw_yell', 3.82, 15.74], wind: ['nw_wind', 0, 19.97],
  stone: ['nw_stone', 0, 1.49], brick: ['nw_brick', 0.82, 3.43], slash: ['nw_slash', 0.08, 0.33],
  elephant: ['ak_elephant', 0.35, 2.2], heart: ['ak_heart', 0.1, 2], nagara: ['ak_nagara', 0.02, 3], stomp: ['ak_stomp', 0.03, 1.2], crackle: ['ak_crackle', 0, 6],
  whirr: ['ak_whirr', 0.42, 0.9], shing: ['ak_shing', 0.01, 1.6],
  splash: ['ak_splash', 0.06, 1.8], column: ['ak_column', 2.0, 12],
};

// ---------------- scenes ----------------
const ORDER = ['hook', 'birth', 'dal', 'takht', 'summons', 'wins', 'nowshera', 'elephant', 'legacy', 'finale'];
const TAIL = { finale: 1.6, wins: 0.8, legacy: 1.0, hook: 1.2, elephant: 1.3, nowshera: 0.45, summons: 0.45 }; // extra hold after the voice (hook: the name card holds after the question)
const DESIGN = { hook: 5, birth: 8, dal: 8, takht: 8, summons: 8, kasur: 8, wins: 8, nowshera: 8, elephant: 8, legacy: 8, finale: 4 };
const PAD = 0.3; // after the clip's own <=0.35 s tail: line-to-line gap ~ 0.35 + PAD + at + 0.30 pre-roll ~ 1.25 s (Razz: "I want voice faster"; the v4 take has no long breaks)
// how each scene enters / leaves (see header); ic/oc = iris centre in frame pixels
const TR = {
  hook: { in: 'cold', out: 'leak' },
  birth: { in: 'leak', out: 'iris', oc: [540, 1200] },
  dal: { in: 'iris', ic: [540, 1300], out: 'iris', oc: [540, 1000] },
  takht: { in: 'iris', ic: [540, 900], out: 'iris', oc: [540, 1290] },
  summons: { in: 'iris', ic: [330, 1100], out: 'cut' },
  kasur: { in: 'drum', out: 'cut' },
  wins: { in: 'drum', out: 'iris', oc: [540, 900] },
  nowshera: { in: 'iris', ic: [540, 1300], out: 'cut' },
  elephant: { in: 'drum', out: 'cut' }, // v9: the film cuts on the marksmen's smoke straight into the victory
  legacy: { in: 'cut', out: 'dusk' },
  finale: { in: 'dawn', out: 'hold' },
};
const LINES = JSON.parse(fs.readFileSync(path.join(PROJ, 'narration/lines.json'), 'utf8')).lines;
const WORDS = JSON.parse(fs.readFileSync(path.join(PROJ, 'narration/words.json'), 'utf8'));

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

// ---------------- scene context: timeline + sounds + keywords ----------------
function ctx(id) {
  CUR = id;
  const line = LINES.find((l) => l.scene === id);
  const vd = probe(path.join(PROJ, 'assets/voice', line.id + '.mp3'));
  const D = Math.max(DESIGN[id], r1(line.at + vd + PAD + (TAIL[id] || 0)));
  // word anchor: the recorded start of the word (Whisper word timestamps aligned to the script, narration/words.json)
  const WD = WORDS[line.id];
  if (!WD) throw new Error('no word timings for ' + line.id + ' (run tools/akali-cut-take.py)');
  let pos = 0;
  const TXT = line.text.normalize('NFC');
  const spans = WD.words.map((w) => {
    const i = TXT.indexOf(w.w.normalize('NFC'), pos);
    if (i < 0) throw new Error(`${id}: recorded word "${w.w}" not found in the line text`);
    pos = i + w.w.length;
    return [i, pos, w.t];
  });
  const W = (word, off = 0) => {
    const i = TXT.indexOf(word.normalize('NFC'));
    if (i < 0) throw new Error(`${id}: "${word}" is not in the line`);
    const s = spans.find(([a, b]) => i >= a && i < b) || spans.find(([a]) => a >= i);
    return r2(line.at + s[2] + off);
  };
  const js = [], fx = [], kws = [], kwt = [], kicks = [], hand = [];
  const T = (t) => r2(Math.max(0, t));
  const c = {
    id, D, vd, line, W, svg: '', js, fx, kws, kicks, hand, ov: '',
    j: (s) => js.push(s),
    at: (sel, t, d, a, b, ease) => js.push(`tl.fromTo(${J(sel)},{attr:{transform:${J(a)}}},{attr:{transform:${J(b)}},duration:${r2(d)},ease:${J(ease || 'power2.inOut')},immediateRender:false},${T(t)});`),
    cam: (t, d, a, b, ease, sel) => c.at(sel || `#${id}-cam`, t, d, camT(...a), camT(...b), ease || 'sine.inOut'),
    fi: (sel, t, d = 0.5, to = 1) => js.push(`tl.fromTo(${J(sel)},{opacity:0},{opacity:${to},duration:${d},ease:"power1.out",immediateRender:false},${T(t)});`),
    fo: (sel, t, d = 0.5) => js.push(`tl.to(${J(sel)},{opacity:0,duration:${d},ease:"power1.in"},${T(t)});`),
    show: (sel, t) => js.push(`tl.set(${J(sel)},{opacity:1},${T(t)});`),
    hide: (sel, t) => js.push(`tl.set(${J(sel)},{opacity:0},${T(t)});`),
    mv: (sel, t, d, a, b, ease) => js.push(`tl.fromTo(${J(sel)},{x:${a[0]},y:${a[1]}},{x:${b[0]},y:${b[1]},duration:${r2(d)},ease:${J(ease || 'none')},immediateRender:false},${T(t)});`),
    face: (sel, t, e) => ['O', 'C', 'G'].forEach((k) => js.push(`tl.set(${J(sel + ' .e' + k)},{opacity:${k === e ? 1 : 0}},${T(t)});`)),
    angry: (sel, t, on = true) => { for (const [k, v] of [['.eO', on ? 0 : 1], ['.eC', 0], ['.eG', 0], ['.eA', on ? 1 : 0], ['.brA', on ? 1 : 0], ['.brN', on ? 0 : 1]]) js.push(`tl.set(${J(sel + ' ' + k)},{opacity:${v}},${T(t)});`); },
    mouth: (sel, t, m) => { js.push(`tl.set(${J(sel + ' .mO')},{opacity:${m === 'O' ? 1 : 0}},${T(t)});`); js.push(`tl.set(${J(sel + ' .mN')},{opacity:${m === 'O' ? 0 : 1}},${T(t)});`); },
    pose: (sel, t, d, name, ease) => {
      const from = POSE[sel];
      if (!from) throw new Error('no pose state for ' + sel);
      const to = (from.rig === 'rj' ? RPOSES : POSES)[name]; // v5: the Maharaja's Nalwa rig has its own arm lengths
      if (!to) throw new Error(`no pose ${name} for ${sel}`);
      for (const sd of ['A', 'B']) {
        c.at(`${sel} .a${sd}`, t, d, `rotate(${from[sd][0]})`, `rotate(${to[sd][0]})`, ease || 'power2.out');
        c.at(`${sel} .a${sd}f`, t, d, `rotate(${from[sd][1]})`, `rotate(${to[sd][1]})`, ease || 'power2.out');
      }
      if (from.rig !== 'rj' && (name === 'namaste') !== (from.name === 'namaste')) js.push(`tl.set(${J(sel + ' .itm')},{opacity:${name === 'namaste' ? 0 : 1}},${T(name === 'namaste' ? t + d * 0.4 : t)});`);
      POSE[sel] = { ...to, name, rig: from.rig };
    },
    cycle: (sel, t, d, a, per = 0.17) => {
      const n = Math.max(1, Math.floor(d / per));
      js.push(`tl.fromTo(${J(sel)},{attr:{transform:"rotate(${-a})"}},{attr:{transform:"rotate(${a})"},duration:${per},ease:"sine.inOut",yoyo:true,repeat:${n},immediateRender:false},${T(t)});`);
      js.push(`tl.set(${J(sel)},{attr:{transform:"rotate(0)"}},${T(t + per * (n + 1) + 0.01)});`);
    },
    run: (sel, t, d, per = 0.17, a = 22) => { c.cycle(sel + ' .lgA', t, d, a, per); c.cycle(sel + ' .lgB', t + per, d - per, a, per); },
    gallop: (sel, t, d) => { c.cycle(sel + ' .hlf', t, d, 26, 0.16); c.cycle(sel + ' .hlb', t + 0.08, d, 24, 0.16); },
    bob: (sel, t, d, a = 8, per = 0.17) => js.push(`tl.fromTo(${J(sel)},{y:0},{y:${-a},duration:${per},ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(d / per))},immediateRender:false},${T(t)});`),
    wave: (sel, t, d) => js.push(`tl.fromTo(${J(sel + ' .fl')},{attr:{transform:"skewY(5) scale(1,1)"}},{attr:{transform:"skewY(-5) scale(0.93,1.03)"},duration:0.55,ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(d / 0.55))},immediateRender:false},${T(t)});`),
    flick: (sel, t, d) => js.push(`tl.fromTo(${J(sel)},{attr:{transform:"scale(1,1)"}},{attr:{transform:"scale(1.06,0.86)"},duration:0.13,ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(d / 0.13))},immediateRender:false},${T(t)});`),
    // v4: no white flashes. ring(): a steel shockwave ring from a point (nagara hits, clashes, shots); n rings per scene are pre-made
    ring: (t, x = 540, y = 960, R = 900, col = '#dfe8ff', w = 34, d = 0.6) => {
      const n = (c._rings = (c._rings || 0) + 1) - 1;
      c.ov += `<circle id="${id}-rg${n}" cx="${x}" cy="${y}" r="10" fill="none" stroke="${col}" stroke-width="${w}" opacity="0"/>`;
      js.push(`tl.fromTo("#${id}-rg${n}",{attr:{r:${r1(R * 0.04)},"stroke-width":${w}},opacity:0.9},{attr:{r:${R},"stroke-width":2},opacity:0,duration:${d},ease:"power2.out",immediateRender:false},${T(t)});`);
    },
    // tint: a short coloured wash over the frame (steel blue on hits, warm on fire) - never white
    tint: (t, col = '#9fb8ff', op = 0.3, d = 0.35) => {
      const n = (c._tints = (c._tints || 0) + 1) - 1;
      c.ov += `<rect id="${id}-tn${n}" width="1080" height="1920" fill="${col}" opacity="0"/>`;
      js.push(`tl.fromTo("#${id}-tn${n}",{opacity:${op}},{opacity:0,duration:${d},ease:"power2.out",immediateRender:false},${T(t)});`);
    },
    // handheld camera: kick = an impact that decays (amp in px), hold = a steady handheld segment [t0, t1, amp]
    kick: (t, a = 14) => kicks.push([r2(t), a]),
    hold: (t0, t1, a = 6) => hand.push([r2(t0), r2(t1), a]),
    shake: (t, a = 14) => kicks.push([r2(t), a]),
    // chakkar iris inside a scene: group B is revealed through a growing circle over A, with the steel ring on its edge
    iris: (selB, t, x, y, d = 0.65) => {
      const n = (c._iris = (c._iris || 0) + 1) - 1;
      c.svg = c.svg.replace(`id="${selB.slice(1)}"`, `id="${selB.slice(1)}" clip-path="url(#${id}-ic${n})"`);
      c.defs = (c.defs || '') + `<clipPath id="${id}-ic${n}"><circle id="${id}-icc${n}" cx="${x}" cy="${y}" r="0"/></clipPath>`;
      c.ov += chakkarRing(`${id}-ir${n}`, x, y);
      js.push(`tl.set(${J(selB)},{opacity:1},${T(t)});`);
      js.push(`tl.fromTo("#${id}-icc${n}",{attr:{r:0}},{attr:{r:2200},duration:${d},ease:"power3.in",immediateRender:false},${T(t)});`);
      ringTween(js, `#${id}-ir${n}`, t, d, 0, 2200, 'power3.in', x, y);
      c.s('whirr', t + d * 0.55, 0.32);
    },
    // nagara cut inside a scene: hard cut A -> B on a drum hit, shockwave ring, steel tint, camera punch, kick
    cut: (selA, selB, t, o = {}) => {
      js.push(`tl.set(${J(selA)},{opacity:0},${T(t)});tl.set(${J(selB)},{opacity:1},${T(t)});`);
      js.push(`tl.fromTo("#${id}-punch",{scale:1.08},{scale:1,duration:0.42,ease:"expo.out",immediateRender:false},${T(t)});`);
      c.ring(t, o.x || 540, o.y || 960, 1250, '#dfe8ff', 46, 0.6); c.tint(t, '#8fa8ff', 0.28, 0.3);
      if (!o.quiet) c.s('nagara', t + 0.02, o.vol || 0.45);
      kicks.push([r2(t + 0.02), o.k || 12]);
    },
    // time-freeze grade (OpenMotion time-freeze): the colour drains into the Nihang blue of his bana (CSS mix-blend color)
    freeze: (t, d = 0.8, op = 0.78, col = '#2a4aa8') => {
      c.gradeCol = col;
      js.push(`tl.fromTo("#${id}-grade",{opacity:0},{opacity:${op},duration:${d},ease:"power1.inOut",immediateRender:false},${T(t)});`);
    },
    puff: (sel, t, d = 1.6, k = 1.6, op = 0.9) => { js.push(`tl.set(${J(sel)},{opacity:${op}},${T(t)});`); c.at(sel, t, d, 'scale(0.3)', `scale(${k})`, 'power2.out'); js.push(`tl.to(${J(sel)},{opacity:0,duration:${r2(d * 0.7)},ease:"power1.in"},${T(t + d * 0.3)});`); },
    pop: (sel, t, k = 1.3) => { js.push(`tl.set(${J(sel)},{opacity:1},${T(t)});`); c.at(sel, t, 0.14, 'scale(0.2)', `scale(${k})`, 'expo.out'); js.push(`tl.to(${J(sel)},{opacity:0,duration:0.28,ease:"power1.in"},${T(t + 0.12)});`); },
    // keyword on a patka strip: lines split by '|'; o = { top, size, size2, name (saffron strip, blue text), hold (stay to the end) }
    // the strip unfurls left->right (clip-path), the words slide in through its edge; on exit it rolls away to the right
    k: (text, t0, t1, o = {}) => {
      const n = kws.length, sel = `#${id}-k${n}`;
      kws.push(`<div id="${id}-k${n}" class="kw${o.name ? ' name' : ''}" style="top:${o.top || 262}px">${text.split('|').map((ln, i) => `<div class="strip"><span class="ln" style="font-size:${i ? o.size2 || 50 : o.size || 66}px">${ln}</span></div>`).join('')}</div>`);
      js.push(`tl.fromTo(${J(sel + ' .strip')},{clipPath:"inset(0% 100% 0% 0%)"},{clipPath:"inset(0% 0% 0% 0%)",duration:0.34,ease:"power3.out",stagger:0.16,immediateRender:true},${T(t0)});`);
      js.push(`tl.fromTo(${J(sel + ' .ln')},{x:-70},{x:0,duration:0.42,ease:"power3.out",stagger:0.16,immediateRender:true},${T(t0 + 0.04)});`);
      const end = Math.min(t1 ?? t0 + 3, D - 0.35);
      const top = o.top || 262, stop = o.hold || end >= D - 0.4 ? D : end;
      for (const [a, b, tp, tx] of kwt) if (tp === top && t0 < b - 0.2 && a < stop - 0.2) console.warn(`title overlap ${id} ${r2(t0)}s: "${text}" over "${tx}" (until ${r2(b)}s)`);
      kwt.push([t0, stop, top, text]);
      if (!o.hold && end < D - 0.4) js.push(`tl.fromTo(${J(sel + ' .strip')},{clipPath:"inset(0% 0% 0% 0%)"},{clipPath:"inset(0% 0% 0% 100%)",duration:0.26,ease:"power2.in",stagger:0.06,immediateRender:false},${T(Math.max(end - 0.22, t0 + 0.5))});`);
    },
    // sound: lands on the file's peak unless bed (starts at t); o = { dur, ms, fi, fo }
    s: (name, t, vol, o = {}) => fx.push({ name, t, vol, ...o }),
  };
  return c;
}

const DEFS = (p) => `<defs>
  <radialGradient id="${p}-eg"><stop offset="0" stop-color="#fff6c8" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ffc64a" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient>
  <radialGradient id="${p}-glow"><stop offset="0" stop-color="#fffaf0"/><stop offset="0.3" stop-color="#ffe2a6"/><stop offset="0.65" stop-color="#ffb547" stop-opacity="0.45"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient>
  <radialGradient id="${p}-blue"><stop offset="0" stop-color="#7fa6ff" stop-opacity="0.85"/><stop offset="0.45" stop-color="#2f56c8" stop-opacity="0.45"/><stop offset="1" stop-color="#1a2a70" stop-opacity="0"/></radialGradient>
  <radialGradient id="${p}-sun"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.5" stop-color="#fff0b0"/><stop offset="0.8" stop-color="#ffd36a" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
  <radialGradient id="${p}-lamp"><stop offset="0" stop-color="#fff2c0" stop-opacity="0.9"/><stop offset="0.4" stop-color="#ffb84a" stop-opacity="0.4"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
  <radialGradient id="${p}-smoke"><stop offset="0" stop-color="#e8e0d4" stop-opacity="0.9"/><stop offset="0.6" stop-color="#c8bcae" stop-opacity="0.55"/><stop offset="1" stop-color="#a89a8a" stop-opacity="0"/></radialGradient>
  <radialGradient id="${p}-dust"><stop offset="0" stop-color="#d8b48a" stop-opacity="0.85"/><stop offset="0.6" stop-color="#c49a6a" stop-opacity="0.45"/><stop offset="1" stop-color="#b08050" stop-opacity="0"/></radialGradient>
  <radialGradient id="${p}-flash"><stop offset="0" stop-color="#ffffff"/><stop offset="0.25" stop-color="#fff2b0"/><stop offset="0.6" stop-color="#ff9a2a" stop-opacity="0.7"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>
  <radialGradient id="${p}-vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.38"/></radialGradient>
  <pattern id="${p}-brick" width="80" height="40" patternUnits="userSpaceOnUse"><rect width="80" height="40" fill="#b67e4c"/><path d="M0,20 L80,20 M0,40 L80,40 M20,0 L20,20 M60,20 L60,40" stroke="#8a5a32" stroke-width="3"/></pattern>
  <filter id="${p}-gold" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feFlood flood-color="#ffd36a"/><feComposite in2="SourceAlpha" operator="in" result="g"/><feGaussianBlur in="g" stdDeviation="10" result="h"/><feMerge><feMergeNode in="h"/><feMergeNode in="g"/></feMerge></filter>
</defs>`;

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

// ---------------- v8 scene helpers ----------------
const shadow = (x, y, rx, op = 0.28) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${r1(rx * 0.17)}" fill="#1a0f06" opacity="${op}"/>`;
const GROW = ([a, b, s]) => `translate(${a},${b}) scale(${s})`;
// wipe: group B is revealed by a straight steel edge travelling left -> right (no full-frame crossfade, so no seam blotches)
function wipe(c, selB, t, d = 0.5) {
  const n = (c._wipe = (c._wipe || 0) + 1) - 1, id = c.id;
  c.svg = c.svg.replace(`id="${selB.slice(1)}"`, `id="${selB.slice(1)}" clip-path="url(#${id}-wpc${n})"`);
  c.defs = (c.defs || '') + `<clipPath id="${id}-wpc${n}"><rect id="${id}-wpr${n}" x="-340" y="-400" width="0" height="2800"/></clipPath>`;
  c.ov += `<g id="${id}-wpe${n}" opacity="0"><rect x="-11" y="-100" width="22" height="2200" fill="#c9ccd6" stroke="${OL}" stroke-width="4"/><rect x="-4" y="-100" width="6" height="2200" fill="#ffffff"/></g>`;
  c.j(`tl.set(${J(selB)},{opacity:1},${r2(t)});tl.fromTo("#${id}-wpr${n}",{attr:{width:0}},{attr:{width:1760},duration:${r2(d)},ease:"power2.inOut",immediateRender:false},${r2(t)});`);
  c.j(`tl.set("#${id}-wpe${n}",{opacity:1},${r2(t)});tl.fromTo("#${id}-wpe${n}",{x:-340},{x:1420,duration:${r2(d)},ease:"power2.inOut",immediateRender:false},${r2(t)});tl.set("#${id}-wpe${n}",{opacity:0},${r2(t + d + 0.02)});`);
  c.s('whoosh', t + d * 0.45, 0.22);
}
// v9: a natural run (v8's wide leg swing read as a scissor walk): legs +-13 deg, a small bob on every step, a slight forward lean of
// the upper body (local degrees; negate for a flipped figure running right) and the free arm swinging against the legs
function jog(c, sel, t, d, o = {}) {
  const per = o.per || 0.2, lean = o.lean ?? 7, arm = o.arm === undefined ? 'A' : o.arm, t0 = Math.max(0, t);
  c.run(sel, t0, d, per, o.a || 13);
  c.bob(sel, t0, d, o.bob || 7, per / 2);
  if (lean) c.j(`tl.set(${J(sel + ' .up')},{attr:{transform:"rotate(${lean})"}},${r2(t0)});`);
  if (arm && POSE[sel]) { const b = POSE[sel][arm][0]; c.j(`tl.fromTo(${J(sel + ' .a' + arm)},{attr:{transform:"rotate(${r1(b + 18)})"}},{attr:{transform:"rotate(${r1(b - 18)})"},duration:${per},ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(d / per))},immediateRender:false},${r2(t0)});`); }
}
// v9: riders at the hero's own depth, so his size reads against theirs. list = [[x, y, s], ...]; flankRun() makes them gallop
const flank = (id, list) => `<g id="${id}">${list.map(([x, y, s], i) => `<g id="${id}b${i}">${ART.mounted(`${id}r${i}`, x, y, s, { pal: 'nihang', pose: i % 2 ? 'reins' : 'swordUp', item: 'sword', coat: ['#6b4226', '#3a2a22', '#8a6a4a'][i % 3], coatD: ['#4a2c18', '#22160f', '#5e4630'][i % 3], p: i % 2 ? { turban: '#f0902a', turbanD: '#c86a10', farla: '#1d3a8f' } : undefined })}</g>`).join('')}</g>`;
const flankRun = (c, id, n, t, d) => { for (let i = 0; i < n; i++) { c.bob(`#${id}b${i}`, t + i * 0.07, d, 11 + (i % 2) * 4, 0.17 + (i % 3) * 0.01); c.gallop(`#${id}r${i}`, t + i * 0.05, d); } };
const drift = (c, sel, t, dx, dy, d, rep = 0, ease = 'sine.inOut') => c.j(`tl.fromTo(${J(sel)},{x:0,y:0},{x:${dx},y:${dy},duration:${r2(d)},ease:${J(ease)},yoyo:true,repeat:${rep},immediateRender:false},${r2(Math.max(0, t))});`);
const flap = (c, sel, t, d) => c.j(`tl.fromTo(${J(sel + ' .bw')},{attr:{transform:"scale(1,1)"}},{attr:{transform:"scale(1,-0.5)"},duration:0.13,ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(d / 0.13))},stagger:0.035,immediateRender:false},${r2(Math.max(0, t))});`);
// soft clouds / smoke banks in one group (drift it)
function clouds(id, n, y0, y1, op = 0.6, kind = 'smoke') {
  let g = '';
  for (let i = 0; i < n; i++) { const x = r1(rr(-200, 1280)), y = r1(rr(y0, y1)), k = rr(0.7, 1.3); g += `<ellipse cx="${x}" cy="${y}" rx="${r1(190 * k)}" ry="${r1(58 * k)}" fill="${u(kind)}" opacity="${op}"/><ellipse cx="${r1(x + 90 * k)}" cy="${r1(y - 26 * k)}" rx="${r1(110 * k)}" ry="${r1(44 * k)}" fill="${u(kind)}" opacity="${op}"/>`; }
  return `<g id="${id}">${g}</g>`;
}
const sparkle = (id, x, y, k = 1) => `<g transform="translate(${x},${y}) scale(${k})"><g id="${id}" transform="scale(0.2)" opacity="0"><path d="M0,-46 L9,-9 L46,0 L9,9 L0,46 L-9,9 L-46,0 L-9,-9Z" fill="#ffffff"/><circle r="16" fill="${u('glow')}"/></g></g>`;
// dust that keeps rising: puffM ids pfx0..n-1, one every `per` seconds between t0 and t1
function dustLoop(c, pfx, n, t0, t1, per = 0.3, k = 1.6, op = 0.8) { let i = 0; for (let t = t0; t < t1 - 0.2; t += per, i++) c.puff(`#${pfx}${i % n}`, t, Math.min(1.5, per * n * 0.92), k, op); }
const dusts = (pfx, pts, r = 120, kind = 'dust') => pts.map(([x, y], i) => puffM(pfx + i, x, y, r, kind)).join('');
// drifting motes with their own id (motes() allows one per scene)
const dots = (id, n, col) => `<g id="${id}">${[...Array(n)].map(() => `<circle cx="${r1(rr(0, 1080))}" cy="${r1(rr(300, 1700))}" r="${r1(rr(2, 5))}" fill="${col}" opacity="${r2(rr(0.25, 0.7))}"/>`).join('')}</g>`;
// a marble plaza from the horizon line y: joints converging on the horizon, courses widening toward the camera
function plaza(y, base = '#ece6dc', joint = '#d2c9b8') {
  let g = `<rect x="-400" y="${y}" width="1880" height="${2300 - y}" fill="${base}"/>`;
  for (let i = -9; i <= 9; i++) g += `<path d="M${540 + i * 70},${y} L${540 + i * 300},2300" stroke="${joint}" stroke-width="4"/>`;
  for (let k = 0, yy = y + 18; yy < 2300; k++, yy += 24 + k * 19) g += `<path d="M-400,${r1(yy)} L1480,${r1(yy)}" stroke="${joint}" stroke-width="${r1(2.5 + k * 0.5)}"/>`;
  return g + `<rect x="-400" y="${y - 5}" width="1880" height="10" fill="${joint}"/>`;
}
// marigold petals scattered on the ground / falling
const petals = (id, n, x0, x1, y0, y1) => `<g id="${id}">${[...Array(n)].map((_, i) => `<ellipse cx="${r1(rr(x0, x1))}" cy="${r1(rr(y0, y1))}" rx="${r1(rr(8, 15))}" ry="${r1(rr(4, 7))}" fill="${['#f0902a', '#f6c040', '#e0701a'][i % 3]}" transform="rotate(0)"/>`).join('')}</g>`;
// a fallen horse / camel under the haze, as a quiet silhouette (no wounds, no gore)
const lyingHorse = (x, y, s, col = '#3a2a22', flip) => `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})"><ellipse cy="6" rx="210" ry="18" fill="#1a0f06" opacity="0.25"/><path d="M-150,0 C-170,-66 -92,-98 -20,-90 C44,-96 96,-74 118,-44 C150,-52 190,-34 224,-22 Q240,-4 218,2 C188,0 156,-6 128,6 L70,8 C40,2 -60,10 -150,0Z" fill="${col}"/><path d="M40,-6 L108,10 L168,14 M-60,-4 L-4,16 L62,22 M-150,-14 Q-206,-20 -226,4" stroke="${col}" stroke-width="17" fill="none" stroke-linecap="round"/></g>`;
const lyingCamel = (x, y, s, col = '#6a5236') => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cy="6" rx="230" ry="20" fill="#1a0f06" opacity="0.25"/><path d="M-170,0 C-180,-50 -130,-78 -90,-76 C-70,-146 30,-150 52,-82 C96,-76 120,-60 136,-44 C164,-96 188,-104 214,-96 Q250,-90 246,-74 Q220,-62 200,-70 C186,-44 176,-8 140,2Z" fill="${col}"/><path d="M-120,-4 L-60,18 L10,16 M80,-2 L130,18" stroke="${col}" stroke-width="18" fill="none" stroke-linecap="round"/></g>`;
// a bullet / light streak from (x1,y1) to (x2,y2): draw it with streak(c, id, t)
const tracer = (id, x1, y1, x2, y2, col = '#fff2b0', w = 7) => { const L = r1(Math.hypot(x2 - x1, y2 - y1)); return `<path id="${id}" d="M${x1},${y1} L${x2},${y2}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${r1(L * 0.4)} ${r1(L * 2)}" stroke-dashoffset="${r1(L * 0.4)}" data-l="${L}" opacity="0"/>`; };
const streak = (c, id, L, t, d = 0.18) => c.j(`tl.set("#${id}",{opacity:1},${r2(t)});tl.fromTo("#${id}",{attr:{"stroke-dashoffset":${r1(L * 0.4)}}},{attr:{"stroke-dashoffset":${r1(-L)}},duration:${r2(d)},ease:"none",immediateRender:false},${r2(t)});tl.set("#${id}",{opacity:0},${r2(t + d + 0.01)});`);
// a runner who travels from [x,y,s] to [x,y,s] (perspective move): wrapper <g id> with the figure drawn at the origin
const mover = (id, from, inner) => `<g id="${id}" transform="${GROW(from)}">${inner}</g>`;
const travel = (c, sel, t, d, from, to, ease = 'none') => c.at(sel, t, d, GROW(from), GROW(to), ease);
// ---------------- end v8 scene helpers ----------------

SC.hook = (c) => {
  // v8 opening: A) frame 0 = the thumbnail. Akali Phula Singh and Maharaja Ranjit Singh face to face on ONE ground plane before the
  // Akal Takht, at the true height table; the Maharaja bows with folded hands, eyes closed; "सज़ा" lands on the nagara as Akali ji
  // raises an open hand. B) "आख़िर ये कौन हैं?" over Akali ji charging on horseback with riders behind (no elephant).
  // C) chakkar iris onto the medallion on "ये हैं"; the name strip on "अकाली".
  const W = c.W, G = 1520, H = 1.2, AX = 785, RX = 300, RS = FIG('ranjit', H), headY = r1(G - 482 * H);
  const sg = (id, x0, n) => row(id, n, x0, 74, 1262, FIG('sangat', 0.5), 'sangat', { pose: 'namaste', item: 'none' });
  const M = medal('hook', 540, 820, 300, `${takht(540, 1210, 0.62)}${person('hook-pc', { x: 540, y: 1454, s: 1.15, pal: 'phula', item: 'sword' })}`, [[0, '#ffeec8'], [0.55, '#f6b25a'], [1, '#d8742a']]);
  c.defs = (c.defs || '') + M.defs;
  const rays = [[-40, 300], [90, 640], [220, 900]].map(([a, b], i) => `<path d="M20,120 L${430 + a},${1900 + b * 0.1} L${640 + a + b * 0.25},1900Z" fill="#fff4d2" opacity="${[0.15, 0.11, 0.09][i]}"/>`).join('');
  c.svg += `<g id="hook-a"><g id="hook-cam" transform="${camT(1, 540, 960)}">
      ${sky('sky', [[0, '#6ea4d6'], [0.32, '#b9d6ec'], [0.52, '#f6e6c2'], [1, '#f2deb4']])}<circle cx="30" cy="150" r="420" fill="${u('sun')}" opacity="0.8"/>
      ${clouds('hook-cl', 4, 380, 700, 0.55)}${ART.bungas(1196, { k: 1.5 })}${takht(540, 1200, 1.16)}
      ${plaza(1200)}${nishan(62, 1318, 0.92, 'hook-n1')}${nishan(1018, 1318, 0.92, 'hook-n2')}
      ${sg('hook-sgl', 66, 4)}${sg('hook-sgr', 792, 4)}
      ${petals('hook-pt', 46, -40, 1120, 1560, 1900)}
      <ellipse cx="${RX + 40}" cy="${G + 6}" rx="330" ry="62" fill="${u('lamp')}" opacity="0.5"/>${shadow(RX, G + 8, 170)}${shadow(AX, G + 8, 160)}
      ${person('hook-ph', { x: AX, y: G, s: H, pal: 'phula', itemA: 'sword', flip: true, look: [3, 2] })}
      ${rjToon('hook-rj', { x: RX, y: G, s: RS, pose: 'namaste', eyes: 'C', up: 'rotate(13)', hdr: 'translate(0,14) rotate(8)' })}
      ${sparkle('hook-sp0', r1(AX - 50 * H), r1(headY - 70 * H))}${sparkle('hook-sp1', r1(AX + 46 * H), r1(headY - 150 * H), 0.8)}
      ${diya(70, 1760, 1.5)}${diya(1012, 1760, 1.5)}${rays}${birds('hook-bd', 8, 200, 330, 0.8)}</g></g>
    <g id="hook-b" opacity="0"><g id="hook-camB" transform="${camT(1.14, 540, 1180)}">
      ${sky('skyb', [[0, '#5a3a4a'], [0.45, '#d0784a'], [1, '#f2c486']])}<circle cx="820" cy="900" r="260" fill="${u('sun')}" opacity="0.7"/>
      ${clouds('hook-cl2', 4, 520, 760, 0.45, 'dust')}${ART.mountains(1190, 240, '#8a5a52')}${ART.field(1180, '#b08a52', '#8a6638')}
      <g id="hook-r0">${ART.army('hook-ar0', [[1285, 0.3, 7, -330, 205]], { mounted: true, pal: 'nihang' })}${nishan(250, 1285, 0.34, 'hook-nb0')}${nishan(830, 1285, 0.34, 'hook-nb1')}</g>
      <g id="hook-r1">${ART.army('hook-ar1', [[1400, 0.46, 5, -420, 330]], { mounted: true, pal: 'nihang' })}</g>
      ${dusts('hook-dm', [[120, 1400], [520, 1420], [940, 1400]], 120)}
      ${flank('hook-fk', [[10, 1590, 0.86], [1075, 1565, 0.82], [250, 1500, 0.66], [840, 1490, 0.66]])}
      <g id="hook-chg"><g id="hook-chb">${shadow(500, 1660, 280)}${ART.mounted('hook-akh', 500, 1652, 1.04, { pal: 'phula', pose: 'swordUp', coat: '#e2dacb', coatD: '#b2a696', mane: '#5a5048', kind: 'akali', cloth: '#1f3f9a' })}</g></g>
      ${dusts('hook-d', [[140, 1650], [330, 1680], [660, 1680], [860, 1650]], 150)}
      ${petals('hook-pb', 0, 0, 1, 0, 1)}</g></g>
    <g id="hook-c" opacity="0"><rect width="1080" height="1920" fill="#0d1a48"/><circle cx="540" cy="820" r="620" fill="${u('lamp')}" opacity="0.45"/>${M.svg}${motes(26, '#ffd9a0')}</g>`;
  const sz = W('सज़ा'), sn = W('सुना'), ya = W('ये हैं');
  const ti = r2(ya - 0.06);
  const kis = W('किसने'), cutT = r2(Math.max(W('सुनाई') + 0.4, W('आख़िर') - 0.3));
  const tilt0 = Math.max(0.45, W('रणजीत') - 0.45);
  // A
  c.pop('#hook-sp0', 0.25, 1.3); c.s('shing', 0.25, 0.26); c.pop('#hook-sp1', 0.5, 1.0);
  c.s('wind', 0, 0.12, { bed: 1, dur: cutT + 0.2, fo: 0.4 });
  c.mv('#hook-bd', 0, cutT, [0, 0], [r1(cutT * 220), -70], 'none'); flap(c, '#hook-bd', 0, cutT);
  drift(c, '#hook-cl', 0, 60, 0, cutT);
  c.wave('#hook-n1', 0, cutT); c.wave('#hook-n2', 0.2, cutT - 0.2);
  c.k('महाराजा रणजीत सिंह को|21 कोड़ों की सज़ा', tilt0, kis - 0.1, { size: 66, size2: 74 });
  c.k('किसने सुनाई?', kis, cutT, { gold: 1, size: 92 });
  c.cam(0, cutT, [1, 540, 960], [1.07, 530, 1010], 'sine.inOut');
  c.pose('#hook-ph', sz - 0.3, 0.3, 'decree');
  c.ring(sz, 640, 1080, 900, '#dfe8ff', 34, 0.6); c.tint(sz, '#8fa8ff', 0.2, 0.3); c.kick(sz, 6); c.s('nagara', sz + 0.02, 0.5);
  c.at('#hook-rj .up', sn - 0.1, 0.65, 'rotate(13)', 'rotate(16)', 'power2.inOut'); c.at('#hook-rj .hdr', sn - 0.1, 0.65, 'translate(0,14) rotate(8)', 'translate(0,26) rotate(10)', 'power2.inOut');
  c.s('swell', sn, 0.2);
  // B: the charge
  const bd = r2(ti - cutT + 0.7);
  c.cut('#hook-a', '#hook-b', cutT, { quiet: 1, k: 10 });
  c.mv('#hook-chg', cutT, 0.55, [-640, 0], [0, 0], 'power3.out'); c.mv('#hook-chg', cutT + 0.56, Math.max(0.4, bd - 0.56), [0, 0], [110, 0], 'none');
  c.bob('#hook-chb', cutT, bd, 22, 0.16); c.gallop('#hook-akh', cutT, bd);
  c.mv('#hook-fk', cutT, bd, [-260, 0], [110, 0], 'none'); flankRun(c, 'hook-fk', 4, cutT, bd);
  c.mv('#hook-r0', cutT, bd, [-70, 0], [150, 0], 'none'); c.mv('#hook-r1', cutT, bd, [-150, 0], [190, 0], 'none');
  c.bob('#hook-ar0-b0', cutT, bd, 10, 0.17); c.bob('#hook-ar1-b0', cutT + 0.07, bd, 16, 0.17); c.gallop('#hook-ar0-r0', cutT, bd); c.gallop('#hook-ar1-r0', cutT + 0.05, bd);
  c.wave('#hook-nb0', cutT, bd); c.wave('#hook-nb1', cutT + 0.1, bd);
  dustLoop(c, 'hook-d', 4, cutT, ti + 0.4, 0.2, 1.7, 0.85); dustLoop(c, 'hook-dm', 3, cutT + 0.1, ti + 0.4, 0.3, 1.4, 0.6);
  c.cam(cutT, bd, [1.14, 540, 1180], [1.24, 560, 1150], 'sine.inOut', '#hook-camB'); c.hold(cutT, ti + 0.2, 6);
  c.s('gallop', cutT, 0.42, { dur: bd, fo: 0.3 }); c.s('neigh', cutT + 0.12, 0.22); c.s('yell', cutT + 0.2, 0.12, { dur: bd - 0.2, fo: 0.4 });
  c.k('आख़िर ये कौन हैं?', W('आख़िर'), ti - 0.05, { size: 74 });
  // C: chakkar iris onto the medallion; the name lands on the drum
  c.iris('#hook-c', ti, 540, 900, 0.6);
  c.j(`tl.fromTo("#hook-mring",{attr:{transform:"rotate(0,540,820)"}},{attr:{transform:"rotate(150,540,820)"},duration:${r2(c.D - ti)},ease:"none",immediateRender:false},${r2(ti)});`);
  const tn = r2(Math.max(ti + 0.62, W('अकाली') - 0.04));
  drift(c, '#hook-motes', ti, 0, -90, Math.max(1, c.D - ti), 0, 'none');
  c.ring(tn, 540, 820, 980, '#ffd9a0', 30, 0.75); c.s('nagara', tn + 0.02, 0.55); c.s('deep', tn, 0.25); c.kick(tn, 8);
  c.at('#hook-med', tn, 0.45, 'translate(540,820) scale(1.07) translate(-540,-820)', 'translate(540,820) scale(1) translate(-540,-820)', 'expo.out');
  c.k('अकाली फूला सिंह', tn, c.D, { name: 1, size: 104, top: 1168, hold: 1 });
};

SC.birth = (c) => {
  const W = c.W, ny = W('अगले ही साल'), f = W('उनके पिता'), t = W('तब वो');
  c.svg += `<g id="birth-shk"><g id="birth-cam" transform="${camT(1.15, 430, 1300)}">${sky('sky', [[0, '#f2b47a'], [0.5, '#fbe0ae'], [1, '#f3d7a2']])}<circle cx="780" cy="980" r="170" fill="${u('sun')}"/>
    ${clouds('birth-cl', 4, 520, 820, 0.5)}${ART.mountains(1190, 170, '#c8a884')}${ridge(1200, 50, '#c8b070')}
    <g id="birth-war" opacity="0"><g id="birth-w1">${ART.throng(-120, 640, 1128, 3, 34, '#3a2418')}${nishan(150, 1200, 0.3, 'birth-wn1')}</g><g id="birth-w2">${ART.throng(520, 1240, 1142, 3, 34, '#4a2a20')}${nishan(900, 1214, 0.3, 'birth-wn2')}</g>
      ${dusts('birth-wp', [[200, 1190], [520, 1200], [860, 1195]], 110)}</g>
    ${ridge(1290, 30, '#a88a4a')}<rect x="-300" y="1300" width="1700" height="800" fill="#8a6a3a"/>${ART.field(1330, '#94743e', '#6a5028', { n: 34 })}
    ${hut(330, 1250, 0.6)}${tree(820, 1300, 1.0)}${hut(160, 1360, 1.0)}${hut(940, 1360, 0.9)}${baby(540, 1560, 1.15)}<g id="birth-dy" opacity="0">${diya(700, 1580, 1.3)}</g>
    <g id="birth-smk" opacity="0">${clouds('birth-smc', 6, 1010, 1170, 0.9)}</g>${birds('birth-bd', 6, 240, 640, 0.65)}</g></g>
    <rect id="birth-dusk" width="1080" height="1920" fill="#3a0a14" opacity="0"/>
    <g id="birth-m" opacity="0"><rect width="1080" height="1920" fill="#120a0c"/><circle cx="540" cy="1050" r="560" fill="${u('lamp')}" opacity="0.6"/>
      <g id="birth-mc" transform="${camT(1, 540, 1100)}">
      <path d="M200,1260 L880,1260 L940,1380 L140,1380Z" fill="#f4ece0" class="ol"/><path d="M150,1360 L930,1360" stroke="#f0902a" stroke-width="14"/>
      <g transform="translate(470,1220)"><ellipse rx="150" ry="58" fill="#1d3a8f" class="ol"/><path d="M-130,-12 Q0,-58 130,-12 M-140,14 Q0,-30 140,14" stroke="#12286a" stroke-width="6" fill="none"/></g>
      <g transform="translate(560,1300) rotate(-12)"><path d="M-260,-10 Q0,-40 230,-8 L236,8 Q0,-20 -260,10Z" fill="#1a1210" class="ol" style="stroke-width:4"/><rect x="-310" y="-14" width="56" height="28" rx="8" fill="#d9b04a" class="ol" style="stroke-width:3"/></g>
      ${diya(830, 1250, 1.6)}${diya(250, 1262, 1.2)}${petals('birth-pt', 26, 170, 910, 1372, 1420)}</g>${motes(20, '#ffc070')}</g>`;
  // 1 the village at sunrise, the cradle
  c.cam(0, ny, [1.15, 430, 1300], [1.15, 650, 1300], 'sine.inOut');
  drift(c, '#birth-cl', 0, 70, 0, c.D); c.mv('#birth-bd', 0, ny, [0, 0], [420, -90], 'none'); flap(c, '#birth-bd', 0, ny);
  c.s('wind', 0, 0.12, { bed: 1, dur: ny, fo: 1 });
  c.k('14 जनवरी 1761', 0.5, W('संगरूर') - 0.1, { dark: 1 });
  c.k('संगरूर', W('संगरूर'), ny - 0.1, { dark: 1, size: 84 });
  c.face('#birth-cam', W('जन्म'), 'O'); c.s('baby', W('जन्म'), 0.16, { bed: 1, ms: 6.2, dur: 2.4, fo: 0.8 });
  // 2 the next year: dusk falls, far battle lines in the smoke
  c.j(`tl.to("#birth-dusk",{opacity:0.55,duration:1.2,ease:"power1.inOut"},${r2(ny - 0.3)});`); c.fi('#birth-war', ny - 0.2, 0.7); c.fi('#birth-smk', ny - 0.1, 1.2);
  c.mv('#birth-w1', ny - 0.2, Math.max(2, f - ny + 0.4), [-60, 0], [90, 0], 'none'); c.mv('#birth-w2', ny - 0.2, Math.max(2, f - ny + 0.4), [60, 0], [-80, 0], 'none');
  c.wave('#birth-wn1', ny, f - ny + 0.4); c.wave('#birth-wn2', ny + 0.2, f - ny + 0.2);
  dustLoop(c, 'birth-wp', 3, ny, f, 0.4, 1.5, 0.6);
  c.cam(ny, Math.max(1.0, Math.min(f - ny, t - 0.25 - ny)), [1.15, 650, 1300], [1.28, 540, 1180], 'sine.inOut');
  c.s('deep', ny, 0.4); c.s('quake', ny + 0.3, 0.18, { dur: 3, fo: 1 }); c.shake(ny, 10); c.s('clash', ny + 0.55, 0.14); c.s('clash', ny + 1.15, 0.1);
  c.k('अगले ही साल|1762', ny, f - 0.1);
  // 3 the memorial: father Ishar Singh shaheed
  c.fi('#birth-m', f - 0.2, 0.6); c.flick('#birth-m .flm', f, 4.5); c.s('heart', W('शहीद'), 0.4);
  c.cam(f - 0.2, Math.max(2, t - f + 0.3), [1, 540, 1100], [1.12, 540, 1150], 'sine.inOut', '#birth-mc');
  drift(c, '#birth-motes', f, 0, -70, Math.max(2, t - f + 0.3), 0, 'none');
  c.k('पिता ईशर सिंह|शहीद', W('ईशर') - 0.1, t - 0.1);
  // 4 back to the cradle: only a year old
  c.fo('#birth-m', t - 0.2, 0.55); c.fo('#birth-war', t - 0.3, 0.2); c.fi('#birth-dy', t - 0.2, 0.5); c.flick('#birth-dy .flm', t, c.D - t);
  c.cam(t - 0.2, c.D - t + 0.2, [1.15, 650, 1300], [1.5, 560, 1420], 'sine.inOut');
  c.face('#birth-cam', t, 'C'); c.k('सिर्फ़ एक साल के', t, c.D);
};

SC.dal = (c) => {
  const W = c.W;
  c.svg += `<g id="dal-a">${sky('sky', [[0, '#8ec2e6'], [0.65, '#dfe8e0'], [1, '#e8d8a8']])}${ridge(1180, 70, '#9aa88a')}<rect x="-300" y="1260" width="1700" height="800" fill="#b89a5a"/>
    ${tent(220, 1290, 0.9)}${tent(880, 1270, 0.8, '#e8f0f8')}${tent(560, 1230, 0.55)}${nishan(70, 1420, 0.95, 'dal-ns')}
    <circle id="dal-gl" cx="540" cy="1260" r="520" fill="${u('glow')}" opacity="0"/>
    ${person('dal-nn', { x: 330, y: 1620, s: 1.0, pal: 'naina', item: 'sword' })}${person('dal-yp', { x: 760, y: 1620, s: 0.78, pal: 'young', item: 'sword' })}
    <g id="dal-hr" transform="translate(0,0)">${horseRider('dal-hrr', -300, 1700, 0.95, 0.62, 'young', 'reins')}</g></g>
    <g id="dal-b" opacity="0">${sky('sky2', [[0, '#0f1a48'], [0.6, '#2a3f8a'], [1, '#e8a050']])}<circle cx="540" cy="1250" r="700" fill="${u('glow')}" opacity="0.55"/>
      <g id="dal-bcam" transform="${camT(1, 540, 1400)}">${person('dal-ph', { x: 540, y: 2553, s: 2.3, pal: 'phula', item: 'sword' })}
      ${[[-150, -128], [150, -128], [0, -175]].map(([dx, dy], i) => `<g transform="translate(${540 + dx},${r1(2553 - 482 * 2.3 + dy * 2.3)})"><g id="dal-sp${i}" transform="scale(0.2)" opacity="0"><path d="M0,-60 L12,-12 L60,0 L12,12 L0,60 L-12,12 L-60,0 L-12,-12Z" fill="#ffffff"/><circle r="22" fill="${u('glow')}"/></g></g>`).join('')}</g></g>`;
  c.wave('#dal-ns', 0, c.D);
  c.k('बुड्ढा दल|अकाली नैणा सिंह', 0.4, W('घुड़सवारी') - 0.1);
  c.pose('#dal-nn', 0.9, 0.6, 'point'); c.mouth('#dal-nn', 1.0, 'O'); c.mouth('#dal-nn', 1.6, 'N'); c.s('drums', 0, 0.12, { bed: 1, dur: W('गुरबाणी'), fo: 1 });
  const h = W('घुड़सवारी');
  c.pose('#dal-nn', h - 0.3, 0.4, 'rest');
  c.mv('#dal-hr', h - 0.4, 2.4, [0, 0], [1750, 0]); c.gallop('#dal-hr', h - 0.4, 2.4); c.bob('#dal-hrr-p', h - 0.4, 2.4, 8, 0.16);
  c.s('gallop', h, 0.3, { dur: 2.6, fo: 0.8 }); c.s('neigh', h + 0.8, 0.12);
  c.k('घुड़सवारी', h, W('तलवार') - 0.1);
  const sw = W('तलवार');
  c.pose('#dal-nn', sw - 0.2, 0.3, 'guard');
  const gb = Math.max(W('गुरबाणी'), sw + 1.2);
  [0, 0.5].forEach((d, i) => {
    c.pose('#dal-yp', sw + d, 0.25, 'swordUp'); c.pose('#dal-yp', sw + d + 0.28, 0.14, 'swingDown', 'power3.in');
    c.s(i ? 'clang' : 'slash', sw + d + 0.4, 0.35); c.ring(sw + d + 0.42, 640, 1440, 240, '#ffffff', 10, 0.3);
  });
  c.k('तलवार', sw, W('गुरबाणी') - 0.1);
  c.pose('#dal-yp', gb - 0.2, 0.5, 'namaste'); c.pose('#dal-nn', gb - 0.2, 0.5, 'namaste'); c.face('#dal-yp', gb, 'C'); c.face('#dal-nn', gb, 'C');
  c.fi('#dal-gl', gb - 0.2, 0.8, 0.8); c.s('swell', gb + 0.3, 0.22);
  c.k('गुरबाणी', gb, W('यही उनकी') - 0.1, { dark: 1 });
  c.k('यही उनकी पाठशाला', W('यही उनकी'), W('नीला') - 0.1, { dark: 1 });
  const nb = W('नीला');
  c.iris('#dal-b', nb - 0.5, 540, 1150); c.hide('#dal-a', nb + 0.25);
  c.cam(nb - 0.1, c.D - nb, [1, 540, 1500], [1.12, 540, 1330], 'sine.inOut', '#dal-bcam');
  c.k('नीला बाणा', nb, W('ऊँचा') - 0.1);
  c.k('ऊँचा दुमाला', W('ऊँचा'), W('और उस पर') - 0.1);
  const ch = W('चमकते');
  [0, 0.25, 0.5].forEach((d, i) => c.pop(`#dal-sp${i}`, ch + d, 1.4)); c.s('shing', ch, 0.3);
  c.k('चमकते चक्र', ch, W('यही बनी') - 0.1);
  c.ring(W('यही बनी'), 540, 700, 700, '#dfe8ff', 26, 0.7); c.s('nagara', W('यही बनी'), 0.3);
  c.k('यही बनी पहचान', W('यही बनी'), c.D);
};

SC.takht = (c) => {
  // v8: one shot per sentence: निडर (at the Takht) -> gurbani -> shastar vidya -> Amritsar seva -> sangat's trust / jathedar ->
  // paak jubaan (the world turns, he does not; everything stands on ground, nothing floats) -> the Nihangs join the Maharaja's army.
  const W = c.W;
  const nd = W('निडर'), gb = W('गुरबाणी'), sh = W('शस्त्र'), am = W('अमृतसर'), sd = W('सुधारी'), un = W('उनका ऊँचा'), bh = W('भरोसा'), bn = W('और वो बने'), jt = W('जत्थेदार'),
    kh = W('कहते हैं'), zb = W('ज़ुबान'), ch = W('चाहे'), pl = W('पलट जाए'), ir = W('इरादा'), ph = W('फिर'), hz = W('हज़ारों'), mr = W('महाराजा');
  // ---- a: at the Akal Takht
  c.svg += `<g id="takht-a"><g id="takht-cam" transform="${camT(1.45, 540, 900)}">${sky('sky', [[0, '#6ea8dc'], [0.55, '#cfe4f2'], [1, '#f6e8c8']])}<circle cx="880" cy="420" r="300" fill="${u('sun')}" opacity="0.7"/>
    ${clouds('takht-cl', 4, 360, 700, 0.55)}${ART.bungas(1190, { k: 1.4 })}${takht(540, 1195, 1.1)}${plaza(1195)}
    ${row('takht-r1', 4, 50, 88, 1290, FIG('sikh', 0.55), 'nihang', { item: 'spear' })}${row('takht-r2', 4, 766, 88, 1290, FIG('sikh', 0.55), 'nihang', { item: 'spear' })}
    ${nishan(110, 1420, 1.0, 'takht-n1')}${nishan(972, 1420, 1.0, 'takht-n2')}${shadow(540, 1568, 170)}
    ${person('takht-ph', { x: 540, y: 1560, s: 1.22, pal: 'phula', item: 'sword' })}${sparkle('takht-gl', 540, 640)}${birds('takht-bd', 6, 120, 520, 0.7)}</g></g>`;
  // ---- g: gurbani by heart (lamp light, a pothi on its stand under a canopy)
  const arch = (x) => `<path d="M${x - 150},1500 L${x - 150},880 Q${x - 150},720 ${x},660 Q${x + 150},720 ${x + 150},880 L${x + 150},1500Z" fill="#22284e" class="ol"/><path d="M${x - 118},1500 L${x - 118},892 Q${x - 118},752 ${x},700 Q${x + 118},752 ${x + 118},892 L${x + 118},1500Z" fill="#3a3a68"/>`;
  const pothi = `<g transform="translate(300,1600)">${shadow(0, 6, 170)}<path d="M-130,0 L-120,-130 L120,-130 L130,0 L100,0 L92,-92 L-92,-92 L-100,0Z" fill="#8a5a2a" class="ol"/>
    <path d="M-142,-130 L142,-130 L150,-176 L-150,-176Z" fill="#c8283a" class="ol"/><path d="M-146,-140 q18,26 36,0 q18,26 36,0 q18,26 36,0 q18,26 36,0 q18,26 36,0 q18,26 36,0 q18,26 36,0 q18,26 36,0" fill="#e8b84a" stroke="${OL}" stroke-width="3"/>
    <path d="M-104,-184 Q-52,-212 0,-190 Q52,-212 104,-184 L96,-240 Q48,-268 0,-244 Q-48,-268 -96,-240Z" fill="#fdf6e0" class="ol"/><path d="M0,-190 L0,-244 M-80,-230 Q-46,-246 -16,-230 M-82,-212 Q-46,-228 -16,-212 M16,-230 Q46,-246 80,-230 M16,-212 Q46,-228 82,-212" stroke="#5a3a1a" stroke-width="4" fill="none"/></g>`;
  c.svg += `<g id="takht-g" opacity="0"><g id="takht-gcam" transform="${camT(1, 540, 1100)}">${sky('gsky', [[0, '#0c1030'], [0.6, '#1e2458'], [1, '#2a2448']])}
    ${arch(210)}${arch(540)}${arch(870)}<circle cx="470" cy="1130" r="560" fill="${u('lamp')}" opacity="0.7"/>${plaza(1500, '#c8bca4', '#a89c84')}
    <path d="M90,700 Q300,610 520,700 L520,744 Q490,722 460,744 Q430,722 400,744 Q370,722 340,744 Q310,722 280,744 Q250,722 220,744 Q190,722 160,744 Q130,722 90,744Z" fill="#f0902a" class="ol"/><path d="M110,722 L110,1470 M500,722 L500,1470" stroke="#e8b84a" stroke-width="14"/>
    ${pothi}${shadow(750, 1626, 170)}${person('takht-gp', { x: 750, y: 1618, s: 1.2, pal: 'phula', pose: 'namaste', eyes: 'C' })}
    ${diya(96, 1650, 1.5)}${diya(520, 1690, 1.3)}${diya(990, 1660, 1.5)}${motes(30, '#ffd070')}</g></g>`;
  // ---- s: master of the shastar (training ground, a sparring partner, the dal watching)
  c.svg += `<g id="takht-s" opacity="0"><g id="takht-scam" transform="${camT(1.12, 540, 1180)}">${sky('ssky', [[0, '#7ab0dc'], [0.55, '#f2dcae'], [1, '#e8c890']])}<circle cx="150" cy="800" r="240" fill="${u('sun')}" opacity="0.75"/>
    ${ART.mountains(1180, 210, '#a89a8a', '#e8e4de')}${ART.field(1175, '#b89658', '#8a6c38')}${tent(120, 1262, 0.55)}${tent(960, 1256, 0.6, '#e8f0f8')}
    ${row('takht-sw', 8, 150, 112, 1305, FIG('sikh', 0.46), 'nihang', { item: 'spear' })}${nishan(60, 1380, 0.75, 'takht-sn')}
    ${shadow(380, 1568, 165)}${shadow(800, 1568, 150)}
    ${person('takht-sa', { x: 380, y: 1560, s: 1.15, pal: 'phula', item: 'sword', pose: 'guard' })}
    ${person('takht-sb', { x: 810, y: 1560, s: FIG('sikh', 1.15), pal: 'nihang', item: 'sword', pose: 'guard', flip: true })}
    ${dusts('takht-tdu', [[300, 1570], [600, 1590], [860, 1570]], 90)}${petals('takht-spt', 0, 0, 1, 0, 1)}</g></g>`;
  // ---- sv: Amritsar, restoring the seva of the gurdwaras
  const lamps = [110, 250, 395, 690, 835, 975].map((x, i) => `<g id="takht-dl${i}" opacity="0">${diya(x, 1392, 1.0)}</g>`).join('');
  c.svg += `<g id="takht-sv" opacity="0"><g id="takht-svcam" transform="${camT(1, 540, 1050)}">${sky('vsky', [[0, '#86bce8'], [0.55, '#dcecf4'], [1, '#f6e8c4']])}<circle cx="900" cy="430" r="250" fill="${u('sun')}" opacity="0.7"/>
    ${clouds('takht-vcl', 3, 380, 640, 0.55)}${ART.bungas(1170, { k: 1.1 })}<rect x="-400" y="1170" width="1880" height="180" fill="#5f93b4"/>
    ${[...Array(10)].map((_, i) => `<path d="M${i * 130 - 80},${1200 + (i % 3) * 38} q20,-9 40,0 q20,9 40,0" fill="none" stroke="#e8f4f8" stroke-width="4" opacity="0.7"/>`).join('')}
    ${harmandir('takht-hm', 668, 1306, 0.68)}${plaza(1346, '#e8e0d0', '#cdc2ac')}${lamps}
    ${shadow(78, 1520, 80)}${shadow(262, 1690, 150)}${shadow(968, 1662, 110)}
    ${person('takht-sd1', { x: 78, y: 1512, s: FIG('sangat', 0.7), pal: 'sangat', item: 'stick' })}
    ${person('takht-vp', { x: 262, y: 1682, s: 1.04, pal: 'phula', itemA: 'sword', pose: 'point' })}
    ${person('takht-sd2', { x: 968, y: 1655, s: FIG('sikh', 0.94), pal: 'nihang', item: 'stick', flip: true })}
    ${brass(760, 1710, 'deg', 0.9, 1)}${brass(860, 1740, 'lota', 0.9, 1)}${brass(960, 1712, 'thaal', 0.9, 1)}
    <rect id="takht-vdim" x="-400" y="-300" width="1880" height="2600" fill="#4a3620" opacity="0.46"/>
    ${sparkle('takht-vs0', 668, 800, 1.2)}${sparkle('takht-vs1', 520, 1320, 0.7)}${sparkle('takht-vs2', 850, 1320, 0.7)}</g></g>`;
  // ---- j: the sangat's trust; jathedar of Akal Takht Sahib
  c.svg += `<g id="takht-j" opacity="0"><g id="takht-jcam" transform="${camT(1, 540, 1050)}">${sky('jsky', [[0, '#3a5a9a'], [0.5, '#f0c890'], [1, '#f8e4bc']])}<circle cx="540" cy="760" r="620" fill="${u('glow')}" opacity="0.6"/>
    ${takht(540, 1200, 1.2)}${plaza(1200)}${nishan(96, 1330, 0.95, 'takht-j1')}${nishan(986, 1330, 0.95, 'takht-j2')}
    <g id="takht-jsg">${row('takht-ja', 4, 40, 84, 1296, FIG('sangat', 0.56), 'sangat', { pose: 'namaste', item: 'none' })}${row('takht-jb', 4, 788, 84, 1296, FIG('sangat', 0.56), 'sangat', { pose: 'namaste', item: 'none' })}
    ${row('takht-jc', 3, 44, 104, 1392, FIG('sangat', 0.68), 'sangat', { pose: 'namaste', item: 'none' })}${row('takht-jd', 3, 830, 104, 1392, FIG('sangat', 0.68), 'sangat', { pose: 'namaste', item: 'none' })}</g>
    <path d="M300,1448 L780,1448 L812,1512 L268,1512Z" fill="#f8f4ea" class="ol"/><rect x="268" y="1512" width="544" height="56" fill="#e2d8c4" class="ol"/><path d="M268,1540 L812,1540" stroke="#f0902a" stroke-width="12"/>
    ${shadow(540, 1462, 160)}${person('takht-jp', { x: 540, y: 1456, s: 1.16, pal: 'phula', item: 'sword' })}${sparkle('takht-js', 540, 580, 1.2)}
    ${petals('takht-jf', 40, 40, 1040, -320, 240)}${[[96, 1712, 1.5], [214, 1792, 1.8], [866, 1792, 1.8], [984, 1712, 1.5]].map(([x, y, k], i) => `<g id="takht-jdy${i}">${diya(x, y, k)}</g>`).join('')}</g></g>`;
  // ---- w: paak jubaan. A fixed rock in the foreground; behind it the whole world: days and nights, armies, seasons, and a tilt.
  const world = `<g id="takht-world" transform="rotate(0,540,1300)">${sky('wsky', [[0, '#86bce8'], [0.5, '#dcecf4'], [0.62, '#f2e6c8'], [1, '#c8a868']])}
    <g id="takht-wdusk" opacity="0">${sky('wdu', [[0, '#3a2a5a'], [0.5, '#c0603a'], [0.62, '#f0a050'], [1, '#7a4a2a']])}</g>
    <g id="takht-wnight" opacity="0">${sky('wni', [[0, '#080a1e'], [0.6, '#232a56'], [1, '#14182e']])}${stars(60, 1000)}</g>
    <g id="takht-wdawn" opacity="0">${sky('wda', [[0, '#33468a'], [0.45, '#e0884a'], [0.62, '#f6d890'], [1, '#a88450']])}</g>
    <g id="takht-wheel" transform="rotate(-34,540,1500)"><circle cx="540" cy="430" r="150" fill="${u('sun')}"/><circle cx="540" cy="430" r="62" fill="#fff4c0"/><circle cx="540" cy="2570" r="62" fill="#eef0e0" class="ol" style="stroke-width:4"/><circle cx="520" cy="2552" r="13" fill="#c8c8b8"/><circle cx="564" cy="2590" r="9" fill="#c8c8b8"/></g>
    ${clouds('takht-wc1', 5, 380, 800, 0.8)}${clouds('takht-wc2', 4, 560, 960, 0.5)}
    ${ART.mountains(1190, 250, '#6a7494', '#dfe4f0')}<rect x="-600" y="1188" width="2300" height="1200" fill="#9a7c4a"/>
    <path d="M-600,1262 Q0,1226 540,1262 T1700,1250 L1700,2400 L-600,2400Z" fill="#86703e"/><g id="takht-wa1">${ART.throng(-700, 1500, 1218, 2, 36, '#2a2230')}${[-200, 360, 900, 1330].map((x, i) => nishan(x, 1268, 0.24, `takht-wn${i}`)).join('')}</g>
    <path d="M-600,1392 Q200,1350 700,1396 T1700,1380 L1700,2400 L-600,2400Z" fill="#6e5a30"/><g id="takht-wa2">${ART.army('takht-wm', [[1440, 0.24, 14, -560, 148]], { mounted: true, pal: 'afghan', flip: true, item: 'spear', pose: 'reins' })}</g>
    <path d="M-600,1470 Q300,1440 800,1480 T1700,1460 L1700,2400 L-600,2400Z" fill="#574826"/></g>`;
  const leaves = [...Array(16)].map((_, i) => `<ellipse id="takht-lf${i}" cx="${20 + i * 68}" cy="-50" rx="15" ry="7" fill="${['#d8782a', '#c8501e', '#e0a030'][i % 3]}" transform="rotate(${i * 37})"/>`).join('');
  const snow = [...Array(30)].map((_, i) => `<circle id="takht-sn${i}" cx="${20 + i * 36}" cy="-40" r="${4 + (i % 3) * 2}" fill="#f4f8ff"/>`).join('');
  c.svg += `<g id="takht-w" opacity="0"><g id="takht-wcam" transform="${camT(1, 540, 1080)}">${world}
    <path d="M-200,2400 L-60,1760 L150,1640 L300,1600 L420,1572 L690,1576 L800,1612 L930,1650 L1140,1780 L1280,2400Z" fill="#4a3a30" class="ol"/>
    <path d="M300,1600 L420,1572 L690,1576 L800,1612 L640,1640 L440,1634Z" fill="#8a7460" class="ol"/><path d="M150,1640 L230,1790 L170,1960 M690,1640 L640,1800 L720,1990 M930,1650 L880,1760" stroke="#2a1e18" stroke-width="7" fill="none"/>
    ${nishan(230, 1656, 0.9, 'takht-wnb')}${shadow(560, 1596, 160, 0.4)}
    ${person('takht-wph', { x: 556, y: 1592, s: 1.3, pal: 'phula', itemA: 'sword' })}${sparkle('takht-wsp', 556, 890, 1.3)}
    <g>${leaves}</g><g>${snow}</g></g></g>`;
  // ---- f: thousands of Nihangs; they join the Maharaja's army
  const mrow = (k, y, s, n, x0, dx) => `<g id="takht-f${k}">${ART.army(`takht-fm${k}`, [[y, s, n, x0, dx]], { mounted: true, pal: 'nihang' })}${[0.18, 0.55, 0.92].map((q, i) => nishan(r1(x0 + q * n * dx), y + 4, s * 1.05, `takht-fn${k}${i}`)).join('')}</g>`;
  c.svg += `<g id="takht-f" opacity="0"><g id="takht-fcam" transform="${camT(1, 540, 960)}">${sky('fsky', [[0, '#6ea8dc'], [0.55, '#dcecf4'], [1, '#f2e2b8']])}<circle cx="180" cy="520" r="260" fill="${u('sun')}" opacity="0.7"/>
    ${clouds('takht-fcl', 4, 380, 700, 0.55)}${ART.mountains(1120, 200, '#8a96b4', '#e8ecf4')}${ART.field(1110, '#bc9a5c', '#917040')}
    ${ART.throng(-320, 1400, 1118, 3, 33, '#2a3260')}
    ${mrow(0, 1262, 0.27, 12, -520, 150)}${mrow(1, 1370, 0.37, 9, -620, 205)}
    ${dusts('takht-fd', [[120, 1380], [520, 1390], [920, 1380]], 110)}
    ${shadow(330, 1650, 160)}<g id="takht-fa">${person('takht-fp', { x: 340, y: 1642, s: 1.1, pal: 'phula', item: 'sword' })}</g>
    <g id="takht-rj" opacity="0">${person('takht-cb1', { x: 985, y: 1596, s: FIG('sikh', 1.02), pal: 'sardar', item: 'chob' })}${shadow(740, 1650, 150)}${rjToon('takht-rjp', { x: 742, y: 1642, s: FIG('ranjit', 1.1), look: -3 })}</g></g></g>`;

  // timeline
  c.wave('#takht-n1', 0, gb); c.wave('#takht-n2', 0.2, gb);
  c.cam(0, gb + 0.4, [1.45, 540, 900], [1.0, 540, 1000], 'sine.inOut');
  c.mv('#takht-bd', 0, gb, [0, 0], [900, -120], 'none'); flap(c, '#takht-bd', 0, gb); drift(c, '#takht-cl', 0, 60, 0, gb);
  c.pose('#takht-ph', nd + 0.35, 0.4, 'swordUp'); c.s('unsheath', nd + 0.4, 0.24); c.pop('#takht-gl', nd + 0.75, 1.4); c.s('shing', nd + 0.75, 0.2);
  c.k('निडर और सच्चे', 0.35, gb - 0.1, { dark: 1 });
  // g
  wipe(c, '#takht-g', gb - 0.28, 0.45); c.hide('#takht-a', gb + 0.2);
  c.cam(gb - 0.28, sh - gb + 0.3, [1.0, 540, 1100], [1.14, 560, 1050], 'sine.inOut', '#takht-gcam');
  c.flick('#takht-g .flm', gb - 0.2, sh - gb + 0.4); drift(c, '#takht-motes', gb - 0.2, 0, -110, sh - gb + 0.4, 0, 'none');
  c.s('swell', gb, 0.24);
  c.k('गुरबाणी ज़बानी याद', gb, sh - 0.1);
  // s
  c.cut('#takht-g', '#takht-s', sh - 0.12, { quiet: 1, k: 8 });
  c.cam(sh - 0.12, am - sh + 0.2, [1.12, 540, 1180], [1.0, 540, 1140], 'sine.inOut', '#takht-scam');
  c.wave('#takht-sn', sh, am - sh);
  const beat = Math.max(0.52, (am - sh - 0.55) / 3);
  [0, 1, 2].forEach((i) => {
    const t = r2(sh + 0.05 + i * beat);
    c.pose('#takht-sa', t, 0.2, 'swordUp'); c.pose('#takht-sa', t + 0.22, 0.12, 'swingDown', 'power3.in');
    c.pose('#takht-sb', t + 0.08, 0.2, i === 1 ? 'swordUp' : 'guard'); c.pose('#takht-sb', t + 0.3, 0.14, 'guard');
    c.s(i === 1 ? 'slash' : 'clang', t + 0.34, 0.34); c.ring(t + 0.34, 610, 1080, 300, '#ffffff', 12, 0.35); c.kick(t + 0.34, 8);
    c.puff(`#takht-tdu${i}`, t + 0.3, Math.min(1.0, beat * 0.9), 1.4, 0.7);
  });
  c.mv('#takht-sa', sh, am - sh - 0.2, [-30, 0], [40, 0], 'sine.inOut'); c.mv('#takht-sb', sh, am - sh - 0.2, [-20, 0], [50, 0], 'sine.inOut');
  c.run('#takht-sa', sh, am - sh - 0.4, 0.26, 12); c.run('#takht-sb', sh + 0.1, am - sh - 0.5, 0.26, 12);
  c.k('शस्त्र विद्या में माहिर', sh, am - 0.1, { dark: 1 });
  // sv
  wipe(c, '#takht-sv', am - 0.25, 0.5); c.hide('#takht-s', am + 0.27);
  c.cam(am - 0.25, un - am + 0.4, [1.1, 540, 1000], [1.0, 540, 1100], 'sine.inOut', '#takht-svcam');
  drift(c, '#takht-vcl', am, 50, 0, un - am);
  c.cycle('#takht-sd1 .aB', am, un - am, 26, 0.36); c.cycle('#takht-sd2 .aB', am + 0.18, un - am - 0.2, 24, 0.36);
  c.mouth('#takht-vp', am + 0.3, 'O'); c.mouth('#takht-vp', am + 1.1, 'N');
  [0, 1, 2, 3, 4, 5].forEach((i) => { const t = sd - 0.7 + i * 0.13; c.fi(`#takht-dl${i}`, t, 0.18); });
  c.fo('#takht-vdim', sd - 0.45, 0.9); c.s('shing', sd, 0.22); c.s('swell', sd - 0.2, 0.2); [0, 1, 2].forEach((i) => c.pop(`#takht-vs${i}`, sd + i * 0.16, 1.3));
  c.flick('#takht-j .flm', un - 0.2, 4); c.flick('#takht-sv .flm', sd - 0.6, un - sd + 0.8);
  c.k('अमृतसर', am, W('गुरुद्वारों') - 0.1, { dark: 1, size: 84 });
  c.k('गुरुद्वारों की|सेवा-संभाल सुधारी', W('गुरुद्वारों'), un - 0.15, { dark: 1 });
  // j
  c.iris('#takht-j', un - 0.2, 540, 1000, 0.6); c.hide('#takht-sv', un + 0.5);
  c.cam(un - 0.2, Math.max(2, kh - un), [1.0, 540, 1050], [1.13, 540, 960], 'sine.inOut', '#takht-jcam');
  c.wave('#takht-j1', un, kh - un); c.wave('#takht-j2', un + 0.2, kh - un);
  c.mv('#takht-jsg', un - 0.1, 1.4, [0, 34], [0, 0], 'power2.out');
  ['ja', 'jb', 'jc', 'jd'].forEach((n, i) => c.at(`#takht-${n}`, bh + i * 0.09, 0.45, 'translate(0,0)', 'translate(0,9)', 'sine.inOut'));
  c.k('संगत का भरोसा', W('संगत'), bn - 0.1, { dark: 1 });
  c.pose('#takht-jp', jt - 0.25, 0.35, 'swordUp'); c.ring(jt, 540, 900, 1000, '#ffd9a0', 30, 0.7); c.s('nagara', jt + 0.02, 0.5); c.s('gate', jt + 0.1, 0.25); c.kick(jt, 8);
  c.pop('#takht-js', jt + 0.1, 1.4); c.s('shing', jt + 0.1, 0.22);
  drift(c, '#takht-jf', bn - 0.2, 20, 1900, Math.max(2.4, kh - bn + 0.4), 0, 'none');
  c.k('अकाल तख़्त के|जत्थेदार', W('अकाल तख़्त'), kh - 0.15, { gold: 1 });
  // w
  c.iris('#takht-w', kh - 0.2, 556, 960, 0.6); c.hide('#takht-j', kh + 0.5);
  const ws = kh - 0.2, wd = ph - ws;
  c.cam(ws, wd, [1.0, 540, 1080], [1.14, 548, 1040], 'sine.inOut', '#takht-wcam');
  c.pose('#takht-wph', zb - 0.15, 0.5, 'decree'); c.mouth('#takht-wph', zb, 'O'); c.mouth('#takht-wph', ch - 0.2, 'N'); c.s('deep', zb, 0.25);
  c.at('#takht-wheel', ws, wd, 'rotate(-34,540,1500)', 'rotate(326,540,1500)', 'sine.inOut');
  c.fi('#takht-wdusk', ws + wd * 0.2, wd * 0.16); c.fi('#takht-wnight', ws + wd * 0.38, wd * 0.18); c.fi('#takht-wdawn', ws + wd * 0.68, wd * 0.22);
  c.mv('#takht-wc1', ws, wd, [-120, 0], [260, 0], 'none'); c.mv('#takht-wc2', ws, wd, [200, 0], [-260, 0], 'none');
  c.mv('#takht-wa1', ws, wd, [0, 0], [330, 0], 'none'); c.mv('#takht-wa2', ws, wd, [200, 0], [-380, 0], 'none'); c.bob('#takht-wm-b0', ws, wd, 8, 0.2); c.gallop('#takht-wm-r0', ws, wd);
  [0, 1, 2, 3].forEach((i) => c.wave(`#takht-wn${i}`, ws + i * 0.1, wd - 0.4)); c.wave('#takht-wnb', ws, wd);
  const half = Math.max(0.8, (ir - ch - 0.1) / 3);
  c.at('#takht-world', ch, half, 'rotate(0,540,1300)', 'rotate(-10,540,1300)', 'sine.inOut');
  c.at('#takht-world', ch + half, half, 'rotate(-10,540,1300)', 'rotate(10,540,1300)', 'sine.inOut');
  c.at('#takht-world', ch + 2 * half, half, 'rotate(10,540,1300)', 'rotate(0,540,1300)', 'sine.inOut');
  c.s('quake', pl, 0.16, { dur: 2.4, fo: 0.9 }); c.s('wind', ws, 0.2, { bed: 1, dur: wd + 0.2, fo: 0.6 });
  [...Array(16)].forEach((_, i) => c.mv(`#takht-lf${i}`, ws + 0.5 + i * wd * 0.028, wd * 0.36, [0, 0], [r1(rr(-180, 180)), 2000], 'none'));
  [...Array(30)].forEach((_, i) => c.mv(`#takht-sn${i}`, ws + wd * 0.48 + i * wd * 0.011, wd * 0.34, [0, 0], [r1(rr(-100, 100)), 2000], 'none'));
  c.ring(ir + 0.35, 556, 1080, 900, '#ffd9a0', 24, 0.7); c.pop('#takht-wsp', ir + 0.35, 1.4); c.s('shing', ir + 0.35, 0.22);
  c.k('ज़ुबान इतनी पाक', zb, ch - 0.1);
  c.k('संसार पलट जाए…', ch, ir - 0.1);
  c.k('इरादा नहीं पलटता', ir, ph - 0.15, { gold: 1 });
  // f
  c.cut('#takht-w', '#takht-f', ph - 0.12, { k: 10 });
  const fd = c.D - ph + 0.12;
  c.mv('#takht-f0', ph - 0.12, fd, [-60, 0], [260, 0], 'none'); c.mv('#takht-f1', ph - 0.12, fd, [-90, 0], [340, 0], 'none');
  c.bob('#takht-fm0-b0', ph, fd, 7, 0.18); c.bob('#takht-fm1-b0', ph + 0.09, fd, 10, 0.18); c.gallop('#takht-fm0-r0', ph, fd - 0.2); c.gallop('#takht-fm1-r0', ph + 0.08, fd - 0.3);
  [0, 1].forEach((k) => [0, 1, 2].forEach((i) => c.wave(`#takht-fn${k}${i}`, ph + i * 0.1, fd - 0.4)));
  dustLoop(c, 'takht-fd', 3, ph, c.D, 0.45, 1.5, 0.55); drift(c, '#takht-fcl', ph, 60, 0, fd);
  c.s('drums', ph - 0.1, 0.22, { bed: 1, dur: fd, fo: 1.2 }); c.s('gallop', ph, 0.2, { bed: 1, dur: Math.max(1.5, mr - ph), fo: 0.8 }); c.s('stomp', hz, 0.28);
  c.k('हज़ारों निहंग सिंह', hz, mr - 0.1, { dark: 1 });
  c.mv('#takht-fa', ph, 1.1, [-260, 0], [0, 0], 'power1.out'); c.run('#takht-fp', ph, 1.0, 0.24, 14);
  c.fi('#takht-rj', mr - 0.35, 0.35); c.mv('#takht-rj', mr - 0.35, 1.0, [330, 0], [0, 0], 'power2.out'); c.run('#takht-rjp', mr - 0.35, 0.9, 0.22, 14); c.run('#takht-cb1', mr - 0.3, 0.9, 0.22, 12);
  c.cam(mr - 0.4, Math.max(1, c.D - mr), [1, 540, 960], [1.08, 540, 1100], 'sine.inOut', '#takht-fcam');
  c.pose('#takht-rjp', mr + 0.75, 0.45, 'namaste'); c.pose('#takht-fp', mr + 0.75, 0.45, 'namaste');
  c.k('महाराजा की फ़ौज में', mr, c.D, { dark: 1 });
};

SC.summons = (c) => {
  // v8 tankhah: the court wedding -> the summons at Akal Takht (angry brows) -> the head bows -> इक्कीस कोड़े -> a new सोचिए beat staged
  // on the Takht steps -> the रौब hero shot -> the sangat's plea -> twenty-one days of seva. Heights from FIG(); everyone stands.
  const W = c.W;
  const jb = W('जब महाराजा'), mo = W('मोरां'), br = W('मर्यादा तोड़ी'), to = W('तो अकाली'), kd2 = W('ख़ुद शेर'), tl8 = W('तलब'), kh = W('कहते हैं'), bw = W('सिर झुकाया'),
    ps = W('फूला सिंह ने'), kd = W('कोड़ों'), sw = W('स्वीकार'), so = W('सोचिए'), ej = W('एक जत्थेदार'), ap = W('अपने ही'), nm = W('नम्रता'), qb = W('क़बूल'),
    ks = W('कैसा'), rb = W('रौब'), bn = W('संगत की'), gh = W('घटाकर'), id2 = W('इक्कीस दिन'), sv = W('बर्तन');
  const RS = (H) => FIG('ranjit', H);
  // ---- s1: the court at Lahore
  const arch = (x, k = '#4a2a5a') => `<path d="M${x - 140},1420 L${x - 140},860 Q${x - 140},700 ${x},620 Q${x + 140},700 ${x + 140},860 L${x + 140},1420Z" fill="#e8d6b4" class="ol"/><path d="M${x - 106},1420 L${x - 106},872 Q${x - 106},736 ${x},668 Q${x + 106},736 ${x + 106},872 L${x + 106},1420Z" fill="${k}"/>`;
  const gar = (x0, y0, x1, y1) => [...Array(17)].map((_, i) => { const t = i / 16, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 90; return `<circle cx="${r1(x)}" cy="${r1(y)}" r="17" fill="${i % 4 === 3 ? '#f4f0e4' : i % 2 ? '#f0902a' : '#f6c040'}" class="ol" style="stroke-width:2.5"/>`; }).join('');
  const lamp = (x, y) => `<path d="M${x},-200 L${x},${y}" stroke="#c9962a" stroke-width="5"/><circle cx="${x}" cy="${y + 34}" r="150" fill="${u('lamp')}" opacity="0.8"/><path d="M${x - 34},${y} L${x + 34},${y} L${x + 20},${y + 62} L${x - 20},${y + 62}Z" fill="#ffd36a" class="ol" style="stroke-width:4"/>`;
  c.svg += `<g id="summons-s1"><g id="summons-s1c" transform="${camT(1, 540, 1060)}">${sky('c1', [[0, '#1c0f2e'], [0.6, '#4a2448'], [1, '#6a3440']])}
    ${arch(130)}${arch(480)}${arch(850, '#f0a850')}
    <g transform="translate(850,0)"><path d="M-106,1420 L-106,872 Q-106,736 0,668 Q106,736 106,872 L106,1420Z" fill="${u('lamp')}"/><g id="summons-mor"><path d="M-62,1180 C-70,1060 -44,1010 -30,980 C-52,950 -46,886 -4,872 C36,862 62,892 56,934 C72,960 92,1010 84,1090 L96,1180Z" fill="#3a1830" opacity="0.9"/><path d="M-2,872 C48,862 78,910 72,972 C100,1020 104,1096 96,1180" fill="none" stroke="#e8b84a" stroke-width="6"/></g>
      <path d="M-118,1180 L118,1180 L100,1222 L-100,1222Z" fill="#c9962a" class="ol"/></g>
    ${plaza(1420, '#8a5a52', '#6a3e40')}${lamp(300, 500)}${lamp(700, 470)}
    ${row('summons-ct1', 2, 70, 96, 1462, FIG('sikh', 0.68), 'sardar', { item: 'chob' })}${row('summons-ct2', 2, 904, 96, 1462, FIG('sikh', 0.68), 'sardar', { item: 'chob' })}
    ${shadow(470, 1608, 160)}${rjToon('summons-rj1', { x: 470, y: 1600, s: RS(1.16), look: 3 })}
    <g id="summons-gl1" transform="rotate(0,-60,620)">${gar(-60, 620, 540, 640)}</g><g id="summons-gl2" transform="rotate(0,1140,620)">${gar(540, 640, 1140, 620)}</g>
    ${petals('summons-pf', 30, 60, 1020, -260, 420)}
    <rect id="summons-red" x="-400" y="-300" width="1880" height="2600" fill="#2a0408" opacity="0"/></g></g>`;
  // ---- s2: the summons at the Akal Takht (night, torches)
  const night = (n) => `${sky(n, [[0, '#14122e'], [0.55, '#55305a'], [1, '#c87a58']])}${stars(36, 640)}<circle cx="170" cy="560" r="64" fill="#f4eee0"/><circle cx="196" cy="544" r="56" fill="#2a1e44"/>`;
  c.svg += `<g id="summons-shk" opacity="0"><g id="summons-cam" transform="${camT(1, 540, 1060)}">${night('sk2')}${ART.bungas(1230, { k: 1.2 })}${takht(540, 1236, 1.14)}${plaza(1236, '#b8a896', '#968674')}
    ${row('summons-n1', 3, 60, 80, 1340, FIG('sikh', 0.6), 'nihang', { item: 'spear' })}${row('summons-n2', 3, 860, 80, 1340, FIG('sikh', 0.6), 'nihang', { item: 'spear' })}
    ${torch('summons-tc1', 66, 1590, 1.2)}${torch('summons-tc2', 1014, 1590, 1.2)}
    ${shadow(320, 1568, 160)}${shadow(790, 1568, 150)}
    ${person('summons-ph', { x: 320, y: 1560, s: 1.14, pal: 'phula', itemA: 'sword' })}
    <g id="summons-rjw">${rjToon('summons-rj', { x: 790, y: 1560, s: RS(1.14), look: -3 })}</g>${dots('summons-mo1', 24, '#ffb860')}</g></g>`;
  // ---- s4: the sentence
  c.svg += `<g id="summons-s4" opacity="0"><g id="summons-s4c" transform="${camT(1, 540, 1100)}">${night('sk4')}${takht(540, 1300, 1.3)}${plaza(1300, '#b8a896', '#968674')}
    ${row('summons-s4a', 4, 40, 84, 1400, FIG('sangat', 0.68), 'sangat', { pose: 'namaste', item: 'none' })}${row('summons-s4b', 4, 790, 84, 1400, FIG('sangat', 0.68), 'sangat', { pose: 'namaste', item: 'none' })}
    ${torch('summons-tc3', 54, 1660, 1.2)}${torch('summons-tc4', 1026, 1660, 1.2)}${shadow(300, 1650, 165)}${shadow(785, 1650, 155)}
    ${person('summons-ph3', { x: 300, y: 1642, s: 1.16, pal: 'phula', itemA: 'sword' })}${rjToon('summons-rj3', { x: 785, y: 1642, s: RS(1.16), look: -3, pose: 'namaste' })}
    <g transform="translate(540,850)"><g id="summons-n21" opacity="0"><text x="0" y="0" text-anchor="middle" font-family="Mukta,sans-serif" font-weight="600" font-size="380" fill="#f0902a" stroke="#2b1a14" stroke-width="12" paint-order="stroke">२१</text></g></g></g></g>`;
  // ---- s5: सोचिए - before the Takht steps, face to face on one ground: the jathedar decrees, the king bows with folded hands
  const stp = [0, 1, 2, 3, 4].map((i) => { const y = 1268 + i * 52, hw = 330 + i * 62; return `<path d="M${540 - hw},${y} L${540 + hw},${y} L${540 + hw + 20},${y + 52} L${540 - hw - 20},${y + 52}Z" fill="${i % 2 ? '#e6ddcc' : '#f4eee0'}" class="ol" style="stroke-width:4"/>`; }).join('');
  c.svg += `<g id="summons-s5" opacity="0"><g id="summons-s5c" transform="${camT(1.18, 540, 940)}">${sky('sk5', [[0, '#2a3468'], [0.5, '#b86858'], [1, '#f2c080']])}<circle cx="540" cy="800" r="640" fill="${u('glow')}" opacity="0.55"/>
    ${clouds('summons-s5cl', 4, 360, 620, 0.5)}${takht(540, 1270, 1.34)}${plaza(1528, '#c8bca6', '#a89c86')}${stp}
    ${nishan(130, 1400, 1.05, 'summons-nsa')}${nishan(952, 1400, 1.05, 'summons-nsb')}
    ${row('summons-s5a', 3, 40, 92, 1560, FIG('sangat', 0.84), 'sangat', { pose: 'namaste', item: 'none' })}
    ${shadow(300, 1712, 165)}${person('summons-ph5', { x: 300, y: 1712, s: 1.14, pal: 'phula', itemA: 'sword', pose: 'decree', look: [3, 0] })}
    ${shadow(790, 1720, 170)}${rjToon('summons-rj5a', { x: 790, y: 1712, s: RS(1.14), look: -3, pose: 'namaste', up: 'rotate(-8)', hdr: 'translate(0,8) rotate(-5)' })}
    ${birds('summons-bd', 7, 180, 640, 0.7)}</g></g>`;
  // ---- s6: कैसा रौब - low hero shot
  const rays = [...Array(18)].map((_, i) => `<path transform="rotate(${i * 20},540,1080)" d="M540,1080 L482,-420 L598,-420Z" fill="#ffd98a" opacity="0.2"/>`).join('');
  c.svg += `<g id="summons-s6" opacity="0"><g id="summons-s6c" transform="${camT(1, 540, 1000)}">${sky('sk6', [[0, '#101a48'], [0.55, '#2c3c88'], [1, '#c8784a']])}<g id="summons-rays" transform="rotate(0,540,1080)">${rays}</g>
    <circle cx="540" cy="1080" r="520" fill="${u('glow')}" opacity="0.65"/><circle cx="540" cy="1010" r="400" fill="none" stroke="#c9ccd6" stroke-width="20" stroke-dasharray="90 26" opacity="0.75"/>
    ${nishan(90, 1900, 1.35, 'summons-nsc')}${nishan(980, 1900, 1.35, 'summons-nsd')}
    ${person('summons-ph6', { x: 540, y: 1996, s: 1.9, pal: 'phula', item: 'sword' })}${sparkle('summons-sp6', 720, 760, 1.3)}${dots('summons-mo2', 34, '#ffe0a0')}</g></g>`;
  // ---- s7: the sangat pleads
  c.svg += `<g id="summons-s7" opacity="0"><g id="summons-s7c" transform="${camT(1, 540, 1000)}">${sky('sk7', [[0, '#2a2a5a'], [0.5, '#a05a5a'], [1, '#f0b070']])}
    ${takht(800, 1420, 0.84)}${plaza(1420, '#d4cab8', '#b4aa96')}${diya(86, 1700, 1.3)}${diya(1000, 1740, 1.3)}
    ${shadow(830, 1540, 130)}${person('summons-ph4', { x: 830, y: 1532, s: 0.96, pal: 'phula', itemA: 'sword', pose: 'decree' })}
    <g id="summons-sgs">${row('summons-sga', 4, 70, 100, 1640, FIG('sangat', 0.98), 'sangat', { pose: 'namaste', item: 'none' })}
    ${row('summons-sgb', 3, 130, 150, 1790, FIG('sangat', 1.06), 'sangat', { pose: 'namaste', item: 'none' })}</g>
    ${person('summons-el', { x: 560, y: 1850, s: FIG('sangat', 1.12), pal: 'sangat', pose: 'namaste', item: 'none', p: { beard: '#f4f2ee', browC: '#e8e4dc' } })}</g></g>`;
  // ---- s8: twenty-one days of seva
  const dayDots = [...Array(21)].map((_, i) => `<circle id="summons-dd${i}" cx="${296 + (i % 7) * 81}" cy="${705 + Math.floor(i / 7) * 66}" r="24" fill="#f0902a" stroke="#2b1a14" stroke-width="5" opacity="0"/>`).join('');
  const usedStack = [0, 1, 2, 3, 4].map((i) => `<g id="summons-us${i}">${brass(150 + (i % 2) * 14, 1760 - i * 18, 'thaal', 1.05, 0)}</g>`).join('') + [0, 1].map((i) => `<g id="summons-ul${i}">${brass(110 + i * 150, 1870, i ? 'deg' : 'lota', 1.05, 0)}</g>`).join('');
  const cleanRow = [0, 1, 2, 3, 4, 5].map((i) => `<g id="summons-cl${i}" opacity="0">${brass(780 + (i % 3) * 118, 1780 + Math.floor(i / 3) * 90, i % 2 ? 'lota' : 'thaal', 1.0, 1)}</g>`).join('');
  // v9: the 21 days run as a sky time-lapse: the sun crosses and sets, then moon and stars, then dawn (one wheel: never both up)
  const moonBody = '<circle r="66" fill="#eef0e0" class="ol" style="stroke-width:4"/><circle cx="-22" cy="-18" r="15" fill="#c4c4b4"/><ellipse cx="-14" cy="26" rx="21" ry="12" fill="#d2d2c2"/><circle cx="24" cy="20" r="11" fill="#c4c4b4"/><circle cx="14" cy="-34" r="7" fill="#cacabc"/><circle cx="38" cy="-8" r="5" fill="#bcbcac"/>';
  const sky8 = `${sky('sk8', [[0, '#86bce8'], [0.5, '#dcecf4'], [1, '#f2e6c8']])}
    <g id="summons-8du" opacity="0">${sky('s8du', [[0, '#3a2a5a'], [0.45, '#c0603a'], [0.68, '#f0a050'], [1, '#7a4a2a']])}</g>
    <g id="summons-8ni" opacity="0">${sky('s8ni', [[0, '#080a1e'], [0.6, '#232a56'], [1, '#14182e']])}${stars(80, 1200)}</g>
    <g id="summons-8da" opacity="0">${sky('s8da', [[0, '#33468a'], [0.45, '#e0884a'], [0.68, '#f6d890'], [1, '#a88450']])}</g>
    <g id="summons-8wh" transform="rotate(-62,540,1350)"><circle cx="540" cy="800" r="170" fill="${u('sun')}"/><circle cx="540" cy="800" r="66" fill="#fff4c0"/><g transform="translate(540,1900)">${moonBody}</g></g>`;
  c.defs = (c.defs || '') + '<linearGradient id="summons-ng" gradientUnits="userSpaceOnUse" x1="0" y1="880" x2="0" y2="1380"><stop offset="0" stop-color="#0d1a48" stop-opacity="0"/><stop offset="1" stop-color="#0d1a48" stop-opacity="1"/></linearGradient>';
  c.svg += `<g id="summons-s8" opacity="0"><g id="summons-s8c" transform="${camT(1, 540, 1000)}">${sky8}
    ${ART.bungas(1350, { k: 1.1 })}${takht(850, 1360, 0.62)}${plaza(1355, '#e6dccb', '#cbbfa6')}
    ${row('summons-by', 3, 70, 110, 1470, FIG('sangat', 0.66), 'sangat', { item: 'none' })}${row('summons-by2', 2, 940, 100, 1470, FIG('sangat', 0.66), 'sangat', { item: 'none' })}
    ${usedStack}${rjToon('summons-rj5', { x: 540, y: 1750, s: RS(1.18), look: 0 })}
    <rect x="360" y="1568" width="360" height="150" rx="14" fill="#8a5a32" class="ol"/><rect x="376" y="1578" width="328" height="26" rx="10" fill="#7fb6d6" opacity="0.9"/>
    <path d="M392,1592 q16,-8 32,0 q16,8 32,0 M520,1594 q16,-8 32,0 q16,8 32,0" fill="none" stroke="#e8f4f8" stroke-width="4" stroke-linecap="round"/>${cleanRow}
    <rect id="summons-dk" x="-400" y="880" width="1880" height="1720" fill="url(#summons-ng)" opacity="0"/>${dayDots}</g></g>`;

  // timeline
  c.flick('#summons-tc1', to - 0.2, ps - to + 0.4); c.flick('#summons-tc2', to - 0.1, ps - to + 0.3);
  c.flick('#summons-tc3', ps - 0.3, so - ps + 0.6); c.flick('#summons-tc4', ps - 0.2, so - ps + 0.5);
  // s1
  c.cam(0, br, [1, 540, 1060], [1.1, 560, 1080], 'sine.inOut', '#summons-s1c');
  c.mv('#summons-rj1', 0, Math.max(1.4, mo - 0.1), [-380, 0], [0, 0], 'power1.out'); c.run('#summons-rj1', 0, Math.max(1.3, mo - 0.2), 0.24, 14);
  drift(c, '#summons-pf', 0, 30, 1500, Math.max(3, to), 0, 'none');
  c.s('drums', 0, 0.12, { bed: 1, dur: br, fo: 0.4 }); c.s('sparkle', mo, 0.14);
  c.fi('#summons-mor', mo - 0.5, 0.6, 1);
  c.k('महाराजा रणजीत सिंह', Math.max(0.35, jb), mo - 0.1);
  c.k('मोरां से विवाह', mo, br - 0.1);
  c.at('#summons-gl1', br + 0.1, 0.7, 'rotate(0,-60,620)', 'rotate(62,-60,620)', 'power2.in'); c.at('#summons-gl2', br + 0.1, 0.7, 'rotate(0,1140,620)', 'rotate(-62,1140,620)', 'power2.in');
  c.fi('#summons-red', br + 0.05, 0.5, 0.45); c.s('thud', br + 0.15, 0.5); c.s('deep', br + 0.2, 0.34); c.shake(br + 0.15, 12); c.ring(br + 0.15, 540, 660, 900, '#ffb0a0', 26, 0.6);
  c.k('मर्यादा टूटी!', br, to - 0.15, { size: 84 });
  // s2 the summons
  c.cut('#summons-s1', '#summons-shk', to - 0.12, { k: 14, vol: 0.5 });
  c.s('crackle', to, 0.13, { bed: 1, dur: Math.min(5.8, ps - to - 0.2), fo: 0.8 }); c.s('crackle', ps, 0.11, { bed: 1, dur: 5.5, fo: 1 });
  c.angry('#summons-ph', 0, true); c.pose('#summons-ph', to + 0.15, 0.4, 'point'); c.mouth('#summons-ph', to + 0.35, 'O');
  c.ring(to + 0.4, 460, 1000, 900, '#ffb070', 30, 0.6); c.tint(to + 0.4, '#ff6a3a', 0.2, 0.4); c.s('nagara', to + 0.9, 0.38);
  c.cam(to - 0.12, kh - to, [1.28, 400, 940], [1.04, 540, 1070], 'power2.out');
  c.mv('#summons-rjw', 0, 0.01, [460, 0], [460, 0], 'none');
  c.mv('#summons-rjw', tl8 - 0.5, 1.5, [460, 0], [0, 0], 'power1.out'); c.run('#summons-rj', tl8 - 0.5, 1.4, 0.25, 13);
  c.k('अकाली जी का|हुक्म', to, kd2 - 0.1);
  c.k('शेर-ए-पंजाब|अकाल तख़्त पर तलब!', kd2, kh - 0.15, { gold: 1 });
  // the head bows
  c.angry('#summons-ph', kh - 0.1, false); c.pose('#summons-ph', kh - 0.1, 0.6, 'rest'); c.mouth('#summons-ph', kh, 'N');
  c.cam(kh, Math.max(1.4, ps - kh), [1.04, 540, 1070], [1.18, 570, 1050], 'sine.inOut');
  drift(c, '#summons-mo1', to, 0, -80, ps - to, 0, 'none');
  c.pose('#summons-rj', bw - 0.35, 0.6, 'namaste'); c.at('#summons-rj .up', bw - 0.2, 0.9, 'rotate(0)', 'rotate(-14)', 'power2.inOut'); c.at('#summons-rj .hdr', bw - 0.2, 0.9, 'translate(0,0) rotate(0)', 'translate(0,16) rotate(-8)', 'power2.inOut');
  c.face('#summons-rj', bw + 0.1, 'C'); c.s('swell', bw, 0.28);
  c.k('महाराजा ने|सिर झुकाया', bw - 0.2, ps - 0.15);
  // s4 the sentence
  wipe(c, '#summons-s4', ps - 0.25, 0.45); c.hide('#summons-shk', ps + 0.22);
  c.cam(ps - 0.25, so - ps + 0.3, [1.0, 540, 1100], [1.12, 540, 1130], 'sine.inOut', '#summons-s4c');
  c.pose('#summons-ph3', kd - 0.5, 0.4, 'decree'); c.mouth('#summons-ph3', ps + 0.1, 'O'); c.mouth('#summons-ph3', sw - 0.15, 'N');
  c.fi('#summons-n21', kd - 0.05, 0.12); c.at('#summons-n21', kd - 0.05, 0.4, 'scale(1.7)', 'scale(1)', 'expo.out'); c.ring(kd, 540, 650, 1100, '#f0902a', 36, 0.7); c.s('nagara', kd, 0.52); c.kick(kd, 14);
  c.fo('#summons-n21', sw + 0.5, 0.5);
  c.k('इक्कीस कोड़ों की सज़ा', kd, sw - 0.1);
  c.at('#summons-rj3 .up', sw - 0.1, 0.9, 'rotate(0)', 'rotate(-14)', 'power2.inOut'); c.at('#summons-rj3 .hdr', sw - 0.1, 0.9, 'translate(0,0) rotate(0)', 'translate(0,16) rotate(-8)', 'power2.inOut'); c.face('#summons-rj3', sw + 0.2, 'C');
  c.s('swell', sw, 0.18);
  c.k('महाराजा ने स्वीकार किया', sw, so - 0.15);
  // s5 सोचिए
  c.iris('#summons-s5', so - 0.2, 540, 950, 0.65); c.hide('#summons-s4', so + 0.55);
  c.cam(so - 0.2, ks - so + 0.2, [1.2, 540, 920], [1.0, 540, 1060], 'sine.inOut', '#summons-s5c');
  c.wave('#summons-nsa', so, ks - so); c.wave('#summons-nsb', so + 0.2, ks - so);
  c.mv('#summons-bd', so, ks - so, [0, 0], [760, -130], 'none'); flap(c, '#summons-bd', so, ks - so); drift(c, '#summons-s5cl', so, 70, 0, ks - so);
  c.s('deep', so, 0.3); c.s('gate', ej, 0.28);
  c.mouth('#summons-ph5', ej, 'O'); c.mouth('#summons-ph5', nm - 0.2, 'N');
  c.k('सोचिए…', so, ej - 0.1, { size: 96 });
  c.k('जत्थेदार ने|अपने राजा को सज़ा', ej, nm - 0.1);
  c.ring(ap, 450, 900, 800, '#ffd9a0', 26, 0.7); c.s('nagara', ap, 0.34);
  c.at('#summons-rj5a .up', nm - 0.1, 1.0, 'rotate(-8)', 'rotate(-17)', 'power2.inOut'); c.at('#summons-rj5a .hdr', nm - 0.1, 1.0, 'translate(0,8) rotate(-5)', 'translate(0,22) rotate(-10)', 'power2.inOut');
  c.face('#summons-rj5a', nm + 0.2, 'C'); c.s('swell', qb, 0.2);
  c.k('नम्रता से क़बूल', nm, ks - 0.2, { gold: 1 });
  // s6 रौब
  c.cut('#summons-s5', '#summons-s6', ks - 0.12, { k: 14, vol: 0.55 });
  c.js.push(`tl.set("#summons-ph6 .brA",{opacity:1},${r2(ks - 0.2)});tl.set("#summons-ph6 .brN",{opacity:0},${r2(ks - 0.2)});`);
  c.at('#summons-rays', ks - 0.12, bn - ks + 0.3, 'rotate(0,540,1080)', 'rotate(26,540,1080)', 'none');
  c.cam(ks - 0.12, bn - ks + 0.2, [1.0, 540, 1000], [1.13, 540, 940], 'sine.inOut', '#summons-s6c');
  c.wave('#summons-nsc', ks, bn - ks); c.wave('#summons-nsd', ks + 0.15, bn - ks); drift(c, '#summons-mo2', ks, 0, -120, bn - ks, 0, 'none');
  c.pose('#summons-ph6', rb - 0.2, 0.35, 'swordUp'); c.s('unsheath', rb - 0.15, 0.3); c.ring(rb + 0.15, 540, 940, 1100, '#ffd9a0', 34, 0.8); c.s('nagara', rb + 0.15, 0.5); c.kick(rb + 0.15, 14); c.pop('#summons-sp6', rb + 0.2, 1.4); c.s('shing', rb + 0.2, 0.24);
  c.k('कैसा रौब!', ks, bn - 0.15, { name: 1, size: 104 });
  // s7 the plea
  c.iris('#summons-s7', bn - 0.15, 560, 1300, 0.65); c.hide('#summons-s6', bn + 0.6);
  c.mv('#summons-sgs', bn - 0.1, 1.6, [0, 40], [0, 0], 'power2.out');
  c.cam(bn - 0.15, Math.max(1.6, id2 - bn), [1, 540, 1000], [1.13, 570, 1150], 'sine.inOut', '#summons-s7c');
  [0, 0.45, 0.95, 1.4].forEach((d, i) => c.mouth('#summons-el', bn + d, i % 2 ? 'N' : 'O'));
  c.pose('#summons-ph4', gh - 0.1, 0.6, 'rest'); c.at('#summons-ph4 .hdr', gh, 0.5, 'translate(0,0) rotate(0)', 'translate(0,8) rotate(-6)', 'power2.inOut');
  c.k('संगत की बिनती', bn, gh - 0.1);
  c.k('सज़ा घटी', gh, id2 - 0.15);
  // s8 seva
  wipe(c, '#summons-s8', id2 - 0.3, 0.45); c.hide('#summons-s7', id2 + 0.17);
  c.cam(id2 - 0.3, c.D - id2 + 0.3, [1, 540, 1000], [1.1, 540, 1100], 'sine.inOut', '#summons-s8c');
  const sc0 = id2 + 0.1, sd = Math.max(1, c.D - sc0 - 0.2);
  c.cycle('#summons-rj5 .aAf', sc0, sd, 22, 0.28); c.cycle('#summons-rj5 .aBf', sc0 + 0.14, sd, 22, 0.28);
  c.s('deep', id2, 0.22);
  const d0 = id2 + 0.35, per = Math.max(0.09, (c.D - d0 - 0.5) / 21);
  [...Array(21)].forEach((_, i) => c.fi(`#summons-dd${i}`, d0 + i * per, 0.1));
  [0, 1, 2, 3, 4].forEach((i) => c.fo(`#summons-us${i}`, d0 + (i + 1) * per * 3, 0.2)); [0, 1].forEach((i) => c.fo(`#summons-ul${i}`, d0 + (i + 6) * per * 2.6, 0.2));
  [0, 1, 2, 3, 4, 5].forEach((i) => c.fi(`#summons-cl${i}`, d0 + (i + 1) * per * 3.2, 0.25));
  const l0 = id2 - 0.3, lspan = c.D - l0, N = Math.max(2, Math.round(lspan / 1.3)), P = lspan / N;
  c.at('#summons-8wh', l0, lspan, 'rotate(-62,540,1350)', `rotate(${-62 + 360 * N},540,1350)`, 'none');
  const op = (sel, a, b, t, d) => c.j(`tl.fromTo("${sel}",{opacity:${a}},{opacity:${b},duration:${r2(d)},ease:"sine.inOut",immediateRender:false},${r2(t)});`);
  for (let k = 0; k < N; k++) {
    const at = (deg2) => l0 + k * P + P * (deg2 + 62) / 360, in_ = (sel, a, b, to = 1) => op(sel, 0, to, at(a), at(b) - at(a)), out = (sel, a, b, from = 1) => op(sel, from, 0, at(a), at(b) - at(a));
    in_('#summons-8du', 58, 86); in_('#summons-8ni', 88, 116); in_('#summons-dk', 70, 116, 0.55);
    in_('#summons-8da', 230, 262); out('#summons-8du', 263, 264); out('#summons-8ni', 263, 264);
    out('#summons-8da', 266, 297); out('#summons-dk', 250, 297, 0.55);
  }
  c.k('इक्कीस दिन|झूठे बर्तन धोना', id2, c.D);
};

SC.kasur = (c) => {
  // v8 Kasur: guns pound a whole wall; it cracks and falls only at "दरार"; then the Akali jatha is first through the breach, in depth.
  const W = c.W, tp = W('तोपों'), dr = W('दरार डाली'), us = W('और उस दरार'), sb = W('सबसे'), ak = W('अकाली');
  const cr = (id) => `<g id="${id}" opacity="0"><path d="M0,-300 L-22,-236 L16,-188 L-14,-120 L12,-56 L-4,0 M-22,-236 L-66,-206 M16,-188 L58,-166 M-14,-120 L-52,-96" stroke="#2a140a" stroke-width="9" fill="none" stroke-linecap="round"/></g>`;
  const FX = 700, FY = 1210, FS = 0.74, BX = r1(FX + 190 * FS);
  c.svg += `<g id="kasur-a"><g id="kasur-cam" transform="${camT(1, 540, 1060)}">${sky('sky', [[0, '#3e2a3a'], [0.5, '#c0704a'], [0.66, '#eab47c'], [1, '#c89060']])}<circle cx="180" cy="930" r="220" fill="${u('sun')}" opacity="0.7"/>
    ${clouds('kasur-cl', 5, 360, 760, 0.6)}${ART.mountains(1180, 150, '#8a5a52')}${ART.field(1180, '#a87c48', '#7c5830')}
    ${ART.fort('kasur-f', FX, FY, FS, {})}<g transform="translate(${BX},${FY}) scale(${FS})">${cr('kasur-cr')}</g>
    ${dusts('kasur-i', [[BX, 1060], [BX - 40, 1130], [BX + 40, 1180], [BX, 1200]], 150)}
    ${ART.throng(-40, 1130, 1290, 2, 40, '#2a1c2a')}${nishan(70, 1420, 0.62, 'kasur-n1')}${nishan(1020, 1400, 0.55, 'kasur-n2')}
    ${shadow(250, 1530, 200)}${cannon('kasur-c1', 250, 1520, 0.72, false)}${shadow(300, 1790, 260)}${cannon('kasur-c2', 300, 1776, 0.98, false)}
    ${person('kasur-g1', { x: 76, y: 1560, s: FIG('sikh', 0.74), pal: 'nihang', item: 'stick', pose: 'point' })}${ART.balls(600, 1790, 0.9)}
    ${person('kasur-g2', { x: 760, y: 1720, s: FIG('sikh', 0.94), pal: 'nihang', item: 'sword' })}
    ${flashM('kasur-f1', 442, 1384, 76)}${flashM('kasur-f2', 560, 1592, 96)}${puffM('kasur-s0', 580, 1590, 150)}${puffM('kasur-s1', 450, 1380, 120)}${puffM('kasur-s2', 580, 1590, 150)}
    <circle id="kasur-bl1" r="17" cx="442" cy="1384" fill="#24242c" stroke="#fff0c0" stroke-width="4" opacity="0"/><circle id="kasur-bl2" r="21" cx="560" cy="1592" fill="#24242c" stroke="#fff0c0" stroke-width="4" opacity="0"/></g></g>`;
  // b: through the breach - the jatha runs away from us into the gap, Akali ji leading
  const BS = 1.18, bfx = r1(540 - 190 * BS), bfy = 1330;
  const runner = (id, from, extra) => mover(id, from, person(`${id}-p`, { x: 0, y: 0, s: 1, item: 'sword', pose: 'swordUp', ...extra }));
  const JA = [ // [start], [end] : x, feet y, scale - two files that never cross, the far ones drawn first
    [[330, 1560, 0.46], [468, 1342, 0.25]], [[760, 1580, 0.48], [612, 1346, 0.25]],
    [[170, 1720, 0.62], [400, 1440, 0.35]], [[920, 1740, 0.64], [690, 1450, 0.36]],
    [[40, 1960, 0.82], [270, 1580, 0.48]], [[1060, 1980, 0.84], [826, 1590, 0.49]],
  ];
  c.svg += `<g id="kasur-b" opacity="0"><g id="kasur-bcam" transform="${camT(1, 540, 1150)}">${sky('skb', [[0, '#3e2a3a'], [0.55, '#c0704a'], [1, '#eab47c']])}${clouds('kasur-cl2', 4, 360, 720, 0.7)}
    <rect x="-300" y="900" width="1700" height="440" fill="#5a3222"/>${[160, 420, 700, 940].map((x) => `<ellipse cx="${x}" cy="1060" rx="170" ry="110" fill="${u('smoke')}" opacity="0.6"/>`).join('')}
    ${ART.field(1320, '#a87c48', '#7c5830')}${ART.fort('kasur-g', bfx, bfy, BS, {})}
    ${dusts('kasur-bd', [[540, 1330], [420, 1420], [680, 1440], [300, 1600], [800, 1640]], 130)}
    ${JA.map(([a], i) => runner(`kasur-r${i}`, a, { pal: 'nihang', s: 0.84, flip: i % 2 === 1 })).join('')}
    ${mover('kasur-lead', [540, 1900, 0.9], `${person('kasur-ph', { x: 0, y: 0, s: 1, pal: 'phula', item: 'sword', pose: 'swordUp' })}`)}
    ${nishan(66, 1760, 0.9, 'kasur-bn1')}${nishan(1016, 1760, 0.9, 'kasur-bn2')}</g></g>`;
  // timeline
  c.cam(0, tp, [1.12, 620, 1000], [1, 540, 1060], 'sine.inOut');
  c.wave('#kasur-n1', 0, us); c.wave('#kasur-n2', 0.2, us); drift(c, '#kasur-cl', 0, 80, 0, us);
  c.k('क़सूर का क़िला|1807', 0.35, tp - 0.1);
  c.s('wind', 0, 0.12, { bed: 1, dur: 5, fo: 1 }); c.s('drums', 0.2, 0.18, { bed: 1, dur: c.D - 0.2, fo: 1.5 });
  c.pose('#kasur-g1', tp - 0.25, 0.2, 'swordUp'); c.pose('#kasur-g1', tp, 0.18, 'point');
  const shots = [[tp, 2, 'cannon'], [tp + 0.62, 1, 'cannon2']];
  shots.push([Math.max(tp + 1.2, dr - 0.45), 2, 'cannon']);
  shots.forEach(([t, n, snd], i) => {
    const m = n === 1 ? [442, 1384] : [560, 1592];
    c.pop(`#kasur-f${n}`, t, 1.5); c.puff(`#kasur-s${i}`, t + 0.04, 1.4, 1.6, 0.85);
    c.mv(`#kasur-c${n}-br`, t, 0.08, [0, 0], [-26, 8], 'power3.out'); c.mv(`#kasur-c${n}-br`, t + 0.1, 0.45, [-26, 8], [0, 0], 'power2.inOut');
    c.j(`tl.set("#kasur-bl${n}",{opacity:1},${r2(t)});tl.fromTo("#kasur-bl${n}",{attr:{cx:${m[0]},cy:${m[1]},r:${n === 1 ? 17 : 21}}},{attr:{cx:${r1(BX + (i - 1) * 30)},cy:${1070 + i * 30},r:7},duration:0.3,ease:"power1.out",immediateRender:false},${r2(t)});`);
    c.hide(`#kasur-bl${n}`, t + 0.31);
    c.puff(`#kasur-i${i}`, t + 0.3, 1.3, 1.3, 0.85); c.shake(t + 0.3, 10); c.s(snd, t, 0.4); c.s('stone', t + 0.32, 0.26);
  });
  c.k('तोपों की मार', tp, dr - 0.1);
  const bt = Math.max(dr + 0.02, shots[2][0] + 0.32);
  c.fi('#kasur-cr', tp + 0.35, 0.2, 0.55); c.fi('#kasur-cr', tp + 0.95, 0.15, 1);
  c.hide('#kasur-cr', bt); ART.fortBreak(c, 'kasur-f', bt);
  c.puff('#kasur-i3', bt + 0.1, 2.0, 2.2); c.shake(bt + 0.1, 24); c.s('brick', bt, 0.5); c.s('quake', bt, 0.2, { dur: 2.4, fo: 1 }); c.ring(bt, BX, 1100, 900, '#ffd9a0', 30, 0.6);
  c.cam(bt - 0.1, Math.max(0.8, us - bt), [1, 540, 1060], [1.2, 680, 1040], 'power2.out');
  c.k('दीवार में दरार!', bt, us - 0.15, { size: 84 });
  // b
  c.cut('#kasur-a', '#kasur-b', us - 0.14, { k: 12 });
  c.j(`tl.set("#kasur-g-ok",{opacity:0},0);tl.set("#kasur-g-br",{opacity:1},0);tl.set("#kasur-g-rub",{opacity:1},0);`);
  const rd = c.D - us + 0.1;
  c.cam(us - 0.14, rd, [1, 540, 1150], [1.2, 540, 1160], 'sine.inOut', '#kasur-bcam');
  c.wave('#kasur-bn1', us, rd); c.wave('#kasur-bn2', us + 0.2, rd); drift(c, '#kasur-cl2', us, -70, 0, rd);
  JA.forEach(([a, b], i) => { const t = us + 0.35 + (i >> 1) * 0.12; travel(c, `#kasur-r${i}`, t, Math.max(1.5, c.D - t - 0.2), a, b, 'sine.in'); c.run(`#kasur-r${i}-p`, t, c.D - t - 0.2, 0.15 + (i % 3) * 0.01, 26); });
  travel(c, '#kasur-lead', sb - 0.25, Math.max(1.8, c.D - sb), [540, 1900, 0.9], [540, 1372, 0.34], 'sine.inOut'); c.run('#kasur-ph', sb - 0.25, c.D - sb, 0.15, 28); c.mouth('#kasur-ph', ak, 'O');
  dustLoop(c, 'kasur-bd', 5, us, c.D, 0.28, 1.6, 0.7);
  c.s('yell', us + 0.15, 0.3, { dur: 3.5, fo: 1 }); c.s('nagara', sb, 0.38); c.s('gallop', us + 0.4, 0.12, { bed: 1, dur: c.D - us - 0.4, fo: 0.8 });
  c.k('सबसे पहले अंदर…', sb, ak - 0.1);
  c.k('अकाली फूला सिंह का|जत्था!', ak, c.D, { gold: 1 });
};

SC.wins = (c) => {
  // v8 Multan, shot by shot: the siege (wall INTACT) -> the layered aftermath (no gore) -> the sick camp -> months, the fort still
  // stands -> Darbar Sahib, the two face to face -> the gold-leaf word -> महाराजा मान गए -> 40+ riders ride out with Nishan Sahibs and
  // the Akali gun -> the bronze gun fires and ONLY THEN the wall cracks and falls -> the charge in depth -> the Nishan over Multan.
  const W = c.W;
  const nb = W('नवाब'), gr = W('घेरा'), skt = W('सख़्त'), la = W('लाशें'), gd = W('घोड़े'), bm = W('बीमारी'), mh = W('महीने'), kn = W('क़िला नहीं'),
    kj = W('कहते हैं, जीत'), dp = W('दरबार साहिब पहुँचे'), md = W('अकाली जी से'), ak = W('अकाली जी ने कहा'), kr = W('ख़ालसा राज'), hm = W('हरिमंदर'),
    dsp = W('दरबार साहिब पर'), vk = W('वर्क'), tm = W('तो मैं'), aj = W('आज ही'), mm = W('महाराजा मान'), sf = W('सिर्फ़'), tp = W('तोप थी'),
    ut = W('उस तोप'), ch = W('चीर'), akk = W('अकाल, अकाल'), tt = W('टूट पड़े'), mf = W('मुल्तान फ़तह'), ft = W('फ़तह हो');
  const defenders = (id, y, xs, s) => `<g id="${id}">${xs.map((x, i) => person(null, { x, y, s, pal: 'afghan', item: 'gun', flip: i % 2 === 1, legs: false, ext: 0 })).join('')}</g>`;
  // ---- A: the siege
  c.svg += `<g id="wins-a"><g id="wins-acam" transform="${camT(1, 540, 1060)}">${sky('sky', [[0, '#4a3440'], [0.5, '#c07c4c'], [0.65, '#e8b880'], [1, '#c89464']])}<circle cx="190" cy="720" r="230" fill="${u('sun')}" opacity="0.65"/>
    ${clouds('wins-acl', 5, 360, 700, 0.55)}${ART.mountains(1160, 90, '#a07458')}${ART.field(1170, '#b48a54', '#86623a')}
    ${defenders('wins-def', 985, [225, 320, 430, 545, 660, 775, 862], 0.22)}${ART.fort('wins-fa', 540, 1200, 0.8, { base: '#c4905a' })}
    ${[290, 520, 780].map((x, i) => flashM(`wins-wf${i}`, x, 950, 34) + puffM(`wins-wp${i}`, x, 945, 70)).join('')}
    ${ART.throng(-60, 1150, 1285, 2, 38, '#34222a')}${[150, 480, 930].map((x, i) => nishan(x, 1345, 0.34, `wins-an${i}`)).join('')}
    ${row('wins-ar', 6, 110, 172, 1440, FIG('sikh', 0.4), 'nihang', { item: 'spear' })}
    ${tent(80, 1500, 0.55)}${tent(1010, 1480, 0.5, '#e8f0f8')}
    ${shadow(250, 1632, 220)}${cannon('wins-kc1', 250, 1620, 0.78, false)}${shadow(850, 1802, 250)}${cannon('wins-kc2', 850, 1788, 0.9, true)}
    ${person('wins-g1', { x: 70, y: 1668, s: FIG('sikh', 0.76), pal: 'nihang', item: 'stick', pose: 'point' })}${person('wins-g2', { x: 1040, y: 1850, s: FIG('sikh', 0.88), pal: 'nihang', item: 'stick', pose: 'point', flip: true })}
    ${ART.balls(520, 1790, 0.85)}${flashM('wins-kf1', 445, 1483, 80)}${flashM('wins-kf2', 659, 1630, 90)}${puffM('wins-kp1', 460, 1480, 120)}${puffM('wins-kp2', 645, 1626, 140)}
    ${[0, 1, 2].map((i) => puffM(`wins-hit${i}`, 340 + i * 200, 1080, 110, 'dust')).join('')}</g></g>`;
  // ---- B: aftermath, in three depths (silhouettes and abandoned gear; no wounds)
  const crows = (id, n, x, y) => `<g id="${id}">${[...Array(n)].map((_, i) => `<g transform="translate(${x + i * 150 + (i % 2) * 40},${y + (i % 3) * 70})"><g class="bw" transform="scale(1,1)"><path d="M-22,0 Q-11,-13 0,0 Q11,-13 22,0 Q11,-4 0,5 Q-11,-4 -22,0Z" fill="#1a1412"/></g></g>`).join('')}</g>`;
  const gear = (x, y, k, r) => `<g transform="translate(${x},${y}) scale(${k}) rotate(${r})"><circle r="78" fill="none" stroke="#4a2e18" stroke-width="15"/><path d="M-78,0 L78,0 M0,-78 L0,78 M-55,-55 L55,55" stroke="#4a2e18" stroke-width="9"/></g>`;
  const spear = (x, y, r, k = 1) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${k})"><path d="M0,0 L0,-250" stroke="#4a3018" stroke-width="9"/><path d="M0,-296 l11,46 l-11,10 l-11,-10Z" fill="#c9ccd6" class="ol" style="stroke-width:3"/></g>`;
  const shield = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><ellipse rx="66" ry="30" fill="#5a3a24" class="ol" style="stroke-width:5"/>${[-26, 0, 26].map((d) => `<circle cx="${d}" cy="-3" r="7" fill="#b8bcc8"/>`).join('')}</g>`;
  c.svg += `<g id="wins-b" opacity="0"><g id="wins-bcam" transform="${camT(1, 540, 1150)}">${sky('skyb', [[0, '#5a4432'], [0.5, '#b08a5c'], [0.66, '#d4b482'], [1, '#a07e54']])}<circle cx="820" cy="640" r="150" fill="${u('sun')}" opacity="0.45"/>
    ${ART.fort('wins-fb', 700, 1105, 0.42, { base: '#a8805a', dark: '#6a4a30' })}${clouds('wins-bsm', 6, 760, 1060, 0.55)}
    ${ART.field(1115, '#9a7a4e', '#6e5230')}
    ${lyingHorse(190, 1218, 0.42, '#5a4432')}${lyingCamel(560, 1205, 0.4, '#66503a')}${lyingHorse(930, 1240, 0.46, '#55402e', true)}${spear(380, 1230, -14, 0.45)}${spear(760, 1250, 20, 0.4)}
    ${clouds('wins-bhz1', 4, 1220, 1300, 0.5, 'dust')}
    <g id="wins-str">${person('wins-s1', { x: 300, y: 1420, s: FIG('sikh', 0.44), pal: 'nihang', item: 'none' })}<g transform="translate(420,1352) scale(0.6)">${cot(0, 0, 1)}</g>${person('wins-s2', { x: 545, y: 1420, s: FIG('sikh', 0.44), pal: 'nihang', item: 'none' })}</g>
    ${lyingCamel(860, 1500, 0.82, '#4e3a2a')}${lyingHorse(250, 1610, 0.9, '#3a2a20')}${shield(620, 1540, 0.8)}${gear(650, 1670, 0.8, 18)}
    ${person('wins-wk1', { x: 740, y: 1750, s: FIG('sikh', 0.74), pal: 'nihang', item: 'spear' })}
    ${gear(140, 1830, 1.15, -22)}${spear(430, 1890, -26)}${spear(985, 1930, 18)}${shield(790, 1890, 1.2)}${spear(560, 1900, 8, 0.8)}
    <path d="M300,1850 q100,-40 220,12 l-14,48 q-100,-42 -214,-8Z" fill="#c8741f" class="ol" style="stroke-width:4"/>
    ${clouds('wins-bhz2', 4, 1560, 1860, 0.35, 'dust')}${crows('wins-cr', 6, 120, 600)}</g></g>`;
  // ---- C: the sickness in the camp
  const flies = (id) => `<g id="${id}">${[...Array(12)].map((_, i) => `<g transform="translate(${120 + i * 78},${1440 + (i % 5) * 80})"><g class="wfl" transform="rotate(0)"><circle cx="${14 + (i % 3) * 7}" cy="0" r="3.6" fill="#1a1412"/></g></g>`).join('')}</g>`;
  c.svg += `<g id="wins-c" opacity="0"><g id="wins-ccam" transform="${camT(1, 540, 1150)}">${sky('skyc', [[0, '#5c6c66'], [0.55, '#a8b090'], [1, '#c4bc8c']])}${clouds('wins-ccl', 4, 360, 760, 0.5)}
    ${ART.field(1160, '#a89262', '#7e6a42')}${[60, 280, 520, 760, 990].map((x, i) => tent(x, 1240 + (i % 2) * 14, 0.5, i % 2 ? '#d8d4c0' : '#e8e0cc')).join('')}
    ${tent(180, 1470, 1.05, '#e4dcc4')}${tent(900, 1450, 1.1, '#d8d4c0')}
    ${cot(430, 1410, 0.62)}${cot(670, 1420, 0.62)}
    ${person('wins-att2', { x: 560, y: 1520, s: FIG('sikh', 0.56), pal: 'nihang', item: 'none', pose: 'rest' })}
    ${cot(270, 1660, 0.95)}${cot(840, 1690, 1.0)}
    ${person('wins-att', { x: 560, y: 1790, s: FIG('sikh', 0.86), pal: 'sardar', item: 'none', pose: 'point', flip: true })}${brass(462, 1520, 'lota', 0.62, 1)}
    <g transform="translate(120,1860)"><path d="M-70,0 L70,0 M-50,-16 L50,16 M-50,16 L50,-16" stroke="#4a2a14" stroke-width="16" stroke-linecap="round"/><g id="wins-fire" class="x" transform="scale(1,1)"><path d="M-42,-8 Q-40,-80 0,-118 Q40,-80 42,-8Z" fill="#ff8a1a"/><path d="M-20,-8 Q-20,-52 0,-76 Q20,-52 20,-8Z" fill="#ffd060"/></g>${brass(0, -96, 'deg', 0.62, 0)}</g>
    ${cot(620, 1960, 1.2)}${flies('wins-fly')}<rect x="-400" y="-300" width="1880" height="2600" fill="#8a9a40" opacity="0.12"/></g></g>`;
  // ---- D: months pass, the fort still stands
  c.svg += `<g id="wins-d" opacity="0"><g id="wins-dcam" transform="${camT(1, 540, 1050)}">${sky('skyd', [[0, '#6c9cc8'], [0.55, '#e8d0a0'], [0.66, '#e8c890'], [1, '#c89c68']])}
    <g id="wins-dn" opacity="0">${sky('skyn', [[0, '#0a0e28'], [0.6, '#283058'], [1, '#1c1c34']])}${stars(50, 900)}</g>
    <g id="wins-wheel" transform="rotate(0,540,1500)"><circle cx="540" cy="520" r="150" fill="${u('sun')}"/><circle cx="540" cy="520" r="60" fill="#fff2c0"/><circle cx="540" cy="2480" r="56" fill="#eef0e0" class="ol" style="stroke-width:4"/></g>
    ${clouds('wins-dcl', 5, 380, 760, 0.65)}${ART.mountains(1160, 90, '#9a7a68')}${ART.field(1170, '#b48a54', '#86623a')}
    ${defenders('wins-def2', 928, [210, 340, 470, 610, 740, 880], 0.26)}${ART.fort('wins-fd', 540, 1190, 0.94, { base: '#c4905a' })}
    ${ART.throng(-60, 1150, 1290, 2, 38, '#34222a')}${tent(150, 1500, 0.8)}${tent(470, 1470, 0.7, '#e8f0f8')}${tent(920, 1520, 0.9)}
    ${nishan(720, 1620, 0.6, 'wins-dn1')}${row('wins-dr', 3, 150, 190, 1760, FIG('sikh', 0.74), 'nihang', { item: 'spear' })}
    <rect id="wins-dsh" x="-400" y="880" width="1880" height="1500" fill="#101430" opacity="0"/></g></g>`;
  // ---- E: Darbar Sahib, face to face
  const ripples = (y0, n, step) => [...Array(n)].map((_, i) => `<path d="M${r1(rr(-80, 1100))},${r1(y0 + i * step)} q22,-9 44,0 q22,9 44,0" fill="none" stroke="#f4fbff" stroke-width="4" stroke-linecap="round" opacity="0.65"/>`).join('');
  const refl = (cx, y, w, col) => [...Array(9)].map((_, i) => `<path d="M${r1(cx - w / 2 + rr(-20, 20) + i * 4)},${y + 14 + i * 15} L${r1(cx + w / 2 + rr(-20, 20) - i * 4)},${y + 14 + i * 15}" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${40 + i * 7} 18" opacity="${r2(0.6 - i * 0.05)}"/>`).join('');
  c.svg += `<g id="wins-e" opacity="0"><g id="wins-ecam" transform="${camT(1, 540, 900)}">${sky('skye', [[0, '#7cbcea'], [0.5, '#f4e2bc'], [1, '#f6dca4']])}<circle cx="150" cy="420" r="250" fill="${u('sun')}" opacity="0.75"/>
    ${clouds('wins-ecl', 4, 340, 600, 0.6)}${ART.bungas(1150, { k: 1.0 })}<rect x="-400" y="1150" width="1880" height="260" fill="#5f95b8"/>${ripples(1180, 14, 16)}
    ${refl(540, 1296, 520, '#e8dcc0')}<g id="wins-erg" opacity="0">${refl(540, 1296, 440, '#ffcc50')}</g>${harmandir('wins-h1', 540, 1296, 0.76)}
    ${plaza(1408, '#eee6d4', '#d2c6ac')}${ART.cypress(40, 1420, 0.9)}${ART.cypress(1042, 1420, 0.9)}
    ${nishan(130, 1470, 0.78, 'wins-nsa')}${nishan(958, 1470, 0.78, 'wins-nsb')}
    <g id="wins-phw">${shadow(330, 1690, 160)}${person('wins-ph', { x: 330, y: 1682, s: 1.08, pal: 'phula', itemA: 'sword', look: [3, 0] })}</g>
    <g id="wins-rjw">${shadow(752, 1690, 160)}${rjToon('wins-rj', { x: 752, y: 1682, s: FIG('ranjit', 1.08), look: -3 })}</g>
    ${birds('wins-ebd', 7, 150, 520, 0.6)}</g></g>`;
  // ---- G: the gold leaf rises over Harmandir Sahib
  const specks = [...Array(26)].map((_, i) => `<circle id="wins-sk${i}" cx="${220 + i * 26}" cy="${1530 - (i % 5) * 50}" r="${3 + (i % 3) * 2}" fill="#ffe08a" opacity="0"/>`).join('');
  c.svg += `<g id="wins-g" opacity="0"><g id="wins-gcam" transform="${camT(1, 540, 1150)}">${sky('skyg', [[0, '#4a6aa4'], [0.45, '#f2cc94'], [1, '#f8e4b8']])}<circle cx="540" cy="900" r="620" fill="${u('glow')}" opacity="0.55"/>
    ${clouds('wins-gcl', 4, 340, 600, 0.55)}${ART.bungas(1380, { k: 0.9 })}<rect x="-400" y="1380" width="1880" height="900" fill="#4f86ac"/>${ripples(1420, 20, 30)}
    ${refl(540, 1560, 760, '#efe4c8')}<g id="wins-grg" opacity="0">${refl(540, 1560, 660, '#ffc844')}</g>${harmandir('wins-h2', 540, 1560, 1.14)}${specks}${sparkle('wins-gs0', 540, 640, 1.2)}${sparkle('wins-gs1', 260, 1120, 0.9)}${sparkle('wins-gs2', 830, 1050, 1.0)}</g></g>`;
  // ---- R: the jatha rides out of the city gate (43 riders), Nishan Sahibs, the bronze gun among them
  const rrow = (k, y, s, n, x0, dx, extra = '') => `<g id="wins-r${k}">${[0.12, 0.45, 0.78].map((q, i) => nishan(r1(x0 + q * n * dx + dx * 0.5), y - 4, s * 1.15, `wins-rn${k}${i}`)).join('')}${extra}${ART.army(`wins-ro${k}`, [[y, s, n, x0, dx]], { mounted: true, pal: 'nihang' })}</g>`;
  const cityGate = `<g><rect x="-140" y="700" width="470" height="580" fill="url(#${c.id}-brick)" class="ol"/><path d="M20,1280 L20,990 Q100,860 180,990 L180,1280Z" fill="#2a160c" class="ol"/><path d="M-2,1280 L-2,984 Q100,826 202,984 L202,1280" fill="none" stroke="#e0b070" stroke-width="16"/>
    ${[...Array(5)].map((_, i) => `<path d="M${-130 + i * 94},700 l0,-42 q27,-30 54,0 l0,42Z" fill="url(#${c.id}-brick)" class="ol" style="stroke-width:4"/>`).join('')}</g>`;
  c.svg += `<g id="wins-r" opacity="0"><g id="wins-rcam" transform="${camT(1, 540, 1250)}">${sky('skyr', [[0, '#6ca4d8'], [0.55, '#f2dcac'], [1, '#e8c488']])}<circle cx="900" cy="520" r="260" fill="${u('sun')}" opacity="0.75"/>
    ${clouds('wins-rcl', 4, 340, 640, 0.55)}${ART.bungas(1120, { k: 0.8 })}${ART.field(1170, '#c29c62', '#94743e')}${cityGate}${nishan(330, 1200, 0.5, 'wins-rgn')}
    ${rrow(0, 1252, 0.27, 13, -1000, 150)}${clouds('wins-rd0', 4, 1240, 1280, 0.55, 'dust')}
    ${rrow(1, 1370, 0.36, 11, -1150, 200)}${clouds('wins-rd1', 4, 1360, 1400, 0.5, 'dust')}
    ${rrow(2, 1520, 0.47, 10, -1350, 265)}
    ${rrow(3, 1730, 0.62, 8, -1500, 345)}
    <g id="wins-rl">${flank('wins-rfk', [[20, 1850, 0.68], [940, 1860, 0.7]])}${nishan(150, 1900, 0.95, 'wins-rln')}${ART.mounted('wins-rak', 470, 1925, 0.78, { pal: 'phula', pose: 'swordUp', coat: '#e2dacb', coatD: '#b2a696', mane: '#5a5048', kind: 'akali' })}</g>
    ${dusts('wins-rp', [[120, 1760], [420, 1900], [760, 1750], [960, 1900], [260, 1560], [800, 1540]], 130)}</g></g>`;
  // ---- K: the Akali gun
  const KX = 730, KY = 1200, KS = 0.68, KBX = r1(KX + 190 * KS);
  c.svg += `<g id="wins-k" opacity="0"><g id="wins-kcam" transform="${camT(1, 540, 1150)}">${sky('skyk', [[0, '#4a3030'], [0.5, '#c47444'], [0.66, '#eab478'], [1, '#c48c58']])}<circle cx="170" cy="760" r="210" fill="${u('sun')}" opacity="0.65"/>
    ${clouds('wins-kcl', 5, 360, 720, 0.55)}${ART.field(1170, '#ac8450', '#7e5c34')}${ART.fort('wins-fk', KX, KY, KS, { base: '#c4905a' })}
    ${dusts('wins-kh', [[KBX, 1060], [KBX - 60, 1150], [KBX + 60, 1180]], 140)}
    ${ART.throng(-60, 640, 1300, 2, 38, '#34222a')}
    ${shadow(190, 1556, 130)}${person('wins-kph', { x: 170, y: 1548, s: 0.98, pal: 'phula', itemA: 'none', item: 'sword', pose: 'rest' })}
    ${person('wins-kn1', { x: 520, y: 1520, s: FIG('sikh', 0.9), pal: 'nihang', item: 'stick', pose: 'point' })}
    ${shadow(340, 1760, 360)}${cannon('wins-cn', 330, 1745, 1.28, false, true)}
    ${person('wins-kn2', { x: 905, y: 1840, s: FIG('sikh', 1.1), pal: 'nihang', item: 'sword' })}${ART.balls(700, 1880, 1.1)}
    ${flashM('wins-fl', 668, 1500, 120)}${puffM('wins-cd', 680, 1490, 190)}${puffM('wins-cd2', 380, 1640, 200, 'dust')}
    <circle id="wins-ball" cx="650" cy="1510" r="30" fill="#2a2018" stroke="#ffe8b0" stroke-width="5" opacity="0"/>
    <g id="wins-ktr"><path id="wins-trail" d="M650,1510 Q780,1240 ${KBX},1062" fill="none" stroke="#fff0c0" stroke-width="10" stroke-linecap="round" stroke-dasharray="200 900" stroke-dashoffset="200" opacity="0"/></g></g></g>`;
  // ---- L: the charge, left to right, in depth
  const LX = 660, LY = 1230, LS = 0.84;
  const crow = (k, y, s, n, x0, dx, o = {}) => `<g id="wins-c${k}"><g id="wins-cb${k}">${[...Array(n)].map((_, i) => person(`wins-c${k}p${i}`, { x: r1(x0 + i * dx), y: r1(y + (i % 2) * 10), s, pal: 'nihang', item: i % 3 === 2 ? 'spear' : 'sword', pose: i % 2 ? 'guard' : 'swordUp', p: i % 3 === 1 ? { turban: '#f0902a', turbanD: '#c86a10', farla: '#1d3a8f' } : undefined, ...o })).join('')}</g></g>`;
  c.svg += `<g id="wins-l" opacity="0"><g id="wins-lcam" transform="${camT(1, 540, 1150)}">${sky('skyl', [[0, '#4a2c28'], [0.55, '#cc7640'], [1, '#e8ac70']])}${clouds('wins-lcl', 6, 360, 900, 0.65)}
    ${ART.field(1200, '#a87c48', '#7a562e')}${ART.fort('wins-fl2', LX, LY, LS, { base: '#c4905a', gate: false })}
    ${dusts('wins-ld', [[200, 1300], [520, 1320], [780, 1290], [140, 1480], [520, 1500], [880, 1470], [300, 1740], [760, 1760]], 130)}
    ${nishan(60, 1330, 0.4, 'wins-ln0')}${crow(0, 1318, FIG('sikh', 0.34), 7, -520, 150)}
    ${nishan(330, 1480, 0.55, 'wins-ln1')}${crow(1, 1475, FIG('sikh', 0.47), 6, -600, 210)}
    ${crow(2, 1665, FIG('sikh', 0.63), 4, -640, 300)}
    <g id="wins-lk">${shadow(250, 1900, 170)}${person('wins-lph', { x: 250, y: 1890, s: 0.82, pal: 'phula', item: 'sword', pose: 'swordUp' })}</g></g></g>`;
  // ---- M: Multan fateh
  c.svg += `<g id="wins-m" opacity="0"><g id="wins-mcam" transform="${camT(1, 540, 1000)}">${sky('skym', [[0, '#35509a'], [0.5, '#f0a860'], [1, '#f8d494']])}<circle cx="540" cy="900" r="620" fill="${u('sun')}" opacity="0.6"/>
    ${clouds('wins-mcl', 5, 340, 640, 0.6)}${ART.field(1260, '#a87c48', '#7a562e')}${ART.fort('wins-fm', 320, 1300, 1.04, { base: '#c4905a' })}
    <g id="wins-nsr">${nishan(518, 1252, 0.88, 'wins-ns2')}</g>
    ${ART.throng(-60, 1150, 1360, 2, 40, '#2a1c2a')}
    ${row('wins-ch1', 6, 80, 186, 1560, FIG('sikh', 0.52), 'nihang', { pose: 'swordUp' })}
    ${row('wins-ch2', 4, 120, 280, 1810, FIG('sikh', 0.74), 'nihang', { pose: 'swordUp' })}
    ${petals('wins-mpt', 40, 0, 1080, -600, 200)}</g></g>`;

  // ================ timeline ================
  c.s('wind', 0, 0.1, { bed: 1, dur: la, fo: 1 }); c.s('drums', 0.2, 0.14, { bed: 1, dur: c.D - 0.2, fo: 1.2 });
  // A siege
  c.cam(0, la, [1.12, 540, 1000], [1.0, 540, 1090], 'sine.inOut', '#wins-acam');
  drift(c, '#wins-acl', 0, 90, 0, la); [0, 1, 2].forEach((i) => c.wave(`#wins-an${i}`, i * 0.1, la));
  let g = 0;
  for (let t = Math.max(0.9, gr - 0.3); t < la - 0.9; t += 0.95, g++) {
    const n = g % 2 ? 2 : 1, wf = g % 3;
    c.pop(`#wins-kf${n}`, t, 1.4); c.puff(`#wins-kp${n}`, t + 0.04, 1.4, 1.5, 0.75); c.s('cannon', t, 0.2); c.kick(t, 6);
    c.mv(`#wins-kc${n}-br`, t, 0.1, [0, 0], [-18, 5], 'power2.out'); c.mv(`#wins-kc${n}-br`, t + 0.1, 0.4, [-18, 5], [0, 0], 'power1.inOut');
    c.puff(`#wins-hit${wf}`, t + 0.32, 1.1, 1.2, 0.8); c.s('stone', t + 0.34, 0.13);
    c.pop(`#wins-wf${(g + 1) % 3}`, t + 0.5, 1.3); c.puff(`#wins-wp${(g + 1) % 3}`, t + 0.52, 1.2, 1.4, 0.7); c.s('musket', t + 0.5, 0.1);
  }
  c.k('मुल्तान|1818', 0.35, nb - 0.1);
  c.k('नवाब मुज़फ़्फ़र ख़ान|के क़िले पर घेरा', nb, skt - 0.25, { size: 56 });
  c.k('मुक़ाबला सख़्त|भारी नुक़सान', skt, la - 0.15);
  // B aftermath
  wipe(c, '#wins-b', la - 0.3, 0.55); c.hide('#wins-a', la + 0.27);
  const bd = bm - la + 0.4;
  c.cam(la - 0.3, bd, [1.14, 460, 1180], [1.04, 620, 1200], 'sine.inOut', '#wins-bcam');
  drift(c, '#wins-bsm', la, 70, -20, bd); drift(c, '#wins-bhz1', la, -90, 0, bd); drift(c, '#wins-bhz2', la, 120, 0, bd);
  c.mv('#wins-cr', la, bd, [0, 0], [-170, 60], 'none'); flap(c, '#wins-cr', la, bd);
  c.mv('#wins-str', la, bd, [-30, 0], [120, 0], 'none'); c.run('#wins-s1', la, bd - 0.2, 0.34, 8); c.run('#wins-s2', la + 0.17, bd - 0.4, 0.34, 8);
  c.mv('#wins-wk1', la, bd, [50, 0], [-80, 0], 'none'); c.run('#wins-wk1', la, bd - 0.2, 0.38, 7); c.at('#wins-wk1 .hdr', la + 0.2, 0.8, 'translate(0,0) rotate(0)', 'translate(0,12) rotate(-7)', 'power2.inOut');
  c.s('deep', la, 0.24);
  c.k('इतनी तबाही…', la, gd - 0.1);
  c.k('घोड़े और ऊँट भी', gd, bm - 0.25);
  // C sick camp
  wipe(c, '#wins-c', bm - 0.45, 0.5); c.hide('#wins-b', bm + 0.07);
  const cd = mh - bm + 0.5;
  c.cam(bm - 0.45, cd, [1.02, 540, 1160], [1.14, 520, 1220], 'sine.inOut', '#wins-ccam');
  c.cycle('#wins-fly .wfl', bm - 0.4, cd, 34, 0.12); c.flick('#wins-fire', bm - 0.4, cd);
  drift(c, '#wins-ccl', bm, 60, 0, cd);
  c.mv('#wins-att2', bm, cd - 0.3, [-40, 0], [60, 0], 'none'); c.run('#wins-att2', bm, cd - 0.4, 0.34, 8);
  c.pose('#wins-att', bm + 0.3, 0.5, 'guard'); c.pose('#wins-att', bm + 1.2, 0.5, 'point');
  c.k('फ़ौज में बीमारी', bm - 0.1, mh - 0.2);
  // D months
  c.cut('#wins-c', '#wins-d', mh - 0.14, { quiet: 1, k: 6 });
  const dd = kj - mh + 0.1;
  c.cam(mh - 0.14, dd, [1.0, 540, 1050], [1.13, 540, 1010], 'sine.inOut', '#wins-dcam');
  c.at('#wins-wheel', mh - 0.1, dd, 'rotate(0,540,1500)', 'rotate(1080,540,1500)', 'none');
  const day = dd / 3;
  [0, 1, 2].forEach((i) => { const t = mh - 0.1 + i * day; c.fi('#wins-dn', t + day * 0.24, day * 0.2, 1); c.fi('#wins-dsh', t + day * 0.24, day * 0.2, 0.42); c.j(`tl.to(["#wins-dn","#wins-dsh"],{opacity:0,duration:${r2(day * 0.2)}},${r2(t + day * 0.66)});`); });
  drift(c, '#wins-dcl', mh, 420, 0, dd, 0, 'none'); c.wave('#wins-dn1', mh, dd);
  c.s('whirr', mh + 0.2, 0.2); c.s('wind', mh, 0.14, { bed: 1, dur: dd, fo: 0.6 });
  c.k('महीने बीतते गए…', mh, kn - 0.1);
  c.k('क़िला नहीं टूटा', kn, kj - 0.15, { size: 84 }); c.s('deep', kn, 0.3);
  // E, F Darbar Sahib
  c.iris('#wins-e', kj - 0.2, 540, 1000, 0.7); c.hide('#wins-d', kj + 0.55);
  c.cam(kj - 0.2, md - kj, [1.0, 540, 900], [1.0, 540, 1080], 'sine.inOut', '#wins-ecam');
  c.wave('#wins-nsa', kj, c.D - kj); c.wave('#wins-nsb', kj + 0.2, c.D - kj); c.mv('#wins-ebd', kj, sf - kj, [0, 0], [820, -150], 'none'); flap(c, '#wins-ebd', kj, tm - kj); drift(c, '#wins-ecl', kj, 100, 0, sf - kj);
  const wk = Math.max(1.6, md - kj - 0.2);
  c.mv('#wins-rjw', kj - 0.2, wk, [430, 0], [0, 0], 'sine.out'); c.run('#wins-rj', kj - 0.2, wk - 0.1, 0.24, 14);
  c.mv('#wins-phw', kj + 0.2, wk - 0.4, [-250, 0], [0, 0], 'sine.out'); c.run('#wins-ph', kj + 0.2, wk - 0.5, 0.24, 12);
  c.k('दरबार साहिब', dp, md - 0.1);
  c.pose('#wins-rj', md, 0.5, 'namaste'); c.pose('#wins-ph', md + 0.2, 0.5, 'namaste');
  c.at('#wins-rj .up', md + 0.3, 0.7, 'rotate(0)', 'rotate(-9)', 'power2.inOut');
  c.cam(md - 0.1, Math.max(1.2, ak - md + 0.2), [1.0, 540, 1080], [1.3, 540, 1330], 'sine.inOut', '#wins-ecam');
  c.k('महाराजा ने|मदद माँगी', md, ak - 0.1);
  c.pose('#wins-ph', ak, 0.45, 'decree'); c.mouth('#wins-ph', ak + 0.15, 'O'); c.mouth('#wins-ph', dsp - 0.2, 'N'); c.s('deep', ak, 0.22);
  c.at('#wins-rj .up', ak + 0.2, 0.7, 'rotate(-9)', 'rotate(0)', 'power2.inOut');
  c.cam(kr, Math.max(1.4, dsp - kr - 0.2), [1.3, 540, 1330], [1.2, 540, 940], 'sine.inOut', '#wins-ecam');
  c.k('ख़ालसा राज का घर', kr, hm - 0.1);
  c.k('हरिमंदर साहिब|सोने का हो', hm, dsp - 0.15, { gold: 1 });
  // G gold
  c.iris('#wins-g', dsp - 0.15, 540, 1000, 0.65); c.hide('#wins-e', dsp + 0.55);
  c.cam(dsp - 0.15, tm - dsp + 0.2, [1.04, 540, 1180], [1.16, 540, 940], 'sine.inOut', '#wins-gcam');
  const gt = Math.max(1.8, tm - dsp - 0.55);
  c.j(`tl.fromTo("#wins-h2-gc",{attr:{y:-300,height:0}},{attr:{y:-840,height:540},duration:${r2(gt)},ease:"power1.inOut",immediateRender:false},${r2(dsp + 0.35)});`);
  c.fi('#wins-grg', dsp + 0.6, gt, 1);
  [...Array(26)].forEach((_, i) => { const t = dsp + 0.4 + i * (gt / 28); c.fi(`#wins-sk${i}`, t, 0.2); c.mv(`#wins-sk${i}`, t, 1.5, [0, 0], [r1(rr(-50, 50)), -r1(rr(240, 540))], 'power1.out'); c.fo(`#wins-sk${i}`, t + 0.95, 0.55); });
  [0, 1, 2].forEach((i) => c.pop(`#wins-gs${i}`, dsp + 0.35 + gt * (0.5 + i * 0.2), 1.4));
  c.s('swell', dsp + 0.4, 0.2); c.s('shing', vk, 0.28); c.s('sparkle', dsp + 0.35 + gt * 0.7, 0.2);
  drift(c, '#wins-gcl', dsp, 70, 0, tm - dsp);
  c.k('दरबार साहिब पर|सोने का वर्क', dsp + 0.1, tm - 0.15, { gold: 1 });
  // H back at the meeting, now golden
  c.cut('#wins-g', '#wins-e', tm - 0.12, { quiet: 1, k: 6 });
  c.j(`tl.set("#wins-h1-gc",{attr:{y:-840,height:540}},${r2(tm - 0.15)});tl.set("#wins-erg",{opacity:1},${r2(tm - 0.15)});`);
  c.cam(tm - 0.12, mm - tm + 0.1, [1.16, 520, 1290], [1.26, 480, 1320], 'sine.inOut', '#wins-ecam');
  c.pose('#wins-ph', tm - 0.1, 0.01, 'decree'); c.mouth('#wins-ph', tm, 'O'); c.mouth('#wins-ph', mm - 0.25, 'N');
  c.pose('#wins-ph', aj, 0.35, 'point'); c.s('unsheath', aj, 0.18);
  c.k('आज ही मुल्तान!', aj - 0.1, mm - 0.12, { size: 84 });
  c.pose('#wins-ph', mm - 0.05, 0.4, 'namaste'); c.pose('#wins-rj', mm - 0.1, 0.35, 'namaste');
  c.at('#wins-rj .hdr', mm, 0.45, 'translate(0,0) rotate(0)', 'translate(0,14) rotate(-8)', 'power2.inOut'); c.at('#wins-rj .up', mm, 0.55, 'rotate(0)', 'rotate(-10)', 'power2.inOut'); c.face('#wins-rj', mm + 0.2, 'C');
  c.cam(mm, 1.1, [1.26, 480, 1320], [1.08, 540, 1180], 'sine.inOut', '#wins-ecam'); c.s('swell', mm, 0.2);
  const rs = r2(mm + 1.05);
  c.k('महाराजा मान गए', mm, rs - 0.05, { gold: 1 });
  // R the ride out
  c.cut('#wins-e', '#wins-r', rs, { k: 12, vol: 0.5 });
  const rd = Math.max(2.4, ut - 1.15 - rs);
  const ke = r2(rs + rd);
  [[0, 330, 6, 0.2], [1, 440, 9, 0.18], [2, 560, 12, 0.17], [3, 720, 16, 0.16]].forEach(([k, dx, b, per], i) => {
    c.mv(`#wins-r${k}`, rs, rd + 0.2, [0, 0], [dx, 0], 'none'); c.bob(`#wins-ro${k}-b0`, rs + i * 0.05, rd, b, per); c.gallop(`#wins-ro${k}-r0`, rs + i * 0.04, rd);
    [0, 1, 2].forEach((j) => c.wave(`#wins-rn${k}${j}`, rs + j * 0.11, rd));
  });
  c.mv('#wins-rl', rs, rd + 0.2, [-140, 0], [360, 0], 'none'); c.bob('#wins-rak-p', rs, rd, 14, 0.16); c.gallop('#wins-rak', rs, rd); flankRun(c, 'wins-rfk', 2, rs, rd); c.wave('#wins-rln', rs, rd); c.wave('#wins-rgn', rs, rd);
  drift(c, '#wins-rd0', rs, -120, 0, rd); drift(c, '#wins-rd1', rs, -180, 0, rd); drift(c, '#wins-rcl', rs, 50, 0, rd);
  dustLoop(c, 'wins-rp', 6, rs, ke + 0.2, 0.22, 1.6, 0.75);
  c.cam(rs, rd, [1.0, 540, 1250], [1.09, 560, 1300], 'sine.inOut', '#wins-rcam'); c.hold(rs, ke, 4);
  c.s('gallop', rs, 0.34, { dur: rd + 0.2, fo: 0.4 }); c.s('column', rs, 0.26, { bed: 1, dur: Math.min(11.8, rd), fo: 0.6 }); c.s('gallop', rs + 0.35, 0.18, { bed: 1, dur: rd - 0.35, fo: 0.5 }); c.s('yell', rs + 0.2, 0.14, { dur: rd - 0.2, fo: 0.4 }); c.s('neigh', rs + 1.0, 0.18);
  c.k('जत्था मुल्तान की ओर', rs + 0.15, Math.min(ke - 0.1, sf - 0.05));
  // K the gun
  wipe(c, '#wins-k', ke - 0.2, 0.45); c.hide('#wins-r', ke + 0.27);
  const kd = ch - ke + 0.4;
  c.cam(ke - 0.2, ut - ke + 0.2, [1.22, 420, 1450], [1.0, 540, 1150], 'sine.inOut', '#wins-kcam');
  drift(c, '#wins-kcl', ke, 70, 0, akk - ke);
  c.pose('#wins-kn1', ke + 0.2, 0.35, 'guard'); c.pose('#wins-kn1', ke + 0.8, 0.35, 'point');
  c.pose('#wins-kph', ut - 0.7, 0.35, 'swordUp'); c.s('unsheath', ut - 0.7, 0.24);
  c.k('सिर्फ़ अकाली|चला सकते थे', sf, ut - 0.1);
  const fire = r2(Math.max(ut + 0.1, ch - 0.42)), hit = r2(fire + 0.38);
  c.pose('#wins-kph', fire - 0.16, 0.15, 'point', 'power3.in'); c.mouth('#wins-kph', fire - 0.1, 'O');
  c.pop('#wins-fl', fire, 1.7); c.puff('#wins-cd', fire + 0.04, 2.0, 1.8); c.puff('#wins-cd2', fire + 0.08, 1.8, 1.7, 0.8);
  c.s('cannon', fire, 0.56); c.shake(fire, 22); c.ring(fire + 0.02, 668, 1500, 900, '#ffd9a0', 34, 0.6);
  c.mv('#wins-cn-br', fire, 0.09, [0, 0], [-38, 9], 'power2.out'); c.mv('#wins-cn-br', fire + 0.1, 0.55, [-38, 9], [0, 0], 'power1.inOut');
  c.j(`tl.set(["#wins-ball","#wins-trail"],{opacity:1},${fire});tl.fromTo("#wins-ball",{attr:{cx:650,cy:1510,r:30}},{attr:{cx:${KBX},cy:1062,r:10},duration:0.38,ease:"power1.out",immediateRender:false},${fire});tl.fromTo("#wins-trail",{attr:{"stroke-dashoffset":200}},{attr:{"stroke-dashoffset":-560},duration:0.42,ease:"power1.out",immediateRender:false},${fire});tl.set(["#wins-ball","#wins-trail"],{opacity:0},${r2(hit + 0.05)});`);
  ART.fortBreak(c, 'wins-fk', hit);
  [0, 1, 2].forEach((i) => c.puff(`#wins-kh${i}`, hit + i * 0.07, 1.9, 1.9, 0.95)); c.s('brick', hit, 0.52); c.s('quake', hit, 0.24, { dur: 2.4, fo: 1 }); c.shake(hit, 24); c.ring(hit, KBX, 1080, 800, '#ffe8c0', 30, 0.55);
  c.cam(fire + 0.04, 0.55, [1.0, 540, 1150], [1.12, 575, 1125], 'power2.out', '#wins-kcam');
  c.k('दीवार चीर दी!', hit, akk - 0.15, { size: 88 });
  // L the charge
  c.cut('#wins-k', '#wins-l', akk - 0.1, { k: 12 });
  c.j(`tl.set("#wins-fl2-ok",{opacity:0},0);tl.set("#wins-fl2-br",{opacity:1},0);tl.set("#wins-fl2-rub",{opacity:1},0);`);
  const ld = mf - akk + 0.2;
  [[0, 7, 430, 0.15], [1, 6, 560, 0.16], [2, 4, 720, 0.17]].forEach(([k, n, dx, per], j) => {
    c.mv(`#wins-c${k}`, akk - 0.1, ld, [0, 0], [dx, 0], 'none');
    [...Array(n)].forEach((_, i) => jog(c, `#wins-c${k}p${i}`, akk - 0.1 + ((i * 3 + j) % 5) * 0.045, ld - 0.2, { per: per + 0.04 + (i % 3) * 0.008, a: 13, bob: 5 + j, arm: i % 2 ? null : 'A' }));
  });
  c.mv('#wins-lk', akk - 0.1, ld, [-120, 0], [430, 0], 'none'); jog(c, '#wins-lph', akk - 0.1, ld, { per: 0.22, a: 14, bob: 8 }); c.mouth('#wins-lph', akk, 'O');
  c.wave('#wins-ln0', akk, ld); c.wave('#wins-ln1', akk, ld); drift(c, '#wins-lcl', akk, -100, 0, ld);
  dustLoop(c, 'wins-ld', 8, akk - 0.1, mf, 0.16, 1.6, 0.75);
  c.cam(akk - 0.1, ld, [1.0, 540, 1150], [1.12, 620, 1230], 'sine.inOut', '#wins-lcam'); c.hold(akk, mf, 7);
  c.s('yell', akk, 0.34, { dur: ld + 0.3, fo: 0.5 }); c.s('nagara', akk, 0.45); c.s('nagara', W('अकाल, अकाल') + 0.55, 0.36); c.s('charge', tt - 0.1, 0.2); c.s('clang', tt + 0.35, 0.22); c.s('slash', tt + 0.6, 0.2);
  c.k('अकाल! अकाल!', akk, tt - 0.08, { gold: 1, size: 86 });
  c.k('अकाली टूट पड़े', tt, mf - 0.15);
  // M fateh
  c.iris('#wins-m', mf - 0.2, 540, 900, 0.6); c.hide('#wins-l', mf + 0.45);
  c.j(`tl.set("#wins-fm-ok",{opacity:0},0);tl.set("#wins-fm-br",{opacity:1},0);tl.set("#wins-fm-rub",{opacity:1},0);tl.set("#wins-nsr",{x:0,y:640},0);`);
  c.mv('#wins-nsr', mf - 0.1, Math.max(1.1, ft - mf + 0.3), [0, 640], [0, 0], 'power2.out'); c.wave('#wins-ns2', mf, c.D - mf);
  c.cam(mf - 0.2, c.D - mf + 0.2, [1.14, 540, 1160], [1.0, 540, 990], 'sine.inOut', '#wins-mcam');
  ['#wins-ch1', '#wins-ch2'].forEach((s, i) => c.j(`tl.fromTo("${s}",{y:0},{y:-18,duration:0.26,ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor((c.D - mf) / 0.26))},immediateRender:false},${r2(mf + i * 0.13)});`));
  drift(c, '#wins-mpt', mf, 30, 1700, c.D - mf + 0.3, 0, 'none'); drift(c, '#wins-mcl', mf, 50, 0, c.D - mf);
  c.s('swell', mf, 0.24); c.s('nagara', ft, 0.45); c.s('yell', mf + 0.2, 0.2, { dur: c.D - mf - 0.2, fo: 0.8 }); c.ring(ft, 540, 760, 1000, '#ffd9a0', 30, 0.8);
  c.k('मुल्तान फ़तह!', mf, c.D, { gold: 1, size: 90 });
};

SC.nowshera = (c) => {
  // v8: a real map -> the broken bridge of boats -> Nalua and Sher Singh cross on horseback -> the small fort of Jahangira ringed on
  // ALL sides -> 500 Akalis cross, everyone mounted, water over the horses' legs -> the Maharaja with the army -> the ring breaks ->
  // the Ghazi gun position -> the night council -> the ardas -> the advance -> guns on the hilltop -> the plea -> the anger ->
  // faith in the ardas -> he rides.
  const W = c.W;
  const pul = W('पुल'), tod = W('तोड़ दिए'), kh = W('कहते हैं'), hari = W('हरि सिंह'), dar = W('दरिया पार'), jah = W('जहांगीरा'), sie = W('अफ़ग़ानों ने क़िला'), news = W('ख़बर'),
    five = W('पाँच'), mr = W('महाराजा रणजीत सिंह समेत'), flee = W('और ग़ाज़ी भाग'), nm = W('ग़ाज़ियों ने नौशेरा'), sk = W('सिखों के'), sug = W('सुझाव'), raat = W('आज रात'),
    war = W('वरना'), sab = W('सबने'), gk = W('अकाली जी ने गुरु'), after = W('अरदास के बाद'), tab = W('तभी'), choti = W('पहाड़ी'), bin = W('महाराजा ने बिनती'), ruko = W('हमारा तोपख़ाना'),
    laal = W('अकाली जी ग़ुस्से'), dur = W('ਦੂਰ'), sham = W('ਸ਼ਮਸ਼ੀਰ'), main = W('मैं अरदास करके'), tpz = W('तोपों से ज़्यादा'), be = W('इस अरदास की'), jeet = W('अब जीतकर');
  const AFP = (i) => (i % 3 === 2 ? { turban: '#e8e0d0', turbanD: '#bcb09a', robe: '#6a4a30' } : i % 3 === 1 ? { turban: '#4a5a6a', turbanD: '#2a3a4a', robe: '#55604a' } : undefined);
  const afg = (id, xs, y, s, o = {}) => `<g id="${id}"><g id="${id}b">${xs.map((x, i) => person(`${id}p${i}`, { x, y: y + (i % 2) * 9, s, pal: 'afghan', item: o.item || (i % 2 ? 'gun' : 'sword'), pose: o.pose || (i % 3 === 0 ? 'guard' : 'rest'), flip: o.flip ? o.flip(x) : x > 540, p: AFP(i) })).join('')}</g></g>`;
  const ripples = (y0, n, step) => [...Array(n)].map((_, i) => `<path d="M${r1(rr(-100, 1100))},${r1(y0 + i * step)} q22,-10 44,0 q22,10 44,0" fill="none" stroke="#e8f4f8" stroke-width="4" stroke-linecap="round" opacity="0.65"/>`).join('');
  const hills = (n, y) => `${ART.mountains(y - 40, 300, '#8e90ac', '#eef0f6')}${ART.mountains(y + 20, 170, '#8a6e5c')}`;
  // ---- 1: the map
  const M = ART.map('ns-mp', PROJ + '/work/v8/ref-dl/ne_10m_rivers.geojson', [70.6, 75.4, 30.7, 34.9], [60, 500, 960, 1000], { Indus: 16, Kabul: 10, Jhelum: 8, Chenab: 8, Ravi: 7, Sutlej: 8, Beas: 5, Swat: 5 });
  const pin = (id, lon, lat, name, dx, dy, k = 27) => { const [x, y] = M.pt(lon, lat); return `<g id="${id}"><circle cx="${x}" cy="${y}" r="9" fill="#a8141c" stroke="${OL}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="3" fill="#ffd36a"/><text x="${r1(x + dx)}" y="${r1(y + dy)}" text-anchor="middle" font-family="Mukta,sans-serif" font-weight="600" font-size="${k}" fill="#2b1a14" stroke="#f6e8c2" stroke-width="6" paint-order="stroke">${name}</text></g>`; };
  const [ax, ay] = M.pt(72.24, 33.86), [lx, ly] = M.pt(74.31, 31.55), [nx, ny] = M.pt(71.98, 34.01);
  const mboats = [...Array(6)].map((_, i) => { const x = r1(ax - 40 + i * 16), y = r1(ay + 6 - i * 2.4); return `<g id="ns-mb${i}" transform="translate(${x},${y}) rotate(0)"><path d="M-8,-12 L8,-12 L6,12 L-6,12Z" fill="#6a4424" stroke="${OL}" stroke-width="2"/><rect x="-9" y="-3" width="18" height="6" fill="#c89458" stroke="${OL}" stroke-width="1.5"/></g>`; }).join('');
  const route = `M${lx},${ly} C${r1(lx - 130)},${r1(ly - 130)} ${r1(ax + 260)},${r1(ay + 200)} ${r1(ax + 66)},${r1(ay + 22)}`;
  c.svg += `<g id="ns-1"><rect width="1080" height="1920" fill="#2a1a12"/>${[...Array(13)].map((_, i) => `<path d="M-100,${i * 160} Q540,${i * 160 + 30} 1180,${i * 160 - 10}" stroke="#3a261a" stroke-width="26" fill="none"/>`).join('')}
    <g id="ns-mcam" transform="${camT(1, 540, 1000)}">${M.svg}
    <path id="ns-rt" d="${route}" fill="none" stroke="#1f3a9a" stroke-width="12" stroke-linecap="round" stroke-dasharray="900" stroke-dashoffset="900"/>
    ${mboats}${pin('ns-p5', 74.87, 31.63, 'अमृतसर', -34, -22, 34)}${pin('ns-p4', 74.31, 31.55, 'लाहौर', -50, 42, 34)}${pin('ns-p1', 71.58, 34.01, 'पेशावर', -22, -20)}${pin('ns-p2', 71.98, 34.01, 'नौशेरा', 8, -34)}${pin('ns-p3', 72.24, 33.77, 'अटक', 50, 30)}</g></g>`;
  // ---- 2: the bridge of boats is cut
  // v9: a real pontoon bridge, in depth from the near bank to Attock fort: nine boats side by side with their bows upstream (left),
  // a plank deck with rails across them (each boat carries its own piece, so the deck breaks when the boats part), cables to stakes
  // on both banks and anchor lines
  const BP = (t) => { const q = Math.max(-0.2, t) < 0 ? t : Math.pow(t, 1.2); return { x: r1(790 - 540 * q), y: r1(1156 + 429 * (t < 0 ? t : Math.pow(t, 1.3))), k: r2(0.36 + 0.64 * q) }; };
  const deckPiece = (P, Q, C) => {
    const e = (p, s) => [r1(p.x + s * 76 * p.k - C.x), r1(p.y - 24 * p.k - C.y)], a = e(P, -1), b = e(P, 1), d = e(Q, -1), f = e(Q, 1), L = (u1, v, t) => r1(u1 + (v - u1) * t);
    const planks = [0.25, 0.5, 0.75].map((t) => `M${L(a[0], d[0], t)},${L(a[1], d[1], t)} L${L(b[0], f[0], t)},${L(b[1], f[1], t)}`).join(' ');
    const rail = (p0, p1) => { const h0 = r1(34 * P.k), h1 = r1(34 * Q.k); return `<path d="M${p0[0]},${p0[1]} l0,${-h0} M${L(p0[0], p1[0], 0.5)},${L(p0[1], p1[1], 0.5)} l0,${-r1((h0 + h1) / 2)}" stroke="#3a2410" stroke-width="${r1(2 + 6 * C.k)}"/><path d="M${p0[0]},${r1(p0[1] - h0)} L${p1[0]},${r1(p1[1] - h1)}" stroke="#c89458" stroke-width="${r1(2 + 5 * C.k)}" fill="none"/>`; };
    return `<path d="M${a} L${b} L${f} L${d}Z" fill="#b8854c" class="ol" style="stroke-width:${r1(1.5 + 2.5 * C.k)}"/><path d="${planks}" stroke="#6a4424" stroke-width="${r1(1 + 3 * C.k)}"/>${rail(a, d)}${rail(b, f)}`;
  };
  const BN = 9, bh = 0.5 / (BN - 1);
  const BC = [...Array(BN)].map((_, i) => BP(i / (BN - 1)));
  const pontoon = (k) => `<g transform="scale(${k})"><ellipse cx="-14" cy="32" rx="172" ry="12" fill="#14303c" opacity="0.45"/><path d="M-182,-30 Q-160,-22 -128,-22 L122,-22 L138,-14 L112,30 L-98,30 Q-152,20 -182,-30Z" fill="#6a4424" class="ol" style="stroke-width:5"/><path d="M-160,-18 L134,-17" stroke="#a8763e" stroke-width="10"/><path d="M-138,6 L122,6" stroke="#4a2e16" stroke-width="5"/></g>`;
  const boats = BC.map((C, i) => { const t = i / (BN - 1); return `<g id="ns-bt${i}" transform="translate(${C.x},${C.y}) rotate(0)">${pontoon(C.k)}${deckPiece(BP(t - bh), BP(t + bh), C)}</g>`; }).join('');
  const stake = (x, y, k) => `<g transform="translate(${x},${y}) scale(${k})"><path d="M-10,8 L-6,-58 L8,-60 L12,8Z" fill="#5a3a1e" class="ol" style="stroke-width:4"/><path d="M-9,-40 L11,-36 M-9,-30 L11,-27" stroke="#d8b070" stroke-width="6"/></g>`;
  const cable = `M668,1096 ${BC.map((C) => `L${r1(C.x - 178 * C.k)},${r1(C.y - 28 * C.k)}`).join(' ')} L58,1648`;
  const anchor = (i) => { const C = BC[i], x = r1(C.x - 175 * C.k), y = r1(C.y - 20 * C.k), ex = r1(x - 150 * C.k), ey = r1(y + 56 * C.k); return `<path d="M${x},${y} Q${r1(x - 60 * C.k)},${r1(y + 62 * C.k)} ${ex},${ey}" fill="none" stroke="#d8b070" stroke-width="${r1(2 + 4 * C.k)}"/><g transform="translate(${ex},${ey}) scale(${C.k}) rotate(38)"><path d="M0,-34 L0,16 M-14,-22 L14,-22 M-26,0 Q-22,22 0,18 Q22,22 26,0" fill="none" stroke="#26262e" stroke-width="10" stroke-linecap="round"/><circle cy="-40" r="8" fill="none" stroke="#26262e" stroke-width="6"/></g><path d="M${r1(ex - 40 * C.k)},${r1(ey + 18 * C.k)} q${r1(20 * C.k)},${r1(-10 * C.k)} ${r1(40 * C.k)},0 q${r1(20 * C.k)},${r1(10 * C.k)} ${r1(40 * C.k)},0" fill="none" stroke="#e8f4f8" stroke-width="4" opacity="0.8"/>`; };
  c.svg += `<g id="ns-2" opacity="0"><g id="ns-2c" transform="${camT(1, 540, 1150)}">${sky('s2', [[0, '#5a4a68'], [0.5, '#c8845c'], [1, '#e8b480']])}<circle cx="860" cy="700" r="170" fill="${u('sun')}" opacity="0.6"/>${clouds('ns-2cl', 4, 340, 660, 0.55)}${hills(0, 1020)}
    <rect x="-400" y="1040" width="1880" height="90" fill="#9a784c"/>${ART.fort('ns-2fort', 975, 1096, 0.34, { base: '#b88a5e' })}${afg('ns-2af', [70, 180, 300, 430, 600, 690], 1114, FIG('afghan', 0.34), { item: 'sword', pose: 'guard' })}${torch('ns-2t1', 365, 1118, 0.42)}${torch('ns-2t2', 520, 1118, 0.42)}
    <rect x="-400" y="1118" width="1880" height="620" fill="#4a7e96"/><g id="ns-2rp">${ripples(1140, 26, 20)}</g>
    <g id="ns-2rope"><path d="${cable}" fill="none" stroke="#2a1a0a" stroke-width="9"/><path d="${cable}" fill="none" stroke="#d8b070" stroke-width="4"/>${[2, 5, 7].map(anchor).join('')}</g>
    ${boats}
    ${dusts('ns-2sp', [[440, 1300], [560, 1360], [680, 1250]], 90, 'smoke')}
    <path d="M-400,1668 Q-40,1612 260,1626 Q480,1640 640,1700 Q900,1668 1480,1690 L1480,2400 L-400,2400Z" fill="#8a6a42" class="ol"/>
    <path d="M${r1(BP(1 + bh).x - 80)},${r1(BP(1 + bh).y - 24)} L${r1(BP(1 + bh).x + 76)},${r1(BP(1 + bh).y - 24)} L250,1706 L70,1706Z" fill="#a87a46" class="ol" style="stroke-width:4"/>
    <path d="M58,1648 L120,1628 M330,1664 L${r1(BC[8].x + 130)},${r1(BC[8].y + 6)} M905,1100 L${r1(BC[0].x + 46)},${r1(BC[0].y)}" fill="none" stroke="#d8b070" stroke-width="6"/>${stake(58, 1690, 1.1)}${stake(335, 1704, 1.1)}${stake(668, 1120, 0.45)}${stake(905, 1122, 0.45)}
    ${row('ns-2sk', 4, 520, 165, 1925, FIG('sikh', 0.66), 'nihang', { item: 'spear' })}${nishan(1030, 1880, 0.7, 'ns-2n')}</g></g>`;
  // ---- 3: Nalua and Sher Singh ford the river
  c.svg += `<g id="ns-3" opacity="0"><g id="ns-3c" transform="${camT(1, 540, 1180)}">${sky('s3', [[0, '#5c8cc0'], [0.55, '#e8d4ac'], [1, '#d8bc8c']])}<circle cx="170" cy="560" r="210" fill="${u('sun')}" opacity="0.7"/>${clouds('ns-3cl', 4, 340, 640, 0.6)}${hills(0, 1060)}
    <rect x="-400" y="1070" width="1880" height="90" fill="#a08054"/><rect x="-400" y="1150" width="1880" height="1200" fill="#4f86a0"/>${ripples(1165, 8, 12)}
    <g id="ns-3rf">${ART.army('ns-3far', [[1196, 0.19, 12, -460, 128]], { mounted: true, pal: 'nihang' })}${nishan(140, 1192, 0.22, 'ns-3n1')}${nishan(620, 1192, 0.22, 'ns-3n2')}</g>${ART.water('ns-3wf', 1172, 2400, '#52889e')}
    <g id="ns-3r0">${ART.army('ns-3a', [[1278, 0.3, 9, -520, 168]], { mounted: true, pal: 'nihang' })}${nishan(880, 1270, 0.34, 'ns-3n3')}</g>${ART.water('ns-3w0', 1242, 2400, '#4a809a')}
    <g id="ns-3rm">${ART.army('ns-3mid', [[1386, 0.43, 6, -430, 262]], { mounted: true, pal: 'nihang' })}${nishan(110, 1380, 0.46, 'ns-3n4')}</g>${ART.water('ns-3wm', 1340, 2400, '#468098')}
    <g id="ns-3sh">${ART.mountedRj('ns-sher', 300, 1500, 0.62, { kind: 'sher', pal: RJ_SHER, eyes: 'A', cloth: '#e8a02a', coat: '#3a2a22', coatD: '#22160f' })}</g>${ART.water('ns-3w1', 1428, 2400, '#427690')}
    <g id="ns-3nl">${ART.mountedRj('ns-nalua', 520, 1760, 0.86, { kind: 'nalua', pal: RJ_NALUA, eyes: 'A', cloth: '#1f3f9a', coat: '#d8cfc0', coatD: '#a89c8c', mane: '#5a5048' })}</g>${ART.water('ns-3w2', 1668, 2400, '#3a6a86')}
    ${dusts('ns-3sp', [[360, 1450], [190, 1440], [640, 1700], [420, 1690]], 80, 'smoke')}</g></g>`;
  // ---- 4: Jahangira - a small fort ringed on all sides
  // v9: only the fort and the Afghans: no Sikh figures on the walls; the fort is bigger and drawn in depth, ringed behind, beside and in front
  const FS = 0.84, FY = 1320;
  c.svg += `<g id="ns-4" opacity="0"><g id="ns-4c" transform="${camT(1, 540, 1150)}">${sky('s4', [[0, '#4a3a52'], [0.5, '#b8765a'], [1, '#dcaa7c']])}${clouds('ns-4cl', 5, 340, 660, 0.55)}${hills(0, 920)}
    ${ART.field(920, '#a8865a', '#7a5e3c')}${ART.throng(-60, 1150, 868, 3, 30, '#4a3a32')}
    ${afg('ns-ab', [20, 105, 190, 275, 360, 445, 635, 720, 805, 890, 975, 1060], 975, FIG('afghan', 0.22))}
    <ellipse id="ns-ring" cx="540" cy="1240" rx="520" ry="250" fill="none" stroke="#b81c20" stroke-width="12" stroke-dasharray="34 22" opacity="0"/>
    ${ART.hillFort('ns-jf', 540, FY, FS)}
    <g id="ns-jns">${nishan(540, r1(FY - 622 * FS), 0.22, 'ns-jn1')}</g>
    ${afg('ns-as', [-20, 55, 130, 950, 1025, 1100], 1190, FIG('afghan', 0.3))}
    ${afg('ns-al', [-10, 72, 154], 1352, FIG('afghan', 0.4))}${afg('ns-ar', [926, 1008, 1090], 1352, FIG('afghan', 0.4))}
    ${afg('ns-af1', [110, 285, 460, 640, 815, 990], 1540, FIG('afghan', 0.46))}
    ${afg('ns-af2', [10, 270, 540, 810, 1060], 1800, FIG('afghan', 0.66))}
    ${[0, 1, 2, 3].map((i) => { const p = [[130, 1210], [950, 1220], [360, 1390], [760, 1400]][i]; return flashM(`ns-4f${i}`, p[0], p[1], 40) + puffM(`ns-4p${i}`, p[0], p[1] - 10, 80); }).join('')}
    ${dusts('ns-4d', [[120, 1360], [960, 1360], [330, 1540], [760, 1540], [120, 1820], [950, 1820]], 130)}</g></g>`;
  // ---- 5: five hundred Akalis cross - everyone on horseback
  const wrow = (k, y, s, n, x0, dx, col, nis) => `<g id="ns-5r${k}">${nis.map((q, i) => nishan(r1(x0 + q * n * dx + dx * 0.5), y - 6, s * 1.2, `ns-5n${k}${i}`)).join('')}${ART.army(`ns-5a${k}`, [[y, s, n, x0, dx]], { mounted: true, pal: 'nihang' })}</g>${ART.water(`ns-5w${k}`, r1(y - 112 * s), 2400, col)}`;
  c.svg += `<g id="ns-5" opacity="0"><g id="ns-5c" transform="${camT(1, 540, 1180)}">${sky('s5', [[0, '#34508c'], [0.5, '#e09058'], [1, '#e8bc84']])}<circle cx="860" cy="760" r="230" fill="${u('sun')}" opacity="0.75"/>${clouds('ns-5cl', 5, 340, 640, 0.55)}${hills(0, 1040)}
    <rect x="-400" y="1050" width="1880" height="80" fill="#9a784c"/>${ART.throng(-60, 1150, 1068, 2, 34, '#1d2450')}<rect x="-400" y="1130" width="1880" height="1300" fill="#527f98"/>
    ${wrow(0, 1222, 0.24, 11, -640, 136, '#4c7a94', [0.2, 0.5, 0.8])}
    ${wrow(1, 1335, 0.33, 9, -760, 190, '#46748e', [0.3, 0.7])}
    ${wrow(2, 1490, 0.45, 7, -900, 262, '#3f6c88', [0.25, 0.65])}
    <g id="ns-5lead">${flank('ns-5fk', [[40, 1740, 0.66], [990, 1745, 0.68], [260, 1640, 0.56], [810, 1630, 0.55]])}${nishan(180, 1790, 0.9, 'ns-5ln')}${ART.mounted('ns-5ak', 520, 1780, 0.77, { pal: 'phula', pose: 'swordUp', coat: '#e2dacb', coatD: '#b2a696', mane: '#5a5048', kind: 'akali' })}</g>${ART.water('ns-5w3', 1690, 2400, '#376480')}
    ${dusts('ns-5sp', [[420, 1710], [660, 1720], [300, 1700], [180, 1480], [760, 1500], [540, 1340], [900, 1350]], 85, 'smoke')}</g></g>`;
  // ---- 6: the Maharaja with the rest of the army
  c.svg += `<g id="ns-6" opacity="0"><g id="ns-6c" transform="${camT(1, 540, 1180)}">${sky('s6', [[0, '#34508c'], [0.5, '#e8a064'], [1, '#e8c490']])}<circle cx="200" cy="740" r="230" fill="${u('sun')}" opacity="0.75"/>${clouds('ns-6cl', 5, 340, 640, 0.55)}${hills(0, 1040)}
    <rect x="-400" y="1050" width="1880" height="80" fill="#9a784c"/>${ART.throng(-60, 1150, 1068, 2, 34, '#3a2030')}<rect x="-400" y="1130" width="1880" height="1300" fill="#527f98"/>
    <g id="ns-6r0">${ART.army('ns-6a0', [[1230, 0.25, 11, -700, 142]], { mounted: true, pal: 'nihang' })}${nishan(120, 1224, 0.3, 'ns-6n0')}${nishan(620, 1224, 0.3, 'ns-6n1')}</g>${ART.water('ns-6w0', 1202, 2400, '#4c7a94')}
    <g id="ns-6r1">${ART.army('ns-6a1', [[1370, 0.36, 8, -820, 210]], { mounted: true, pal: 'sardar', item: 'spear' })}${nishan(340, 1362, 0.45, 'ns-6n2')}</g>${ART.water('ns-6w1', 1330, 2400, '#44728c')}
    <g id="ns-6lead">${nishan(190, 1750, 0.85, 'ns-6ln')}${ART.mountedRj('ns-6mr', 520, 1750, 0.82, { kind: 'ranjit', coat: '#7a4a28', coatD: '#522e16', cloth: '#a8202c' })}</g>${ART.water('ns-6w2', 1658, 2400, '#3a6884')}
    ${dusts('ns-6sp', [[420, 1690], [660, 1700], [300, 1680], [200, 1380], [800, 1370]], 85, 'smoke')}</g></g>`;
  // ---- 7: the Ghazi gun position at Nowshera
  c.svg += `<g id="ns-7" opacity="0"><g id="ns-7c" transform="${camT(1, 540, 1150)}">${sky('s7', [[0, '#40355a'], [0.55, '#c0704e'], [1, '#dca878']])}${clouds('ns-7cl', 5, 340, 700, 0.6)}${hills(0, 1030)}
    ${ART.field(1040, '#9c7c50', '#725836')}${ART.throng(-60, 1150, 1090, 2, 36, '#4a3a32')}${[180, 540, 900].map((x, i) => banner(x, 1210, 0.4, ['#2f5a3a', '#2a2a2a', '#2f5a3a'][i])).join('')}
    ${afg('ns-7a', [150, 330, 740, 920], 1262, FIG('afghan', 0.34))}${morcha(540, 1330, 1.55)}
    ${cannon('ns-7g1', 280, 1420, 0.56, true)}${cannon('ns-7g2', 800, 1420, 0.56, false)}
    ${afg('ns-7d', [130, 520, 640, 960], 1600, FIG('afghan', 0.52), { item: 'stick', pose: 'guard' })}
    ${morcha(160, 1790, 1.3)}${morcha(920, 1830, 1.35)}${torch('ns-7t1', 70, 1700, 0.9)}${torch('ns-7t2', 1010, 1720, 0.9)}${dusts('ns-7du', [[520, 1620], [180, 1640], [940, 1640]], 100)}</g></g>`;
  // ---- 8: the night council
  const map8 = `<g transform="translate(540,1590)"><path d="M-250,-30 L250,-30 L300,90 L-300,90Z" fill="#8a5a30" class="ol"/><path d="M-200,-18 L200,-18 L236,66 L-236,66Z" fill="#efdcb0" class="ol" style="stroke-width:4"/><path d="M-170,40 C-90,0 -20,70 60,20 S180,0 210,30" fill="none" stroke="#3d7ca0" stroke-width="12"/><circle cx="-60" cy="2" r="10" fill="#a8141c"/><circle cx="110" cy="44" r="10" fill="#1f3a9a"/><path d="M-260,90 L-250,230 M260,90 L250,230" stroke="${OL}" stroke-width="18"/></g>`;
  c.svg += `<g id="ns-8" opacity="0"><g id="ns-8c" transform="${camT(1, 540, 1150)}">${sky('s8', [[0, '#1a1228'], [0.6, '#3a2030'], [1, '#2a1810']])}
    <path d="M-200,1460 L-200,760 Q200,640 540,420 Q880,640 1280,760 L1280,1460Z" fill="#7a5a44" class="ol"/><path d="M540,420 L120,1460 M540,420 L960,1460 M540,420 L540,1460 M540,420 L-140,1200 M540,420 L1220,1200" stroke="#5a3e2e" stroke-width="12"/>
    <path d="M-200,760 Q200,640 540,420 Q880,640 1280,760" fill="none" stroke="#f0902a" stroke-width="18"/><rect x="-400" y="1450" width="1880" height="900" fill="#5a2a24"/>${[...Array(9)].map((_, i) => `<path d="M${-200 + i * 190},1450 L${-420 + i * 240},2300" stroke="#7a3e30" stroke-width="10"/>`).join('')}
    <circle cx="540" cy="1200" r="620" fill="${u('lamp')}" opacity="0.75"/>${torch('ns-8t1', 66, 1520, 1.1)}${torch('ns-8t2', 1016, 1520, 1.1)}
    ${rjToon('ns-8nl', { x: 450, y: 1560, s: FIG('nalua', 0.92), pal: RJ_NALUA, look: -3 })}${rjToon('ns-8sh', { x: 690, y: 1556, s: FIG('sher', 0.92), pal: RJ_SHER, look: -3 })}
    ${shadow(200, 1692, 160)}${person('ns-8ak', { x: 200, y: 1684, s: 1.05, pal: 'phula', itemA: 'sword' })}${shadow(905, 1692, 150)}${rjToon('ns-8mr', { x: 905, y: 1684, s: FIG('ranjit', 1.05), look: -3 })}
    ${map8}${diya(380, 1580, 0.9)}${diya(700, 1582, 0.9)}</g></g>`;
  // ---- 9: the ardas at the Guru's feet
  const palki = `<g transform="translate(300,1500)">${shadow(0, 12, 240)}<path d="M-230,0 L230,0 L206,-60 L-206,-60Z" fill="#c9962a" class="ol"/><rect x="-190" y="-170" width="380" height="110" fill="#1f3f9a" class="ol"/><path d="M-190,-96 L190,-96" stroke="#e8bc50" stroke-width="12"/>
    <path d="M-150,-170 Q-80,-250 0,-236 Q80,-250 150,-170Z" fill="#f0902a" class="ol"/><path d="M-110,-190 Q0,-232 110,-190" fill="none" stroke="#fff0c0" stroke-width="7"/>
    ${[-196, 196].map((x) => `<rect x="${x - 11}" y="-520" width="22" height="460" fill="#e8bc50" class="ol" style="stroke-width:4"/>`).join('')}
    <path d="M-240,-520 L240,-520 L224,-558 L-224,-558Z" fill="#e8bc50" class="ol"/><path d="M-224,-558 Q-210,-690 0,-712 Q210,-690 224,-558Z" fill="#f4c454" class="ol"/><path d="M0,-712 L0,-766" stroke="${OL}" stroke-width="12"/><circle cy="-776" r="16" fill="#f4c454" class="ol" style="stroke-width:4"/>
    <path d="M-224,-520 q28,40 56,0 q28,40 56,0 q28,40 56,0 q28,40 56,0 q28,40 56,0 q28,40 56,0 q28,40 56,0 q28,40 56,0" fill="#f0902a" stroke="${OL}" stroke-width="3.5"/></g>`;
  c.svg += `<g id="ns-9" opacity="0"><g id="ns-9c" transform="${camT(1, 540, 1150)}">${sky('s9', [[0, '#0c1236'], [0.55, '#283668'], [0.8, '#8a5a64'], [1, '#c88a5c']])}${stars(60, 800)}${ART.mountains(1190, 200, '#222a4c')}${ART.field(1190, '#4a3e3a', '#30282a', { n: 30 })}
    <g id="ns-9gl"><circle cx="300" cy="1180" r="520" fill="${u('glow')}" opacity="0.7"/></g>
    ${row('ns-9a', 5, 600, 112, 1300, FIG('sikh', 0.5), 'nihang', { pose: 'namaste', item: 'none' })}${row('ns-9b', 4, 640, 138, 1422, FIG('sikh', 0.62), 'nihang', { pose: 'namaste', item: 'none' })}
    ${palki}${diya(70, 1640, 1.3)}${diya(540, 1680, 1.3)}${diya(310, 1730, 1.3)}
    ${shadow(790, 1700, 170)}${person('ns-9ak', { x: 790, y: 1690, s: 1.1, pal: 'phula', pose: 'namaste', eyes: 'C', flip: true })}${dots('ns-mo9', 30, '#ffd870')}</g></g>`;
  // ---- 10: the jatha advances
  const frow = (k, y, s, n, x0, dx) => `<g id="ns-10r${k}"><g id="ns-10b${k}">${[...Array(n)].map((_, i) => person(`ns-10p${k}${i}`, { x: r1(x0 + i * dx), y: r1(y + (i % 2) * 9), s, pal: 'nihang', item: i % 2 ? 'spear' : 'sword', p: i % 3 === 1 ? { turban: '#f0902a', turbanD: '#c86a10', farla: '#1d3a8f' } : undefined })).join('')}</g>${nishan(r1(x0 + n * dx * 0.62), y - 6, s * 1.15, `ns-10n${k}`)}</g>`;
  c.svg += `<g id="ns-10" opacity="0"><g id="ns-10c" transform="${camT(1, 540, 1180)}">${sky('s10', [[0, '#38508c'], [0.55, '#e89860'], [1, '#e8c08c']])}<circle cx="900" cy="900" r="250" fill="${u('sun')}" opacity="0.8"/>${clouds('ns-10cl', 4, 340, 640, 0.55)}${hills(0, 1100)}
    ${ART.field(1110, '#a88858', '#7c6038')}${frow(0, 1280, FIG('sikh', 0.36), 8, -420, 148)}${frow(1, 1440, FIG('sikh', 0.5), 6, -520, 218)}
    <g id="ns-10lead">${person('ns-10ak', { x: 330, y: 1790, s: 0.98, pal: 'phula', item: 'sword', pose: 'swordUp' })}</g>
    ${dusts('ns-10d', [[160, 1450], [520, 1470], [250, 1790], [600, 1760], [900, 1460]], 120)}</g></g>`;
  // ---- 11 / 12: the guns on the hilltop; the Maharaja's plea beneath them
  const hill = (id) => `<path d="M-300,1420 Q60,1230 270,960 Q360,800 520,770 L760,770 Q930,810 1030,960 Q1180,1160 1400,1250 L1400,2400 L-300,2400Z" fill="#6e5440" class="ol"/><path d="M270,960 Q420,1040 400,1240 M760,770 Q700,940 800,1100 M1030,960 Q950,1080 1010,1230" stroke="#4e3a2c" stroke-width="10" fill="none"/>
    <g id="${id}a"><g id="${id}ab">${[[330, 880], [470, 788], [640, 774], [780, 777], [900, 832]].map(([x, y], i) => `${shadow(x, y + 2, 24)}${person(`${id}ap${i}`, { x, y, s: FIG('afghan', 0.2), pal: 'afghan', item: i % 2 ? 'gun' : 'sword', pose: i % 3 === 0 ? 'guard' : 'rest', flip: x > 540, p: AFP(i) })}`).join('')}</g></g>${morcha(600, 800, 0.62)}${cannon(`${id}g1`, 450, 812, 0.34, true)}${cannon(`${id}g2`, 640, 818, 0.34, true)}${cannon(`${id}g3`, 800, 826, 0.34, false)}${banner(700, 790, 0.3, '#2f5a3a')}
    ${flashM(`${id}f1`, 362, 748, 52)}${flashM(`${id}f2`, 552, 752, 52)}${flashM(`${id}f3`, 884, 766, 52)}${puffM(`${id}p1`, 360, 744, 90)}${puffM(`${id}p2`, 560, 748, 90)}${puffM(`${id}p3`, 890, 762, 90)}`;
  c.svg += `<g id="ns-11" opacity="0"><g id="ns-11c" transform="${camT(1.12, 540, 1260)}">${sky('s11', [[0, '#3a3a68'], [0.45, '#c07858'], [1, '#e0a874']])}${clouds('ns-11cl', 5, 340, 640, 0.6)}${hill('ns-h')}
    ${ART.field(1340, '#94744a', '#6a5030', { n: 30 })}${ART.throng(-60, 1150, 1500, 2, 40, '#1d2450')}${row('ns-11a', 5, 120, 210, 1830, FIG('sikh', 0.6), 'nihang', { item: 'spear' })}${nishan(80, 1760, 0.75, 'ns-11n')}</g></g>`;
  c.svg += `<g id="ns-12" opacity="0"><g id="ns-12c" transform="${camT(1, 540, 1150)}">${sky('s12', [[0, '#3a3a68'], [0.45, '#c07858'], [1, '#e0a874']])}${clouds('ns-12cl', 4, 340, 600, 0.55)}<g transform="translate(108,150) scale(0.8)">${hill('ns-i')}</g>
    ${ART.field(1260, '#94744a', '#6a5030')}${row('ns-12a', 4, 60, 100, 1350, FIG('sikh', 0.5), 'nihang', { item: 'spear' })}${row('ns-12b', 3, 800, 110, 1350, FIG('sikh', 0.5), 'sardar', { item: 'spear' })}
    ${shadow(300, 1692, 165)}${person('ns-12ak', { x: 300, y: 1684, s: 1.14, pal: 'phula', item: 'sword' })}${shadow(790, 1692, 155)}${rjToon('ns-12mr', { x: 790, y: 1684, s: FIG('ranjit', 1.14), look: -3 })}</g></g>`;
  // ---- 13: anger (the close face)
  c.svg += `<g id="ns-13" opacity="0"><g id="ns-13c" transform="${camT(1, 540, 1060)}">${sky('s13', [[0, '#2a0610'], [0.55, '#8a1c1c'], [1, '#d85a2a']])}<g id="ns-13r" transform="rotate(0,540,1060)">${[...Array(16)].map((_, i) => `<path transform="rotate(${i * 22.5},540,1060)" d="M540,1060 L494,-400 L586,-400Z" fill="#ff7a3a" opacity="0.16"/>`).join('')}</g>
    ${clouds('ns-13cl', 5, 1300, 1700, 0.5, 'dust')}
    ${person('ns-13ak', { x: 510, y: 2110, s: 2.1, pal: 'phula', item: 'sword', eyes: 'A' })}
    <rect id="ns-13red" x="-400" y="-300" width="1880" height="2600" fill="#c01810" opacity="0" style="mix-blend-mode:multiply"/>${dots('ns-mo13', 30, '#ff9a50')}</g></g>`;
  // ---- 14: faith in the ardas
  c.svg += `<g id="ns-14" opacity="0"><g id="ns-14c" transform="${camT(1, 540, 1060)}">${sky('s14', [[0, '#182458'], [0.5, '#4a5a9a'], [1, '#e8ac64']])}<g id="ns-14r" transform="rotate(0,540,640)">${[...Array(14)].map((_, i) => `<path transform="rotate(${i * 25.7},540,640)" d="M540,640 L486,-700 L594,-700Z" fill="#ffe2a0" opacity="0.17"/>`).join('')}</g>
    <circle cx="540" cy="760" r="600" fill="${u('glow')}" opacity="0.65"/>${ART.mountains(1380, 220, '#3a3a5e')}${ART.field(1380, '#6a5238', '#4a3824', { n: 26 })}
    ${row('ns-14a', 4, 60, 96, 1520, FIG('sikh', 0.62), 'nihang', { pose: 'namaste', item: 'none' })}${row('ns-14b', 4, 730, 96, 1520, FIG('sikh', 0.62), 'nihang', { pose: 'namaste', item: 'none' })}
    ${shadow(540, 1792, 190)}${person('ns-14ak', { x: 540, y: 1782, s: 1.38, pal: 'phula', itemA: 'sword', pose: 'rest' })}${dots('ns-mo14', 34, '#ffe6b0')}</g></g>`;
  // ---- 15: he rides
  // v9: three ranks of dozens plus riders at his own depth, so Akali ji is only a little bigger than the men around him
  const grow = (k, y, s, n, x0, dx) => `<g id="ns-15r${k}">${nishan(r1(x0 + n * dx * 0.55), y - 6, s * 1.2, `ns-15n${k}`)}${ART.army(`ns-15a${k}`, [[y, s, n, x0, dx]], { mounted: true, pal: 'nihang' })}</g>`;
  c.svg += `<g id="ns-15" opacity="0"><g id="ns-15c" transform="${camT(1, 540, 1180)}">${sky('s15', [[0, '#34406e'], [0.5, '#e08850'], [1, '#e8b880']])}<circle cx="780" cy="860" r="260" fill="${u('sun')}" opacity="0.75"/>${clouds('ns-15cl', 5, 340, 620, 0.6)}<g transform="translate(300,330) scale(0.74)">${hill('ns-j')}</g>
    ${ART.field(1220, '#a07e50', '#765a34')}${grow(0, 1312, 0.26, 15, -1100, 150)}${grow(1, 1440, 0.37, 11, -1200, 215)}${grow(2, 1590, 0.5, 8, -1250, 290)}
    <g id="ns-15lead">${flank('ns-15fk', [[-40, 1745, 0.66], [905, 1740, 0.68], [1120, 1840, 0.74]])}${ART.mounted('ns-15ak', 400, 1810, 0.8, { pal: 'phula', pose: 'swordUp', coat: '#e2dacb', coatD: '#b2a696', mane: '#5a5048', kind: 'akali' })}</g>
    ${dusts('ns-15d', [[140, 1810], [360, 1840], [620, 1810], [200, 1500], [700, 1490], [460, 1330]], 140)}</g></g>`;

  // ================ timeline ================
  c.s('wind', 0, 0.12, { bed: 1, dur: hari, fo: 1 }); c.s('drums', 0.1, 0.12, { bed: 1, dur: nm, fo: 1.2 });
  // 1 map
  const brk = r2(Math.max(2.6, pul + 0.3));
  const bw = r2(Math.max(brk + 1.15, tod + 0.4));
  c.cam(0, Math.max(1.4, pul - 0.1), [1.0, 540, 1000], [2.45, ax + 20, ay - 6], 'power2.inOut', '#ns-mcam');
  c.j(`tl.fromTo("#ns-rt",{attr:{"stroke-dashoffset":900}},{attr:{"stroke-dashoffset":0},duration:${r2(Math.max(1.2, pul - 0.5))},ease:"power1.inOut",immediateRender:false},0.35);`);
  c.s('whirr', 0.4, 0.14); c.k('14 मार्च 1823', 0.35, pul - 0.1); c.k('अटक के पुल', pul, bw - 0.08);
  // 2 the bridge breaks
  wipe(c, '#ns-2', brk, 0.45); c.hide('#ns-1', brk + 0.47);
  c.cam(brk, kh - brk, [1.16, 540, 1230], [1.0, 540, 1150], 'sine.inOut', '#ns-2c');
  drift(c, '#ns-2rp', brk, 130, 0, kh - brk, 0, 'none'); drift(c, '#ns-2cl', brk, 60, 0, kh - brk); c.flick('#ns-2t1', brk, kh - brk); c.flick('#ns-2t2', brk + 0.1, kh - brk); c.wave('#ns-2n', brk, kh - brk);
  c.pose('#ns-2afp5', bw - 0.35, 0.2, 'swordUp'); c.pose('#ns-2afp5', bw - 0.1, 0.1, 'swingDown', 'power3.in'); c.pose('#ns-2afp4', bw - 0.2, 0.2, 'swordUp'); c.pose('#ns-2afp4', bw + 0.1, 0.1, 'swingDown', 'power3.in');
  c.fo('#ns-2rope', bw, 0.25);
  // the deck parts in the middle; the freed boats drift downstream (right) and swing round
  BC.forEach((C, i) => { const dx = [8, 40, 110, 235, 330, 250, 130, 55, 12][i], dy = [0, 3, 10, 24, -6, -28, 12, 5, 0][i], rot = [-2, -7, -15, -27, 34, 24, 15, 6, 2][i], t = bw + Math.abs(i - 3.6) * 0.1;
    c.at(`#ns-bt${i}`, t, 2.5, `translate(${C.x},${C.y}) rotate(0)`, `translate(${r1(C.x + dx)},${r1(C.y + dy)}) rotate(${rot})`, 'power1.out'); });
  [0, 1, 2].forEach((i) => c.puff(`#ns-2sp${i}`, bw + i * 0.14, 1.2, 1.5, 0.9));
  c.s('slash', bw - 0.1, 0.34); c.s('thud', bw + 0.15, 0.4); c.s('stone', bw + 0.4, 0.2); c.kick(bw, 12);
  c.k('ग़ाज़ियों ने तोड़ दिए', bw, kh - 0.15);
  // 3 Nalua and Sher Singh
  c.cut('#ns-2', '#ns-3', kh - 0.12, { quiet: 1, k: 8 });
  const d3 = jah - kh + 0.2;
  c.cam(kh - 0.12, d3, [1.05, 520, 1200], [1.16, 580, 1250], 'sine.inOut', '#ns-3c');
  c.mv('#ns-3r0', kh - 0.12, d3, [0, 0], [210, 0], 'none'); c.mv('#ns-3sh', kh - 0.12, d3, [-150, 0], [190, 0], 'none'); c.mv('#ns-3nl', kh - 0.12, d3, [-170, 0], [180, 0], 'none');
  c.bob('#ns-3a-b0', kh, d3 - 0.1, 8, 0.22); c.bob('#ns-sher', kh + 0.1, d3 - 0.2, 14, 0.24); c.bob('#ns-nalua', kh, d3 - 0.1, 18, 0.23);
  c.gallop('#ns-nalua', kh, d3 - 0.2); c.gallop('#ns-sher', kh + 0.1, d3 - 0.3); c.gallop('#ns-3a-r0', kh, d3 - 0.2);
  c.mv('#ns-3rf', kh - 0.12, d3, [0, 0], [130, 0], 'none'); c.mv('#ns-3rm', kh - 0.12, d3, [-40, 0], [200, 0], 'none'); c.bob('#ns-3far-b0', kh + 0.05, d3 - 0.1, 5, 0.21); c.bob('#ns-3mid-b0', kh + 0.12, d3 - 0.2, 11, 0.23); c.gallop('#ns-3far-r0', kh + 0.05, d3 - 0.2); c.gallop('#ns-3mid-r0', kh + 0.08, d3 - 0.2);
  [1, 2, 3, 4].forEach((i) => c.wave(`#ns-3n${i}`, kh + i * 0.07, d3 - 0.3));
  ['#ns-3wf', '#ns-3wm', '#ns-3w0', '#ns-3w1', '#ns-3w2'].forEach((s, i) => drift(c, s, kh - 0.12, i % 2 ? 90 : -90, 7, 1.4, 3));
  dustLoop(c, 'ns-3sp', 4, kh, jah, 0.24, 1.3, 0.75); c.s('gallop', kh, 0.15, { dur: d3, fo: 0.5 }); [0.2, 1.25, 2.4].forEach((o, i) => { if (kh + o < jah - 0.4) c.s('splash', kh + o, 0.26 - i * 0.04); }); c.s('wind', kh, 0.12, { bed: 1, dur: d3, fo: 0.5 });
  c.k('हरि सिंह नलुआ|शहज़ादा शेर सिंह', hari, dar - 0.1); c.k('दरिया पार', dar, jah - 0.15);
  // 4 Jahangira ringed
  c.iris('#ns-4', jah - 0.2, 540, 1150, 0.6); c.hide('#ns-3', jah + 0.45);
  const d4 = news - jah + 0.25;
  c.cam(jah - 0.2, sie - jah, [1.24, 540, 1080], [1.18, 540, 1100], 'sine.inOut', '#ns-4c'); c.cam(sie - 0.2, Math.max(0.9, news - sie), [1.18, 540, 1100], [1.0, 540, 1160], 'power2.inOut', '#ns-4c');
  c.wave('#ns-jn1', jah, d4);
  [['#ns-al', [-120, 0]], ['#ns-ar', [120, 0]], ['#ns-as', [0, 0]], ['#ns-af1', [0, 90]], ['#ns-af2', [0, 200]], ['#ns-ab', [0, -50]]].forEach(([s, a], i) => c.mv(s, sie - 0.3 + i * 0.07, 1.1, a, [0, 0], 'power2.out'));
  ['ns-al', 'ns-ar', 'ns-as', 'ns-af1', 'ns-af2', 'ns-ab'].forEach((n, i) => c.bob(`#${n}b`, sie - 0.2 + i * 0.05, 1.1, 8, 0.15));
  c.fi('#ns-ring', sie + 0.3, 0.4, 0.9); c.s('drums', sie, 0.18, { bed: 1, dur: news - sie, fo: 0.5 }); c.s('stomp', sie + 0.2, 0.25);
  [0, 1, 2, 3].forEach((i) => { const t = sie + 0.45 + i * 0.28; if (t < news - 0.2) { c.pop(`#ns-4f${i}`, t, 1.4); c.puff(`#ns-4p${i}`, t + 0.04, 1.3, 1.4, 0.75); c.s('musket', t, 0.18); } });
  c.k('जहांगीरा का क़िला', jah, sie - 0.1); c.k('क़िला घेर लिया', sie, news - 0.15, { size: 80 });
  // 5 the Akalis cross
  c.cut('#ns-4', '#ns-5', news - 0.12, { k: 12 });
  const d5 = mr - news + 0.2;
  c.cam(news - 0.12, d5, [1.2, 470, 1350], [1.0, 560, 1190], 'sine.inOut', '#ns-5c');
  [[0, 260, 7, 0.21], [1, 340, 10, 0.2], [2, 430, 14, 0.19]].forEach(([k, dx, b, per]) => { c.mv(`#ns-5r${k}`, news - 0.12, d5, [0, 0], [dx, 0], 'none'); c.bob(`#ns-5a${k}-b0`, news + k * 0.06, d5 - 0.2, b, per); c.gallop(`#ns-5a${k}-r0`, news + k * 0.04, d5 - 0.2); });
  [[0, 3], [1, 2], [2, 2]].forEach(([k, n]) => [...Array(n)].forEach((_, i) => c.wave(`#ns-5n${k}${i}`, news + i * 0.12, d5 - 0.2)));
  c.mv('#ns-5lead', news - 0.12, d5, [-280, 0], [210, 0], 'power1.out'); c.bob('#ns-5ak-p', news, d5 - 0.2, 16, 0.19); c.gallop('#ns-5ak', news, d5 - 0.2); flankRun(c, 'ns-5fk', 4, news, d5 - 0.3); c.wave('#ns-5ln', news, d5);
  [0, 1, 2, 3].forEach((i) => drift(c, `#ns-5w${i}`, news - 0.12, i % 2 ? 100 : -100, 8, 1.3, Math.ceil(d5 / 1.3)));
  dustLoop(c, 'ns-5sp', 7, news, mr, 0.17, 1.4, 0.8); drift(c, '#ns-5cl', news, 50, 0, d5);
  c.s('gallop', news, 0.26, { dur: d5, fo: 0.5 }); c.s('column', news, 0.24, { bed: 1, dur: Math.min(11.8, d5), fo: 0.8 }); [0.35, 1.5, 2.7, 3.9].forEach((o, i) => { if (o < d5 - 0.6) c.s('splash', news + o, 0.28 - i * 0.03); }); c.s('yell', news + 0.2, 0.18, { dur: d5 - 0.3, fo: 0.5 }); c.s('neigh', news + 0.5, 0.18);
  c.k('ख़बर मिलते ही…', news, five - 0.1); c.k('500 अकाली|दरिया पार', five, mr - 0.15, { gold: 1 });
  // 6 the Maharaja
  wipe(c, '#ns-6', mr - 0.25, 0.45); c.hide('#ns-5', mr + 0.22);
  const d6 = flee - mr + 0.35;
  c.cam(mr - 0.25, d6, [1.16, 520, 1330], [1.02, 560, 1200], 'sine.inOut', '#ns-6c');
  c.mv('#ns-6r0', mr - 0.25, d6, [0, 0], [240, 0], 'none'); c.mv('#ns-6r1', mr - 0.25, d6, [0, 0], [330, 0], 'none'); c.mv('#ns-6lead', mr - 0.25, d6, [-220, 0], [150, 0], 'power1.out');
  c.bob('#ns-6a0-b0', mr, d6 - 0.3, 7, 0.22); c.bob('#ns-6a1-b0', mr + 0.08, d6 - 0.4, 11, 0.2); c.bob('#ns-6mr', mr, d6 - 0.3, 14, 0.22);
  c.gallop('#ns-6a0-r0', mr, d6 - 0.3); c.gallop('#ns-6a1-r0', mr + 0.07, d6 - 0.4); c.gallop('#ns-6mr', mr, d6 - 0.3);
  ['ns-6n0', 'ns-6n1', 'ns-6n2', 'ns-6ln'].forEach((n, i) => c.wave(`#${n}`, mr + i * 0.1, d6 - 0.4));
  [0, 1, 2].forEach((i) => drift(c, `#ns-6w${i}`, mr - 0.25, i % 2 ? 90 : -90, 7, 1.4, Math.ceil(d6 / 1.4)));
  dustLoop(c, 'ns-6sp', 5, mr, flee, 0.24, 1.3, 0.75); c.s('gallop', mr, 0.2, { dur: d6 - 0.2, fo: 0.5 }); c.s('column', mr, 0.2, { bed: 1, dur: Math.min(11.8, d6 - 0.2), fo: 0.8 }); [0.3, 1.6, 2.9].forEach((o) => { if (o < d6 - 0.6) c.s('splash', mr + o, 0.2); }); c.s('drums', mr, 0.14, { bed: 1, dur: d6, fo: 0.5 });
  c.k('महाराजा रणजीत सिंह|बाक़ी फ़ौज पीछे', mr, flee - 0.15);
  // 6b the ring breaks, the Ghazis flee
  c.cut('#ns-6', '#ns-4', flee - 0.1, { quiet: 1, k: 8 });
  c.j(`tl.set("#ns-ring",{opacity:0},${r2(flee - 0.1)});`);
  c.cam(flee - 0.1, nm - flee + 0.1, [1.0, 540, 1160], [1.14, 540, 1120], 'sine.inOut', '#ns-4c');
  const fd = Math.max(1.2, nm - flee);
  [['#ns-al', [-520, 0]], ['#ns-ar', [520, 0]], ['#ns-as', [0, -130]], ['#ns-af1', [-1250, 40]], ['#ns-af2', [1300, 60]], ['#ns-ab', [0, -60]]].forEach(([s, b], i) => c.mv(s, flee + 0.05 + i * 0.05, fd, [0, 0], b, 'power1.in'));
  c.j(`tl.to("#ns-ab",{opacity:0,duration:${r2(fd * 0.6)}},${r2(flee + 0.3)});`);
  [['ns-al', [-10, 72, 154], -1], ['ns-ar', [926, 1008, 1090], 1], ['ns-as', [-20, 55, 130, 950, 1025, 1100], 0], ['ns-af1', [110, 285, 460, 640, 815, 990], -1], ['ns-af2', [10, 270, 540, 810, 1060], 1]].forEach(([n, xs, dir], k) => xs.forEach((x, i) => jog(c, `#${n}p${i}`, flee + ((i * 3 + k) % 5) * 0.04, fd, { per: 0.18 + (i % 3) * 0.01, bob: 6, lean: 7 * (dir || (x > 540 ? 1 : -1)) * (x > 540 ? -1 : 1), arm: i % 3 === 0 ? null : 'A' })));
  dustLoop(c, 'ns-4d', 6, flee, nm, 0.14, 1.7, 0.85); c.s('yell', flee, 0.22, { bed: 1, ms: 3.5, dur: fd + 0.2, fo: 0.45 });
  c.k('ग़ाज़ी भाग गए!', flee + 0.05, nm - 0.15, { gold: 1, size: 80 });
  // 7 the Ghazi position
  wipe(c, '#ns-7', nm - 0.25, 0.5); c.hide('#ns-4', nm + 0.27);
  const d7 = sk - nm + 0.2;
  c.cam(nm - 0.25, d7, [1.18, 480, 1300], [1.0, 560, 1160], 'sine.inOut', '#ns-7c'); drift(c, '#ns-7cl', nm, 70, 0, d7);
  [0, 1, 2, 3].forEach((i) => c.cycle(`#ns-7dp${i} .aB`, nm + i * 0.13, d7 - 0.5, 28, 0.3)); c.flick('#ns-7t1', nm, d7); c.flick('#ns-7t2', nm + 0.1, d7);
  dustLoop(c, 'ns-7du', 3, nm, sk, 0.5, 1.4, 0.6); c.s('deep', nm, 0.26); c.s('stone', nm + 0.7, 0.16); c.s('stone', nm + 1.5, 0.13);
  c.k('नौशेरा|ग़ाज़ी तोप मोर्चा', nm, sk - 0.15);
  // 8 council
  c.iris('#ns-8', sk - 0.2, 540, 1200, 0.6); c.hide('#ns-7', sk + 0.45);
  const d8 = gk - sk + 0.2;
  c.cam(sk - 0.2, raat - sk, [1.0, 540, 1150], [1.06, 515, 1200], 'sine.inOut', '#ns-8c'); c.cam(sab - 0.2, 1.2, [1.06, 515, 1200], [1.0, 540, 1180], 'sine.inOut', '#ns-8c');
  c.s('crackle', sk - 0.1, 0.13, { bed: 1, dur: Math.min(5.9, raat - sk), fo: 0.6 }); if (raat - sk > 6) c.s('crackle', sk + 5.7, 0.11, { bed: 1, dur: Math.min(5.9, raat - sk - 5.7), fo: 0.8 });
  c.flick('#ns-8t1', sk - 0.2, d8); c.flick('#ns-8t2', sk - 0.1, d8); c.flick('#ns-8 .flm', sk - 0.2, d8);
  c.pose('#ns-8ak', sug - 0.2, 0.45, 'point'); c.mouth('#ns-8ak', sug, 'O'); c.mouth('#ns-8ak', war - 0.2, 'N'); c.mouth('#ns-8ak', war + 0.1, 'O'); c.mouth('#ns-8ak', sab - 0.3, 'N');
  c.ring(raat, 540, 1590, 600, '#ffd9a0', 22, 0.6); c.s('thud', raat, 0.34); c.kick(raat, 8);
  ['#ns-8nl', '#ns-8sh', '#ns-8mr'].forEach((s, i) => { const t = sab + i * 0.16; c.at(`${s} .hdr`, t, 0.3, 'translate(0,0) rotate(0)', 'translate(0,20) rotate(0)', 'power2.inOut'); c.at(`${s} .hdr`, t + 0.32, 0.3, 'translate(0,20) rotate(0)', 'translate(0,4) rotate(0)', 'power2.inOut'); });
  c.pose('#ns-8ak', sab, 0.5, 'rest'); c.s('swell', sab, 0.16);
  c.k('अकाली जी का सुझाव', sk, raat - 0.1); c.k('हमला आज रात ही!', raat, war - 0.1, { gold: 1 }); c.k('वरना मोर्चा|और मज़बूत होगा', war, sab - 0.1); c.k('सबने सहमति जताई', sab, gk - 0.15);
  // 9 ardas
  wipe(c, '#ns-9', gk - 0.2, 0.55); c.hide('#ns-8', gk + 0.37);
  const d9 = after - gk + 0.3;
  c.cam(gk - 0.2, d9, [1.0, 540, 1150], [1.14, 520, 1200], 'sine.inOut', '#ns-9c'); c.flick('#ns-9 .flm', gk - 0.2, d9);
  drift(c, '#ns-mo9', gk, 0, -110, d9, 0, 'none'); c.at('#ns-9ak .hdr', gk + 0.5, 1.0, 'translate(0,0) rotate(0)', 'translate(0,14) rotate(7)', 'sine.inOut');
  c.s('deep', gk, 0.28); c.s('swell', gk + 0.6, 0.22); c.s('sparkle', gk + 1.4, 0.16);
  c.k('गुरु के चरणों में|अरदास', gk + 0.15, after - 0.15, { gold: 1 });
  // 10 advance
  c.cut('#ns-9', '#ns-10', after - 0.12, { quiet: 1, k: 8 });
  const d10 = tab - after + 0.2;
  c.cam(after - 0.12, d10, [1.1, 500, 1260], [1.0, 580, 1180], 'sine.inOut', '#ns-10c');
  [[0, 190, 0.2], [1, 270, 0.19]].forEach(([k, dx, per]) => { c.mv(`#ns-10r${k}`, after - 0.12, d10, [0, 0], [dx, 0], 'none'); [...Array(k ? 6 : 8)].forEach((_, i) => jog(c, `#ns-10p${k}${i}`, after + ((i * 3 + k) % 5) * 0.045, d10 - 0.25, { per: per + 0.04 + (i % 3) * 0.008, a: 12, bob: 5 + k * 2 })); c.wave(`#ns-10n${k}`, after, d10 - 0.2); });
  c.mv('#ns-10lead', after - 0.12, d10, [-130, 0], [230, 0], 'none'); jog(c, '#ns-10ak', after, d10 - 0.2, { per: 0.25, a: 13, bob: 8 });
  dustLoop(c, 'ns-10d', 5, after, tab, 0.28, 1.4, 0.7); c.s('drums', after - 0.1, 0.2, { bed: 1, dur: d10, fo: 0.3 }); c.s('stomp', after + 0.4, 0.2); c.s('stomp', after + 1.1, 0.2);
  c.k('जत्था आगे बढ़ा', after, tab - 0.15);
  // 11 hilltop guns
  c.cut('#ns-10', '#ns-11', tab - 0.1, { k: 12, vol: 0.5 });
  const d11 = bin - tab + 0.2;
  c.cam(tab - 0.1, Math.max(1.2, choti - tab + 0.5), [1.2, 520, 1400], [1.2, 590, 630], 'power2.inOut', '#ns-11c'); drift(c, '#ns-11cl', tab, 60, 0, d11); c.wave('#ns-11n', tab, d11);
  [1, 2, 3].forEach((n, i) => { const t = choti + 0.25 + i * 0.4; if (t < bin - 0.15) { c.pop(`#ns-hf${n}`, t, 1.5); c.puff(`#ns-hp${n}`, t + 0.04, 1.6, 1.6, 0.85); c.s('cannon', t, 0.3, { dur: r2(Math.min(1.6, bin - t - 0.05)), fo: 0.35 }); c.kick(t, 12); } });
  c.s('deep', tab, 0.34);
  c.k('ग़ाज़ियों का तोपख़ाना|पहाड़ी की चोटी पर', tab + 0.15, bin - 0.15);
  // 12 plea
  c.iris('#ns-12', bin - 0.2, 790, 1300, 0.55); c.hide('#ns-11', bin + 0.4);
  const d12 = laal - bin + 0.2;
  c.cam(bin - 0.2, d12, [1.0, 540, 1150], [1.16, 560, 1230], 'sine.inOut', '#ns-12c'); drift(c, '#ns-12cl', bin, -50, 0, d12);
  c.pose('#ns-12mr', bin + 0.1, 0.6, 'namaste'); c.at('#ns-12mr .up', ruko - 0.2, 0.8, 'rotate(0)', 'rotate(-8)', 'power2.inOut'); c.at('#ns-12mr .hdr', ruko, 0.6, 'translate(0,0) rotate(0)', 'translate(0,8) rotate(-5)', 'sine.inOut');
  // v9: the plea is quiet: no distant guns here (no sound, so no flashes either)
  c.k('महाराजा की बिनती', bin, ruko - 0.1); c.k('हमारी तोपें आने तक|रुको', ruko, laal - 0.15);
  // 13 anger
  c.cut('#ns-12', '#ns-13', laal - 0.1, { k: 10, quiet: 1 });
  const d13 = main - laal + 0.2;
  drift(c, '#ns-mo13', laal, 0, -130, d13, 0, 'none');
  c.angry('#ns-13ak', 0, true);
  c.cam(laal - 0.1, dur - laal, [1.0, 540, 1060], [1.18, 520, 1030], 'power2.in', '#ns-13c'); c.cam(dur, Math.max(1, main - dur), [1.18, 520, 1030], [1.06, 540, 1080], 'sine.out', '#ns-13c');
  c.fi('#ns-13red', laal, 0.8, 0.34); c.at('#ns-13r', laal - 0.1, d13, 'rotate(0,540,1060)', 'rotate(24,540,1060)', 'none'); drift(c, '#ns-13cl', laal, 120, -40, d13);
  c.s('deep', laal, 0.34); c.s('quake', laal + 0.1, 0.14, { dur: d13, fo: 0.8 });
  c.mouth('#ns-13ak', dur, 'O'); c.ring(dur, 520, 1100, 1100, '#ff8a4a', 34, 0.7); c.s('nagara', dur, 0.5); c.shake(dur, 20); c.tint(dur, '#ff3a1a', 0.3, 0.5); c.hold(dur, main, 6);
  c.mouth('#ns-13ak', sham - 0.3, 'N'); c.mouth('#ns-13ak', sham, 'O'); c.pose('#ns-13ak', sham - 0.25, 0.25, 'point', 'power3.out'); c.s('unsheath', sham - 0.25, 0.34); c.s('slash', sham, 0.26);
  c.mouth('#ns-13ak', main - 0.25, 'N');
  c.k('ग़ुस्से से लाल!', laal, dur - 0.1, { size: 84 }); c.k('दूर हो जा!', dur, main - 0.15, { name: 1, size: 100 });
  // 14 the ardas
  c.iris('#ns-14', main - 0.2, 540, 900, 0.65); c.hide('#ns-13', main + 0.5);
  const d14 = be - main + 0.2;
  drift(c, '#ns-mo14', main, 0, -120, d14, 0, 'none');
  c.cam(main - 0.2, d14, [1.14, 540, 1130], [1.0, 540, 1040], 'sine.inOut', '#ns-14c'); c.at('#ns-14r', main - 0.2, d14 + 0.2, 'rotate(0,540,640)', 'rotate(22,540,640)', 'none');
  c.pose('#ns-14ak', main + 0.1, 0.6, 'decree'); c.mouth('#ns-14ak', main + 0.2, 'O'); c.mouth('#ns-14ak', be - 0.25, 'N'); c.s('swell', main, 0.26);
  c.ring(tpz, 540, 800, 900, '#ffe6b0', 26, 0.8); c.s('sparkle', tpz + 0.3, 0.18);
  c.k('अरदास करके निकला हूँ', main, tpz - 0.1, { dark: 1 }); c.k('तोपों से ज़्यादा|अरदास पर भरोसा', tpz, be - 0.15, { gold: 1 });
  // 15 he rides
  c.cut('#ns-14', '#ns-15', be - 0.1, { k: 8 });
  const d15 = c.D - be + 0.1;
  c.cam(be - 0.1, d15, [1.0, 540, 1180], [1.14, 600, 1150], 'sine.inOut', '#ns-15c');
  flankRun(c, 'ns-15fk', 3, be, d15 - 0.2);
  [[0, 330, 10, 0.19], [1, 450, 14, 0.18], [2, 560, 18, 0.175]].forEach(([k, dx, b, per]) => { c.mv(`#ns-15r${k}`, be - 0.1, d15, [0, 0], [dx, 0], 'none'); c.bob(`#ns-15a${k}-b0`, be + k * 0.07, d15 - 0.2, b, per); c.gallop(`#ns-15a${k}-r0`, be + k * 0.05, d15 - 0.2); c.wave(`#ns-15n${k}`, be, d15 - 0.2); });
  c.mv('#ns-15lead', be - 0.1, Math.max(1.6, jeet - be + 0.4), [-620, 0], [60, 0], 'power2.out'); c.mv('#ns-15lead', Math.max(be + 1.5, jeet + 0.35), Math.max(0.4, c.D - Math.max(be + 1.5, jeet + 0.35)), [60, 0], [300, -40], 'power1.in');
  c.bob('#ns-15ak-p', be, d15 - 0.2, 16, 0.16); c.gallop('#ns-15ak', be, d15 - 0.2); c.mouth('#ns-15ak-p', jeet, 'O');
  dustLoop(c, 'ns-15d', 6, be, c.D, 0.18, 1.7, 0.85); c.hold(be, c.D, 5); drift(c, '#ns-15cl', be, -80, 0, d15);
  [1, 2].forEach((n, i) => { const t = be + 0.7 + i * 0.9; c.pop(`#ns-jf${n}`, t, 1.4); c.puff(`#ns-jp${n}`, t + 0.04, 1.4, 1.5, 0.75); c.s('cannon', t, 0.16); });
  c.s('gallop', be, 0.34, { dur: d15, fo: 0.5 }); c.s('neigh', be + 0.2, 0.22); c.s('charge', jeet, 0.28); c.s('yell', jeet + 0.1, 0.2, { dur: Math.max(1, c.D - jeet), fo: 0.5 });
  c.k('इस अरदास की|बेअदबी नहीं', be, jeet - 0.1); c.k('अब जीतकर ही|वापस आऊँगा', jeet, c.D, { gold: 1, size: 76 });
};

SC.elephant = (c) => {
  // v8 last stand: the charge into the morcha -> the whole army behind -> the melee in ranks -> the horse is shot -> on foot, unstopped
  // -> on an elephant (picture only, no elephant call) -> Azim Khan's marksmen -> seven shots and their smoke (he is never shown hit).
  const W = c.W;
  const mt = W('मोर्चा'), pf = W('पूरी फ़ौज'), gh = W('घमासान'), gb = W('गोलियों की'), gm = W('घोड़ा'), pr = W('पर वो'), hat = W('एक हाथी'), ag = W('आगे बढ़ते'),
    kh = W('कहते हैं'), nsh = W('निशानची'), chal = W('चलाईं'), saat = W('सात'), paar = W('आर-पार');
  const AZP = { turban: '#4a5a6a', turbanD: '#2a3a4a', kulla: '#2f5a3a', beard: '#8e8e8a' };
  const AFP = (i) => (i % 3 === 2 ? { turban: '#e8e0d0', turbanD: '#bcb09a', robe: '#6a4a30' } : i % 3 === 1 ? { turban: '#4a5a6a', turbanD: '#2a3a4a', robe: '#55604a' } : undefined);
  const SKP = (i) => (i % 3 === 1 ? { turban: '#f0902a', turbanD: '#c86a10', farla: '#1d3a8f' } : undefined);
  const base = (id, c0, c1, c2) => `${sky(id, [[0, c0], [0.52, c1], [1, c2]])}${ART.mountains(1090, 250, '#7a6a82', '#e8e0e4')}${ART.mountains(1140, 150, '#7e5e4e')}${ART.field(1140, '#a88252', '#7a5a34')}`;
  const fig = (id, x, y, s, pal, o = {}) => person(id, { x, y, s, pal, item: 'sword', pose: 'guard', ...o });
  const AKH = { pal: 'phula', pose: 'swordUp', coat: '#e2dacb', coatD: '#b2a696', mane: '#5a5048', kind: 'akali' };
  // ---- 1: into the morcha
  const stakes = [...Array(12)].map((_, i) => `<g transform="translate(${660 + (i % 6) * 84},${1560 + Math.floor(i / 6) * 110})"><g id="elephant-st${i}" transform="translate(0,0) rotate(0)"><path d="M-12,0 L-8,-150 L0,-182 L8,-150 L12,0Z" fill="#6a4424" class="ol" style="stroke-width:4"/></g></g>`).join('');
  c.svg += `<g id="elephant-1"><g id="elephant-1c" transform="${camT(1.1, 520, 1300)}">${base('s1', '#3e2c44', '#c87448', '#e0a874')}${clouds('elephant-1cl', 5, 340, 700, 0.6)}
    <g id="elephant-1r0">${ART.army('elephant-1a', [[1290, 0.3, 7, -560, 180]], { mounted: true, pal: 'nihang' })}</g>
    <g id="elephant-1r1">${ART.army('elephant-1b', [[1440, 0.44, 4, -700, 260]], { mounted: true, pal: 'nihang' })}</g>
    <g id="elephant-1m">${person(null, { x: 790, y: 1530, s: FIG('afghan', 0.62), pal: 'afghan', item: 'gun', flip: true })}${person(null, { x: 990, y: 1520, s: FIG('afghan', 0.6), pal: 'afghan', item: 'sword', flip: true, p: AFP(1) })}${morcha(910, 1640, 1.05)}</g>${stakes}
    <g id="elephant-1k">${flank('elephant-1fk', [[-190, 1600, 0.62], [110, 1590, 0.6], [440, 1610, 0.62], [-150, 1780, 0.72]])}${ART.mounted('elephant-1h', 320, 1770, 0.82, AKH)}</g>
    ${flashM('elephant-1f', 760, 1300, 60)}${dusts('elephant-1i', [[800, 1640], [940, 1720]], 160)}${dusts('elephant-1d', [[880, 1690], [760, 1730], [220, 1780], [440, 1790], [700, 1760]], 160)}</g></g>`;
  // ---- 2: the whole army follows
  const mr = (k, y, s, n, x0, dx) => `<g id="elephant-2r${k}">${[0.2, 0.55, 0.88].map((q, i) => nishan(r1(x0 + q * n * dx + dx * 0.5), y - 6, s * 1.2, `elephant-2n${k}${i}`)).join('')}${ART.army(`elephant-2a${k}`, [[y, s, n, x0, dx]], { mounted: true, pal: 'nihang' })}</g>`;
  c.svg += `<g id="elephant-2" opacity="0"><g id="elephant-2c" transform="${camT(1, 540, 1200)}">${base('s2', '#34508c', '#e49c60', '#e8c08c')}<circle cx="170" cy="700" r="220" fill="${u('sun')}" opacity="0.7"/>${clouds('elephant-2cl', 4, 340, 640, 0.55)}
    ${ART.throng(-60, 1150, 1155, 3, 33, '#2a3260')}${mr(0, 1300, 0.27, 12, -900, 150)}${mr(1, 1450, 0.38, 9, -980, 215)}${mr(2, 1660, 0.52, 7, -1150, 300)}
    <g id="elephant-2f">${[...Array(5)].map((_, i) => person(`elephant-2p${i}`, { x: -420 + i * 235, y: 1900 + (i % 2) * 12, s: FIG('sikh', 0.82), pal: 'nihang', item: i % 2 ? 'spear' : 'sword', pose: i % 2 ? 'rest' : 'swordUp', p: SKP(i) })).join('')}</g>
    ${dusts('elephant-2d', [[140, 1470], [560, 1500], [940, 1460], [300, 1700], [800, 1700], [520, 1900]], 140)}</g></g>`;
  // ---- 3: the melee, ranks facing ranks
  const line3 = (id, xs, y, s, pal, flip, pf3) => `<g id="${id}">${xs.map((x, i) => fig(`${id}p${i}`, x, y + (i % 2) * 10, s, pal, { flip, item: i % 3 === 2 && pal === 'nihang' ? 'spear' : 'sword', pose: i % 2 ? 'swordUp' : 'guard', p: pf3(i) })).join('')}</g>`;
  c.svg += `<g id="elephant-3" opacity="0"><g id="elephant-3c" transform="${camT(1, 540, 1250)}">${base('s3', '#2e2438', '#a85c40', '#c89064')}${clouds('elephant-3cl', 6, 360, 760, 0.65)}
    ${ART.throng(-60, 500, 1158, 3, 33, '#1d2450')}${ART.throng(590, 1150, 1162, 3, 33, '#4a3a32')}${nishan(110, 1250, 0.42, 'elephant-3n0')}${banner(960, 1250, 0.5, '#2f5a3a')}
    ${line3('elephant-3a', [40, 150, 260, 370], 1330, FIG('sikh', 0.36), 'nihang', false, SKP)}${line3('elephant-3b', [700, 810, 920, 1030], 1330, FIG('afghan', 0.36), 'afghan', true, AFP)}
    <g id="elephant-3hl">${ART.mounted('elephant-3h1', 120, 1500, 0.52, { pal: 'nihang', pose: 'swordUp' })}</g><g id="elephant-3hr">${ART.mounted('elephant-3h2', 965, 1495, 0.52, { pal: 'afghan', pose: 'swordUp', flip: true, coat: '#3a2a22' })}</g>
    ${line3('elephant-3c1', [330, 440], 1510, FIG('sikh', 0.52), 'nihang', false, SKP)}${line3('elephant-3d', [630, 745], 1510, FIG('afghan', 0.52), 'afghan', true, AFP)}
    ${line3('elephant-3e', [160, 760], 1800, FIG('sikh', 0.76), 'nihang', false, SKP)}${line3('elephant-3f', [400, 1000], 1806, FIG('afghan', 0.76), 'afghan', true, AFP)}
    ${dusts('elephant-3d', [[200, 1520], [540, 1500], [880, 1520], [280, 1810], [880, 1810], [540, 1300]], 140)}</g></g>`;
  // ---- 4: under fire the horse falls
  c.svg += `<g id="elephant-4" opacity="0"><g id="elephant-4c" transform="${camT(1, 540, 1250)}">${base('s4', '#241c34', '#7a4a48', '#a87a5e')}${clouds('elephant-4cl', 6, 360, 760, 0.65)}${ART.throng(-60, 640, 1160, 3, 34, '#1d2450')}
    <path d="M760,1420 L860,1230 L960,1260 L1060,1160 L1250,1300 L1250,1460Z" fill="#4e3c34" class="ol"/>${[830, 960, 1070].map((x, i) => person(null, { x, y: 1330 - i * 30, s: 0.22, pal: 'afghan', item: 'gun', flip: true })).join('')}
    ${[0, 1, 2].map((i) => flashM(`elephant-4f${i}`, 810 + i * 125, 1224 - i * 30, 44) + puffM(`elephant-4p${i}`, 815 + i * 125, 1220 - i * 30, 80)).join('')}
    ${row('elephant-4a', 4, 70, 120, 1420, FIG('sikh', 0.44), 'nihang', { item: 'spear' })}
    <g id="elephant-4h" transform="rotate(0,620,1760)">${ART.mounted('elephant-4m', 430, 1760, 1.0, AKH)}</g>
    <g id="elephant-4fh" opacity="0">${lyingHorse(300, 1780, 1.25, '#bdb3a2')}</g>
    <g id="elephant-4st" opacity="0">${shadow(700, 1788, 160)}${person('elephant-4ak', { x: 700, y: 1780, s: 1.02, pal: 'phula', item: 'sword', pose: 'guard' })}</g>
    ${[0, 1, 2, 3, 4, 5].map((i) => tracer(`elephant-4t${i}`, 1120, 1130 + i * 44, -80, 1420 + i * 96)).join('')}
    ${dusts('elephant-4d', [[420, 1740], [620, 1780], [300, 1760], [760, 1790]], 210)}</g></g>`;
  // ---- 5: he does not stop
  c.svg += `<g id="elephant-5" opacity="0"><g id="elephant-5c" transform="${camT(1, 540, 1150)}">${base('s5', '#2a1e3a', '#a05a48', '#c89468')}<circle cx="540" cy="1000" r="520" fill="${u('glow')}" opacity="0.45"/>${clouds('elephant-5cl', 5, 360, 700, 0.6)}
    <g id="elephant-5b">${row('elephant-5a', 6, 60, 190, 1380, FIG('sikh', 0.44), 'nihang', { item: 'sword', pose: 'swordUp' })}${row('elephant-5d', 4, 90, 300, 1540, FIG('sikh', 0.6), 'nihang', { item: 'spear' })}</g>
    <g id="elephant-5lead">${shadow(540, 1850, 200)}${person('elephant-5ak', { x: 540, y: 1840, s: 1.28, pal: 'phula', item: 'sword', pose: 'guard' })}</g>
    ${[0, 1, 2, 3].map((i) => tracer(`elephant-5t${i}`, 1200, 700 + i * 260, -120, 860 + i * 280)).join('')}${dusts('elephant-5d', [[260, 1860], [800, 1860], [540, 1890]], 150)}</g></g>`;
  // ---- 6: on the elephant
  // v9: the elephant stands in the middle depth (shoulder about 1.8x a standing man beside it), the rider sized to its back,
  // with soldiers behind it, beside it and in front of its legs
  const efoot = (id, xs, y, s, o = {}) => `<g id="${id}">${xs.map((x, i) => person(`${id}p${i}`, { x, y: y + (i % 2) * 10, s, pal: 'nihang', item: i % 3 === 2 ? 'spear' : 'sword', pose: i % 3 === 0 ? 'swordUp' : 'rest', p: SKP(i), ...o })).join('')}</g>`;
  c.svg += `<g id="elephant-6" opacity="0"><g id="elephant-6c" transform="${camT(1, 540, 1180)}">${base('s6', '#3a3060', '#d08054', '#e0ac78')}<circle cx="860" cy="820" r="240" fill="${u('sun')}" opacity="0.7"/>${clouds('elephant-6cl', 5, 340, 640, 0.55)}
    ${ART.throng(-60, 1150, 1158, 3, 33, '#2a3260')}<g id="elephant-6r0">${ART.army('elephant-6a', [[1296, 0.22, 12, -460, 134]], { mounted: true, pal: 'nihang' })}</g>
    ${efoot('elephant-6b', [-20, 90, 200, 310, 420, 530, 640, 750, 860, 970, 1080], 1420, FIG('sikh', 0.26))}${nishan(130, 1470, 0.5, 'elephant-6n0')}${nishan(980, 1460, 0.48, 'elephant-6n1')}
    <g id="elephant-6s">${efoot('elephant-6sl', [10, 105, 200], 1545, FIG('sikh', 0.31))}${efoot('elephant-6sr', [825, 930, 1040], 1540, FIG('sikh', 0.31))}</g>
    <g id="elephant-6e"><g id="elephant-6eb">${shadow(490, 1566, 210)}${elephant({ x: 510, y: 1560, s: 0.6, rider: 'elephant-6er', rs: 0.56, ry: -356 })}</g></g>
    <g id="elephant-6l">${efoot('elephant-6lf', [150, 290, 440, 590, 730, 885], 1662, FIG('sikh', 0.34))}</g>
    <g id="elephant-6g">${[...Array(5)].map((_, i) => person(`elephant-6p${i}`, { x: -120 + i * 265, y: 1925 + (i % 2) * 12, s: FIG('sikh', 0.62), pal: 'nihang', item: 'sword', pose: 'swordUp', p: SKP(i) })).join('')}</g>
    ${dusts('elephant-6d', [[300, 1590], [520, 1600], [720, 1590], [120, 1900], [900, 1900]], 110)}</g></g>`;
  // ---- 7: Azim Khan's marksmen take aim
  const musketAt = (x, y, s) => { const k = FIG('afghan', s), gx = x - 60 * k, gy = y - 372 * k; return { k, mx: r1(gx - 246 * k), my: r1(gy - 18 * k), svg: `<path d="M${r1(gx + 130 * k)},${r1(gy + 26 * k)} L${r1(gx - 230 * k)},${r1(gy - 14 * k)}" stroke="${OL}" stroke-width="${r1(22 * k)}" stroke-linecap="round"/><path d="M${r1(gx + 130 * k)},${r1(gy + 26 * k)} L${r1(gx + 20 * k)},${r1(gy + 14 * k)}" stroke="#6a4424" stroke-width="${r1(15 * k)}" stroke-linecap="round"/><path d="M${r1(gx + 20 * k)},${r1(gy + 14 * k)} L${r1(gx - 230 * k)},${r1(gy - 14 * k)}" stroke="#8a8e9a" stroke-width="${r1(10 * k)}" stroke-linecap="round"/>` }; };
  c.svg += `<g id="elephant-7" opacity="0"><g id="elephant-7c" transform="${camT(1, 540, 1180)}">${base('s7', '#171430', '#5a3a58', '#8a5c58')}${clouds('elephant-7cl', 4, 340, 700, 0.55)}
    <g id="elephant-7far">${ART.throng(-60, 460, 1210, 2, 34, '#141a3a')}<g transform="translate(230,1330) scale(0.3)">${elephant({ x: 0, y: 0, s: 1, rider: 'elephant-7er', rs: 0.56, ry: -356 })}</g></g>
    <path d="M330,1900 L430,1560 L560,1480 L680,1500 L800,1360 L930,1380 L1020,1270 L1300,1330 L1300,2400 L260,2400Z" fill="#3a2e30" class="ol"/><path d="M560,1480 L620,1640 L560,1900 M930,1380 L900,1560 L1000,1700" stroke="#241c1e" stroke-width="9" fill="none"/>
    ${person('elephant-7az', { x: 975, y: 1300, s: FIG('afghan', 0.62), pal: 'afghan', item: 'sword', pose: 'rest', flip: true, p: AZP })}
    ${person('elephant-7m2', { x: 790, y: 1420, s: FIG('afghan', 0.66), pal: 'afghan', item: 'none', pose: 'rest', flip: true, p: AFP(2) })}
    ${person('elephant-7m1', { x: 590, y: 1560, s: FIG('afghan', 0.76), pal: 'afghan', item: 'none', pose: 'rest', flip: true, p: AFP(1) })}
    ${[[590, 1560, 0.76, 1], [790, 1420, 0.66, 2]].map(([x, y, s, n]) => `<g id="elephant-7g${n}" opacity="0">${musketAt(x, y, s).svg}</g>`).join('')}
    <path d="M520,1900 L640,1700 L860,1660 L1000,1740 L1100,1680 L1300,1760 L1300,2400 L480,2400Z" fill="#241c22" class="ol"/></g></g>`;
  // ---- 8: v9 - only the shooters: four marksmen in a row, close, seven flashes one after another, their smoke. He is never shown hit.
  const MK = [[520, 1990, 1.12, 1], [735, 1745, 0.86, 2], [885, 1585, 0.66, 0], [985, 1470, 0.52, 1]];
  const SEQ = [0, 1, 2, 3, 0, 1, 2];
  const row8 = [3, 2, 1, 0].map((i) => { const [x, y, s, p] = MK[i], m = musketAt(x, y, s); return `${shadow(x, y + 4, r1(150 * s))}${person(`elephant-8m${i}`, { x, y, s: FIG('afghan', s), pal: 'afghan', item: 'none', pose: 'reins', flip: true, eyes: 'A', p: AFP(p) })}<g id="elephant-8g${i}">${m.svg}</g>`; }).join('');
  const shots8 = SEQ.map((mi, n) => { const [x, y, s] = MK[mi], m = musketAt(x, y, s); return flashM(`elephant-8f${n}`, m.mx, m.my, r1(118 * s)) + puffM(`elephant-8p${n}`, r1(m.mx - 20), r1(m.my - 14), r1(170 * s)); }).join('');
  c.svg += `<g id="elephant-8" opacity="0"><g id="elephant-8c" transform="${camT(1.5, 420, 1520)}">${base('s8', '#120f28', '#4a2e48', '#74483e')}${clouds('elephant-8cl', 5, 340, 760, 0.55)}
    ${ART.throng(-60, 1150, 1180, 3, 36, '#161230')}<path d="M-300,1760 L120,1640 L420,1560 L700,1470 L900,1400 L1300,1340 L1300,2400 L-300,2400Z" fill="#3a2c2c" class="ol"/>
    <g id="elephant-8sm">${clouds('elephant-8sm1', 6, 1380, 1640, 0.5, 'smoke')}</g>${row8}${shots8}</g>
    <g id="elephant-8wall" opacity="0"><rect x="-200" y="-200" width="1480" height="2400" fill="#b4a89e" opacity="0.86"/>${clouds('elephant-8w1', 11, 150, 1850, 0.95, 'smoke')}${clouds('elephant-8w2', 9, 300, 1750, 0.9, 'smoke')}</g></g>`;

  // ================ timeline ================
  c.s('drums', 0, 0.2, { bed: 1, dur: kh, fo: 1 });
  // 1
  const imp = r2(Math.max(0.75, mt + 0.25));
  c.cam(0, pf, [1.12, 500, 1360], [1.02, 580, 1320], 'sine.inOut', '#elephant-1c');
  c.mv('#elephant-1k', 0, imp, [-520, 0], [150, 0], 'power1.in'); c.mv('#elephant-1k', imp + 0.01, Math.max(0.5, pf - imp), [150, 0], [340, -24], 'power1.out');
  c.bob('#elephant-1h-p', 0, pf, 14, 0.16); c.gallop('#elephant-1h', 0, pf); flankRun(c, 'elephant-1fk', 4, 0, pf - 0.1);
  c.mv('#elephant-1r0', 0, pf, [0, 0], [330, 0], 'none'); c.mv('#elephant-1r1', 0, pf, [0, 0], [430, 0], 'none'); c.gallop('#elephant-1a-r0', 0, pf - 0.1); c.gallop('#elephant-1b-r0', 0.08, pf - 0.2); c.bob('#elephant-1a-b0', 0, pf - 0.2, 9, 0.18); c.bob('#elephant-1b-b0', 0.09, pf - 0.3, 13, 0.17);
  [...Array(12)].forEach((_, i) => c.at(`#elephant-st${i}`, imp + (i % 4) * 0.04, 0.8, 'translate(0,0) rotate(0)', `translate(${r1(rr(60, 330))},${r1(rr(-380, 60))}) rotate(${r1(rr(-160, 160))})`, 'power2.out'));
  c.mv('#elephant-1m', imp, 0.6, [0, 0], [190, 20], 'power2.out'); c.fo('#elephant-1m', imp + 0.35, 0.5);
  [0, 1].forEach((i) => c.puff(`#elephant-1i${i}`, imp + i * 0.1, 1.6, 2.0, 0.95)); dustLoop(c, 'elephant-1d', 5, imp + 0.5, pf, 0.22, 1.5, 0.75);
  c.pop('#elephant-1f', imp - 0.35, 1.4); c.s('musket', imp - 0.35, 0.2);
  c.s('gallop', 0, 0.4, { dur: pf, fo: 0.4 }); c.s('charge', 0.15, 0.24); c.s('brick', imp, 0.4); c.s('thud', imp, 0.5); c.s('clash', imp + 0.1, 0.35); c.s('nagara', imp, 0.45); c.ring(imp, 800, 1500, 1000, '#ffd9a0', 36, 0.6); c.shake(imp, 24); c.hold(0, pf, 7);
  c.k('मोर्चा तोड़ दिया!', mt, pf - 0.12, { gold: 1, size: 78 });
  // 2
  wipe(c, '#elephant-2', pf - 0.22, 0.42); c.hide('#elephant-1', pf + 0.22);
  const d2 = gh - pf + 0.25;
  c.cam(pf - 0.22, d2, [1.14, 500, 1380], [1.0, 560, 1200], 'sine.inOut', '#elephant-2c');
  [[0, 300, 8, 0.19], [1, 400, 12, 0.18], [2, 520, 15, 0.17]].forEach(([k, dx, b, per]) => { c.mv(`#elephant-2r${k}`, pf - 0.22, d2, [0, 0], [dx, 0], 'none'); c.bob(`#elephant-2a${k}-b0`, pf + k * 0.06, d2 - 0.3, b, per); c.gallop(`#elephant-2a${k}-r0`, pf + k * 0.04, d2 - 0.3); [0, 1, 2].forEach((i) => c.wave(`#elephant-2n${k}${i}`, pf + i * 0.1, d2 - 0.3)); });
  c.mv('#elephant-2f', pf - 0.22, d2, [0, 0], [430, 0], 'none'); [0, 1, 2, 3, 4].forEach((i) => jog(c, `#elephant-2p${i}`, pf + (i % 3) * 0.06, d2 - 0.35, { per: 0.22 + (i % 3) * 0.01, a: 13, bob: 8 }));
  dustLoop(c, 'elephant-2d', 6, pf, gh, 0.17, 1.6, 0.75); c.s('gallop', pf, 0.24, { dur: d2, fo: 0.4 }); c.s('column', pf, 0.24, { bed: 1, dur: Math.min(11.8, d2), fo: 0.6 }); c.s('yell', pf + 0.1, 0.24, { dur: d2, fo: 0.5 }); c.hold(pf, gh, 5);
  c.k('पूरी फ़ौज पीछे!', pf, gh - 0.12);
  // 3 melee
  c.cut('#elephant-2', '#elephant-3', gh - 0.1, { k: 14 });
  const d3 = gb - gh + 0.2;
  c.cam(gh - 0.1, d3, [1.16, 540, 1400], [1.0, 540, 1250], 'sine.inOut', '#elephant-3c'); c.hold(gh, gb, 8); drift(c, '#elephant-3cl', gh, 90, 0, d3); c.wave('#elephant-3n0', gh, d3);
  const fighters = [['3a', 4], ['3b', 4], ['3c1', 2], ['3d', 2], ['3e', 2], ['3f', 2]];
  fighters.forEach(([n, k], r) => { const right = r % 2 === 1; c.j(`tl.fromTo("#elephant-${n}",{x:0},{x:${(right ? -1 : 1) * (14 + r * 4)},duration:0.28,ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(d3 / 0.28))},immediateRender:false},${r2(gh + r * 0.05)});`); [...Array(k)].forEach((_, i) => { let t = gh + 0.05 + ((r * 3 + i * 2) % 7) * 0.09; while (t < gb - 0.4) { c.pose(`#elephant-${n}p${i}`, t, 0.18, 'swordUp'); c.pose(`#elephant-${n}p${i}`, t + 0.24, 0.1, 'swingDown', 'power3.in'); t += 0.72 + (i % 2) * 0.12; } }); });
  c.mv('#elephant-3hl', gh, d3 - 0.2, [-110, 0], [60, 0], 'none'); c.mv('#elephant-3hr', gh, d3 - 0.2, [110, 0], [-60, 0], 'none'); c.gallop('#elephant-3h1', gh, d3 - 0.3); c.gallop('#elephant-3h2', gh + 0.07, d3 - 0.4);
  for (let i = 0, t = gh + 0.12; t < gb - 0.2; t += 0.27, i++) { c.s(['clang', 'slash', 'clash'][i % 3], t, 0.26); if (i % 2 === 0) c.ring(t, [540, 520, 585, 480][(i >> 1) % 4], [1330, 1620, 1460, 1220][(i >> 1) % 4], 220, '#ffffff', 9, 0.3); }
  dustLoop(c, 'elephant-3d', 6, gh, gb, 0.15, 1.5, 0.65); c.s('yell', gh, 0.26, { dur: d3, fo: 0.5 });
  c.k('घमासान युद्ध', gh, gb - 0.12, { size: 84 });
  // 4 the horse
  c.cut('#elephant-3', '#elephant-4', gb - 0.1, { quiet: 1, k: 10 });
  c.cam(gb - 0.1, pr - gb + 0.15, [1.0, 540, 1300], [1.13, 560, 1420], 'sine.inOut', '#elephant-4c'); drift(c, '#elephant-4cl', gb, 70, 0, pr - gb);
  c.gallop('#elephant-4m', gb - 0.1, Math.max(0.5, gm - gb)); c.bob('#elephant-4m-p', gb - 0.1, Math.max(0.5, gm - gb - 0.1), 12, 0.17);
  let n4 = 0; for (let t = gb; t < pr - 0.35; t += 0.2, n4++) { const L = r1(Math.hypot(1200, 290 + (n4 % 6) * 52)); streak(c, `elephant-4t${n4 % 6}`, L, t, 0.18); if (n4 % 2 === 0) { c.pop(`#elephant-4f${n4 % 3}`, t, 1.3); c.puff(`#elephant-4p${n4 % 3}`, t + 0.03, 1.0, 1.4, 0.7); c.s('musket', t, 0.17); } }
  c.s('volley', gb, 0.2, { dur: pr - gb, fo: 0.4 });
  const fall = r2(gm + 0.2);
  c.s('neigh', gm - 0.1, 0.42);
  c.at('#elephant-4h', fall - 0.28, 0.28, 'rotate(0,620,1760)', 'rotate(-13,360,1760)', 'power2.out'); c.at('#elephant-4h', fall, 0.34, 'rotate(-13,360,1760)', 'rotate(22,640,1760)', 'power2.in');
  [0, 1, 2, 3].forEach((i) => c.puff(`#elephant-4d${i}`, fall + 0.18 + i * 0.05, 1.7, 2.1, 1)); c.s('thud', fall + 0.28, 0.6); c.shake(fall + 0.28, 22);
  c.hide('#elephant-4h', fall + 0.34); c.show('#elephant-4fh', fall + 0.34); c.fi('#elephant-4st', fall + 0.42, 0.35);
  c.k('गोलियों की बौछार', gb, gm - 0.1); c.k('घोड़ा मारा गया', gm, pr - 0.12);
  // 5 on foot
  wipe(c, '#elephant-5', pr - 0.2, 0.4); c.hide('#elephant-4', pr + 0.22);
  const d5 = hat - pr + 0.25;
  c.cam(pr - 0.2, d5, [1.0, 540, 1150], [1.14, 540, 1220], 'sine.inOut', '#elephant-5c');
  c.mv('#elephant-5lead', pr - 0.2, d5, [0, 70], [0, -40], 'none'); jog(c, '#elephant-5ak', pr, Math.max(0.5, d5 - 0.4), { per: 0.25, a: 12, bob: 8, lean: 0, arm: null }); c.mv('#elephant-5b', pr - 0.2, d5, [0, 40], [0, -14], 'none');
  c.pose('#elephant-5ak', pr + 0.45, 0.3, 'swordUp'); c.mouth('#elephant-5ak', pr + 0.5, 'O');
  [0, 1, 2, 3].forEach((i) => streak(c, `elephant-5t${i}`, r1(Math.hypot(1320, 160 + i * 20)), pr + 0.1 + i * 0.27, 0.22));
  dustLoop(c, 'elephant-5d', 3, pr, hat, 0.3, 1.5, 0.6); c.s('swell', pr, 0.28); c.s('nagara', pr + 0.45, 0.4); c.ring(pr + 0.45, 540, 1100, 900, '#ffd9a0', 26, 0.7);
  c.k('पर वो रुके नहीं', pr, hat - 0.12, { gold: 1 });
  // 6 elephant: picture only
  c.iris('#elephant-6', hat - 0.2, 540, 1100, 0.6); c.hide('#elephant-5', hat + 0.42);
  const d6 = kh - hat + 0.2;
  c.cam(hat - 0.2, d6, [1.34, 500, 1320], [1.02, 550, 1240], 'sine.inOut', '#elephant-6c');
  c.mv('#elephant-6e', hat - 0.2, d6, [-80, 0], [90, 0], 'none'); c.bob('#elephant-6eb', hat, d6 - 0.3, 9, 0.42);
  c.cycle('#elephant-6e .elA', hat, d6 - 0.3, 11, 0.42); c.cycle('#elephant-6e .elB', hat + 0.42, d6 - 0.72, 11, 0.42);
  for (let t = hat + 0.3; t < kh - 0.2; t += 0.84) { c.s('stomp', t, 0.2); c.kick(t, 5); }
  c.mv('#elephant-6r0', hat - 0.2, d6, [0, 0], [150, 0], 'none'); c.gallop('#elephant-6a-r0', hat, d6 - 0.3); c.bob('#elephant-6a-b0', hat, d6 - 0.3, 6, 0.2);
  c.mv('#elephant-6s', hat - 0.2, d6, [-30, 0], [100, 0], 'none'); c.mv('#elephant-6l', hat - 0.2, d6, [-50, 0], [130, 0], 'none');
  [['elephant-6b', 11, 3], ['elephant-6sl', 3, 4], ['elephant-6sr', 3, 4], ['elephant-6lf', 6, 5]].forEach(([id, n, b], k) => [...Array(n)].forEach((_, i) => jog(c, `#${id}p${i}`, hat + ((i * 3 + k) % 5) * 0.07, d6 - 0.4, { per: 0.28 + (i % 3) * 0.015, a: 9, bob: b, lean: 4, arm: i % 3 === 0 ? 'A' : null })));
  c.mv('#elephant-6g', hat - 0.2, d6, [0, 0], [250, 0], 'none'); [0, 1, 2, 3, 4].forEach((i) => jog(c, `#elephant-6p${i}`, hat + (i % 3) * 0.06, d6 - 0.35, { per: 0.24 + (i % 3) * 0.01, a: 12, bob: 7 }));
  c.wave('#elephant-6n0', hat, d6); c.wave('#elephant-6n1', hat + 0.2, d6 - 0.2); drift(c, '#elephant-6cl', hat, -60, 0, d6);
  c.pose('#elephant-6er', ag - 0.3, 0.25, 'point'); c.pose('#elephant-6er', ag + 0.25, 0.25, 'swordUp'); c.mouth('#elephant-6er', ag, 'O');
  dustLoop(c, 'elephant-6d', 5, hat, kh, 0.26, 1.5, 0.6); c.s('yell', hat + 0.3, 0.18, { dur: d6 - 0.4, fo: 0.5 }); c.s('swell', hat + 0.1, 0.24);
  c.k('हाथी पर सवार', hat, ag - 0.1, { size: 80 }); c.k('आगे बढ़ते रहे', ag, kh - 0.12);
  // 7 the marksmen raise their muskets
  const rw8 = r2(Math.max(nsh + 0.55, chal - 0.35));
  c.cut('#elephant-6', '#elephant-7', kh - 0.1, { quiet: 1, k: 6 });
  c.cam(kh - 0.1, rw8 - kh + 0.1, [1.0, 500, 1200], [1.28, 690, 1360], 'sine.inOut', '#elephant-7c'); drift(c, '#elephant-7cl', kh, 50, 0, rw8 - kh); c.mv('#elephant-7far', kh - 0.1, rw8 - kh + 0.1, [-30, 0], [40, 0], 'none');
  c.s('wind', kh, 0.2, { bed: 1, dur: c.D - kh, fo: 1.5 }); c.s('heart', kh + 0.3, 0.34);
  c.pose('#elephant-7az', nsh - 0.3, 0.45, 'point'); c.mouth('#elephant-7az', nsh - 0.1, 'O'); c.mouth('#elephant-7az', nsh + 0.5, 'N');
  [1, 2].forEach((n, i) => { const t = nsh + 0.05 + i * 0.16; c.pose(`#elephant-7m${n}`, t - 0.35, 0.35, 'reins'); c.fi(`#elephant-7g${n}`, t - 0.1, 0.15); });
  c.k('कहते हैं…', kh, nsh - 0.1, { size: 60 }); c.k('अज़ीम ख़ान के निशानची', nsh - 0.1, saat - 0.12);
  // 8 seven shots, one after another; then their smoke fills the frame and the film cuts on it
  c.cut('#elephant-7', '#elephant-8', rw8, { quiet: 1, k: 5 });
  const gap = r2(Math.max(0.26, Math.min(0.4, (paar + 0.45 - rw8 - 0.2) / 7)));
  c.cam(rw8, 0.9, [1.5, 420, 1520], [1.26, 520, 1500], 'sine.inOut', '#elephant-8c'); c.cam(rw8 + 0.91, Math.max(0.6, c.D - rw8 - 0.91), [1.26, 520, 1500], [1.0, 560, 1360], 'sine.inOut', '#elephant-8c');
  drift(c, '#elephant-8cl', rw8, 60, 0, c.D - rw8); drift(c, '#elephant-8sm', rw8, -170, -150, c.D - rw8, 0, 'none'); c.fi('#elephant-8sm', rw8 + 0.3, Math.max(0.8, 7 * gap), 1);
  SEQ.forEach((mi, n) => { const t = r2(rw8 + 0.2 + n * gap); c.pop(`#elephant-8f${n}`, t, 1.5); c.puff(`#elephant-8p${n}`, t + 0.04, Math.min(2.4, c.D - t - 0.1), 2.1, 0.92); c.mv(`#elephant-8g${mi}`, t, 0.07, [0, 0], [26, -9], 'power3.out'); c.mv(`#elephant-8g${mi}`, t + 0.08, 0.16, [26, -9], [0, 0], 'sine.out'); c.s('musket', t, 0.34); c.kick(t, 10); });
  const wall = r2(Math.max(rw8 + 0.2 + 7 * gap + 0.45, c.D - 0.85));
  c.fi('#elephant-8wall', wall, Math.max(0.35, c.D - wall - 0.12), 1); drift(c, '#elephant-8w1', wall, -120, -60, c.D - wall, 0, 'none'); drift(c, '#elephant-8w2', wall, 130, -40, c.D - wall, 0, 'none');
  c.s('deep', wall, 0.3);
  c.k('सात गोलियाँ', saat, c.D - 0.5, { dark: 1, size: 84 });
};

SC.legacy = (c) => {
  // v9 legacy: victory (out of the marksmen's smoke) -> the loss (his talwar on the blue cloth among bowed heads) -> Azim Khan flees
  // west -> the Maharaja at dusk before the talwar -> the chakkar iris back onto the hook's medallion (bookend).
  const W = c.W;
  const kd = W('पर अकाली'), kho = W('खो दिया'), az = W('अज़ीम'), pes = W('पेशावर'), kah = W('कहते हैं'), mush = W('सबसे मुश्किल'), akb = W('अकाली जी के बिना'), ye = W('ये थे'), tn = W('फूला');
  const LM = medal('legacy', 540, 820, 300, `${takht(540, 1210, 0.62)}${person('legacy-pc', { x: 540, y: 1454, s: 1.15, pal: 'phula', item: 'sword' })}`, [[0, '#f6d6a8'], [0.55, '#c8704a'], [1, '#3a2a5a']]);
  c.defs = (c.defs || '') + LM.defs;
  const AZP = { turban: '#4a5a6a', turbanD: '#2a3a4a', kulla: '#2f5a3a', beard: '#8e8e8a' };
  const bowed = (id, n, x0, dx, y, s) => row(id, n, x0, dx, y, s, 'nihang', { pose: 'namaste', item: 'none' });
  // 1 victory
  c.svg += `<g id="legacy-1"><g id="legacy-1c" transform="${camT(1.14, 540, 1150)}">${sky('sky', [[0, '#7a8ac0'], [0.5, '#f8c890'], [0.66, '#fbe4b8'], [1, '#e8c890']])}<circle cx="560" cy="980" r="320" fill="${u('sun')}"/>${clouds('legacy-1cl', 4, 340, 620, 0.55)}${ART.mountains(1120, 220, '#a88a86', '#f4ece8')}
    ${ART.field(1160, '#b89460', '#8a6a40')}<path d="M180,1330 Q360,1080 540,1050 Q760,1070 920,1330Z" fill="#8a7048" class="ol"/>${nishan(540, 1065, 0.82, 'legacy-ns')}
    ${row('legacy-r0', 4, 230, 205, 1250, FIG('sikh', 0.32), 'nihang', { pose: 'swordUp' })}${row('legacy-r1', 6, 70, 188, 1440, FIG('sikh', 0.48), 'nihang', { pose: 'swordUp' })}${row('legacy-r2', 4, 130, 275, 1700, FIG('sikh', 0.68), 'nihang', { pose: 'swordUp' })}</g>
    <g id="legacy-sw"><rect x="-200" y="-200" width="1480" height="2400" fill="#b4a89e" opacity="0.86"/>${clouds('legacy-sw1', 11, 150, 1850, 0.95, 'smoke')}${clouds('legacy-sw2', 9, 300, 1750, 0.9, 'smoke')}</g></g>`;
  // 2 the loss
  const relic = `<g transform="translate(540,1560)">${shadow(0, 10, 250)}<path d="M-250,0 L250,0 L210,-60 L-210,-60Z" fill="#f4ece0" class="ol"/><path d="M-232,-18 L232,-18" stroke="#f0902a" stroke-width="14"/>
    <ellipse cx="0" cy="-62" rx="190" ry="34" fill="#1d3a8f" class="ol"/><g transform="translate(40,-34) rotate(-76) scale(0.86)"><g transform="translate(0,-190)">${ART.talwar()}</g></g></g>`;
  c.svg += `<g id="legacy-2" opacity="0"><g id="legacy-2c" transform="${camT(1, 540, 1150)}">${sky('sk2', [[0, '#141a3c'], [0.55, '#4a3a60'], [0.7, '#a86a58'], [1, '#6a4a44']])}${stars(36, 640)}${ART.mountains(1180, 190, '#3a3052')}${ART.field(1180, '#5e4a40', '#40302c', { n: 28 })}
    <circle cx="540" cy="1350" r="520" fill="${u('lamp')}" opacity="0.55"/>${bowed('legacy-b0', 8, 50, 140, 1310, FIG('sikh', 0.4))}${bowed('legacy-b1', 3, 70, 120, 1480, FIG('sikh', 0.56))}${bowed('legacy-b2', 3, 770, 120, 1480, FIG('sikh', 0.56))}
    ${relic}${diya(190, 1630, 1.4)}${diya(890, 1630, 1.4)}${diya(340, 1700, 1.2)}${diya(740, 1700, 1.2)}${motes(24, '#ffc878')}</g></g>`;
  // 3 Azim Khan flees west (leftward, into the sunset)
  c.svg += `<g id="legacy-3" opacity="0"><g id="legacy-3c" transform="${camT(1, 540, 1180)}">${sky('sk3', [[0, '#4a4a80'], [0.5, '#e8905c'], [0.64, '#f8c080'], [1, '#c89464']])}<circle cx="140" cy="1040" r="330" fill="${u('sun')}"/>${clouds('legacy-3cl', 5, 340, 700, 0.55)}${ART.mountains(1130, 230, '#8a5e66', '#f0d8cc')}
    ${ART.field(1140, '#b08a58', '#82623c')}<path d="M1330,1800 C900,1680 640,1560 430,1380 C330,1290 230,1196 148,1146 L156,1144 C260,1180 400,1262 530,1350 C760,1500 1010,1610 1340,1680Z" fill="#c9a674" opacity="0.6"/>
    <g id="legacy-f0">${ART.army('legacy-fa', [[1290, 0.26, 5, 180, 170]], { mounted: true, pal: 'afghan', flip: true, item: 'spear', pose: 'reins' })}</g>
    <g id="legacy-f1">${ART.army('legacy-fb', [[1480, 0.42, 3, 380, 280]], { mounted: true, pal: 'afghan', flip: true, item: 'spear', pose: 'reins' })}</g>
    <g id="legacy-az">${ART.mounted('legacy-azh', 700, 1760, 0.8, { pal: 'afghan', pose: 'reins', item: 'sword', flip: true, p: AZP, coat: '#3a2a22', coatD: '#22160f' })}</g>
    ${dusts('legacy-fd', [[820, 1750], [940, 1730], [700, 1480], [900, 1300], [520, 1300]], 150)}
    ${row('legacy-3w', 3, 760, 150, 1960, FIG('sikh', 0.72), 'nihang', { item: 'spear' })}</g></g>`;
  // 4 v9: no pyre, no samadh. At dusk on the field of Nowshera the Maharaja (same body size as Akali ji) stands with bowed head and
  // folded hands before Akali ji's talwar on the blue cloth; the army in ranks behind him, Nishan Sahibs barely stirring, diyas
  const MH = 1.2;
  c.svg += `<g id="legacy-d" opacity="0"><g id="legacy-dc" transform="${camT(1, 540, 1150)}">${sky('sky4', [[0, '#1c1c4a'], [0.46, '#6a3e62'], [0.62, '#d8704a'], [0.7, '#f4aa66'], [1, '#8a5a44']])}${stars(30, 520)}<circle cx="800" cy="1150" r="430" fill="${u('sun')}" opacity="0.75"/>${clouds('legacy-dcl', 5, 380, 760, 0.45)}${ART.mountains(1190, 220, '#4a3454')}
    ${ART.field(1190, '#6a4e40', '#463228', { n: 28 })}${ART.throng(-60, 1150, 1205, 2, 32, '#2a1a30')}
    ${[[110, 1300, 0.42], [380, 1292, 0.4], [720, 1294, 0.4], [975, 1304, 0.43]].map(([x, y, s], i) => nishan(x, y, s, `legacy-dn${i}`)).join('')}
    ${bowed('legacy-d0', 11, -10, 110, 1330, FIG('sikh', 0.3))}${bowed('legacy-d1', 9, 20, 130, 1450, FIG('sikh', 0.42))}
    ${nishan(70, 1560, 0.66, 'legacy-dn4')}${nishan(1015, 1555, 0.66, 'legacy-dn5')}
    ${bowed('legacy-d2', 3, 600, 190, 1550, FIG('sikh', 0.54))}
    <ellipse cx="740" cy="1760" rx="360" ry="110" fill="${u('lamp')}" opacity="0.7"/>
    <g transform="translate(200,220) scale(1)">${relic}</g>
    ${shadow(300, 1792, 190)}${rjToon('legacy-mr', { x: 300, y: 1784, s: FIG('ranjit', MH), pose: 'namaste', eyes: 'C', up: 'rotate(7)', hdr: 'translate(0,16) rotate(9)', look: 3 })}
    ${[[560, 1852, 1.35], [690, 1884, 1.55], [850, 1880, 1.55], [975, 1846, 1.35]].map(([x, y, k]) => diya(x, y, k)).join('')}${dots('legacy-dm', 26, '#ffc878')}</g></g>
    <g id="legacy-m" opacity="0"><rect width="1080" height="1920" fill="#0d1a48"/><circle cx="540" cy="750" r="620" fill="${u('lamp')}" opacity="0.35"/><g transform="translate(0,-70)">${LM.svg}</g></g>`;

  // timeline
  c.fo('#legacy-sw', 0.05, 1.1); drift(c, '#legacy-sw1', 0, -230, -90, 1.2, 0, 'power1.out'); drift(c, '#legacy-sw2', 0, 240, -70, 1.2, 0, 'power1.out');
  c.s('drums', 0, 0.16, { bed: 1, dur: kd, fo: 1.2 }); c.s('yell', 0.45, 0.14, { bed: 1, ms: 3, dur: kd - 0.4, fo: 0.7 });
  c.cam(0, kd + 0.2, [1.14, 540, 1150], [1.0, 540, 1100], 'sine.inOut', '#legacy-1c'); c.wave('#legacy-ns', 0, kd); drift(c, '#legacy-1cl', 0, 60, 0, kd);
  c.mouth('#legacy-r1', 0.5, 'O'); c.mouth('#legacy-r2', 0.7, 'O');
  c.k('सिखों की जीत', 0.35, kd - 0.15, { dark: 1, size: 84, top: 520 });
  c.iris('#legacy-2', kd - 0.2, 540, 1450, 0.65); c.hide('#legacy-1', kd + 0.5);
  c.cam(kd - 0.2, az - kd + 0.3, [1.0, 540, 1150], [1.2, 540, 1370], 'sine.inOut', '#legacy-2c'); c.flick('#legacy-2 .flm', kd - 0.2, az - kd + 0.4); drift(c, '#legacy-motes', kd, 0, -90, az - kd, 0, 'none');
  ['legacy-b0', 'legacy-b1', 'legacy-b2'].forEach((n) => c.face(`#${n}`, kd, 'C'));
  c.s('deep', kd, 0.32); c.s('heart', kho, 0.3);
  c.k('अकाली जी जैसा|योद्धा खो दिया', kd + 0.15, az - 0.15, { dark: 1 });
  wipe(c, '#legacy-3', az - 0.25, 0.45); c.hide('#legacy-2', az + 0.22);
  const d3 = kah - az + 0.25;
  c.cam(az - 0.25, d3, [1.1, 600, 1300], [1.0, 500, 1150], 'sine.inOut', '#legacy-3c');
  c.mv('#legacy-az', az - 0.25, d3, [260, 0], [-720, -60], 'power1.in'); c.mv('#legacy-f0', az - 0.25, d3, [120, 0], [-640, -20], 'none'); c.mv('#legacy-f1', az - 0.25, d3, [220, 0], [-780, -40], 'none');
  c.gallop('#legacy-azh', az - 0.2, d3 - 0.1); c.bob('#legacy-azh-p', az, d3 - 0.3, 14, 0.17); c.gallop('#legacy-fa-r0', az - 0.15, d3 - 0.2); c.gallop('#legacy-fb-r0', az - 0.1, d3 - 0.3); c.bob('#legacy-fa-b0', az, d3 - 0.3, 7, 0.19); c.bob('#legacy-fb-b0', az + 0.07, d3 - 0.4, 10, 0.18);
  dustLoop(c, 'legacy-fd', 5, az, kah, 0.3, 1.6, 0.7); drift(c, '#legacy-3cl', az, -50, 0, d3);
  c.s('gallop', az, 0.24, { dur: Math.max(1.6, d3 - 0.5), fo: 0.9 });
  c.k('अज़ीम ख़ान भागा', az, pes - 0.15); c.k('पेशावर की ओर|फिर मुँह न किया', pes, kah - 0.15);
  wipe(c, '#legacy-d', kah - 0.25, 0.55); c.hide('#legacy-3', kah + 0.32);
  const dd = ye - kah + 0.45;
  c.cam(kah - 0.25, dd, [1.0, 540, 1180], [1.17, 520, 1450], 'sine.inOut', '#legacy-dc'); drift(c, '#legacy-dcl', kah, -60, 0, dd); drift(c, '#legacy-dm', kah, 0, -80, dd, 0, 'none');
  c.flick('#legacy-d .flm', kah - 0.2, dd);
  [0, 1, 2, 3, 4, 5].forEach((i) => c.j(`tl.fromTo("#legacy-dn${i} .fl",{attr:{transform:"skewY(2) scale(1,1)"}},{attr:{transform:"skewY(-2) scale(0.96,1.01)"},duration:${r2(1.25 + (i % 3) * 0.15)},ease:"sine.inOut",yoyo:true,repeat:${Math.max(1, Math.floor(dd / 1.3))},immediateRender:false},${r2(kah - 0.25)});`));
  ['legacy-d0', 'legacy-d1', 'legacy-d2'].forEach((n) => c.face(`#${n}`, kah - 0.25, 'C'));
  c.at('#legacy-mr .hdr', mush, 1.6, 'translate(0,16) rotate(9)', 'translate(0,26) rotate(12)', 'sine.inOut'); c.at('#legacy-mr .up', mush, 1.6, 'rotate(7)', 'rotate(10)', 'sine.inOut');
  c.s('deep', kah, 0.28); c.s('heart', mush + 0.3, 0.22); c.s('swell', akb, 0.2); c.s('wind', kah, 0.1, { bed: 1, dur: dd, fo: 0.8 });
  c.k('महाराजा की|सबसे मुश्किल जंग', mush - 0.35, akb - 0.12); c.k('अकाली जी के बिना|फ़तह न हो पाती', akb, ye - 0.15, { gold: 1 });
  c.iris('#legacy-m', ye - 0.15, 540, 1500, 0.8); c.hide('#legacy-d', ye + 0.7);
  c.j(`tl.fromTo("#legacy-mring",{attr:{transform:"rotate(0,540,820)"}},{attr:{transform:"rotate(90,540,820)"},duration:${r2(c.D - ye)},ease:"none",immediateRender:false},${r2(ye)});`);
  c.ring(tn, 540, 750, 900, '#ffd9a0', 24, 0.9); c.s('deep', tn, 0.3); c.s('swell', tn + 0.1, 0.22);
  c.k('अकाली फूला सिंह|1761 – 1823', tn, c.D, { name: 1, size: 96, size2: 58, top: 1098, hold: 1 });
};

SC.finale = (c) => {
  // v9 finale: only the Khalsa flag. A tall saffron Nishan Sahib with the Khanda on a wrapped staff with a khanda head, waving in
  // the wind against a dawn sky; the camera rises up the staff to the cloth. The Fateh lands on the spoken words with soft nagara hits.
  const W = c.W;
  const cloth = (a, b) => `M268,566 C440,${516 + a} 640,${724 - a} 1022,${868 + b} C650,${904 - a} 450,${1236 + a} 268,1180Z`;
  const fold = (a, b, k) => `M268,${k} C440,${k - 36 + a} 640,${r1(k + (868 - k) * 0.55 - a)} 940,${r1(868 + b * 0.8 + (k - 868) * 0.1)}`;
  const A = [62, -34], B = [-62, 38];
  const wrap = [...Array(30)].map((_, i) => `<path d="M232,${600 + i * 62} L266,${566 + i * 62}" stroke="#a8580e" stroke-width="9"/>`).join('');
  const rays = `<g id="finale-rays" transform="rotate(0,560,872)">${[...Array(16)].map((_, i) => `<path transform="rotate(${i * 22.5},560,872)" d="M560,872 L500,-700 L620,-700Z" fill="#ffe2a0" opacity="0.13"/>`).join('')}</g>`;
  c.svg += `<g id="finale-cam" transform="${camT(1.42, 400, 1560)}">${sky('sky', [[0, '#16245c'], [0.4, '#4a5aa0'], [0.62, '#e88c52'], [0.78, '#fac880'], [1, '#fbe0a8']])}${stars(24, 380)}
    <circle cx="560" cy="1560" r="520" fill="${u('sun')}" opacity="0.65"/><g transform="translate(0,190)">${rays}</g>${clouds('finale-cl', 5, 330, 760, 0.45)}${clouds('finale-cl2', 4, 1330, 1640, 0.55)}
    ${ART.mountains(1960, 210, '#6a4a62', '#e8c8c0')}${ART.mountains(2030, 130, '#4a3040')}<rect x="-600" y="2020" width="2300" height="600" fill="#4a3040"/>
    <g id="finale-flag" transform="translate(0,190)"><circle id="finale-halo" cx="560" cy="872" r="330" fill="${u('glow')}" opacity="0.5"/>
    <rect x="232" y="540" width="36" height="1900" rx="8" fill="#f0902a" class="ol"/>${wrap}<rect x="238" y="560" width="8" height="1860" fill="#ffd08a" opacity="0.6"/>
    <rect x="220" y="522" width="60" height="30" rx="8" fill="#c9ccd6" class="ol" style="stroke-width:4"/><circle cx="250" cy="504" r="20" fill="#e8bc50" class="ol" style="stroke-width:4"/>
    <g transform="translate(250,402) scale(1.25)">${khanda('#f4f6fb')}</g>
    <path id="finale-fl" d="${cloth(...A)}" fill="#f0902a" class="ol" style="stroke-width:7"/>
    <path id="finale-f1" d="${fold(A[0], A[1], 700)}" fill="none" stroke="#c86a10" stroke-width="30" stroke-linecap="round" opacity="0.55"/>
    <path id="finale-f2" d="${fold(A[0], A[1], 1050)}" fill="none" stroke="#c86a10" stroke-width="38" stroke-linecap="round" opacity="0.5"/>
    <path id="finale-f3" d="${fold(A[0] * 0.8, A[1], 610)}" fill="none" stroke="#ffc066" stroke-width="18" stroke-linecap="round" opacity="0.75"/>
    <path d="M268,566 L268,1180" stroke="#e8bc50" stroke-width="14"/>
    <g transform="translate(500,872)"><circle r="150" fill="${u('glow')}" opacity="0.55"/><g id="finale-kh" transform="translate(0,16) rotate(4) scale(1.6)">${khanda('#17276c')}</g></g></g>
    ${motes(30, '#ffe6b0')}</g>`;
  // the cloth in the wind: two shapes of the same path, back and forth
  const per = 0.72, rep = Math.max(1, Math.ceil(c.D / per));
  const wv = (sel, a, b) => c.j(`tl.fromTo("${sel}",{attr:{d:"${a}"}},{attr:{d:"${b}"},duration:${per},ease:"sine.inOut",yoyo:true,repeat:${rep},immediateRender:false},0);`);
  wv('#finale-fl', cloth(...A), cloth(...B));
  wv('#finale-f1', fold(A[0], A[1], 700), fold(B[0], B[1], 700)); wv('#finale-f2', fold(A[0], A[1], 1050), fold(B[0], B[1], 1050)); wv('#finale-f3', fold(A[0] * 0.8, A[1], 610), fold(B[0] * 0.8, B[1], 610));
  c.j(`tl.fromTo("#finale-kh",{attr:{transform:"translate(0,16) rotate(4) scale(1.6)"}},{attr:{transform:"translate(0,-16) rotate(-4) scale(1.6)"},duration:${per},ease:"sine.inOut",yoyo:true,repeat:${rep},immediateRender:false},0);`);
  const rise = Math.max(2.2, c.D * 0.62);
  c.cam(0, rise, [1.42, 400, 1560], [1.02, 560, 960], 'sine.inOut'); c.cam(rise + 0.01, Math.max(0.4, c.D - rise - 0.01), [1.02, 560, 960], [1.0, 560, 945], 'sine.out');
  c.at('#finale-rays', 0, c.D, 'rotate(0,560,872)', 'rotate(26,560,872)', 'none');
  drift(c, '#finale-cl', 0, 70, 0, c.D, 0, 'none'); drift(c, '#finale-cl2', 0, -90, 0, c.D, 0, 'none'); drift(c, '#finale-motes', 0, 0, -120, c.D, 0, 'none');
  const hits = [W('वाहेगुरु'), W('ख़ालसा'), W('वाहेगुरु जी की'), W('फ़तह')];
  hits.forEach((t, i) => { c.s('nagara', t, i === 3 ? 0.46 : 0.26); c.kick(t + 0.02, i === 3 ? 8 : 4); });
  c.j(`tl.fromTo("#finale-halo",{opacity:0.5},{opacity:1,duration:0.5,ease:"sine.out",immediateRender:false},${r2(hits[3])});`);
  c.ring(hits[3], 540, 1090, 1100, '#ffd9a0', 30, 0.8);
  c.s('wind', 0, 0.2, { bed: 1, dur: c.D, fo: 1 }); c.s('swell', hits[3] + 0.2, 0.26);
  c.k('वाहेगुरु जी का ख़ालसा', hits[0], c.D, { size: 74, hold: 1 });
  c.k('वाहेगुरु जी की फ़तह!', hits[2], c.D, { name: 1, size: 74, top: 380, hold: 1 });
};

// ================= write =================
const FONTS = `@font-face{font-family:'Mukta';src:url('assets/fonts/Mukta-Deva.woff2') format('woff2');font-weight:600;font-style:normal;unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF;}@font-face{font-family:'Cinzel';src:url('assets/fonts/Cinzel.woff2') format('woff2');font-weight:400 900;font-style:normal;unicode-range:U+0020-007F,U+00B7,U+2013-2014;}`;

// ---------------- v4 transition language ----------------
// the steel chakkar ring drawn on an iris edge: dark outline, steel band, bright inner edge, engraved dashes and a glint that spin
function chakkarRing(gid, x, y) {
  return `<g id="${gid}" opacity="0"><circle id="${gid}-o" cx="${x}" cy="${y}" r="0" fill="none" stroke="${OL}" stroke-width="44"/>
    <circle id="${gid}-s" cx="${x}" cy="${y}" r="0" fill="none" stroke="#c9ccd6" stroke-width="30"/>
    <circle id="${gid}-h" cx="${x}" cy="${y}" r="0" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.85"/>
    <g id="${gid}-sp" transform="rotate(0,${x},${y})"><circle id="${gid}-d" cx="${x}" cy="${y}" r="0" fill="none" stroke="#7d8496" stroke-width="12" stroke-dasharray="5 30"/>
    <circle id="${gid}-g" cx="${x}" cy="${y}" r="0" fill="none" stroke="#fffbe8" stroke-width="20" stroke-dasharray="70 4000" stroke-linecap="round"/></g></g>`;
}
function ringTween(js, g, t, d, r0, r1v, ease, x, y) {
  const T = (v) => r2(Math.max(0, v));
  js.push(`tl.set("${g}",{opacity:1},${T(t)});`);
  for (const [s, off] of [['o', 0], ['s', 0], ['h', -10], ['d', 0], ['g', 0]])
    js.push(`tl.fromTo("${g}-${s}",{attr:{r:${Math.max(0, r0 + off)}}},{attr:{r:${Math.max(0, r1v + off)}},duration:${d},ease:"${ease}",immediateRender:false},${T(t)});`);
  js.push(`tl.fromTo("${g}-sp",{attr:{transform:"rotate(0,${x},${y})"}},{attr:{transform:"rotate(${r1v > r0 ? 220 : -220},${x},${y})"},duration:${d},ease:"none",immediateRender:false},${T(t)});`);
  js.push(`tl.set("${g}",{opacity:0},${T(t + d + 0.02)});`);
}
function transitions(c) {
  const { id, D } = c, tr = TR[id], j = (s) => c.js.push(s);
  const ic = tr.ic || [540, 960], oc = tr.oc || [540, 960];
  // ---- in
  if (tr.in === 'iris') {
    j(`tl.fromTo("#${id}-all",{clipPath:"circle(0px at ${ic[0]}px ${ic[1]}px)"},{clipPath:"circle(2200px at ${ic[0]}px ${ic[1]}px)",duration:0.62,ease:"power3.out",immediateRender:true},0);tl.set("#${id}-all",{clipPath:"none"},0.64);`);
    c.ov += chakkarRing(`${id}-ri`, ic[0], ic[1]); ringTween(c.js, `#${id}-ri`, 0, 0.62, 0, 2200, 'power3.out', ic[0], ic[1]);
  } else if (tr.in === 'drum') {
    j(`tl.fromTo("#${id}-punch",{scale:1.09},{scale:1,duration:0.42,ease:"expo.out",immediateRender:true},0);`);
    c.ring(0, 540, 960, 1250, '#dfe8ff', 48, 0.6); c.tint(0, '#8fa8ff', 0.3, 0.3); c.s('nagara', 0.02, 0.5); c.kick(0.02, 14);
  } else if (tr.in === 'dusk' || tr.in === 'dawn') {
    j(`tl.fromTo("#${id}-all",{opacity:0},{opacity:1,duration:${tr.in === 'dawn' ? 1.1 : 0.85},ease:"power1.inOut",immediateRender:true},0);`);
  } else if (tr.in === 'leak') {
    j(`tl.fromTo("#${id}-all",{opacity:0.2},{opacity:1,duration:0.55,ease:"power1.out",immediateRender:true},0);`);
    j(`tl.fromTo("#${id}-leak",{opacity:0.95},{opacity:0,duration:1.2,ease:"sine.in",immediateRender:true},0);`);
    j(`tl.fromTo("#${id}-leak .lk-a",{xPercent:0},{xPercent:22,duration:1.2,ease:"sine.out",immediateRender:true},0);tl.fromTo("#${id}-leak .lk-g",{xPercent:0},{xPercent:26,duration:1.2,ease:"sine.out",immediateRender:true},0);`);
  }
  // ---- out
  if (tr.out === 'iris') {
    const t = r2(D - 0.52);
    j(`tl.fromTo("#${id}-all",{clipPath:"circle(2200px at ${oc[0]}px ${oc[1]}px)"},{clipPath:"circle(0px at ${oc[0]}px ${oc[1]}px)",duration:0.5,ease:"power3.in",immediateRender:false},${t});`);
    c.ov += chakkarRing(`${id}-ro`, oc[0], oc[1]); ringTween(c.js, `#${id}-ro`, t, 0.5, 2200, 0, 'power3.in', oc[0], oc[1]);
    c.s('whirr', D - 0.14, 0.3);
  } else if (tr.out === 'dusk') {
    j(`tl.fromTo("#${id}-all",{opacity:1},{opacity:0,duration:0.85,ease:"power1.inOut",immediateRender:false},${r2(D - 0.85)});`);
  } else if (tr.out === 'leak') {
    j(`tl.fromTo("#${id}-leak",{opacity:0},{opacity:0.95,duration:0.9,ease:"sine.out",immediateRender:false},${r2(D - 0.9)});`);
    j(`tl.fromTo("#${id}-leak .lk-a",{xPercent:-24},{xPercent:0,duration:0.9,ease:"sine.inOut",immediateRender:false},${r2(D - 0.9)});tl.fromTo("#${id}-leak .lk-r",{xPercent:20},{xPercent:0,duration:0.9,ease:"sine.inOut",immediateRender:false},${r2(D - 0.9)});tl.fromTo("#${id}-leak .lk-g",{xPercent:-30},{xPercent:0,duration:0.9,ease:"sine.inOut",immediateRender:false},${r2(D - 0.9)});`);
    c.s('swell', D - 0.1, 0.2);
  }
}
// cloth/film grain tile (feTurbulence), frame-stepped by the timeline (the registry grain-overlay uses an infinite CSS animation,
// which is not seek-safe, so only its texture idea is used)
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='256' height='256' filter='url(%23n)'/%3E%3C/svg%3E")`;

function compHTML(c, i) {
  const id = c.id, D = c.D;
  const HH = { kicks: c.kicks, hand: c.hand };
  const handheld = HH.kicks.length || HH.hand.length ? `
      (function () {
        // closed-form handheld shake (value noise ported from the HyperFrames registry camera-shake): impact kicks decay, holds ramp
        const HH = ${J(HH)};
        const hsh = (i, s) => { let h = Math.imul(i | 0, 374761393) + Math.imul(s | 0, 668265263); h = (h ^ (h >>> 13)) >>> 0; h = Math.imul(h, 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
        const nz = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return hsh(i, s) * (1 - u) + hsh(i + 1, s) * u; };
        const ch = (f, t, s) => nz(f * t + s * 7.13, s) - 0.5;
        const amp = (t) => { let a = 0; for (const [t0, t1, v] of HH.hand) a += v * Math.max(0, Math.min(1, (t - t0) / 0.3, (t1 - t) / 0.3)); for (const [tk, v] of HH.kicks) if (t >= tk) a += v * Math.exp(-(t - tk) * 5.5); return a; };
        const rig = document.getElementById("${id}-rig");
        const apply = (t) => { const a = amp(t), q = Math.min(1, a / 10);
          gsap.set(rig, { x: a * (ch(0.9, t, 1) * 1.4 + ch(2.6, t, 2) * 0.6 + ch(7, t, 3) * 0.5 * q), y: a * (ch(0.8, t, 4) * 1.4 + ch(2.3, t, 5) * 0.6 + ch(6.5, t, 6) * 0.5 * q),
            rotation: a * 0.035 * (ch(1.1, t, 7) + ch(3.1, t, 8) * 0.5), scale: 1 + Math.min(0.06, a * 0.0045) }); };
        const drv = {}; let tv = 0;
        Object.defineProperty(drv, "t", { get() { return tv; }, set(n) { tv = n; apply(n); } });
        apply(0);
        tl.to(drv, { t: ${D}, duration: ${D}, ease: "none" }, 0);
      })();` : '';
  return `<template>
  <style>
    ${FONTS}
    #root{position:absolute;inset:0;overflow:hidden;background:#0b1638;}
    .all{position:absolute;inset:0;}
    svg.stage{position:absolute;left:0;top:0;width:1080px;height:1920px;}
    svg.ov{pointer-events:none;}
    .ol{stroke:${OL};stroke-width:5;stroke-linejoin:round;stroke-linecap:round;}
    .kw{position:absolute;left:60px;width:960px;display:flex;flex-direction:column;align-items:center;gap:12px;font-family:'Mukta','Cinzel',sans-serif;font-weight:600;line-height:1.22;}
    .kw .strip{background:#1d3a8f;border-top:6px solid #f0902a;border-bottom:6px solid #f0902a;padding:2px 34px 6px;border-radius:3px;box-shadow:0 8px 20px rgba(0,0,0,.35);overflow:hidden;clip-path:inset(0% 100% 0% 0%);}
    .kw .ln{display:inline-block;color:#fff8ec;white-space:nowrap;}
    .kw.name .strip{background:#f0902a;border-color:#1d3a8f;}
    .kw.name .ln{color:#12286a;}
    .leak{position:absolute;inset:-16%;opacity:0;overflow:hidden;pointer-events:none;mix-blend-mode:screen;}
    .leak .lk{position:absolute;inset:-20%;}
    .leak .lk-a{background:radial-gradient(ellipse 60% 70% at 14% 58%,rgb(255 241 197/92%),transparent 45%),radial-gradient(ellipse 80% 80% at 26% 54%,rgb(255 126 57/78%),transparent 66%);filter:blur(30px);}
    .leak .lk-r{background:radial-gradient(ellipse 70% 60% at 78% 34%,rgb(255 79 61/62%),rgb(255 44 92/22%) 48%,transparent 76%);filter:blur(44px);}
    .leak .lk-g{background:linear-gradient(104deg,transparent 24%,rgb(255 144 62/30%) 40%,rgb(255 247 205/72%) 51%,rgb(255 124 48/22%) 62%,transparent 78%);filter:blur(22px);}
    .grade{position:absolute;inset:0;opacity:0;mix-blend-mode:color;pointer-events:none;}
    .grain{position:absolute;inset:-80px;pointer-events:none;opacity:0.12;mix-blend-mode:overlay;background-image:${GRAIN};background-size:256px 256px;}
  </style>
  <div id="root" data-composition-id="${id}" data-start="0" data-duration="${D}" data-width="1080" data-height="1920">
    <div id="${id}-all" class="all">
      <div id="${id}-punch" class="all"><div id="${id}-rig" class="all">
      <svg id="${id}-stage" class="stage" viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
        ${DEFS(id)}<defs>${c.defs || ''}</defs>
        ${c.svg}
        <rect width="1080" height="1920" fill="url(#${id}-vig)" pointer-events="none"/>
      </svg>
      </div></div>
      ${c.gradeCol ? `<div id="${id}-grade" class="grade" style="background:${c.gradeCol}"></div>` : ''}
      ${c.kws.join('\n      ')}
    </div>
    <svg id="${id}-ovs" class="stage ov" viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">${c.ov}</svg>
    <div id="${id}-leak" class="leak"><div class="lk lk-a"></div><div class="lk lk-r"></div><div class="lk lk-g"></div></div>
    <div id="${id}-grain" class="grain"></div>
  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
      ${c.js.join('\n      ')}
      tl.fromTo("#${id}-grain",{backgroundPosition:"0px 0px"},{backgroundPosition:"${Math.round(D * 12) * 37}px ${Math.round(D * 12) * 53}px",duration:${D},ease:"steps(${Math.round(D * 12)})",immediateRender:true},0);${handheld}
      window.__timelines = window.__timelines || {};
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`;
}

const comps = [], audio = [];
let start = 0;
fs.mkdirSync(path.join(PROJ, 'compositions'), { recursive: true });
ORDER.forEach((id, i) => {
  const c = ctx(id);
  SC[id](c);
  transitions(c);
  fs.writeFileSync(path.join(PROJ, 'compositions', id + '.html'), compHTML(c, i));
  comps.push({ id, start: r2(start), D: c.D });
  audio.push({ src: `assets/voice/${c.line.id}.mp3`, start: r2(start + c.line.at), dur: r2(c.vd), vol: 1.2, voice: true });
  for (const f of c.fx) {
    const [file, peak, len] = SFX[f.name] || (() => { throw new Error('unknown sfx ' + f.name); })();
    let ms = f.ms ?? 0, at = start + f.t - (f.bed ? 0 : peak - ms);
    if (at < 0) { ms += -at; at = 0; }
    const dur = Math.min(f.dur ?? len - ms, len - ms);
    if (dur > 0.05) audio.push({ src: `assets/sfx/${file}.mp3`, start: r2(at), dur: r2(dur), ms: r2(ms), vol: f.vol, fi: f.fi, fo: f.fo });
  }
  console.log(`${id.padEnd(9)} start ${start.toFixed(2).padStart(6)}  dur ${c.D.toFixed(2)}  (voice ${c.vd.toFixed(2)}, ${c.fx.length} sfx)`);
  start += c.D;
});
const TOTAL = r2(start);
// pack sound effects into lanes so clips on one track never overlap
const lanes = [];
const sfxTags = audio.filter((a) => !a.voice).sort((a, b) => a.start - b.start).map((a, i) => {
  let L = lanes.findIndex((end) => end <= a.start - 0.02);
  if (L < 0) { lanes.push(0); L = lanes.length - 1; }
  lanes[L] = a.start + a.dur;
  a.dur = r2(Math.min(a.dur, TOTAL - a.start - 0.05));
  return `      <audio id="sfx${i}" class="clip" src="${a.src}" data-start="${a.start}" data-duration="${a.dur}" data-media-start="${a.ms}" data-volume="${a.vol}"${a.fi ? ` data-fade-in="${a.fi}"` : ''}${a.fo ? ` data-fade-out="${a.fo}"` : ''} data-track-index="${3 + L}"></audio>`;
});
const index = `<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #0b0816; }
      #root { width: 100%; height: 100%; position: relative; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
${comps.map((s) => `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.start}" data-duration="${s.D}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`).join('\n')}
${audio.filter((a) => a.voice).map((a, i) => `      <audio id="vo${i}" class="clip" src="${a.src}" data-start="${a.start}" data-duration="${a.dur}" data-volume="${a.vol}" data-track-index="2"></audio>`).join('\n')}
${sfxTags.join('\n')}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
fs.writeFileSync(path.join(PROJ, 'index.html'), index);
console.log(`total ${TOTAL}s, ${sfxTags.length} sfx in ${lanes.length} lanes -> ${PROJ}`);
