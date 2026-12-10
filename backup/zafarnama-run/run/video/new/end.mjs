// New drawings of the last scene (end): what the kit lacks. Every thing stands on y = 0 of its own frame (or lies on a surface whose
// height is DIM.<name>.top), and is sized against the jawan table (a jawan at k = 1 is 254 px, FIG('jawan', 1) = 1).
//   nagara        the Khalsa war drum on a low wooden stand; #<id>-head is the drumhead (pulse it)
//   stoneTable    a low stone table: items lie on y = DIM.table.top
//   foldedCloth   a folded saffron cloth, base on y = 0
//   arrowBundle   five arrows bound in a saffron cloth, lying along x, the tie at (0,0); #<id>-h0..4 are the arrowheads
//   quiver        a leather quiver standing on y = 0 with five arrows in it
//   scrollDesk    a scribe's desk with an unrolled scroll; items lie on y = DIM.desk.top
//   reedPen       a reed pen, tip at (0,0); #<id>-tip is the gold bead of ink at the nib
//   inkTrail      a thread of gold ink along points; #<id> is drawn with a dash offset of its length (returns { svg, len })
//   sirhindWindow a narrow arched window with two small lamps on its sill; #<id>-gold turns them gold
//   sirhindTower  Sirhind's tall brick tower, base on y = 0, the lamp window high on its face
import { OL, r1 } from '../kit.mjs';

export const DIM = {
  nagara: { h: 92, w: 168, baseY: 0 },
  table: { h: 152, top: -132, baseY: 0 },
  cloth: { h: 40, baseY: 0 },
  arrowBundle: { len: 170 },
  quiver: { h: 104, baseY: 0 },
  desk: { h: 176, top: -145, baseY: 0 },
  pen: { len: 36 },
  window: { w: 150, h: 220 },
  tower: { h: 1360, w: 330, baseY: 0 },
};
const st = (w) => `class="ol" style="stroke-width:${w}"`;
const at = (x, y, k = 1) => `translate(${r1(x)},${r1(y)}) scale(${k})`;

export const nagara = (id, x, y, k = 1, o = {}) => `<g transform="${at(x, y, k)}" data-k="prop"><g id="${id}">
  <ellipse cx="0" cy="3" rx="106" ry="14" fill="rgba(24,14,8,0.32)"/>
  <path d="M-60,2 L-34,-36 M60,2 L34,-36 M0,2 L0,-34" stroke="${OL}" stroke-width="19" stroke-linecap="round"/>
  <path d="M-60,2 L-34,-36 M60,2 L34,-36 M0,2 L0,-34" stroke="#6a4222" stroke-width="11" stroke-linecap="round"/>
  <path d="M-80,-64 C-86,-24 -44,-6 0,-6 C44,-6 86,-24 80,-64 Z" fill="#8a3a1c" class="ol"/>
  <path d="M-72,-42 Q0,-24 72,-42" fill="none" stroke="#e0b040" stroke-width="9"/>
  <path d="M-66,-24 Q0,-6 66,-24" fill="none" stroke="#e0b040" stroke-width="5" opacity="0.8"/>
  ${[-54, -27, 0, 27, 54].map((a) => `<path d="M${a},-60 L${a + 13.5},-30 L${a + 27},-60" fill="none" stroke="#e8dcc0" stroke-width="4"/>`).join('')}
  <g id="${id}-head"><ellipse cx="0" cy="-68" rx="86" ry="22" fill="#e8dcc0" class="ol"/><ellipse cx="0" cy="-68" rx="64" ry="14" fill="#f6ecd2" stroke="#c9b48a" stroke-width="3"/><circle cx="0" cy="-68" r="9" fill="#c9a050" opacity="0.7"/></g>
  ${o.sticks === false ? '' : `<path d="M-46,-80 L40,-62 M-36,-62 L48,-82" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M-46,-80 L40,-62 M-36,-62 L48,-82" stroke="#a87a3a" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="-62" r="7" fill="#c9a050" ${st(2)}/><circle cx="48" cy="-82" r="7" fill="#c9a050" ${st(2)}/>`}
