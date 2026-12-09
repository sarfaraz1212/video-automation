// new/sarsa.mjs: what the Sarsa scene needs and the kit lacks.
//
//   singh(id, x, y, k, flip, weapon, o)   a Singh of the jatha on the jawan rig (so jog(), cheer(), flick() work on him):
//                                         blue chola, white kachera, saffron sash, a tall dastar with a steel ring, a full black
//                                         beard. nihangSikh() is drawn on another rig and cannot walk, so the marching and
//                                         standing Singhs of this scene use this one; it keeps the nihang's colours.
//   ranksOf(pfx, rows, o)                 rows from denseRanks() -> one <g id="pfx<row>"> per rank, each rank a group jog() can walk
//   farHost(...)                          a far army as small silhouettes (no ids, no rig)
//   PUNJAB, PUNJAB_NAME, sarsaStream(M)   the three places of the route (lat, lon) and the little stream the map lacks
//   khalsaCard(id, x, y, name)            the Khalsa side's emblem card: a saffron Nishan Sahib in a medallion, never a face
//   safeLetter(id, x, y, k), crackSeal    the sealed letter of safe passage, and the seal splitting in two
//   registerSides()                       adds the two sides of this film to the kit's map legend (once)
//
// Nothing here draws the Gurus, the Sahibzade or the Panj Pyare.
import { LEGEND, jawan, r1, r2, r3, rng, OL, water } from '../kit.mjs';

// ---------------------------------------------------------------- the two sides of the map
let registered = false;
export function registerSides() {
  if (registered) return;
  registered = true;
  Object.assign(LEGEND, {
    khalsa: { fill: '#f2a81c', edge: '#c47a10', name: 'ख़ालसा' },
    pursuit: { fill: '#3f7260', name: 'मुग़ल-पहाड़ी फ़ौज' },
  });
}
registerSides();

