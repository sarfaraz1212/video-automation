// New drawings for scene s03 (Jamrud, 1837) that the kit does not have. Every drawing is in local units with its base (feet / ground
// contact) at the y that the caller passes, a contact shadow on that line, and sizes that follow FIG() / the jawan height (254 px at k = 1).
import { PAL, P, toon, khanda, nishanSahib, OL, r1, rng } from '../kit.mjs';

const STONE = ['#8a8478', '#a8a090', '#6a6458', '#9a9282'];

// the Sikh side's emblem card for the battle board: Hari Singh's face in a round medallion beside a Nishan Sahib, the name under it
// (the kit's own card('us') draws General Zorawar, who is not in this film)
export function sikhCard(id, x, y, name = 'सिख फ़ौज') {
  const s = 0.4;
  const text = `<text x="0" y="132" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="40" fill="#fff8ec" stroke="#22140c" stroke-width="9" stroke-linejoin="round" paint-order="stroke">${name}</text>`;
  const face = `<g transform="translate(-34,0)"><clipPath id="${id}-cp"><circle r="86"/></clipPath><circle r="86" fill="#f6e2b8"/><g clip-path="url(#${id}-cp)">${toon(`${id}-z`, PAL.nalwa, { X: 0, Y: r1(588 * s), s, arms: P.rest(), noShadow: true })}</g><circle r="86" fill="none" stroke="#e0b040" stroke-width="10"/><circle r="92" fill="none" stroke="${OL}" stroke-width="4"/></g>`;
  const flag = `<g transform="translate(66,70)">${nishanSahib(`${id}-n`, 0, 0, 0.26)}</g>`;
  return `<g id="${id}" transform="translate(${x},${y})">${face}${flag}${text}</g>`;
}

// a border cairn of piled stones (no prayer flags: this is the Khyber border, not Tibet); base on y, a short saffron cloth on a stick
export function borderCairn(id, x, y, k = 1) {
  const R = rng(4417);
  let st = '';
  const rows = [[5, 36, 30], [4, 32, 26], [3, 28, 24], [2, 24, 22], [1, 20, 20]];
  let yy = 0;
  rows.forEach(([n, rx, ry], r) => {
    yy -= ry * 0.9;
    for (let c = 0; c < n; c++) {
      const cx = (c - (n - 1) / 2) * rx * 1.6 + (R() - 0.5) * 6;
      st += `<ellipse cx="${r1(cx)}" cy="${r1(yy + ry * 0.45)}" rx="${r1(rx + R() * 6)}" ry="${ry}" fill="${STONE[(r + c) % 4]}" class="ol" style="stroke-width:3"/>`;
    }
  });
  const topY = yy - 14;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop"><g id="${id}">
    <ellipse cx="0" cy="3" rx="190" ry="20" fill="rgba(30,20,24,0.32)"/>
    ${st}
    <path d="M0,${topY} L0,${topY - 190}" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M0,${topY} L0,${topY - 190}" stroke="#8a5a2a" stroke-width="5"/>
    <g transform="translate(3,${topY - 186})"><g id="${id}-flag"><path d="M0,0 L96,22 L0,52 Z" fill="#f2a81c" class="ol" style="stroke-width:3"/></g></g>
  </g></g>`;
}

// the general's shield and talwar resting on a wooden stand: a round dhal with the khanda hangs on the frame, the sheathed talwar leans beside it
export function weaponStand(id, x, y, k = 1) {
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop"><g id="${id}">
    <ellipse cx="0" cy="4" rx="170" ry="16" fill="rgba(20,12,8,0.4)"/>
    <path d="M-120,0 L-60,-330 M120,0 L60,-330" stroke="${OL}" stroke-width="22" stroke-linecap="round"/><path d="M-120,0 L-60,-330 M120,0 L60,-330" stroke="#6a4222" stroke-width="13" stroke-linecap="round"/>
    <path d="M-76,-250 L76,-250" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M-76,-250 L76,-250" stroke="#6a4222" stroke-width="11" stroke-linecap="round"/>
    <g transform="translate(0,-330)"><circle r="78" fill="#b87a4a" class="ol"/><circle r="68" fill="none" stroke="#8a5a2a" stroke-width="5"/><circle r="54" fill="none" stroke="#e0b040" stroke-width="4" stroke-dasharray="2 10"/>
      <g stroke="#5a5f6a" stroke-width="3">${khanda(0.7, '#e8ecf2')}</g></g>
    <g transform="translate(140,-6) rotate(-10)">
      <path d="M-9,0 C-14,-120 -12,-250 -2,-380 L10,-380 C14,-250 14,-120 9,0 Z" fill="#2a1e1a" class="ol" style="stroke-width:3"/>
      <rect x="-12" y="-120" width="24" height="12" rx="4" fill="#e0b040" class="ol" style="stroke-width:2"/><rect x="-12" y="-300" width="24" height="12" rx="4" fill="#e0b040" class="ol" style="stroke-width:2"/>
      <rect x="-14" y="-396" width="28" height="18" rx="5" fill="#e0b040" class="ol" style="stroke-width:3"/><rect x="-8" y="-440" width="16" height="48" rx="6" fill="#6a3a1e" class="ol" style="stroke-width:3"/>
      <path d="M-30,-400 Q4,-424 36,-400" fill="none" stroke="#e0b040" stroke-width="7" stroke-linecap="round"/>
      <circle cx="0" cy="-448" r="11" fill="#e0b040" class="ol" style="stroke-width:3"/>
    </g>
  </g></g>`;
}

