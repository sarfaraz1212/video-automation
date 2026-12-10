// New drawings for the sirhind scene that the kit lacks. Every drawing stands on the ground line y it is given (data-base) and its sizes
// follow the men at that depth: k is the jawan scale (a man is MAN = 254 px tall at k = 1, FIG('jawan', k)).
// Nothing here draws a Sikh Guru, a Sahibzada or a Panj Pyara: the lamps, the shawl and the empty seat stand for them.
import { OL, r1, r3, rng, jawan, horse, RIG } from '../kit.mjs';

export const MAN = 254;

// ---- a Mughal horseman: the kit's sawar() with its own coat and cap colours (sawar() fixes them by type). k is the rider's jawan scale,
// the horse follows the height table. Hooves stand on y. Horse legs are <id>-h-lf / -lb (class hf / hb), the rider is <id>-j. ----
export const rider = (id, x, y, k, flip, weapon = 'torch', o = {}) => {
  const trou = '#e8dcc4';
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(flip ? -k : k)},${r3(k)})" data-base="${r1(y)}"><g id="${id}">
      <g id="${id}-r">${jawan(`${id}-j`, -12, -147, 1, false, 'dogra', weapon, { pose: o.pose, noShadow: true, coat: o.coat || '#2f5a44', capCol: o.cap || '#e8e0cc' })}</g>
      ${horse(`${id}-h`, 0, 0, RIG.horse, o.horse || '#3a2418', '#0f0a08', o.tack || '#2f5a44')}
      <path d="M0,-214 L42,-146 L28,-78" fill="none" stroke="${OL}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M0,-214 L42,-146 L28,-78" fill="none" stroke="${trou}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="40" cy="-70" rx="19" ry="9" fill="#3a2418" class="ol" style="stroke-width:3"/>
    </g></g>`;
};

// ---- a tree seen at dusk: a short trunk and a round crown; base on y, about 260 tall at k = 1 ----
export const tree = (id, x, y, k, col = '#1c2a3a', hi = '#26384a') => `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="260">
    <ellipse cx="0" cy="4" rx="74" ry="9" fill="rgba(6,8,18,.4)"/>
    <path d="M-9,0 L-6,-96 L6,-96 L9,0 Z" fill="#2a2022" class="ol" style="stroke-width:3"/>
    <circle cx="-34" cy="-118" r="52" fill="${col}"/><circle cx="34" cy="-122" r="56" fill="${col}"/><circle cx="0" cy="-168" r="66" fill="${col}"/><circle cx="-40" cy="-190" r="40" fill="${hi}"/><circle cx="26" cy="-206" r="36" fill="${hi}"/>
  </g>`;

// ---- cold stone: a block pattern in a given tone (defs inside the group, id-scoped) ----
const stonePat = (id, base, dark, lite) => `<pattern id="${id}" width="96" height="48" patternUnits="userSpaceOnUse"><rect width="96" height="48" fill="${base}"/>
  <rect x="2" y="2" width="44" height="21" rx="3" fill="${lite}" opacity="0.55"/><rect x="50" y="2" width="44" height="21" rx="3" fill="${dark}" opacity="0.32"/>
  <rect x="-22" y="26" width="44" height="20" rx="3" fill="${dark}" opacity="0.32"/><rect x="26" y="26" width="44" height="20" rx="3" fill="${lite}" opacity="0.5"/><rect x="74" y="26" width="44" height="20" rx="3" fill="${dark}" opacity="0.3"/>
  <path d="M0,24 L96,24 M0,48 L96,48 M48,0 L48,24 M24,24 L24,48 M72,24 L72,48" stroke="${dark}" stroke-width="2.5" opacity="0.85"/></pattern>`;

// a plain wall of cold stone from x0 to x1, top y0 to bottom y1 (full-bleed backgrounds for the close shots)
export const stoneWall = (id, x0, x1, y0, y1, o = {}) => `<defs>${stonePat(`${id}-p`, o.base || '#46526e', o.dark || '#262f48', o.lite || '#5e6c8c')}</defs>
  <g data-k="prop cut-ok" data-base="${y1}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${id}-p)"/>
  <rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${id}-sh)"/></g>
  <defs><linearGradient id="${id}-sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.top || '#0a1020'}" stop-opacity="0.55"/><stop offset="0.6" stop-color="#0a1020" stop-opacity="0.1"/><stop offset="1" stop-color="#0a1020" stop-opacity="0.4"/></linearGradient></defs>`;

// ---- a clay lamp (diya): base on y. Flame group <id>-fl (class fl inside), glow <id>-gl, lean wrapper <id>-ln (rotate about the lip) ----
// o.lit false leaves it unlit; o.gold draws the flame gold from the start; o.big makes a tall brass lamp on a stand
export const lampS = (id, x, y, k, o = {}) => {
  const big = !!o.big, lift = big ? 120 : 0, body = big ? '#d8a830' : '#c8803a', dark = big ? '#8a6414' : '#7a4422', hi = big ? '#f6dc7a' : '#f0a860';
  const lit = o.lit === false ? 0 : 1, gr = o.glow || (big ? 260 : 150), fill = o.gold ? '#ffd36a' : 'url(#flameG)';
  const stand = big ? `<path d="M-52,0 L52,0 L40,-18 L-40,-18 Z" fill="${body}" class="ol" style="stroke-width:3"/><path d="M-9,-18 L-6,-${lift} L6,-${lift} L9,-18 Z" fill="${body}" class="ol" style="stroke-width:3"/><ellipse cx="0" cy="-60" rx="18" ry="8" fill="${hi}" class="ol" style="stroke-width:3"/>` : '';
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="${big ? 330 : 118}">
    <circle id="${id}-gl" cx="0" cy="${-58 - lift}" r="${gr}" fill="url(#${o.gold ? 'glowGold' : 'lampG'})" opacity="${lit}"/>
    <ellipse cx="0" cy="3" rx="${big ? 62 : 46}" ry="8" fill="rgba(10,8,14,.45)"/>
    ${stand}
    <g transform="translate(0,${-lift})"><path d="M-38,-6 Q-40,-34 0,-38 Q40,-34 38,-6 Q0,9 -38,-6 Z" fill="${body}" class="ol"/>
      <path d="M-31,-15 Q0,-8 31,-15" fill="none" stroke="${hi}" stroke-width="4" opacity="0.75"/><path d="M-36,-6 Q0,8 36,-6" fill="none" stroke="${dark}" stroke-width="3" opacity="0.6"/>
      <path d="M30,-28 Q52,-32 56,-48 Q44,-32 28,-18 Z" fill="${body}" class="ol" style="stroke-width:3"/>
      <ellipse cx="0" cy="-36" rx="28" ry="6" fill="#3a1a0c"/>
      <g id="${id}-ln" transform="rotate(0 0 -38)"><g transform="translate(0,-37)"><g id="${id}-fl" opacity="${lit}"><g class="fl">
        <path d="M-17,0 C-26,-28 -6,-46 0,-82 C8,-46 26,-28 17,0 Z" fill="${fill}"/>
        <path d="M-8,0 C-12,-14 -2,-28 0,-48 C4,-28 12,-14 8,0 Z" fill="#fff1c2"/></g></g>
        <g id="${id}-gf" opacity="0"><g class="fl"><path d="M-20,0 C-30,-30 -7,-50 0,-92 C9,-50 30,-30 20,0 Z" fill="#ffc83a" stroke="#c87a10" stroke-width="3" stroke-linejoin="round"/><path d="M-10,0 C-14,-16 -2,-32 0,-56 C4,-32 14,-16 10,0 Z" fill="#fffbe0"/></g></g></g></g></g>
    <circle id="${id}-gg" cx="0" cy="${-58 - lift}" r="${gr * 1.9}" fill="url(#glowGold)" opacity="0"/>
  </g>`;
};