// ---------------------------------------------------------------- a Singh on the jawan rig
// feet on (x, y) with a contact shadow, scale k as for jawan() (a jawan at k is 254 k tall; the dastar tops out at about 322 k).
// weapon: sword | spear | torch | none.  o: { shawl: colour, turban, robe, phase, pose, poseL, noShadow }
export function singh(id, x, y, k, flip, weapon = 'sword', o = {}) {
  const v = Math.abs(Math.round(x * 3 + y)) % 3;
  const skin = o.skin || ['#8a5c3e', '#94643f', '#835638'][v];
  const robe = o.robe || ['#2f5cba', '#2a4fa3', '#3a68c4'][v];
  const turban = o.turban || ['#24489e', '#f0902a', '#e6e0d0'][v];
  const turbanD = turban === '#f0902a' ? '#c86a10' : turban === '#e6e0d0' ? '#b8b09a' : '#173274';
  const [la, lb] = o.phase ? ['lb', 'la'] : ['la', 'lb'];
  const leg = (cls, lx) => `<g transform="translate(${lx},-74)"><g class="${cls}"><rect x="-11" y="0" width="22" height="70" rx="10" fill="#ebe6d8" class="ol"/><ellipse cx="4" cy="70" rx="16" ry="8" fill="#3a2418" class="ol" style="stroke-width:3"/></g></g>`;
  const hand = `<circle cx="0" cy="80" r="11" fill="${skin}" class="ol" style="stroke-width:3"/>`;
  let wpn = '';
  if (weapon === 'sword') wpn = `<path d="M-6,92 C-10,150 -4,200 20,250 C10,200 6,150 7,92 Z" fill="#e8edf4" class="ol" style="stroke-width:3"/><rect x="-14" y="86" width="28" height="7" rx="3" fill="#e0b040" class="ol" style="stroke-width:2"/>`;
  if (weapon === 'spear') wpn = `<path d="M0,170 L0,-330" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M0,170 L0,-330" stroke="#8a5a2a" stroke-width="5"/><path d="M-9,-326 L0,-372 L9,-326 Z" fill="#dfe4ee" class="ol" style="stroke-width:3"/>`;
  if (weapon === 'torch') wpn = `<path d="M0,60 L0,220" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M0,60 L0,220" stroke="#7a4a24" stroke-width="7"/><g transform="translate(0,226) rotate(150) scale(0.45)"><circle cx="0" cy="-60" r="160" fill="url(#lampG)" opacity="0.8"/><g class="fl"><path d="M-60,0 C-80,-60 -30,-90 -40,-170 C-10,-120 10,-130 10,-200 C40,-140 60,-110 60,0 Z" fill="url(#flameG)"/><path d="M-30,0 C-36,-40 -10,-60 -4,-100 C14,-66 30,-46 30,0 Z" fill="#fff1c2"/></g></g>`;
  const pose = o.pose !== undefined ? o.pose : weapon === 'torch' ? -150 : weapon === 'spear' ? 8 : weapon === 'sword' ? 14 : 8;
  const shawl = o.shawl ? `<path d="M-54,-178 Q0,-202 54,-178 L62,-98 Q30,-84 0,-94 Q-30,-84 -62,-98 Z" fill="${o.shawl}" class="ol" style="stroke-width:3"/><path d="M-40,-170 L-48,-100 M-14,-176 L-16,-92 M14,-176 L16,-92 M40,-170 L48,-100" stroke="rgba(0,0,0,.22)" stroke-width="3"/><path d="M-62,-98 L62,-98" stroke="rgba(255,255,255,.25)" stroke-width="3" stroke-dasharray="4 5"/>` : '';
  const shadow = o.noShadow ? '' : '<ellipse cx="2" cy="4" rx="56" ry="11" fill="rgba(30,20,24,0.30)"/>';
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(flip ? -k : k)},${r3(k)})"><g id="${id}" class="jw" data-k="fig">${shadow}<g class="bb"><g class="ln"><g transform="translate(0,0)">
      ${leg(la, -16)}${leg(lb, 16)}
      <g transform="translate(-44,-170) rotate(${o.poseL !== undefined ? o.poseL : 12})"><g class="sa"><rect x="-10" y="-6" width="20" height="82" rx="10" fill="${robe}" class="ol"/><circle cx="0" cy="78" r="11" fill="${skin}" class="ol" style="stroke-width:3"/></g></g>
      <path d="M-44,-180 Q-54,-124 -50,-60 L50,-60 Q54,-124 44,-180 Q0,-194 -44,-180 Z" fill="${robe}" class="ol"/>
      <path d="M-50,-64 Q-60,-40 -64,-22 L64,-22 Q60,-40 50,-64 Z" fill="${robe}" class="ol"/><path d="M-62,-26 L62,-26" stroke="#e8bc50" stroke-width="5"/>
      <path d="M-46,-110 L46,-110 L46,-94 L-46,-94 Z" fill="#f0902a" class="ol" style="stroke-width:3"/><path d="M14,-94 L36,-44 L8,-48 Z" fill="#f0902a" class="ol" style="stroke-width:3"/>
      <path d="M40,-176 L-42,-96" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M40,-176 L-42,-96" stroke="#e8b04a" stroke-width="7" stroke-linecap="round"/>
      ${shawl}
      <circle cx="0" cy="-214" r="36" fill="${skin}" class="ol"/>
      <path d="M-35,-214 C-42,-176 -18,-156 0,-154 C18,-156 42,-176 35,-214 L27,-210 C24,-190 12,-182 0,-184 C-12,-182 -24,-190 -27,-210 Z" fill="#1c1410"/>
      <path d="M-18,-200 Q0,-194 18,-200" fill="none" stroke="#1c1410" stroke-width="6" stroke-linecap="round"/>
      <path d="M-20,-228 L-6,-222 M20,-228 L6,-222" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="-11" cy="-213" rx="7.5" ry="5.5" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/><ellipse cx="11" cy="-213" rx="7.5" ry="5.5" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/>
      <circle cx="-9" cy="-213" r="3.4" fill="${OL}"/><circle cx="13" cy="-213" r="3.4" fill="${OL}"/>
      <path d="M-46,-238 C-62,-288 -36,-322 0,-326 C36,-322 62,-288 46,-238 Q0,-252 -46,-238 Z" fill="${turban}" class="ol" style="stroke-width:4"/>
      <path d="M-44,-262 Q0,-276 40,-296 M-48,-246 Q0,-262 46,-282 M-32,-292 Q0,-306 28,-312" fill="none" stroke="${turbanD}" stroke-width="4"/>
      <path d="M-47,-243 Q0,-257 47,-243" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M-47,-243 Q0,-257 47,-243" fill="none" stroke="#dfe3ea" stroke-width="5" stroke-linecap="round"/>
      <g transform="translate(44,-170) rotate(${pose})"><g class="wa${weapon === 'spear' ? ' long' : ''}" id="${id}-wa"><rect x="-10" y="-6" width="20" height="86" rx="10" fill="${robe}" class="ol"/>${wpn}${hand}</g></g>
    </g></g></g></g></g>`;
}

// ---------------------------------------------------------------- ranks
// rows: [[y, k, x0, n, dx], ...] from denseRanks(); every rank is a group #<pfx><row> (jog('#<pfx><row>') walks the whole rank)
//   o.weapon (i, j) -> weapon     o.flip (i, j) -> bool     o.o (i, j) -> options of the figure     o.make: (id, x, y, k, flip, weapon, opts) -> svg
export function ranksOf(pfx, rows, o = {}) {
  const wp = o.weapon || (() => 'sword');
  return rows.map(([y, k, x0, n, dx], j) => {
    let g = '';
    for (let i = 0; i < n; i++) {
      const x = r1(x0 + i * dx + (((i * 37 + j * 11) % 7) - 3) * dx * 0.04);
      const yy = r1(y + (((i * 53 + j * 5) % 5) - 2) * 2);
      g += (o.make || singh)(`${pfx}${j}-${i}`, x, yy, k, o.flip ? o.flip(i, j) : false, wp(i, j), { phase: (i + j) % 2 === 1, ...(o.o ? o.o(i, j) : {}) });
    }
    return `<g id="${pfx}${j}">${g}</g>`;
  }).join('');
}
// a kit jawan (Dogra rig) as a besieger, in the film's own colours: o.coat / o.capCol
export const besieger = (id, x, y, k, flip, weapon, o = {}) => jawan(id, x, y, k, flip, 'dogra', weapon, o);

// a far army as small silhouettes: heads, shoulders and spear tips, rows going back (a ground line at y for the front row)
export function farHost(seed, x0, x1, y, rows, step, col, tip = '#c9ccd6', h = 1) {
  const R = rng(seed);
  let g = '';
  for (let r = 0; r < rows; r++) {
    for (let x = x0 + (r % 2) * step * 0.5; x < x1; x += step) {
      const xx = r1(x + (R() - 0.5) * 8), yy = r1(y - r * 14 * h + (R() - 0.5) * 4);
      g += `<path d="M${xx - 9 * h},${yy} Q${xx - 9 * h},${yy - 20 * h} ${xx},${yy - 22 * h} Q${xx + 9 * h},${yy - 20 * h} ${xx + 9 * h},${yy} Z M${xx - 6 * h},${yy - 26 * h} a6,7 0 1 1 12,0 a6,6 0 1 1 -12,0 Z" fill="${col}"/>`;
      if (R() > 0.5) g += `<path d="M${xx + 8 * h},${yy - 6 * h} L${xx + 11 * h},${yy - 58 * h}" stroke="${col}" stroke-width="2"/><path d="M${xx + 11 * h},${yy - 68 * h} l3,10 l-6,0 Z" fill="${tip}"/>`;
    }
  }
  return `<g>${g}</g>`;
}

// ---------------------------------------------------------------- the places of the route (lat, lon; checked against the Wikipedia coordinates)
export const PUNJAB = {
  anandpur: [31.2395, 76.5025],     // Anandpur Sahib
  sarsa: [30.995, 76.505],          // the crossing of the Sarsa, a seasonal stream that runs into the Sutlej by Ropar
  chamkaur: [30.8883, 76.4119],     // Chamkaur Sahib
};
export const PUNJAB_NAME = { anandpur: 'आनंदपुर', sarsa: 'सरसा', chamkaur: 'चमकौर' };
// the Sarsa: the map's river file has no stream this small. Drawn from the hills in the north-east, across the route, to the Sutlej.
export function sarsaStream(M, id = '') {
  const pts = [[31.17, 76.69], [31.1, 76.62], [31.05, 76.575], [31.012, 76.54], [30.995, 76.505], [30.972, 76.49], [30.955, 76.5]].map(([la, lo]) => M.pt(la, lo));
  return water(pts, 20, id);
}

// ---------------------------------------------------------------- the Khalsa side's card for the map
// A medallion with the saffron Nishan Sahib (a triangular cloth on a tall pole, a khanda-shaped gold finial) beside a saffron pennant:
// it stands for the Guru and the Panth without drawing anyone. No face, no figure.
export function khalsaCard(id, x, y, name = 'ख़ालसा') {
  const text = `<text x="0" y="132" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="40" fill="#fff8ec" stroke="#22140c" stroke-width="9" stroke-linejoin="round" paint-order="stroke">${name}</text>`;
  const pole = `<rect x="-5" y="-66" width="10" height="132" rx="3" fill="#5a3a1e" stroke="${OL}" stroke-width="3"/><path d="M0,-84 L8,-70 L0,-62 L-8,-70 Z" fill="#e0b040" stroke="${OL}" stroke-width="3"/>`;
  const cloth = `<path d="M5,-62 L74,-36 L5,-8 Z" fill="#f2a81c" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M5,-52 L52,-36 L5,-26 Z" fill="#c47a10" opacity="0.45"/>`;
  return `<g id="${id}" data-k="board" transform="translate(${x},${y})">
    <g transform="translate(-34,0)"><clipPath id="${id}-cp"><circle r="86"/></clipPath><circle r="86" fill="#f6e2b8"/><g clip-path="url(#${id}-cp)"><path d="M-90,60 Q0,30 90,60 L90,90 L-90,90 Z" fill="#c9b48a"/><g transform="translate(-10,6)">${pole}${cloth}</g></g><circle r="86" fill="none" stroke="#e0b040" stroke-width="10"/><circle r="92" fill="none" stroke="${OL}" stroke-width="4"/></g>
    <g transform="translate(64,-6)"><rect x="-5" y="-96" width="10" height="182" fill="#5a3a1e" stroke="${OL}" stroke-width="3"/><path d="M5,-92 L118,-62 L5,-22 Z" fill="#f2a81c" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/><path d="M5,-76 L82,-60 L5,-44 Z" fill="#c47a10" opacity="0.5"/></g>
    ${text}</g>`;
}

