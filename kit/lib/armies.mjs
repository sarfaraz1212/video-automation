// lib/armies.mjs: reusable army layout and flag helpers (see ARMIES-GUIDE.md). Pure data and SVG strings, no film rig.
// The film's own soldier rig (jawan()) stays in the film's generator; these helpers tell it where to put the men.

import { khanda } from '../rig.mjs';

const r1 = (n) => Math.round(n * 10) / 10;
export const OL = '#2b1a14';

// ---------------- density ----------------
// denseRanks(o) -> rows [[y, k, x0, n, dx], ...], back to front, for a film's ranks(prefix, rows, ...) helper.
//   y0, y1     ground y of the back and the front rank
//   k0, k1     jawan scale of the back and the front rank (the back ranks recede: smaller and higher)
//   rows       how many ranks (12-14 reads as thousands at phone size; 4-5 reads as a patrol)
//   xL, xR     the ranks run past both frame edges (default -140 .. 1220): never a bare edge
//   fit        centre-to-centre spacing as a fraction of the man's width (1 = shoulder to shoulder; 0.62 packs tight)
//   width      the man's width at k = 1 (the jawan rig is about 100 px across the shoulders)
export function denseRanks(o) {
  const { y0, y1, k0, k1, rows, xL = -140, xR = 1220, fit = 0.66, width = 100 } = o;
  const out = [];
  for (let i = 0; i < rows; i++) {
    const t = rows === 1 ? 1 : i / (rows - 1), k = k0 + (k1 - k0) * t, dx = width * k * fit;
    const x0 = xL - (i % 2 ? dx / 2 : 0) - (o.shift || 0) * t;
    out.push([r1(y0 + (y1 - y0) * t), Math.round(k * 1000) / 1000, r1(x0), Math.ceil((xR - x0) / dx) + 1, r1(dx)]);
  }
  return out;
}
export const headCount = (rows) => rows.reduce((a, r) => a + r[3], 0);
// bare-ground check: the y gap between ranks must stay under a man's torso height at that depth
export function gapCheck(rows, torso = 130) {
  const bad = [];
  for (let i = 1; i < rows.length; i++) if (rows[i][0] - rows[i - 1][0] > torso * rows[i][1]) bad.push(i);
  return bad;
}

