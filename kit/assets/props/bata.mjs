// Synced from 20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh cast.mjs on 2026-12-13 by scripts/sync_assets.py; pending approval.
// What this film needs that the kit lacks: the sarbloh bata, the iron bowl of the first Amrit (Anandpur, Vaisakhi 1699).
// Used in s04, s05, s06, s09 and the closing courtyard. Things only; no new people are drawn here.
import { FIG, RIG, r1, r2, r3 } from '../../rig.mjs';

// iron, not steel or brass: a dark hammered grey with a cool sheen on the rim
const PAL_bata = { iron: '#3e4149', dark: '#22242a', rim: '#62666f', hi: '#9aa0ab', water: '#cfe2e6', deep: '#8fb4bc', wood: '#6a4426', woodDark: '#43291a' };

// native size at k = 1: rim 230 wide, bowl 104 tall on a 16 tall ring foot (a close-up size)
const BATA = { w: 230, h: 120, standH: 62 };
// a real bata is about 30 cm across: beside a man drawn at manK (FIG gives his scale, RIG.jawanH his px height at scale 1) the bowl's k is this
const bataK = (manK = 1) => r3((FIG('jawan', manK) * RIG.jawanH * 0.3 / 1.75) / BATA.w);

// ---- the iron bowl; (x, y) is the middle of its foot (or of the stand's feet) on the ground ----
// o.full (default true): clean water / Amrit in it; o.lit 0..1: the gold light over it;
// o.stand: set on a low wooden chowki; o.ripple (default true): rings on the water.
// Animate: #id-gl (glow opacity), #id-rp (ripple rings, scale about the water's centre), #id-w (water sheen), #id-bowl (lift / move the bowl alone).
export const bata = (id, x, y, k = 1, o = {}) => {
  const C = { ...PAL_bata, ...(o.pal || {}) };
  const full = o.full !== false, lit = o.lit == null ? 0.8 : o.lit, ripple = o.ripple !== false;
  const lift = o.stand ? BATA.standH : 0, H = BATA.h + lift;
  const R = BATA.w / 2, top = -BATA.h;              // rim line, relative to the bowl's own foot
  const stand = o.stand
    ? `<path d="M-150,${-lift} L150,${-lift} L144,${-lift + 14} L-144,${-lift + 14} Z" fill="${C.wood}" class="ol" style="stroke-width:3"/>
      <path d="M-150,${-lift} L150,${-lift}" stroke="rgba(255,230,190,.3)" stroke-width="3"/>
      ${[-128, 128].map((lx) => `<path d="M${lx - 9},${-lift + 14} L${lx + 9},${-lift + 14} L${lx + 7},0 L${lx - 7},0 Z" fill="${C.woodDark}" class="ol" style="stroke-width:3"/>`).join('')}
      <path d="M-118,${-lift + 26} L118,${-lift + 26}" stroke="${C.woodDark}" stroke-width="6"/>`
    : '';
  // hammer marks on the iron: short pale arcs, fixed so every scene shows the same bowl
  const marks = [[-70, -70], [-30, -48], [18, -78], [58, -52], [-52, -36], [82, -84], [-90, -92], [36, -34]]
    .map(([mx, my]) => `<path d="M${mx - 7},${my} Q${mx},${my - 5} ${mx + 7},${my}" fill="none" stroke="${C.hi}" stroke-width="2.5" opacity="0.45"/>`).join('');
  const water = full
    ? `<ellipse id="${id}-w" cx="0" cy="${top + 3}" rx="${R - 16}" ry="15" fill="${C.water}"/>
      <ellipse cx="0" cy="${top + 6}" rx="${R - 40}" ry="9" fill="${C.deep}" opacity="0.45"/>
      <path d="M-60,${top - 2} Q-20,${top - 8} 30,${top - 4}" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.7" stroke-linecap="round"/>
      ${ripple ? `<g id="${id}-rp" style="transform-origin:0px ${top + 3}px; transform-box:view-box">${[0.3, 0.55, 0.8].map((s) => `<ellipse cx="0" cy="${top + 3}" rx="${r1((R - 16) * s)}" ry="${r1(15 * s)}" fill="none" stroke="#ffffff" stroke-width="2" opacity="${r2(0.75 - s * 0.6)}"/>`).join('')}</g>` : ''}`
    : `<ellipse cx="0" cy="${top + 5}" rx="${R - 18}" ry="12" fill="${C.dark}"/>`;
  return `<g id="${id}" transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="${H}">
    <circle id="${id}-gl" cx="0" cy="${top - lift - 30}" r="260" fill="url(#glowGold)" opacity="${r2(lit)}"/>
    <ellipse cx="0" cy="4" rx="${o.stand ? 168 : R * 0.72}" ry="${o.stand ? 14 : 11}" fill="rgba(24,14,8,.4)"/>
    ${stand}
    <g id="${id}-bowl" transform="translate(0,${-lift})">
      <path d="M-46,0 L46,0 L40,-16 L-40,-16 Z" fill="${C.dark}" class="ol" style="stroke-width:3"/>
      <path d="M-40,-16 C-${R - 10},-30 -${R + 2},${top + 30} -${R},${top} L${R},${top} C${R + 2},${top + 30} ${R - 10},-30 40,-16 Z" fill="${C.iron}" class="ol"/>
      <path d="M${R - 22},${top + 18} C${R - 18},${top + 54} ${R - 50},-30 30,-20" fill="none" stroke="${C.dark}" stroke-width="10" opacity="0.55" stroke-linecap="round"/>
      <path d="M-${R - 18},${top + 20} C-${R - 22},${top + 46} -${R - 44},-38 -52,-26" fill="none" stroke="${C.hi}" stroke-width="5" opacity="0.5" stroke-linecap="round"/>
      ${marks}
      <ellipse cx="0" cy="${top}" rx="${R + 4}" ry="22" fill="${C.rim}" class="ol" style="stroke-width:4"/>
      <ellipse cx="0" cy="${top + 2}" rx="${R - 8}" ry="16" fill="${C.dark}"/>
      ${water}
      <path d="M-${R - 2},${top + 6} Q0,${top + 30} ${R - 2},${top + 6}" fill="none" stroke="${C.hi}" stroke-width="3" opacity="0.6"/>
    </g>
  </g>`;
};