// ---------------------------------------------------------------- the sealed letter of safe passage
// A folded letter lying on a table, a red wax seal in the middle of its fold, a cord tied under the seal. The seal is two halves
// (<id>-sL, <id>-sR) over a crack (<id>-crack, hidden): crackSeal() splits it. Local origin: the middle of the letter, at table level.
// The lines on the page are marks, not words. Size at k = 1: about 640 x 430.
export function safeLetter(id, x, y, k = 1) {
  let marks = '';
  for (let i = 0; i < 5; i++) marks += `<path d="M${-250 + (i % 2) * 14},${-150 + i * 26} Q${-120},${-158 + i * 26} ${-20},${-150 + i * 26} T${200 - (i % 3) * 30},${-150 + i * 26}" fill="none" stroke="#6a4a2a" stroke-width="5" stroke-linecap="round" opacity="0.7"/>`;
  const half = (side) => `<clipPath id="${id}-c${side}"><rect x="${side === 'L' ? -80 : 0}" y="-80" width="80" height="160"/></clipPath>
      <g id="${id}-s${side}" transform="translate(0,0) rotate(0)"><g clip-path="url(#${id}-c${side})"><circle r="60" fill="#a8242c" stroke="${OL}" stroke-width="6"/><circle r="46" fill="none" stroke="#7a1820" stroke-width="5"/><circle r="30" fill="#b8323a" stroke="#7a1820" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${r1(Math.cos(i * Math.PI / 4) * 38)}" cy="${r1(Math.sin(i * Math.PI / 4) * 38)}" r="5" fill="#7a1820"/>`).join('')}<path d="M-60,-30 Q0,-70 60,-30" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="5"/></g></g>`;
  return `<g id="${id}" data-k="prop cut-ok" transform="translate(${r1(x)},${r1(y)}) scale(${r3(k)})">
    <ellipse cx="0" cy="8" rx="360" ry="46" fill="rgba(10,6,4,0.55)"/>
    <g transform="rotate(-3)">
      <path d="M-322,-210 Q-330,0 -318,200 Q0,230 318,200 Q330,0 322,-210 Q0,-236 -322,-210 Z" fill="#efe0b8" stroke="${OL}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M-322,-210 Q0,-236 322,-210 L316,-188 Q0,-212 -316,-188 Z" fill="#d9c592"/>
      <path d="M-300,0 L300,0" stroke="rgba(110,80,40,.35)" stroke-width="5"/>
      <path d="M-322,200 Q0,230 318,200 L312,176 Q0,206 -312,176 Z" fill="#cdb67f"/>
      ${marks}
      <path d="M-260,-96 L-200,-96 M60,-96 L240,-96" stroke="#6a4a2a" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
      <path d="M-30,36 L-44,150 L-16,128 L-2,170 L12,128 L40,150 L28,36 Z" fill="#b8323a" stroke="${OL}" stroke-width="4" stroke-linejoin="round"/>
      ${half('L')}${half('R')}
      <path id="${id}-crack" d="M0,-62 L-8,-36 L7,-14 L-9,10 L6,34 L-4,62" fill="none" stroke="#2a0c0e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>
    </g></g>`;
}
// the seal splits at t: the halves swing apart and drop a little, the crack shows, bits of wax jump
export function crackSeal(S, id, t) {
  S.J(`tl.set('#${id}-crack', { opacity: 1 }, ${r2(t)});
      tl.fromTo('#${id}-sL', { attr: { transform: 'translate(0,0) rotate(0)' } }, { attr: { transform: 'translate(-26,8) rotate(-12)' }, duration: 0.3, ease: 'power3.out', immediateRender: false }, ${r2(t)});
      tl.fromTo('#${id}-sR', { attr: { transform: 'translate(0,0) rotate(0)' } }, { attr: { transform: 'translate(26,12) rotate(14)' }, duration: 0.3, ease: 'power3.out', immediateRender: false }, ${r2(t)});`);
}
