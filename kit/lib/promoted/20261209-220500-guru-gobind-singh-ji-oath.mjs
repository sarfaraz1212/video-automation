// Promoted from 20261209-220500-guru-gobind-singh-ji new/oath.mjs on 2026-12-10 by scripts/promote_blocks.py; pending approval (kit/blocks.json).
// New drawings for the scene `oath` (Anandpur, 1704): what the kit lacks.
//   monthWheel   the sun-and-moon wheel of dayWheel, but it counts months (the siege lasted months, not days)
//   archer       a jawan with a bow held ready and a quiver on his back (the kit's jawan has no bow)
//   emptySack    an empty grain sack held up by its base in a toon's two hands, mouth down; a few grains fall
//   barrel       an open, empty powder barrel standing on the ground
//   oathTable    a low table with a sealed oath scroll and a closed Quran on its stand (plain cover, no text)
//   splitSeal    a wax seal that is whole until `t`, then cracks along a jagged line and the halves fall apart
// Every id starts with the id the scene passes (the scene passes ids that start with `oath-`).
import { jawan, r1, r2, r3, rng, seedOf, OL } from '../../rig.mjs';

// ---------------------------------------------------------------- sizes (checked by oath.test.mjs against FIG())
// All in local units at k = 1 where a jawan is 254 px tall (FIG('jawan', 1)).
export const SIZES = {
  barrel: { w: 92, h: 112, base: 0 },        // hip-high on a man: 0.44 of a jawan
  table: { w: 372, h: 114, base: 0 },        // a chowki, about knee-high on a kneeling man
  stand: { w: 108, h: 72 },                  // the Quran's rehal, on the table
  archerBow: { h: 270 },                     // a bow about as long as the man is tall
};
// where the seal lies on the table, in table-local units (origin: floor centre of the table)
export const SEAL_AT = [100, -134];

const mixHex = (a, b, t) => { const p = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };

// ---------------------------------------------------------------- the month wheel (after dayWheel in kit/war.mjs)
// The wheel turns once per month; each month shows its number ("N महीने" on the last) and a soft thud.
export function monthWheel(S, id, x, y, months, t0, d) {
  const per = d / months;
  let nums = '';
  for (let i = 1; i <= months; i++) nums += `<text id="${id}-n${i}"${i === months ? '' : ' data-layout-ignore'} y="116" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="58" fill="#fff3c8" stroke="#22140c" stroke-width="10" paint-order="stroke" opacity="0">${i === months ? `${i} महीने` : i}</text>`;
  const svg = `<g id="${id}" transform="translate(${x},${y})" opacity="0"><clipPath id="${id}-cp"><path d="M-92,18 A94,94 0 1 1 92,18 Z"/></clipPath>
    <g clip-path="url(#${id}-cp)"><rect x="-100" y="-100" width="200" height="200" fill="#8aa6c8"/><rect id="${id}-night" x="-100" y="-100" width="200" height="200" fill="#0c1840" opacity="0"/>
      <g transform="translate(0,18)"><g id="${id}-w" transform="rotate(-90)"><circle cx="0" cy="-60" r="22" fill="#ffd84a" stroke="#c8901a" stroke-width="4"/><g transform="translate(0,60)"><circle r="19" fill="#eef0f8"/><circle cx="7" cy="-5" r="15" fill="#0c1840" opacity="0.85"/></g></g></g></g>
    <path d="M-92,18 A94,94 0 1 1 92,18 Z" fill="none" stroke="#e0b040" stroke-width="9"/><path d="M-104,20 L104,20" stroke="#5a4430" stroke-width="12" stroke-linecap="round"/>${nums}</g>`;
  S.J(`tl.fromTo('#${id}', { opacity: 0 }, { opacity: 1, duration: 0.2, immediateRender: false }, ${r2(t0 - 0.2)});
      tl.fromTo('#${id}-w', { attr: { transform: 'rotate(-90)' } }, { attr: { transform: 'rotate(${-90 + 360 * months})' }, duration: ${r2(d)}, ease: 'none', immediateRender: false }, ${r2(t0)});
      tl.fromTo('#${id}-night', { opacity: 0 }, { opacity: 1, duration: ${r3(per / 2)}, ease: 'sine.inOut', yoyo: true, repeat: ${months * 2 - 1}, immediateRender: false }, ${r3(t0 + per / 4)});`);
  for (let i = 1; i <= months; i++) {
    S.J(`tl.set('#${id}-n${i}', { opacity: 1 }, ${r3(t0 + (i - 1) * per)});${i < months ? ` tl.set('#${id}-n${i}', { opacity: 0 }, ${r3(t0 + i * per)});` : ''}`);
    if (S.sfx) S.sfx('thud', r3(t0 + (i - 1) * per), 0.16);
  }
  return svg;
}