// ---- the cold tower: a tall tapering stone tower with a high barred window and a gallery under a dome. Base on y, about 360 wide, 1430 tall.
// The high window's sill is at local (0, -880): sillOf(x, y, k) gives it in the world. ----
export const sillOf = (x, y, k) => [r1(x), r1(y - 880 * k)];
export const towerWindow = (id, x, ySill, k, o = {}) => {
  const lit = o.glow === false ? 0 : 1;
  return `<g transform="translate(${r1(x)},${r1(ySill)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(ySill)}" data-h="214">
    <path d="M-92,0 L-92,-134 Q-92,-218 0,-228 Q92,-218 92,-134 L92,0 Z" fill="${o.frame || '#8492b2'}" class="ol"/>
    <path d="M-66,0 L-66,-132 Q-66,-196 0,-204 Q66,-196 66,-132 L66,0 Z" fill="${o.inner || '#12182e'}" class="ol" style="stroke-width:4"/>
    <ellipse id="${id}-ig" cx="0" cy="-70" rx="60" ry="96" fill="url(#lampG)" opacity="${lit ? 0.55 : 0}"/>
    <path d="M-44,-150 L-44,-196 M0,-150 L0,-204 M44,-150 L44,-196 M-66,-150 L66,-150" stroke="#2a3248" stroke-width="7" stroke-linecap="round"/>
    <path d="M-92,-120 Q-92,-210 -6,-226" fill="none" stroke="#c0cce6" stroke-width="5" opacity="0.5"/>
    <rect x="-112" y="-3" width="224" height="26" rx="4" fill="${o.sill || '#a2b0cc'}" class="ol"/><rect x="-112" y="-3" width="224" height="9" fill="#dce6f6" opacity="0.5"/>
    <path d="M-100,23 L100,23 L84,46 L-84,46 Z" fill="#2a3450" opacity="0.7"/>
  </g>`;
};
export const coldTower = (id, x, y, k, o = {}) => {
  const pat = `${id}-st`, c = o.base || '#58668a', d = o.dark || '#323c5a', l = o.lite || '#7684a8';
  const merl = [...Array(9)].map((_, i) => `<rect x="${-180 + i * 42}" y="-1252" width="26" height="30" fill="url(#${pat})" class="ol" style="stroke-width:3"/>`).join('');
  const arches = [-112, 0, 112].map((cx) => `<path d="M${cx - 34},-1096 L${cx - 34},-1170 Q${cx},-1214 ${cx + 34},-1170 L${cx + 34},-1096 Z" fill="#0e1426" class="ol" style="stroke-width:3"/>`).join('');
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="1430"><defs>${stonePat(pat, c, d, l)}</defs>
    <ellipse cx="0" cy="12" rx="320" ry="26" fill="#05081a" opacity="0.5"/>
    <path d="M-236,6 L-208,-74 L208,-74 L236,6 Z" fill="${d}" class="ol"/><path d="M-236,6 L-208,-74 L-180,-74 L-196,6 Z" fill="#fff" opacity="0.08"/>
    <path d="M-182,-70 L-152,-1096 L152,-1096 L182,-70 Z" fill="url(#${pat})" class="ol"/>
    <path d="M-182,-70 L-152,-1096 L-80,-1096 L-100,-70 Z" fill="#cfe0ff" opacity="0.1"/><path d="M182,-70 L152,-1096 L60,-1096 L84,-70 Z" fill="#050a1c" opacity="0.34"/>
    <rect x="-192" y="-452" width="384" height="18" rx="3" fill="${l}" class="ol" style="stroke-width:3"/><rect x="-176" y="-790" width="352" height="18" rx="3" fill="${l}" class="ol" style="stroke-width:3"/>
    <path d="M-10,-250 L-10,-318 Q0,-336 10,-318 L10,-250 Z M-10,-600 L-10,-668 Q0,-686 10,-668 L10,-600 Z" fill="#0e1426" class="ol" style="stroke-width:3"/>
    <path d="M-150,-120 L-90,-186 M90,-300 L150,-250 M-120,-520 L-60,-560" stroke="${d}" stroke-width="3" opacity="0.7"/>
    <rect x="-212" y="-1110" width="424" height="22" rx="3" fill="${l}" class="ol"/>
    <path d="M-196,-1092 L-196,-1226 L196,-1226 L196,-1092 Z" fill="url(#${pat})" class="ol"/>${arches}
    <rect x="-206" y="-1240" width="412" height="16" rx="3" fill="${l}" class="ol" style="stroke-width:3"/>${merl}
    <path d="M-150,-1250 Q-150,-1366 0,-1394 Q150,-1366 150,-1250 Z" fill="#7482a6" class="ol"/><path d="M-150,-1250 Q-150,-1366 0,-1394 Q-60,-1330 -70,-1250 Z" fill="#fff" opacity="0.12"/>
    <path d="M0,-1394 L0,-1440" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><circle cx="0" cy="-1448" r="9" fill="#d8b050" class="ol" style="stroke-width:3"/>
  </g>`;
};

// ---- a town skyline: flat roofs, domes and a few minarets, some windows lit. Stands on base line y ----
export const townLine = (id, x0, x1, y, seed, o = {}) => {
  const R = rng(seed), col = o.col || '#2e3a5a', hi = o.hi || '#3e4c70', lit = o.lit || '#ffc864', hMax = o.h || 180, wMin = o.wMin || 70;
  let s = '', x = x0;
  while (x < x1) {
    const w = wMin + R() * 80, h = 50 + R() * hMax, c = R() < 0.5 ? col : hi;
    s += `<rect x="${r1(x)}" y="${r1(y - h)}" width="${r1(w)}" height="${r1(h + 4)}" fill="${c}"/><rect x="${r1(x - 3)}" y="${r1(y - h - 8)}" width="${r1(w + 6)}" height="9" fill="${c}"/>`;
    if (R() < 0.3) s += `<path d="M${r1(x + w * 0.15)},${r1(y - h - 8)} Q${r1(x + w * 0.5)},${r1(y - h - 8 - w * 0.55)} ${r1(x + w * 0.85)},${r1(y - h - 8)} Z" fill="${c}"/><path d="M${r1(x + w * 0.5)},${r1(y - h - 8 - w * 0.5)} L${r1(x + w * 0.5)},${r1(y - h - 8 - w * 0.7)}" stroke="${c}" stroke-width="4"/>`;
    else if (R() < 0.18) s += `<rect x="${r1(x + w * 0.4)}" y="${r1(y - h - 90)}" width="${r1(w * 0.2)}" height="90" fill="${c}"/><path d="M${r1(x + w * 0.38)},${r1(y - h - 90)} Q${r1(x + w * 0.5)},${r1(y - h - 124)} ${r1(x + w * 0.62)},${r1(y - h - 90)} Z" fill="${c}"/>`;
    const n = Math.floor(R() * 4);
    for (let i = 0; i < n; i++) if (o.lights !== false) s += `<rect x="${r1(x + 10 + R() * (w - 26))}" y="${r1(y - h + 16 + R() * (h - 36))}" width="8" height="12" rx="2" fill="${lit}" opacity="${r1(0.5 + R() * 0.5)}"/>`;
    x += w - 4;
  }
  return `<g id="${id}" data-k="prop cut-ok" data-base="${y}">${s}<rect x="${x0}" y="${y - 2}" width="${x1 - x0}" height="900" fill="${col}"/></g>`;
};

// ---- birds: a flock of small V wings; each bird's wings are in <id>-w<i> (class bw), for flapping ----
export const birds = (id, n, x, y, k = 1, col = '#10162c') => [...Array(n)].map((_, i) => `<g transform="translate(${r1(x + i * 74 * k + (i % 2) * 28)},${r1(y + (i % 3) * 46 * k - i * 8)}) scale(${r1(k * (0.8 + (i % 3) * 0.14) * 100) / 100})"><g id="${id}-${i}"><g class="bw"><path d="M-22,2 Q-11,-14 0,0 Q11,-14 22,2 Q11,-5 0,5 Q-11,-5 -22,2 Z" fill="${col}"/></g></g></g>`).join('');

// ---- a hanging lantern: its top (the hook) at (x, y); glow <id>-gl, flame class fl ----
export const lanternS = (id, x, y, k, o = {}) => `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y + 92)}" data-h="104">
    <circle id="${id}-gl" cx="0" cy="56" r="${o.glow || 170}" fill="url(#lampG)" opacity="0.95"/>
    <path d="M0,0 L0,14" stroke="${OL}" stroke-width="4"/><path d="M-14,14 L14,14 L24,24 L-24,24 Z" fill="#6a4a1c" class="ol" style="stroke-width:3"/>
    <path d="M-24,24 L24,24 L28,86 L-28,86 Z" fill="#ffd77a" class="ol" style="stroke-width:3"/><path d="M-24,24 L-28,86 M24,24 L28,86 M0,24 L0,86" stroke="#6a4a1c" stroke-width="4"/>
    <g transform="translate(0,84)"><g class="fl"><path d="M-9,0 C-13,-14 -3,-24 0,-40 C4,-24 13,-14 9,0 Z" fill="#ff9a2a"/><path d="M-4,0 C-6,-8 -1,-14 0,-24 C2,-14 6,-8 4,0 Z" fill="#fff1c2"/></g></g>
    <path d="M-28,86 L28,86 L22,96 L-22,96 Z" fill="#6a4a1c" class="ol" style="stroke-width:3"/>
  </g>`;

// ---- a covered litter (palki) on two poles: the box rests on the poles at ground - 150; bearers carry the pole ends on their shoulders ----
export const litter = (id, x, ground, k = 1) => `<g transform="translate(${r1(x)},${r1(ground)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(ground)}" data-h="396">
    <ellipse cx="0" cy="6" rx="190" ry="14" fill="rgba(10,8,18,.35)"/>
    <path d="M-236,-150 L236,-150" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M-236,-150 L236,-150" stroke="#7a4a24" stroke-width="12" stroke-linecap="round"/>
    <path d="M-150,-152 L-150,-318 Q-150,-340 -128,-340 L128,-340 Q150,-340 150,-318 L150,-152 Z" fill="#7a2432" class="ol"/>
    <path d="M-150,-318 Q0,-392 150,-318 L150,-340 Q0,-416 -150,-340 Z" fill="#5a1a26" class="ol"/><path d="M-130,-336 Q0,-398 130,-336" fill="none" stroke="#e0b040" stroke-width="5"/>
    <path d="M-124,-160 L-124,-312 Q-124,-326 -110,-326 L-14,-326 L-14,-160 Z" fill="#a8324a" class="ol" style="stroke-width:3"/><path d="M14,-160 L14,-326 L110,-326 Q124,-326 124,-312 L124,-160 Z" fill="#a8324a" class="ol" style="stroke-width:3"/>
    <path d="M-124,-176 L-14,-176 M14,-176 L124,-176 M-124,-300 L-14,-300 M14,-300 L124,-300" stroke="#e0b040" stroke-width="4"/>
    <path d="M-14,-160 L-14,-326 M14,-160 L14,-326" stroke="#2a0a12" stroke-width="3"/>
    <circle cx="0" cy="-258" r="8" fill="#e0b040" class="ol" style="stroke-width:2"/>
  </g>`;

// ---- a raised seat (gaddi on a dais), empty: base on y, about 560 wide, 420 tall ----
export const dais = (id, x, y, k) => `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="420">
    <ellipse cx="0" cy="8" rx="320" ry="18" fill="rgba(10,6,10,.45)"/>
    <path d="M-290,0 L-290,-44 L290,-44 L290,0 Z" fill="#9a5a2a" class="ol"/><path d="M-250,-44 L-250,-88 L250,-88 L250,-44 Z" fill="#b8742e" class="ol"/><path d="M-210,-88 L-210,-132 L210,-132 L210,-88 Z" fill="#cc8a36" class="ol"/>
    <path d="M-290,-24 L290,-24 M-250,-66 L250,-66 M-210,-110 L210,-110" stroke="#e0b040" stroke-width="5"/>
    <path d="M-170,-132 L-190,-300 Q-190,-420 0,-430 Q190,-420 190,-300 L170,-132 Z" fill="#8a2432" class="ol"/><path d="M-140,-150 L-156,-300 Q-156,-392 0,-400 Q156,-392 156,-300 L140,-150 Z" fill="#a8324a"/>
    <path d="M-120,-170 Q0,-190 120,-170 M-124,-220 Q0,-240 124,-220 M-128,-270 Q0,-290 128,-270" stroke="#e0b040" stroke-width="4" fill="none" opacity="0.8"/>
    <path d="M-150,-132 Q-150,-176 -100,-180 L100,-180 Q150,-176 150,-132 Z" fill="#e8d6a8" class="ol"/><path d="M-140,-150 Q0,-140 140,-150" fill="none" stroke="#b8243a" stroke-width="6"/>
    <rect x="-98" y="-224" width="196" height="46" rx="22" fill="#c8a030" class="ol"/><path d="M-80,-206 L80,-206" stroke="#8a6a14" stroke-width="4" stroke-dasharray="2 12"/>
  </g>`;

// ---- a carpet in perspective: from y0 (far, width w0) to y1 (near, width w1), centred on cx; border and a gold lozenge row ----
export const carpet = (id, cx, y0, y1, w0, w1, o = {}) => {
  const a = cx - w0 / 2, b = cx + w0 / 2, c = cx - w1 / 2, d = cx + w1 / 2, inset = (t) => { const y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t; return [cx - w / 2, cx + w / 2, y]; };
  const [a1, b1, yy1] = inset(0.07), [a2, b2, yy2] = inset(0.97);
  let loz = '';
  for (let i = 0; i < 6; i++) { const t = 0.14 + i * 0.14, [l, r, y] = inset(t), w = (r - l) * 0.1; loz += `<path d="M${r1(cx - w)},${r1(y)} L${r1(cx)},${r1(y - w * 0.4)} L${r1(cx + w)},${r1(y)} L${r1(cx)},${r1(y + w * 0.4)} Z" fill="#e0b040" opacity="0.8"/>`; }
  return `<g data-k="prop cut-ok" data-base="${y1}"><path d="M${a},${y0} L${b},${y0} L${d},${y1} L${c},${y1} Z" fill="${o.border || '#1e2e5e'}" class="ol" style="stroke-width:4"/>
    <path d="M${r1(a1)},${r1(yy1)} L${r1(b1)},${r1(yy1)} L${r1(b2)},${r1(yy2)} L${r1(a2)},${r1(yy2)} Z" fill="${o.fill || '#8a1e30'}"/>${loz}
    <path d="M${r1(a1)},${r1(yy1)} L${r1(a2)},${r1(yy2)} M${r1(b1)},${r1(yy1)} L${r1(b2)},${r1(yy2)}" stroke="#e0b040" stroke-width="5" opacity="0.8"/></g>`;
};

// ---- a folded robe of honour laid out on the floor (khilat): base on y ----
export const foldedRobe = (id, x, y, k) => `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="70">
    <ellipse cx="0" cy="4" rx="150" ry="14" fill="rgba(10,6,10,.4)"/>
    <path d="M-140,0 Q-146,-40 -120,-50 L120,-50 Q146,-40 140,0 Q0,12 -140,0 Z" fill="#2c6a4a" class="ol"/>
    <path d="M-132,-30 Q0,-20 132,-30" fill="none" stroke="#e0b040" stroke-width="7"/><path d="M-136,-12 Q0,-2 136,-12" fill="none" stroke="#e0b040" stroke-width="4"/>
    <path d="M-110,-50 Q-100,-66 -70,-64 L70,-64 Q100,-66 110,-50 Z" fill="#378060" class="ol" style="stroke-width:4"/>
    <path d="M-40,-64 L-30,-52 L30,-52 L40,-64" fill="none" stroke="#e0b040" stroke-width="4"/>
  </g>`;

// ---- a folded shawl: base on y (cream wool with a dark stripe and a fringe) ----
export const shawlS = (id, x, y, k) => `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="70">
    <ellipse cx="0" cy="4" rx="120" ry="12" fill="rgba(6,8,18,.5)"/>
    <path d="M-110,0 Q-116,-30 -92,-38 L92,-38 Q116,-30 110,0 Q0,10 -110,0 Z" fill="#d8cfbc" class="ol"/>
    <path d="M-94,-38 Q-90,-62 -60,-62 L60,-62 Q90,-62 94,-38 Z" fill="#c9bfa8" class="ol" style="stroke-width:4"/>
    <path d="M-104,-18 Q0,-6 104,-18" fill="none" stroke="#6a4a3a" stroke-width="7"/><path d="M-92,-50 Q0,-44 92,-50" fill="none" stroke="#6a4a3a" stroke-width="5"/>
    <path d="M-108,0 l-4,16 M-92,4 l-4,16 M-72,6 l-3,16 M-50,8 l-2,16 M50,8 l2,16 M72,6 l3,16 M92,4 l4,16 M108,0 l4,16" stroke="#b8ac94" stroke-width="4" stroke-linecap="round"/>
  </g>`;

// ---- the lower half of a standing courtier: a robe hem and two pointed shoes, base on y; the robe group <id>-rb can ripple ----
export const robeHem = (id, x, y, k, col = '#2e5a3a', trim = '#e0b040', tall = false) => tall ? `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="700">
    <defs><linearGradient id="${id}-fg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${col}"/><stop offset="0.5" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
    <ellipse cx="0" cy="6" rx="130" ry="16" fill="rgba(6,4,10,.5)"/>
    <path d="M-38,-18 Q-52,-6 -58,6 L-18,8 Q-12,-6 -14,-18 Z M38,-18 Q52,-6 58,6 L18,8 Q12,-6 14,-18 Z" fill="#3a2418" class="ol"/>
    <g id="${id}-rb"><path d="M-100,-700 Q-110,-150 -112,-34 Q0,-8 112,-34 Q110,-150 100,-700 Z" fill="url(#${id}-fg)"/>
      <path d="M-112,-34 Q0,-8 112,-34 L112,-56 Q0,-30 -112,-56 Z" fill="${trim}" class="ol" style="stroke-width:3"/>
      <path d="M-40,-640 L-46,-56 M0,-640 L0,-44 M40,-640 L46,-56" stroke="#000" stroke-width="3" opacity="0.22"/></g></g>` : `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})" data-k="prop cut-ok" data-base="${r1(y)}" data-h="300">
    <ellipse cx="0" cy="6" rx="130" ry="16" fill="rgba(6,4,10,.5)"/>
    <path d="M-38,-18 Q-52,-6 -58,6 L-18,8 Q-12,-6 -14,-18 Z M38,-18 Q52,-6 58,6 L18,8 Q12,-6 14,-18 Z" fill="#3a2418" class="ol"/>
    <g id="${id}-rb"><path d="M-100,-310 Q-110,-150 -112,-34 Q0,-8 112,-34 Q110,-150 100,-310 Z" fill="${col}" class="ol"/>
      <path d="M-112,-34 Q0,-8 112,-34 L112,-52 Q0,-26 -112,-52 Z" fill="${trim}" class="ol" style="stroke-width:3"/>
      <path d="M-40,-300 L-46,-50 M0,-300 L0,-40 M40,-300 L46,-50" stroke="#000" stroke-width="3" opacity="0.2"/></g>
  </g>`;

// ---- a tall brass standing lamp: base on y; the flame leans inside <id>-ln (rotate about the wick) ----
export const lampStand = (id, x, y, k) => lampS(id, x, y, k, { big: true, glow: 220 });

// ---- frost on a stone ledge: a pale top face from y0 to y1 with white crystal strokes ----
export const frostLedge = (id, x0, x1, y0, y1, seed) => {
  const R = rng(seed); let s = '';
  for (let i = 0; i < 60; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), a = R() * Math.PI, L = 14 + R() * 30; s += `<path d="M${r1(x)},${r1(y)} l${r1(Math.cos(a) * L)},${r1(Math.sin(a) * L * 0.5)} m${r1(-Math.cos(a) * L * 0.5)},${r1(-Math.sin(a) * L * 0.25)} l${r1(Math.cos(a + 1) * L * 0.5)},${r1(Math.sin(a + 1) * L * 0.3)}" stroke="#f4faff" stroke-width="${r1(2 + R() * 3)}" stroke-linecap="round" opacity="${r1(0.5 + R() * 0.5)}"/>`; }
  return `<g data-k="prop cut-ok" data-base="${y1}"><path d="M${x0},${y0} L${x1},${y0} L${x1 + 80},${y1} L${x0 - 80},${y1} Z" fill="#9aa8c8" class="ol"/>
    <path d="M${x0},${y0} L${x1},${y0} L${x1 + 80},${y1} L${x0 - 80},${y1} Z" fill="#e8f2ff" opacity="0.55"/>
    <path d="M${x0 - 80},${y1} L${x1 + 80},${y1} L${x1 + 80},${y1 + 400} L${x0 - 80},${y1 + 400} Z" fill="#3a4666" class="ol"/><path d="M${x0 - 80},${y1} L${x1 + 80},${y1}" stroke="#dce8ff" stroke-width="8"/>${s}</g>`;
};