// a brass lamp stand: a pole on a round foot with a butter lamp on top; the flame group has class "fl" (flicker) and the glow class "lmp"
export function lampStand(id, x, y, k = 1) {
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop"><g id="${id}">
    <ellipse cx="0" cy="4" rx="70" ry="10" fill="rgba(20,12,8,0.4)"/>
    <ellipse cx="0" cy="-8" rx="52" ry="12" fill="#c9962a" class="ol" style="stroke-width:3"/>
    <rect x="-8" y="-300" width="16" height="294" rx="6" fill="#d8a830" class="ol" style="stroke-width:3"/>
    <rect x="-22" y="-210" width="44" height="12" rx="5" fill="#c9962a" class="ol" style="stroke-width:3"/>
    <circle class="lmp" cx="0" cy="-350" r="190" fill="url(#lampG)"/>
    <path d="M-44,-300 L44,-300 L32,-330 L-32,-330 Z" fill="#d8a830" class="ol" style="stroke-width:3"/>
    <g class="fl"><path d="M0,-332 C-16,-356 -8,-380 0,-396 C8,-380 16,-356 0,-332 Z" fill="#ffd36a"/><path d="M0,-334 C-7,-346 -3,-360 0,-368 C3,-360 7,-346 0,-334 Z" fill="#fff4c8"/></g>
  </g></g>`;
}

// the inside of a field tent in lamplight: the cloth wall with seams and drapes, a tent pole, a rug on the ground at y (x -900 .. 2000)
export function tentInside(id, y = 1560) {
  const R = rng(931);
  let seams = '', folds = '';
  for (let i = -3; i <= 12; i++) seams += `<path d="M${i * 150},${y - 1500} L${i * 150 + 20},${y}" stroke="#5a4028" stroke-width="5" opacity="0.55"/>`;
  for (let i = 0; i < 14; i++) { const fx = -300 + i * 150 + R() * 40; folds += `<path d="M${r1(fx)},${y - 1300} Q${r1(fx + 40)},${y - 700} ${r1(fx - 20)},${y - 40}" fill="none" stroke="#3a2818" stroke-width="${r1(10 + R() * 10)}" opacity="0.18"/>`; }
  return `<g id="${id}">
    <rect x="-900" y="-1400" width="2900" height="${1400 + y}" fill="#8a6a44"/>
    <rect x="-900" y="-1400" width="2900" height="${1400 + y}" fill="url(#${id}-lit)"/>
    ${seams}${folds}
    <path d="M-900,${y - 1180} Q540,${y - 1040} 2000,${y - 1180} L2000,${y - 1250} L-900,${y - 1250} Z" fill="#b8243a" class="ol" style="stroke-width:3"/>
    <path d="M-900,${y - 1180} Q540,${y - 1040} 2000,${y - 1180}" fill="none" stroke="#e0b040" stroke-width="8" stroke-dasharray="14 12"/>
    <rect x="-900" y="${y}" width="2900" height="700" fill="#4a2e1c"/>
    <path d="M60,${y + 8} L1020,${y + 8} L1100,${y + 330} L-20,${y + 330} Z" fill="#8a1e2c" class="ol" style="stroke-width:4"/>
    <path d="M110,${y + 40} L970,${y + 40} L1030,${y + 290} L50,${y + 290} Z" fill="none" stroke="#e0b040" stroke-width="6"/>
    <path d="M200,${y + 90} L880,${y + 90} L920,${y + 250} L160,${y + 250} Z" fill="none" stroke="#e8c070" stroke-width="3" stroke-dasharray="10 10"/>
  </g>`;
}
export const tentInsideDefs = (id) => `<radialGradient id="${id}-lit" cx="0.5" cy="0.62" r="0.62"><stop offset="0" stop-color="#ffd890" stop-opacity="0.55"/><stop offset="0.5" stop-color="#e09a48" stop-opacity="0.2"/><stop offset="1" stop-color="#1a0e08" stop-opacity="0.72"/></radialGradient>`;