</g></g>`;

export const stoneTable = (id, x, y, w = 440) => {
  const L = -w / 2, R = w / 2;
  return `<g transform="translate(${r1(x)},${r1(y)})" data-k="prop cut-ok"><g id="${id}">
  <ellipse cx="0" cy="4" rx="${r1(w * 0.62)}" ry="16" fill="rgba(24,14,8,0.32)"/>
  <rect x="${L + 22}" y="-90" width="66" height="90" fill="#968a76" ${st(4)}/><rect x="${R - 88}" y="-90" width="66" height="90" fill="#968a76" ${st(4)}/>
  <path d="M${L + 22},-60 L${L + 88},-60 M${R - 88},-40 L${R - 22},-40" stroke="#6f6454" stroke-width="3"/>
  <path d="M${L},-112 L${R},-112 L${R},-86 L${L},-86 Z" fill="#b8ab94" ${st(5)}/>
  <path d="M${L + 40},-152 L${R + 40},-152 L${R},-112 L${L},-112 Z" fill="#d4c8b0" ${st(5)}/>
  <path d="M${r1(L * 0.3)},-112 L${r1(L * 0.3)},-86 M${r1(R * 0.35)},-112 L${r1(R * 0.35)},-86" stroke="#8a7e6a" stroke-width="3"/>
  <path d="M${L + 70},-128 L${L + 150},-128 M${R - 140},-136 L${R - 60},-136" stroke="#b4a78f" stroke-width="3" opacity="0.7"/>
</g></g>`;
};

export const foldedCloth = (id, x, y, w = 130) => `<g transform="translate(${r1(x)},${r1(y)})" data-k="prop"><g id="${id}">
  <ellipse cx="0" cy="2" rx="${r1(w * 0.6)}" ry="6" fill="rgba(24,14,8,0.3)"/>
  <path d="M${-w / 2},0 L${-w / 2},-14 Q0,-22 ${w / 2},-14 L${w / 2},0 Q0,6 ${-w / 2},0 Z" fill="#e8801c" ${st(4)}/>
  <path d="M${-w / 2 + 6},-14 L${-w / 2 + 6},-26 Q0,-34 ${w / 2 - 6},-26 L${w / 2 - 6},-14 Q0,-22 ${-w / 2 + 6},-14 Z" fill="#f0902a" ${st(4)}/>
  <path d="M${-w / 2 + 14},-26 L${-w / 2 + 14},-38 Q0,-46 ${w / 2 - 14},-38 L${w / 2 - 14},-26 Q0,-34 ${-w / 2 + 14},-26 Z" fill="#f8a840" ${st(4)}/>
  <path d="M${-w / 2 + 4},-7 Q0,-14 ${w / 2 - 4},-7" fill="none" stroke="#e0b040" stroke-width="4"/>
</g></g>`;

// five arrows bound in a saffron cloth, lying along x; the tie is at (0,0), the heads point to +x; length about 170 px at k = 1
export const arrowBundle = (id, x, y, k = 1, ang = 0) => `<g transform="translate(${r1(x)},${r1(y)}) rotate(${ang}) scale(${k})" data-k="prop"><g id="${id}">
  ${[-9, -4.5, 0, 4.5, 9].map((a, i) => `<g transform="rotate(${a})"><path d="M-72,0 L58,0" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M-72,0 L58,0" stroke="#c9a060" stroke-width="5" stroke-linecap="round"/>
    <path id="${id}-h${i}" d="M56,-8 L88,0 L56,8 Z" fill="#f4d878" ${st(3)}/><path d="M-72,0 L-86,-10 L-62,-1 M-72,0 L-86,10 L-62,1" fill="#f4f0e8" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/></g>`).join('')}
  <path d="M-12,-20 L14,-17 L12,20 L-14,17 Z" fill="#f0902a" ${st(4)}/><path d="M-12,-8 L14,-6 M-13,6 L13,8" stroke="#c8701a" stroke-width="3"/>
  <path d="M14,-4 L34,-12 L30,2 Z M-14,6 L-32,16 L-26,2 Z" fill="#f0902a" ${st(3)}/>
