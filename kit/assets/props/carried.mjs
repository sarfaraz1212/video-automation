// Synced from 20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh new/s01.mjs on 2026-12-13 by scripts/sync_assets.py; pending approval.
// What s01 needs that the kit lacks (Anandpur, Vaisakhi 1699). Things and one crowd view; no named person is drawn here.
//  - a clay pot (matka) and a cloth bundle (gathri) carried on the head, a craftsman's hammer in the hand: they ride on a walking toon
//    (the kit's jogT moves the toon; carryWalk() gives the same motion to what he or she carries);
//  - a drawn talwar resting point down on the dais against the gaddi (it stands for the Guru's sword on the dais; no hand, no figure);
//  - a man or woman of the sangat seen from behind, head and shoulders (for the rows of the seated sangat in front of the camera).
// Sizes are in toon units, so the scene passes the carrier's own toon scale s = FIG(kind, k) and the thing comes out the right size.
import { FIG, RIG, SH, fk, man, r1, r2, r3 } from '../../rig.mjs';
import { SIKH } from '../../soldiers/khalsa/index.mjs';

// real sizes against a 1.75 m person (RIG.toonH toon units tall): pot 36 cm across, bundle 45 cm, hammer 34 cm long, talwar 90 cm
const CARRY = { matka: { w: 128, h: 118 }, gathri: { w: 160, h: 92 }, hammer: { l: 120 } };
const HEAD_TOP = 668;           // the top of a covered head (chadar or pagri) above the feet, in toon units
const PERSON_PX = (kind, k) => FIG(kind, k) * RIG.toonH;
const TALWAR = { len: 314, base: 40 };   // the drawn akaliTalwar from pommel to tip (its own units), and the stand's height
// the talwar's k for a man of FIG kind at scale k standing at the same depth: a 0.9 m blade and hilt
const talwarK = (kind, k) => r3((PERSON_PX(kind, k) * 0.9 / 1.75) / TALWAR.len);

// ---- the clay pot; (x, y) is the middle of its base, s its scale (toon units) ----
const matka = (id, x, y, s, o = {}) => {
  const c = o.col || '#b8582e', d = o.dark || '#8a3a1c', hi = o.hi || '#e08a5a', { w, h } = CARRY.matka, R = w / 2;
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r3(s)})" data-k="prop" data-base="${r1(y)}" data-h="${h}">
    <ellipse cx="0" cy="-2" rx="30" ry="7" fill="#e8d8b0" class="ol" style="stroke-width:3"/>
    <path d="M-22,-4 C-${R + 6},-14 -${R + 4},-${h - 44} -30,-${h - 26} L30,-${h - 26} C${R + 4},-${h - 44} ${R + 6},-14 22,-4 Z" fill="${c}" class="ol"/>
    <path d="M-${R - 6},-${r1(h * 0.42)} Q0,-${r1(h * 0.34)} ${R - 6},-${r1(h * 0.42)}" fill="none" stroke="${d}" stroke-width="5"/>
    <path d="M-${R - 10},-${r1(h * 0.52)} Q0,-${r1(h * 0.45)} ${R - 10},-${r1(h * 0.52)}" fill="none" stroke="#f2d8a8" stroke-width="3" stroke-dasharray="6 6"/>
    <path d="M-${R - 14},-${r1(h * 0.3)} C-${R - 8},-${r1(h * 0.55)} -${R - 20},-${r1(h * 0.7)} -34,-${r1(h * 0.74)}" fill="none" stroke="${hi}" stroke-width="6" opacity="0.6" stroke-linecap="round"/>
    <path d="M-30,-${h - 26} L-26,-${h - 8} L26,-${h - 8} L30,-${h - 26} Z" fill="${c}" class="ol" style="stroke-width:3"/>
    <ellipse cx="0" cy="-${h - 8}" rx="34" ry="9" fill="${d}" class="ol" style="stroke-width:3"/>
    <ellipse cx="0" cy="-${h - 6}" rx="22" ry="5" fill="#3a1c0e"/>
  </g>`;
};

// ---- a cloth bundle tied at the top; (x, y) is the middle of its base ----
const gathri = (id, x, y, s, o = {}) => {
  const c = o.col || '#d8c49a', d = o.dark || '#a8946a', st = o.stripe || '#b8243a', { w, h } = CARRY.gathri, R = w / 2;
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r3(s)})" data-k="prop" data-base="${r1(y)}" data-h="${h}">
    <path d="M-${R},-10 Q-${R + 6},-${h - 30} -24,-${h - 22} L24,-${h - 22} Q${R + 6},-${h - 30} ${R},-10 Q0,6 -${R},-10 Z" fill="${c}" class="ol"/>
    <path d="M-${R - 10},-${r1(h * 0.4)} Q0,-${r1(h * 0.3)} ${R - 10},-${r1(h * 0.4)}" fill="none" stroke="${st}" stroke-width="7"/>
    <path d="M-${R - 20},-16 Q-20,-${r1(h * 0.55)} -6,-${h - 24} M${R - 24},-14 Q20,-${r1(h * 0.5)} 8,-${h - 24}" fill="none" stroke="${d}" stroke-width="4"/>
    <path d="M-24,-${h - 22} Q-34,-${h + 4} -8,-${h - 6} Q0,-${h - 18} 8,-${h - 6} Q34,-${h + 4} 24,-${h - 22} Z" fill="${c}" class="ol" style="stroke-width:3"/>
    <circle cx="0" cy="-${h - 20}" r="9" fill="${d}" class="ol" style="stroke-width:3"/>
  </g>`;
};