// ---------------------------------------------------------------- the archer
// jawan() with no weapon: the arm hangs at 8 degrees, the hand is at about (33,-91) in the man's own units. The bow is drawn
// in the same frame, gripped at the hand and held upright; the string is slack and no arrow is on it ("nothing flies").
export function archer(id, x, y, k, flip, type, o = {}) {
  const man = jawan(id, x, y, k, flip, type, 'none', { pose: 8, ...o });
  const bow = `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(flip ? -k : k)},${r3(k)})" pointer-events="none">
      <path d="M-20,-188 L-6,-120 L8,-130 L-2,-196 Z" fill="#6a4a2a" class="ol" style="stroke-width:3"/>
      <path d="M-10,-196 L-6,-176 M0,-194 L2,-178" stroke="#e8e0cc" stroke-width="4" stroke-linecap="round"/>
      <path d="M38,-226 Q104,-91 38,44" fill="none" stroke="${OL}" stroke-width="13" stroke-linecap="round"/>
      <path d="M38,-226 Q104,-91 38,44" fill="none" stroke="#8a5a2a" stroke-width="7" stroke-linecap="round"/>
      <path d="M38,-226 L38,44" stroke="#efe8d4" stroke-width="2.5"/>
      <circle cx="33" cy="-91" r="11" fill="${o.skin || '#c48a62'}" class="ol" style="stroke-width:3"/>
    </g>`;
  return `${man}${bow}`;
}

// ---------------------------------------------------------------- the empty sack in a toon's hands
// Drawn in the toon's own units (the caller wraps it in the same translate/scale as the toon): the hands are at (+-34,-392), the
// sack hangs from them with its mouth down at y -200. Grains fall from the mouth to the floor (y 0) while t0..t1.
export function emptySack(S, id, t0, t1) {
  const R = rng(seedOf(id));
  const body = `<g id="${id}"><g id="${id}-sw">
      <path d="M-40,-396 Q-62,-310 -68,-206 Q0,-186 68,-206 Q62,-310 40,-396 Q0,-408 -40,-396 Z" fill="#c8a878" class="ol"/>
      <path d="M-34,-380 Q-52,-300 -56,-222 M30,-382 Q48,-300 52,-224" fill="none" stroke="#a8885a" stroke-width="5" stroke-linecap="round"/>
      <path d="M-44,-340 Q0,-326 44,-340 M-52,-290 Q0,-276 52,-290 M-58,-246 Q0,-232 58,-246" fill="none" stroke="#a8885a" stroke-width="4"/>
      <path d="M-28,-330 L-14,-300 M20,-280 L34,-250" stroke="#8a6a3e" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="0" cy="-204" rx="68" ry="15" fill="#3a2a1a" class="ol"/><ellipse cx="0" cy="-202" rx="54" ry="9" fill="#5a4426"/>
    </g></g>`;
  let grains = '';
  const n = 9, per = 0.26;
  for (let i = 0; i < n; i++) {
    const gx = r1((R() - 0.5) * 70), gid = `${id}-g${i}`, t = r2(t0 + 0.12 + i * per * (0.8 + R() * 0.4));
    if (t > t1 - 0.2) continue;
    grains += `<circle id="${gid}" cx="${gx}" cy="-196" r="${r1(5 + R() * 3)}" fill="#d8b860" stroke="#7a5a22" stroke-width="2" opacity="0"/>`;
    S.J(`tl.fromTo('#${gid}', { y: 0, opacity: 1 }, { y: ${r1(190 + R() * 10)}, duration: ${r2(0.34 + R() * 0.12)}, ease: 'power2.in', immediateRender: false }, ${t}); tl.set('#${gid}', { opacity: 0 }, ${r2(t + 0.46)});`);
  }
  // a tiny heap on the floor that grows with the grains (in front of the feet, so it never floats)
  const heap = `<ellipse id="${id}-heap" cx="0" cy="-2" rx="30" ry="8" fill="#d8b860" stroke="#7a5a22" stroke-width="2" opacity="0"/>`;
  S.J(`tl.fromTo('#${id}-heap', { opacity: 0, scaleX: 0.3 }, { opacity: 1, scaleX: 1, duration: ${r2(Math.max(0.3, t1 - t0 - 0.4))}, ease: 'none', transformOrigin: '50% 50%', immediateRender: false }, ${r2(t0 + 0.4)});`);
  return `${heap}${body}${grains}`;
}
// shake the sack and the figure together: the caller passes the toon id
export function shakeSack(S, id, p, t0, t1) {
  const n = Math.max(2, Math.round((t1 - t0) / 0.11));
  S.J(`tl.fromTo('#${id}-sw', { attr: { transform: 'rotate(-4 0 -392)' } }, { attr: { transform: 'rotate(4 0 -392)' }, duration: 0.11, yoyo: true, repeat: ${n}, ease: 'sine.inOut', immediateRender: false }, ${r2(t0)});
      tl.fromTo('#${p}-fig', { y: 0 }, { y: -6, duration: 0.11, yoyo: true, repeat: ${n}, ease: 'sine.inOut', immediateRender: false }, ${r2(t0)});`);
}