</g></g>`;

export const quiver = (id, x, y, k = 1) => `<g transform="${at(x, y, k)}" data-k="prop"><g id="${id}">
  <ellipse cx="0" cy="3" rx="46" ry="9" fill="rgba(24,14,8,0.32)"/>
  <g transform="rotate(10)">
    ${[-14, -7, 0, 7, 14].map((a, i) => `<path d="M${a},-60 L${a * 1.9},-132" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M${a},-60 L${a * 1.9},-132" stroke="#c9a060" stroke-width="3.5" stroke-linecap="round"/><path d="M${a * 1.9},-132 L${a * 1.9 - 7},-110 L${a * 1.9 + 7},-110 Z" fill="${i % 2 ? '#f4f0e8' : '#d8402e'}" ${st(2)}/>`).join('')}
    <path d="M-30,0 L-26,-70 Q0,-80 26,-70 L30,0 Q0,8 -30,0 Z" fill="#6a3a1e" ${st(4)}/>
    <path d="M-27,-48 Q0,-40 27,-48 L27,-34 Q0,-26 -27,-34 Z" fill="#f0902a" ${st(3)}/><path d="M-22,-12 Q0,-4 22,-12" fill="none" stroke="#e0b040" stroke-width="4"/>
  </g>
</g></g>`;

// a scribe's desk: a wooden desk with an unrolled scroll of script lines on top; items lie on y = DIM.desk.top
export const scrollDesk = (id, x, y, w = 400) => {
  const L = -w / 2, R = w / 2;
  let lines = '';
  for (let r = 0; r < 5; r++) {                      // script lines, running along the scroll (x), stepping back (y)
    const yy = -130 - r * 8;
    let d = `M${L + 78 + r * 10},${r1(yy)}`;
    for (let i = 0; i < 16; i++) d += ` q6,${i % 2 ? 4 : -4} ${r1((w - 190) / 16)},0`;
    lines += `<path d="${d}" fill="none" stroke="#6a4a2a" stroke-width="2.4" opacity="0.8"/>`;
  }
  return `<g transform="translate(${r1(x)},${r1(y)})" data-k="prop cut-ok"><g id="${id}">
  <ellipse cx="0" cy="4" rx="${r1(w * 0.62)}" ry="16" fill="rgba(24,14,8,0.32)"/>
  <rect x="${L + 18}" y="-96" width="22" height="96" fill="#5a3418" ${st(4)}/><rect x="${R - 40}" y="-96" width="22" height="96" fill="#5a3418" ${st(4)}/>
  <path d="M${L},-112 L${R},-112 L${R},-88 L${L},-88 Z" fill="#7a4a24" ${st(5)}/>
  <path d="M${L + 60},-176 L${R + 60},-176 L${R},-112 L${L},-112 Z" fill="#92602e" ${st(5)}/>
  <path d="M${L + 30},-120 L${R - 24},-120 L${R + 22},-166 L${L + 86},-166 Z" fill="#f4e8cc" ${st(3)}/>
  ${lines}
  <ellipse cx="${L + 30}" cy="-120" rx="8" ry="6" fill="#e0d0a8" ${st(3)}/><ellipse cx="${L + 86}" cy="-166" rx="8" ry="6" fill="#e0d0a8" ${st(3)}/>
  <ellipse cx="${R - 24}" cy="-120" rx="8" ry="6" fill="#e0d0a8" ${st(3)}/><ellipse cx="${R + 22}" cy="-166" rx="8" ry="6" fill="#e0d0a8" ${st(3)}/>
  <path d="M${L + 150},-90 L${L + 150},-110" stroke="#4a2a12" stroke-width="3"/>
