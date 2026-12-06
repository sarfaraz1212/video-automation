// lib/armies.mjs: reusable army layout and flag helpers (see ARMIES-GUIDE.md). Pure data and SVG strings, no film rig.
// The film's own soldier rig (jawan()) stays in the film's generator; these helpers tell it where to put the men.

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
// a triangular saffron-yellow cloth on a tall pole, a tassel under a khanda-shaped finial. The Khanda emblem on the
// cloth is NOT established for 1841, so it is off unless o.emblem is set. It stands upright: there is no rotation option,
// and a Nishan Sahib is never drawn lying down, trampled or falling (CLAUDE.md rule 4).
// id-flag is the cloth group (wave('#id-flag')). o: { col, edge, h (pole height px at k=1), w (cloth width), emblem, flip }
export function nishanSahib(id, x, y, k, o = {}) {
  const col = o.col || '#f2a81c', edge = o.edge || '#c47a10', H = o.h || 620, W = o.w || 150, cloth = Math.round(H * 0.36);
  const emblem = o.emblem
    ? `<g transform="translate(${r1(W * 0.3)},${r1(cloth * 0.5)}) scale(0.42)"><path d="M0,-70 L9,-40 L9,40 L0,52 L-9,40 L-9,-40 Z" fill="#1c2a5a"/><path d="M-34,0 C-34,-40 34,-40 34,0 C34,40 -34,40 -34,0 Z M-20,0 C-20,-24 20,-24 20,0 C20,24 -20,24 -20,0 Z" fill="#1c2a5a" fill-rule="evenodd"/></g>` : '';
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${o.flip ? -k : k},${k})" data-k="pole"><g id="${id}">
      <ellipse cx="0" cy="3" rx="26" ry="7" fill="rgba(24,14,8,0.3)"/>
      <rect x="-5" y="${-H}" width="10" height="${H}" rx="3" fill="#5a3a1e" class="ol" style="stroke-width:3"/>
      <path d="M0,${-H - 54} L9,${-H - 28} L5,${-H - 6} L-5,${-H - 6} L-9,${-H - 28} Z" fill="#e0b040" class="ol" style="stroke-width:3"/><path d="M-13,${-H - 22} L13,${-H - 22}" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
      <path d="M0,${-H + 4} Q-26,${-H + 34} -12,${-H + 70} L0,${-H + 60} Z" fill="${col}" class="ol" style="stroke-width:3"/>
      <g transform="translate(0,${-H + 26})"><g id="${id}-flag" data-k="flag"><path d="M0,0 L${W},${r1(cloth / 2)} L0,${cloth} Z" fill="${col}" class="ol" style="stroke-width:4" stroke-linejoin="round"/><path d="M0,${r1(cloth * 0.12)} L${r1(W * 0.62)},${r1(cloth / 2)} L0,${r1(cloth * 0.34)} Z" fill="${edge}" opacity="0.45"/>${emblem}</g></g>
    </g></g>`;
}

// ---------------- outfits (data the film's soldier rig reads) ----------------
// Sources and confidence: zorawar-singh/RESEARCH.md "v4 additions", D.
export const OUTFITS = {
  dogra: { uniform: false, note: 'no uniform: layered muted wool and cotton, head cloth wrapped over ears and chin, matchlock + talwar + round shield, blanket and grain bag', src: 'Datta 1984 App. D, painted scroll, Bharat Kala Bhavan 6831' },
  khalsa: { uniform: true, note: 'scarlet coat, white trousers, black cross-belts and pouches, red/crimson/yellow silk turban (never a shako), musket with bayonet', src: 'Allard 1838, Osborne 1840, Fane 1842, Barr 1844 (sikhmuseum.com); Wikipedia Sikh Khalsa Army' },
  winter: { note: 'from the Tibet march on: wool wrap and sheepskin collar over the same clothes (artist\'s choice; the scroll shows no special winter gear)' },
};