// ---- a hammer gripped in a toon's right hand, in the toon's own units; arm = [shoulder, elbow] as given to toon ----
const hammer = (id, arm) => {
  const [hx, hy] = fk('R', arm[0], arm[1]), L = CARRY.hammer.l;
  return `<g id="${id}" transform="translate(${r1(hx)},${r1(hy)}) rotate(8)" data-k="prop" data-h="${L}">
      <rect x="-7" y="-6" width="14" height="${L - 22}" rx="5" fill="#8a5a2e" class="ol" style="stroke-width:3"/>
      <path d="M-34,${L - 30} L34,${L - 30} L34,${L - 6} L-34,${L - 6} Z" fill="#5a5f6a" class="ol" style="stroke-width:3"/>
      <path d="M-30,${L - 26} L30,${L - 26}" stroke="#aab0bc" stroke-width="3"/></g>`;
};

// ---- what a walking toon carries: drawn in the toon's frame (translate X,Y, scale s, flip) inside three groups that carryWalk() moves
// exactly as jogT moves the toon: <id>-ld bobs with <p>-fig, <id>-lu leans with <p>-upper, <id>-sw swings with <p>-RA (about the shoulder).
// head: true puts `inner` on the head top (inner is drawn with its base at 0,0); otherwise inner is already in toon units.
export const carried = (id, X, Y, s, inner, o = {}) => {
  const sx = o.flip ? -s : s;
  const body = o.head ? `<g transform="translate(0,${-(o.top || HEAD_TOP)})">${inner}</g>` : inner;
  return `<g transform="translate(${r1(X)},${r1(Y)}) scale(${r3(sx)},${r3(s)})"><g id="${id}-ld"><g id="${id}-lu"><g id="${id}-sw">${body}</g></g></g></g>`;
};
// the GSAP lines that give carried(id) the same walk as jogT(p, t, d, per, a) (same defaults: per 0.4)
const carryWalk = (id, t, d, per = 0.4) => {
  const n = Math.max(1, Math.round(d / per)), end = r3(t + n * per), [sx, sy] = SH.R;
  const turn = (sel, from, to, extra) => `tl.fromTo('#${id}${sel}', { attr: { transform: 'rotate(${from}${extra})' } }, { attr: { transform: 'rotate(${to}${extra})' }, duration: ${per}, ease: 'sine.inOut', yoyo: true, repeat: ${n - 1}, immediateRender: false }, ${r2(t)});`;
  return [
    turn('-lu', 6.5, 6, ' 0 -80'), turn('-sw', -7, 7, ` ${sx} ${sy}`),
    `tl.fromTo('#${id}-ld', { y: 0 }, { y: -7, duration: ${r3(per / 2)}, ease: 'sine.inOut', yoyo: true, repeat: ${n * 2 - 1}, immediateRender: false }, ${r2(t)});`,
    `tl.set('#${id}-lu', { attr: { transform: 'rotate(0 0 -80)' } }, ${end}); tl.set('#${id}-sw', { attr: { transform: 'rotate(0 ${sx} ${sy})' } }, ${end}); tl.set('#${id}-ld', { y: 0 }, ${end});`,
  ].join(' ');
};