</g></g>`;
};

// a reed pen: the nib is the origin, the shaft runs up and to the right; length 36 px at k = 1
export const reedPen = (id, x, y, k = 1, ang = 0) => `<g transform="translate(${r1(x)},${r1(y)}) rotate(${ang}) scale(${k})" data-k="prop"><g id="${id}">
  <path d="M0,0 L17,-32" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M0,0 L17,-32" stroke="#b08a40" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M7,-13 L10,-12 M12,-22 L15,-21" stroke="#6a4a1a" stroke-width="2"/>
  <path d="M-2,2 L5,-9 L3,-10 Z" fill="#2a1a10" stroke="${OL}" stroke-width="1.2"/>
  <circle id="${id}-tip" cx="-1" cy="2" r="2.8" fill="#ffd36a"/>
</g></g>`;

// a thread of gold ink along pts (a dash offset of its length hides it; draw it by tweening to 0)
export const inkTrail = (id, pts, w = 4) => {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  len = Math.ceil(len) + 2;
  const d = 'M' + pts.map((p) => p.join(',')).join(' L');
  return { len, svg: `<g id="${id}-g"><path id="${id}" d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 2}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${len} ${len}" stroke-dashoffset="${len}" opacity="0.35"/><path id="${id}-i" d="${d}" fill="none" stroke="#f4c44a" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${len} ${len}" stroke-dashoffset="${len}"/></g>` };
};

// an arched window cut in a tower face, two small lamps on its sill. Origin: the middle of the sill. #<id>-gold is the gold light (opacity 0)
export const sirhindWindow = (id, x, y, k = 1) => {
  const lampAt = (cx, n) => `<g transform="translate(${cx},-6)"><circle id="${id}-lg${n}" cx="0" cy="-30" r="62" fill="url(#lampG)" class="lmp"/>
      <path d="M-24,0 L24,0 Q22,-18 0,-20 Q-22,-18 -24,0 Z" fill="#c8802a" ${st(3)}/><path d="M-20,-8 Q0,-2 20,-8" fill="none" stroke="#f0c050" stroke-width="3"/>
      <g class="fl" id="${id}-fl${n}"><path d="M0,-18 C-12,-34 -4,-50 0,-62 C5,-50 12,-34 0,-18 Z" fill="#ffb84a"/><path d="M0,-20 C-6,-32 -2,-42 0,-50 C3,-42 6,-32 0,-20 Z" fill="#fff1c2"/></g>
      <g id="${id}-gf${n}" opacity="0"><path d="M0,-18 C-16,-38 -6,-58 0,-76 C7,-58 16,-38 0,-18 Z" fill="#ffd24a"/><path d="M0,-20 C-8,-34 -3,-48 0,-60 C4,-48 8,-34 0,-20 Z" fill="#fffbe0"/></g></g>`;
  return `<g transform="${at(x, y, k)}" data-k="prop cut-ok"><g id="${id}">
  <path d="M-82,12 L-82,-130 Q0,-262 82,-130 L82,12 Z" fill="#8a5a34" ${st(5)}/>
  <path d="M-62,0 L-62,-126 Q0,-228 62,-126 L62,0 Z" fill="#24120a" ${st(4)}/>
  <path d="M-62,0 L-62,-126 Q0,-228 62,-126 L62,0" fill="none" stroke="#d8a870" stroke-width="5"/>
  <rect x="-80" y="0" width="160" height="16" fill="#d8a870" ${st(4)}/>
  <circle cx="0" cy="-86" r="150" fill="url(#glowL)" opacity="0.3"/>
  ${lampAt(-26, 1)}${lampAt(26, 2)}
  <circle id="${id}-gold" cx="0" cy="-90" r="190" fill="url(#glowGold)" opacity="0"/>
</g></g>`;
};