// ---------------- flags ----------------
// The Khalsa Raj's Nishan Sahib as research found it for 1841 (zorawar-singh/RESEARCH.md "v4 additions", C):
// a triangular saffron-yellow cloth on a tall pole, a tassel under a khanda-shaped finial. HARD RULE (user, 2026-12-15): a Sikh
// flag always carries the Khanda on its cloth, whatever the year, so the emblem is always drawn and there is no option to turn it off.
// It stands upright: there is no rotation option, and a Nishan Sahib is never drawn lying down, trampled or falling (CLAUDE.md rule 4).
// id-flag is the cloth group (wave('#id-flag')). o: { col, edge, h (pole height px at k=1), w (cloth width), emblemCol, flip }
export function nishanSahib(id, x, y, k, o = {}) {
  const col = o.col || '#f2a81c', edge = o.edge || '#c47a10', H = o.h || 620, W = o.w || 150, cloth = Math.round(H * 0.36);
  const emblem = `<g transform="translate(${r1(W * 0.34)},${r1(cloth * 0.5)})">${khanda(r1(W / 150 * 0.75), o.emblemCol || '#14286a')}</g>`;   // big and dark enough to read on a phone: at 0.45 in #1f3a8a it vanished on the saffron cloth (user, 2026-12-15)
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${o.flip ? -k : k},${k})" data-k="pole"><g id="${id}">
      <ellipse cx="0" cy="3" rx="26" ry="7" fill="rgba(24,14,8,0.3)"/>
      <rect x="-5" y="${-H}" width="10" height="${H}" rx="3" fill="#5a3a1e" class="ol" style="stroke-width:3"/>
      <path d="M0,${-H - 54} L9,${-H - 28} L5,${-H - 6} L-5,${-H - 6} L-9,${-H - 28} Z" fill="#e0b040" class="ol" style="stroke-width:3"/><path d="M-13,${-H - 22} L13,${-H - 22}" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
      <path d="M0,${-H + 4} Q-26,${-H + 34} -12,${-H + 70} L0,${-H + 60} Z" fill="${col}" class="ol" style="stroke-width:3"/>
      <g transform="translate(0,${-H + 26})"><g id="${id}-flag" data-k="flag"><path d="M0,0 L${W},${r1(cloth / 2)} L0,${cloth} Z" fill="${col}" class="ol" style="stroke-width:4" stroke-linejoin="round"/><path d="M0,${r1(cloth * 0.12)} L${r1(W * 0.62)},${r1(cloth / 2)} L0,${r1(cloth * 0.34)} Z" fill="${edge}" opacity="0.45"/>${emblem}</g></g>
    </g></g>`;
}

// The Mughal alam: a moss-green field with a couchant lion before a rising sun (Wikipedia, "Flags of the Mughal Empire").
// lionSun() is the device alone, centred on 0,0, about 100 wide and 80 high at k = 1.
export function lionSun(k = 1) {
  const rays = [...Array(13)].map((_, i) => { const a = Math.PI + (i * Math.PI) / 12; return `M${r1(10 + Math.cos(a) * 25)},${r1(-2 + Math.sin(a) * 25)} L${r1(10 + Math.cos(a) * 40)},${r1(-2 + Math.sin(a) * 40)}`; }).join(' ');
  return `<g transform="scale(${k})"><path d="${rays}" stroke="#f6c840" stroke-width="5" stroke-linecap="round"/><circle cx="10" cy="-2" r="22" fill="#ffd858" stroke="${OL}" stroke-width="3"/>
    <g fill="#d99a2b" stroke="${OL}" stroke-width="3" stroke-linejoin="round"><path d="M30,18 C50,16 52,-2 42,-8 C48,4 40,10 28,10" /><ellipse cx="4" cy="20" rx="32" ry="15"/><rect x="-44" y="27" width="34" height="9" rx="4"/><rect x="2" y="29" width="30" height="9" rx="4"/>
    <circle cx="-26" cy="6" r="19" fill="#a86a18"/><circle cx="-28" cy="8" r="12"/><path d="M-38,-8 L-37,-18 L-29,-11 Z M-19,-11 L-13,-19 L-12,-6 Z"/></g><circle cx="-32" cy="5" r="2.4" fill="${OL}"/><path d="M-37,12 L-30,15" stroke="${OL}" stroke-width="2.5"/></g>`;
}
// The Mughal standard on a pole; id-flag is the cloth group (wave('#id-flag')). o: { h (pole height px at k=1) }
export function alamFlag(id, x, y, k = 1, flip = false, o = {}) {
  const H = o.h || 520;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})" data-k="pole"><g id="${id}">
      <ellipse cx="0" cy="3" rx="26" ry="7" fill="rgba(24,14,8,0.3)"/>
      <rect x="-6" y="${-H}" width="12" height="${H}" fill="#4a2e1a" class="ol" style="stroke-width:3"/><circle cx="0" cy="${-H - 10}" r="12" fill="#e0b040" class="ol" style="stroke-width:3"/>
      <g transform="translate(6,${-H + 6})"><g id="${id}-flag" data-k="flag"><path d="M0,0 L210,22 L188,92 L210,162 L0,182 Z" fill="#4a5d23" class="ol"/><path d="M0,12 L194,32 L175,92 L194,152 L0,170" fill="none" stroke="#e0b040" stroke-width="6"/>
        <g transform="translate(92,90)">${lionSun(1.25)}</g></g></g></g></g>`;
}

// The Khalsa flag with the Khanda on the cloth (every Sikh flag has it: see nishanSahib).
export function khalsaFlag(id, x, y, k = 1, o = {}) {
  return nishanSahib(id, x, y, k, o);
}

// ---------------- outfits (data the film's soldier rig reads) ----------------
// Sources and confidence: zorawar-singh/RESEARCH.md "v4 additions", D.
export const OUTFITS = {
  dogra: { uniform: false, note: 'no uniform: layered muted wool and cotton, head cloth wrapped over ears and chin, matchlock + talwar + round shield, blanket and grain bag', src: 'Datta 1984 App. D, painted scroll, Bharat Kala Bhavan 6831' },
  khalsa: { uniform: true, note: 'scarlet coat, white trousers, black cross-belts and pouches, red/crimson/yellow silk turban (never a shako), musket with bayonet', src: 'Allard 1838, Osborne 1840, Fane 1842, Barr 1844 (sikhmuseum.com); Wikipedia Sikh Khalsa Army' },
  winter: { note: 'from the Tibet march on: wool wrap and sheepskin collar over the same clothes (artist\'s choice; the scroll shows no special winter gear)' },
};