// ---- a drawn talwar resting point down on the dais, leaning (lean degrees, negative = hilt to the left) on the gaddi beside it ----
// (x, y) is where the point touches the dais. Drawn point down in its own units: the point at (0,0), the hilt axis at x = -14,
// the blade widest (24) just under the guard (y -230) and tapering, with a curve, to a sharp point; grip, disc pommel and nub
// above, the nub top at -TALWAR.len. ids: <id>-run (a light that runs down the edge from the guard to the point: tween
// stroke-dashoffset from RUN[0] to RUN[1]), <id>-gl (a white glow on the blade)
const RUN = [50, -280];
const TALWAR_GUARD = 230;
const talwarRest = (id, x, y, k, lean = -24) => {
  const G = TALWAR_GUARD, L = TALWAR.len, gold = '#d8a838';
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r3(k)})" data-k="prop" data-base="${r1(y)}" data-h="${L}">
    <ellipse cx="${r1(-L * 0.18)}" cy="3" rx="${r1(L * 0.24)}" ry="9" fill="rgba(24,14,8,.38)"/>
    <g transform="rotate(${lean})">
      <circle id="${id}-gl" cx="-12" cy="-150" r="150" fill="url(#glowW)" opacity="0"/>
      <path d="M-26,-${G} C-26,-140 -18,-48 0,0 C-3,-60 -2,-160 -2,-${G} Z" fill="#e4eaf2" class="ol" style="stroke-width:3"/>
      <path d="M-19,-${G - 8} C-19,-150 -15,-80 -7,-34" fill="none" stroke="#9aa8b8" stroke-width="3" stroke-linecap="round"/>
      <path id="${id}-run" d="M-4,-${G - 6} C-3,-160 -4,-80 -1,-6" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-dasharray="50 400" stroke-dashoffset="${RUN[0]}"/>
      <path d="M-20,-${G} L-14,-${G - 22} L-8,-${G} Z" fill="${gold}" class="ol" style="stroke-width:2"/>
      <path d="M-48,-${G} Q-56,-${G + 7} -50,-${G + 14} L22,-${G + 14} Q28,-${G + 7} 20,-${G} Z" fill="${gold}" class="ol" style="stroke-width:3"/>
      <rect x="-21" y="-${L - 30}" width="14" height="${L - G - 44}" rx="4" fill="#3a2416" class="ol" style="stroke-width:3"/>
      <path d="M-21,-${G + 28} L-7,-${G + 28} M-21,-${G + 42} L-7,-${G + 42}" stroke="#e0b040" stroke-width="3"/>
      <path d="M-26,-${L - 24} Q-14,-${L - 4} -2,-${L - 24} Z" fill="${gold}" class="ol" style="stroke-width:3"/>
      <ellipse cx="-14" cy="-${L - 26}" rx="22" ry="6" fill="${gold}" class="ol" style="stroke-width:3"/>
      <circle cx="-14" cy="-${L - 4}" r="4" fill="${gold}" class="ol" style="stroke-width:2"/>
    </g>
  </g>`;
};
// a point given in the talwar's own units, in the scene's units (for glints on the blade)
const talwarPt = (x, y, k, lean, px, py) => {
  const a = (lean * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [r1(x + k * (px * c - py * s)), r1(y + k * (px * s + py * c))];
};

// ---- a man (pagri) or a woman (chadar) of the sangat seen from behind, head and shoulders; (x, y) is the middle of the cut at mid-chest,
// s the toon scale of a person at that depth (the head is the same size as a toon's head at s). pal: { cloth, clothSh, crown, crownSh, skin }
const BACK_H = 330;             // from the cut to the top of the pagri, toon units
const sangatBack = (id, x, y, s, pal, o = {}) => {
  const chadar = o.chadar, sk = pal.skinSh || pal.skin || '#a8704a';
  const shoulders = `<path d="M-128,0 L-124,-96 Q-118,-136 -60,-150 L60,-150 Q118,-136 124,-96 L128,0 Z" fill="${pal.cloth}" class="ol"/>
    <path d="M-40,-140 Q0,-120 40,-140 M-90,-120 L-96,-10 M90,-120 L96,-10" fill="none" stroke="${pal.clothSh}" stroke-width="5"/>`;
  const head = chadar
    ? `<path d="M-74,-196 Q-80,-322 0,-328 Q80,-322 74,-196 L96,-120 Q0,-104 -96,-120 Z" fill="${pal.crown}" class="ol"/>
       <path d="M-50,-300 Q0,-318 50,-300 M-64,-230 Q0,-246 64,-230" fill="none" stroke="${pal.crownSh}" stroke-width="5"/>`
    : `<rect x="-26" y="-186" width="52" height="44" fill="${sk}" class="ol" style="stroke-width:4"/>
       <ellipse cx="-62" cy="-232" rx="12" ry="20" fill="${pal.skin}" class="ol" style="stroke-width:3"/><ellipse cx="62" cy="-232" rx="12" ry="20" fill="${pal.skin}" class="ol" style="stroke-width:3"/>
       <path d="M-62,-200 Q-74,-300 0,-${BACK_H} Q74,-300 62,-200 Q0,-180 -62,-200 Z" fill="${pal.crown}" class="ol"/>
       <path d="M-58,-232 Q0,-262 58,-246 M-60,-268 Q0,-300 56,-282 M-40,-300 Q0,-322 36,-312" fill="none" stroke="${pal.crownSh}" stroke-width="6"/>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(s)})"><g id="${id}" data-k="fig">${shoulders}${head}</g></g>`;
};