// Sirhind's tall brick tower: a plinth on y = 0, a shaft tapering from 330 to 270 px, a balcony and a small cupola; the lamp window high on the face
export const sirhindTower = (id, x, y, k = 1) => {
  const pat = `${id}-bk`, bw = 165, tw = 135, H = 1000;
  const bands = [-250, -520, -800].map((by) => `<path d="M${-bw + (by / -H) * 30 - 14},${by} L${bw - (-by / H) * 30 + 14},${by} L${bw - (-by / H) * 30 + 14},${by - 20} L${-bw + (-by / H) * 30 - 14},${by - 20} Z" fill="#d8a870" ${st(4)}/>`).join('');
  const slits = [-130, -390, -940].map((sy) => `<path d="M-30,${sy} l0,-56 q30,-30 60,0 l0,56 Z" fill="#2a160c" ${st(3)}/>`).join('');
  return `<defs><pattern id="${pat}" width="72" height="36" patternUnits="userSpaceOnUse"><rect width="72" height="36" fill="#bd8552"/><rect x="2" y="2" width="32" height="14" fill="#c8905c"/><rect x="38" y="20" width="30" height="14" fill="#b07848"/><path d="M0,18 L72,18 M0,36 L72,36 M18,0 L18,18 M54,18 L54,36" stroke="#8a5a34" stroke-width="2.5"/></pattern></defs>
  <g transform="${at(x, y, k)}" data-k="prop cut-ok"><g id="${id}">
  <ellipse cx="0" cy="8" rx="270" ry="22" fill="rgba(24,14,8,0.34)"/>
  <rect x="${-bw - 28}" y="-48" width="${2 * bw + 56}" height="48" fill="#a39682" ${st(5)}/><path d="M${-bw - 28},-24 L${bw + 28},-24" stroke="#7a6e5c" stroke-width="3"/>
  <path d="M${-bw},-48 L${-tw},${-H} L${tw},${-H} L${bw},-48 Z" fill="url(#${pat})" class="ol"/>
  <path d="M${-bw},-48 L${-tw},${-H} L${-tw + 60},${-H} L${-bw + 70},-48 Z" fill="#fff0d0" opacity="0.14"/>
  <path d="M${bw},-48 L${tw},${-H} L${tw - 90},${-H} L${bw - 100},-48 Z" fill="#2a1206" opacity="0.3"/>
  ${bands}${slits}
  <rect x="${-tw - 40}" y="${-H - 18}" width="${2 * tw + 80}" height="26" fill="#d8a870" ${st(4)}/>
  ${[-130, -90, -50, -10, 30, 70, 110].map((mx) => `<path d="M${mx},${-H - 18} L${mx},${-H - 44} Q${mx + 14},${-H - 58} ${mx + 28},${-H - 44} L${mx + 28},${-H - 18} Z" fill="url(#${pat})" ${st(3)}/>`).join('')}
  ${[-100, -34, 34, 100].map((px) => `<rect x="${px - 7}" y="${-H - 150}" width="14" height="132" fill="#e8d4a8" ${st(3)}/>`).join('')}
  <path d="M-130,${-H - 150} L130,${-H - 150} L110,${-H - 170} L-110,${-H - 170} Z" fill="#d8a870" ${st(4)}/>
  <path d="M-108,${-H - 170} Q-100,${-H - 270} 0,${-H - 296} Q100,${-H - 270} 108,${-H - 170} Z" fill="#e8d4a8" ${st(5)}/>
  <path d="M0,${-H - 296} L0,${-H - 340}" stroke="${OL}" stroke-width="7"/><circle cx="0" cy="${-H - 346}" r="10" fill="#e0b040" ${st(3)}/>
  ${sirhindWindow(`${id}-w`, 0, -540, 1.3)}
</g></g>`;
};