// ---------------------------------------------------------------- an open, empty powder barrel
// base (the bottom hoop) at y, centred on x; the inside shows its pale bare bottom with a few scrape marks
export function barrel(id, x, y, k, o = {}) {
  const wood = o.wood || '#8a5a2e', dark = mixHex(wood, '#1a0c04', 0.4), pale = mixHex(wood, '#f0e0b8', 0.35);
  const planks = [-34, -17, 0, 17, 34].map((px) => `<path d="M${px * 0.93},-4 Q${px * 1.12},-56 ${px * 0.93},-108" fill="none" stroke="${dark}" stroke-width="3" opacity="0.7"/>`).join('');
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(k)})" data-k="prop cut-ok"><g id="${id}">
      <ellipse cx="4" cy="3" rx="62" ry="10" fill="rgba(24,14,8,0.34)"/>
      <path d="M-40,0 Q-54,-56 -42,-112 L42,-112 Q54,-56 40,0 Q0,9 -40,0 Z" fill="${wood}" class="ol"/>
      ${planks}
      <path d="M-47,-16 Q0,-6 47,-16 L48,-26 Q0,-16 -48,-26 Z" fill="#3a3a44" class="ol" style="stroke-width:3"/>
      <path d="M-51,-52 Q0,-42 51,-52 L52,-62 Q0,-52 -52,-62 Z" fill="#3a3a44" class="ol" style="stroke-width:3"/>
      <path d="M-47,-92 Q0,-82 47,-92 L47,-102 Q0,-92 -47,-102 Z" fill="#3a3a44" class="ol" style="stroke-width:3"/>
      <path d="M-34,-8 Q-46,-56 -36,-106 L-24,-106 Q-34,-56 -24,-8 Z" fill="rgba(255,236,190,0.16)"/>
      <ellipse cx="0" cy="-112" rx="42" ry="13" fill="${pale}" class="ol" style="stroke-width:3"/>
      <ellipse cx="0" cy="-111" rx="35" ry="9.5" fill="#2a1a0e"/>
      <path d="M-24,-108 Q0,-101 24,-108 Q0,-103 -24,-108 Z" fill="${pale}" opacity="0.55"/>
      <path d="M-18,-110 L-6,-106 M4,-112 L16,-108 M-8,-113 L2,-110" stroke="#6a5a48" stroke-width="2.4" stroke-linecap="round"/>
    </g></g>`;
}

// ---------------------------------------------------------------- the oath table
// A low carved table, a sealed scroll lying on it, and the Quran closed on its wooden stand at the right: a plain dark cover with a
// gold border and no text. Origin: floor centre of the table. The seal is at SEAL_AT; the seal group is `${id}-seal`.
function sealFace(r, wax = '#b8242c') {
  const hi = mixHex(wax, '#ffd8c0', 0.45), lo = mixHex(wax, '#2a0408', 0.45);
  let rim = '';
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; rim += `<circle cx="${r1(Math.cos(a) * r * 0.92)}" cy="${r1(Math.sin(a) * r * 0.92)}" r="${r1(r * 0.2)}"/>`; }
  let petals = '';
  for (let i = 0; i < 8; i++) petals += `<ellipse cx="0" cy="${r1(-r * 0.34)}" rx="${r1(r * 0.11)}" ry="${r1(r * 0.2)}" transform="rotate(${i * 45})"/>`;
  return `<g><g fill="${lo}">${rim}</g><circle r="${r1(r * 0.96)}" fill="${wax}" stroke="${lo}" stroke-width="${r1(r * 0.06)}"/>
      <circle r="${r1(r * 0.74)}" fill="none" stroke="${hi}" stroke-width="${r1(r * 0.07)}" opacity="0.8"/>
      <g fill="${hi}" opacity="0.85">${petals}</g><circle r="${r1(r * 0.12)}" fill="${lo}"/>
      <path d="M${r1(-r * 0.7)},${r1(-r * 0.3)} Q${r1(-r * 0.4)},${r1(-r * 0.78)} ${r1(r * 0.1)},${r1(-r * 0.82)}" fill="none" stroke="#ffffff" stroke-width="${r1(r * 0.09)}" stroke-linecap="round" opacity="0.55"/></g>`;
}
export function oathTable(id, x, y, k) {
  const wood = '#6a3e22', woodHi = '#8e5e36';
  const leg = (lx) => `<path d="M${lx - 14},-74 L${lx - 18},0 L${lx + 18},0 L${lx + 14},-74 Z" fill="${wood}" class="ol" style="stroke-width:4"/><path d="M${lx - 15},-46 Q${lx},-38 ${lx + 15},-46" fill="none" stroke="#d8a830" stroke-width="3.5"/><rect x="${lx - 22}" y="-8" width="44" height="10" rx="4" fill="${woodHi}" class="ol" style="stroke-width:3"/>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(k)})" data-k="prop cut-ok"><g id="${id}">
      <ellipse cx="0" cy="3" rx="250" ry="19" fill="rgba(24,14,8,0.4)"/>
      ${leg(-140)}${leg(140)}
      <rect x="-166" y="-96" width="332" height="26" rx="4" fill="${wood}" class="ol"/>
      <path d="M-150,-90 L150,-90" stroke="#d8a830" stroke-width="3" stroke-dasharray="14 10"/>
      ${[-120, -60, 0, 60, 120].map((px) => `<path d="M${px - 22},-70 Q${px},-52 ${px + 22},-70" fill="${woodHi}" stroke="${OL}" stroke-width="3"/>`).join('')}
      <rect x="-186" y="-114" width="372" height="20" rx="5" fill="${woodHi}" class="ol"/>
      <path d="M-176,-108 L176,-108" stroke="rgba(255,236,190,0.35)" stroke-width="4"/>
      <g transform="translate(-112,-114)">
        <path d="M-52,0 L38,-70 M52,0 L-38,-70" stroke="${OL}" stroke-width="16" stroke-linecap="round"/><path d="M-52,0 L38,-70 M52,0 L-38,-70" stroke="${woodHi}" stroke-width="9" stroke-linecap="round"/>
        <g transform="translate(0,-62) rotate(-8)"><rect x="-54" y="-70" width="108" height="72" rx="5" fill="#1f4a3a" class="ol"/><rect x="-44" y="-60" width="88" height="52" rx="3" fill="none" stroke="#d8a830" stroke-width="4"/>
          <circle cx="0" cy="-34" r="13" fill="none" stroke="#d8a830" stroke-width="3.5"/><path d="M-54,-4 L54,-4" stroke="#f0e6c8" stroke-width="6"/></g>
      </g>
      <g transform="translate(46,-128) rotate(-2)"><rect x="-76" y="-14" width="188" height="28" rx="14" fill="#efe2bc" class="ol" style="stroke-width:4"/>
        <ellipse cx="-76" cy="0" rx="8" ry="13.5" fill="#d8c898" class="ol" style="stroke-width:3"/><ellipse cx="112" cy="0" rx="8" ry="13.5" fill="#d8c898" class="ol" style="stroke-width:3"/>
        <path d="M-62,-6 L100,-6 M-62,6 L100,6" stroke="#c8b888" stroke-width="2.5" opacity="0.8"/>
        <path d="M44,-14 L44,14 M56,-14 L56,14" stroke="#b8242c" stroke-width="7"/></g>
      <g transform="translate(${SEAL_AT[0]},${SEAL_AT[1]})"><g id="${id}-seal"><path d="M-14,10 L-26,44 L-12,38 L-4,50 L2,10 Z" fill="#b8242c" class="ol" style="stroke-width:3"/>${sealFace(26)}</g></g>
    </g></g>`;
}

// ---------------------------------------------------------------- the seal that splits (the oath is broken)
// Whole until t; at t a jagged crack runs through it, the halves fall apart and wax crumbs fly. Centre (x, y), radius r.
export function splitSeal(S, id, x, y, r, t, wax = '#b8242c') {
  const R = rng(seedOf(id)), zz = [];
  const n = 9;
  for (let i = 0; i <= n; i++) zz.push([r1((i % 2 ? 1 : -1) * r * (0.06 + R() * 0.12)), r1(-r * 1.3 + (i / n) * r * 2.6)]);
  const left = `M${r1(-r * 1.4)},${r1(-r * 1.3)} L${zz.map((p) => p.join(',')).join(' L')} L${r1(-r * 1.4)},${r1(r * 1.3)} Z`;
  const right = `M${r1(r * 1.4)},${r1(-r * 1.3)} L${zz.map((p) => p.join(',')).join(' L')} L${r1(r * 1.4)},${r1(r * 1.3)} Z`;
  let crumbs = '';
  for (let i = 0; i < 10; i++) {
    const cid = `${id}-c${i}`, a = (R() - 0.5) * 1.4 + (i % 2 ? 0 : Math.PI), d = r * (0.5 + R() * 0.9);
    crumbs += `<path id="${cid}" d="M0,0 L${r1(8 + R() * 8)},${r1(R() * 6)} L${r1(R() * 8)},${r1(8 + R() * 8)} Z" fill="${wax}" stroke="${OL}" stroke-width="2" opacity="0"/>`;
    S.J(`tl.fromTo('#${cid}', { x: ${r1((R() - 0.5) * r * 0.3)}, y: ${r1((R() - 0.5) * r * 0.6)}, opacity: 1, rotation: 0 }, { x: ${r1(Math.cos(a) * d)}, y: ${r1(Math.sin(a) * d * 0.5 + r * 0.9)}, rotation: ${r1((R() - 0.5) * 400)}, opacity: 0, duration: ${r2(0.7 + R() * 0.3)}, ease: 'power2.in', immediateRender: false }, ${r2(t + 0.04)});`);
  }
  S.defs += `<clipPath id="${id}-cl"><path d="${left}"/></clipPath><clipPath id="${id}-cr"><path d="${right}"/></clipPath>`;
  const face = sealFace(r, wax);
  S.J(`tl.fromTo('#${id}-L', { x: 0, y: 0, rotation: 0 }, { x: ${r1(-r * 0.34)}, y: ${r1(r * 0.12)}, rotation: -9, duration: 0.5, ease: 'power3.out', immediateRender: false }, ${r2(t)});
      tl.fromTo('#${id}-R', { x: 0, y: 0, rotation: 0 }, { x: ${r1(r * 0.34)}, y: ${r1(-r * 0.05)}, rotation: 7, duration: 0.5, ease: 'power3.out', immediateRender: false }, ${r2(t)});
      tl.fromTo('#${id}-flash', { opacity: 0.95 }, { opacity: 0, duration: 0.3, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
  return `<g transform="translate(${r1(x)},${r1(y)})" data-k="prop"><g id="${id}">
      <g id="${id}-L"><g clip-path="url(#${id}-cl)">${face}</g></g>
      <g id="${id}-R"><g clip-path="url(#${id}-cr)">${face}</g></g>
      <path id="${id}-flash" d="M${zz.map((p) => p.join(',')).join(' L')}" fill="none" stroke="#fff6dc" stroke-width="${r1(r * 0.07)}" stroke-linejoin="round" opacity="0"/>
      ${crumbs}</g></g>`;
}