// ---- the Panj Pyare and the Guru as full figures (the viewer's note on s01, 2026-12-11) ----
// The Panj Pyare: kesri chola and kesri dastar, a blue kamarkassa; five faces, five beards, the same bana.
const PANJ_BASE = { ...SIKH[2], cloth: '#ee8a24', clothSh: '#c8701a', torso: '#ee8a24', sleeve: '#ee8a24', border: '#1f3a8a', legs: '#efe6d0',
  belt: '#1f3a8a', sash: '#1f3a8a', crown: '#f39a2c', crownSh: '#c8701a', hw: 'dastarYoung', dastarBand: '#1f3a8a' };
const PANJ = [
  { ...PANJ_BASE, skin: '#c98e64', skinSh: '#a8704a', beardType: 'long' },
  { ...PANJ_BASE, skin: '#b87e56', skinSh: '#986040', beardType: 'full' },
  { ...PANJ_BASE, skin: '#d29a6e', skinSh: '#b27a50', beardType: 'long', beard: '#2a2420', stacheCol: '#2a2420' },
  { ...PANJ_BASE, skin: '#c08458', skinSh: '#a06640', beardType: 'full' },
  { ...PANJ_BASE, skin: '#cc9468', skinSh: '#ac744c', beardType: 'trim' },
];
// the kirpan held upright beside the head (right hand): the blade runs up and out, clear of the face
const KIRPAN_UP = { R: [0, -165, 'sword'], L: [10, -6] };
const panjPyara = (id, i, x, y, k, o = {}) => man(id, PANJ[i % 5], 'man', k, { X: x, Y: y, arms: o.arms || KIRPAN_UP, ex: o.ex || { e: 'O', m: 'N' } });

