// new/hook.mjs: what the hook needs and the kit lacks. Two small drawings for the shot "the last grain on the wall".
//
// emptySack(id, x, y, k, o): a jute grain sack held up by its closed end and tipped, mouth down, so the last grain falls.
//   (x, y) is the hold point, where the Singh's two hands meet; the sack hangs DOWN from it, 190 px at k = 1, mouth at y + 190 k.
//   Grain pieces are <id>-g0 ... <id>-g{n-1}, hidden until grainFall() drops them from the mouth.
// grainPile(id, x, y, k): the little heap the grain makes on the ground; (x, y) is the middle of its base ON the ground line.
//   It starts hidden (#<id> opacity 0) and grainFall() shows it.
// grainFall(S, id, t, drop, n): the tweens: the grains fall `drop` px from the mouth, one after another, from time t.
import { r1, r2 } from '../kit.mjs';

const OL = '#2b1a14';

export function emptySack(id, x, y, k = 1, o = {}) {
  const n = o.n ?? 7, skin = o.skin || '#8a5c3e', tilt = o.tilt ?? 6;
  let grains = '';
  for (let i = 0; i < n; i++) grains += `<circle id="${id}-g${i}" cx="${r1(-30 + (i * 60) / Math.max(1, n - 1))}" cy="198" r="${r1(3.6 + (i % 3) * 0.8)}" fill="${i % 2 ? '#e8c860' : '#d4a844'}" opacity="0"/>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok" data-hold="${r1(x)},${r1(y)}">
    <g id="${id}" transform="rotate(${tilt})">
      <path d="M-18,-2 C-44,40 -60,112 -54,178 Q0,200 54,178 C60,112 44,40 18,-2 Z" fill="#c8a878" class="ol"/>
      <path d="M18,-2 C44,40 60,112 54,178 Q30,190 8,192 C26,130 22,50 10,0 Z" fill="rgba(70,44,20,.22)"/>
      <path d="M-34,40 Q-6,52 24,40 M-44,92 Q-4,106 44,92 M-50,140 Q-4,154 50,140" stroke="#a8885a" stroke-width="4" fill="none"/>
      <path d="M-30,58 l5,10 M-8,112 l6,9 M22,70 l-5,9" stroke="#8a6a3a" stroke-width="3" fill="none"/>
      <path d="M-54,178 Q0,200 54,178 L50,190 Q0,214 -50,190 Z" fill="#a8885a" class="ol" style="stroke-width:3"/>
      <ellipse cx="0" cy="182" rx="50" ry="9" fill="#4a3822"/>
      <path d="M-26,-4 Q0,10 26,-4" stroke="${OL}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="-9" cy="-2" r="15" fill="${skin}" class="ol" style="stroke-width:3.5"/><circle cx="10" cy="-2" r="15" fill="${skin}" class="ol" style="stroke-width:3.5"/>
    </g>
    ${grains}
  </g>`;
}

export function grainPile(id, x, y, k = 1) {
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r2(k)})" data-k="prop cut-ok" data-base="${r1(y)}"><g id="${id}" opacity="0">
    <ellipse cx="0" cy="4" rx="64" ry="10" fill="rgba(30,20,12,.35)"/>
    <path d="M-52,0 C-40,-20 -20,-32 0,-34 C22,-32 40,-20 52,0 Q0,8 -52,0 Z" fill="#dcb850" class="ol" style="stroke-width:3"/>
    <path d="M-28,-8 Q-6,-26 20,-14 M-8,-4 Q10,-12 30,-4" stroke="#b88a28" stroke-width="3" fill="none"/>
    <circle cx="-30" cy="-6" r="3" fill="#f0d070"/><circle cx="14" cy="-22" r="3" fill="#f0d070"/><circle cx="34" cy="-8" r="3" fill="#f0d070"/>
  </g></g>`;
}

// grains fall from the mouth (local y 198, rotated by the sack's tilt is ignored: they are tiny), one after another
export function grainFall(S, id, t, drop = 120, n = 7, pileId = null, k = 1) {
  for (let i = 0; i < n; i++) {
    const a = r2(t + i * 0.07), d = r2(0.34 + (i % 3) * 0.06);
    S.J(`tl.fromTo('#${id}-g${i}', { y: 0, opacity: 1 }, { y: ${r1(drop / k)}, opacity: 1, duration: ${d}, ease: 'power2.in', immediateRender: false }, ${a});
      tl.set('#${id}-g${i}', { opacity: 0 }, ${r2(a + d)});`);
  }
  if (pileId) S.J(`tl.fromTo('#${pileId}', { opacity: 0, scale: 0.6, transformOrigin: '50% 100%' }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out', immediateRender: false }, ${r2(t + 0.34)});`);
}