// The Guru: royal white jama with a gold border, kesri kamarkassa and dastar with the kalgi (the rig's 'dastar' plume), pearls.
// No face is drawn: a white light stands where the face would be (inside the head's own group, so it bows with the head).
const GURU = { ...SIKH[1], skin: '#d6a07a', skinSh: '#b68060', cloth: '#f7f2e4', clothSh: '#ddd2b8', torso: '#f7f2e4', sleeve: '#f7f2e4', legs: '#f7f2e4',
  border: '#e0b040', belt: '#f0902a', sash: '#f0902a', crown: '#f39a2c', crownSh: '#c8701a', dastarBand: '#e0b040', hw: 'dastar', gem: '#c8283a',
  neck: true, pearls: true, shoe: '#c8a040', beard: null, stache: null };
const FACE_LIGHT = { cy: -532, rx: 88, ry: 98, halo: 210 };
const faceLight = (id) => `<g id="${id}-lt"><circle cx="0" cy="${FACE_LIGHT.cy}" r="${FACE_LIGHT.halo}" fill="url(#glowW)" opacity="0.9"/>
      <ellipse cx="0" cy="${FACE_LIGHT.cy}" rx="${FACE_LIGHT.rx}" ry="${FACE_LIGHT.ry}" fill="#fffdf6"/>
      <ellipse cx="0" cy="${FACE_LIGHT.cy}" rx="${FACE_LIGHT.rx - 24}" ry="${FACE_LIGHT.ry - 26}" fill="#ffffff"/></g>`;
// The viewer's second note on s01 (2026-12-11): the Guru's face is drawn, with no light or glow over it, and he looks majestic and
// as the old portraits show him at 32 (Vaisakhi 1699): fair, large open eyes, a full black beard and moustache, the dastar with the
// kalgi and its jewel, an ivory royal jama with a gold border, pearls, a kesri kamarkassa and a crimson royal cape with a gold collar.
const GURU_FACE = { ...GURU, skin: '#dcaa80', skinSh: '#bc8a62', hair: '#16100c', beard: '#16100c', beardHi: '#3a2c24', beardType: 'full',
  stache: 'curl', stacheCol: '#16100c', stacheK: 0.8, lid: 5, browW: 8, cheek: 0.2, cloak: '#8a1c2c', cloakHi: '#e0b040' };
// guruFig(id, x, y, k, o): the Guru in full, his face drawn. The torso above the jama skirt is wrapped in <id>-torso, so a bow
// turns the chest, arms and head about the waist (0, -310 in toon units) while the skirt and legs stay on the ground.
const WAIST_Y = -310;
const guruFig = (id, x, y, k, o = {}) => {
  const svg = man(id, GURU_FACE, 'man', k, { X: x, Y: y, arms: o.arms, flip: o.flip, ex: { e: 'O', m: 'N' } });
  const top = '<path d="M-74,-448 Q-84,-380 -62,-318', end = '</g>\n    </g></g>';
  const i = svg.indexOf(top), j = svg.lastIndexOf(end);
  if (i < 0 || j < i) throw new Error('guruFig: no torso to wrap');
  return `${svg.slice(0, i)}<g id="${id}-torso">${svg.slice(i, j)}</g>${svg.slice(j)}`;
};
// a point along the right forearm (forearm units: 105 = the hand, 410 = a held sword's tip), in the scene's units
const alongR = (X, Y, s, a1, a2, along) => {
  const t1 = (a1 * Math.PI) / 180, t2 = ((a1 + a2) * Math.PI) / 180;
  const ex = SH.R[0] - 105 * Math.sin(t1), ey = SH.R[1] + 105 * Math.cos(t1);
  return [r1(X + s * (ex - along * Math.sin(t2))), r1(Y + s * (ey + along * Math.cos(t2)))];
};
