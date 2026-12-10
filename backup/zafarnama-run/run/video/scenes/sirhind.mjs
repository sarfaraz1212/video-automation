// sirhind: the Sahibzade at Sirhind (1704), told only by what stands for them: lamps in a cold tower's window, a standard, a litter's
// lanterns, two flames that do not lean. No Guru, Sahibzada or Panj Pyara is drawn.
import { sky, field, man, jawan, PAL, P, shot, cam, truck, whip, gust, fog, kw, title, r2, r1, rng, glints, puff, breath, sparks, drift, frost,
  weather, snow, goldIn, frostOff, rays, sun, moon, stars, cloudBank, banner, pennant, akaliFort, hall, denseRanks } from '../kit.mjs';
import { stoneWall, lampS, coldTower, towerWindow, sillOf, townLine, birds, lanternS, litter, dais, carpet, foldedRobe, shawlS, robeHem,
  lampStand, frostLedge, rider, tree } from '../new/sirhind.mjs';

export default function ({ open, sfx, scenes }) {
  const [S, w] = open('sirhind');
  const tB = r2(w('बाबा') - 0.15), tC = r2(w('बाबा', 2) - 0.1), tD = r2(w('सरहिंद') - 0.15), tE = r2(w('हाथ') - 0.1), tF = r2(w('इस्लाम') - 0.1);
  const tG = r2(w('दोनों') - 0.1), tH = r2(w('और', 2) - 0.1), tI = r2(w('दादी') - 0.1), tJ = r2(w('चल') - 0.1);
  S.defs += `<filter id="sirhind-dusk" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.42 0.28 0.12 0 0  0.14 0.46 0.2 0 0.01  0.16 0.34 0.74 0 0.1"/></filter>
    <filter id="sirhind-grey" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.55 0.3 0.1 0 0.02  0.2 0.6 0.14 0 0.02  0.18 0.3 0.52 0 0.06"/></filter>`;

  // ---------------- helpers ----------------
  const pulse = (sel, t, d, lo, hi) => S.J(`tl.fromTo('${sel}', { opacity: ${lo} }, { opacity: ${hi}, duration: 0.31, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(d / 0.31))}, immediateRender: false }, ${r2(t)});`);
  const burn = (id, t, d) => { S.J(`flick('#${id}-fl', ${r2(t)}, ${r2(d)});`); pulse(`#${id}-gl`, t, d, 0.8, 1); };
  const flap = (id, n, t0, d) => { for (let i = 0; i < n; i++) S.J(`tl.fromTo('#${id}-${i} .bw', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1,-0.55)' }, duration: 0.17, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(d / 0.17))}, immediateRender: false }, ${r2(t0 + i * 0.03)});`); };
  const MUG = ['#2f5a44', '#3a4a6a', '#6a2a30', '#2f5a44', '#4a4a3a'], CAPS = ['#e8e0cc', '#2f5a44', '#e8e0cc', '#c8bca0'];
  // a Mughal soldier: the kit's jawan in green, blue or maroon with a white or green turban
  const mug = (id, x, y, k, flip, weapon, o = {}) => jawan(id, x, y, k, flip, 'dogra', weapon, { coat: MUG[Math.abs(Math.round(x / 7)) % 5], capCol: CAPS[Math.abs(Math.round(x / 5)) % 4], ...o });
  const ranks = (pre, rows, weapon, o = {}) => rows.map(([y, k, x0, n, dx], r) => { let s = ''; for (let i = 0; i < n; i++) s += mug(`${pre}${r}-${i}`, x0 + i * dx, y, k, false, weapon(i + r), { phase: i % 2 === 1, ...o }); return s; }).join('');
  const motes = (id, n, x0, x1, y0, y1, seed, col = '#ffe2a6', t0 = 0, d = S.dur) => {
    const R = rng(seed); let s = '';
    for (let i = 0; i < n; i++) {
      const x = r1(x0 + R() * (x1 - x0)), y = r1(y0 + R() * (y1 - y0)), r = r1(2 + R() * 3.2);
      s += `<circle id="${id}${i}" cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity="${r2(0.35 + R() * 0.5)}"/>`;
      S.J(`tl.fromTo('#${id}${i}', { x: 0, y: 0 }, { x: ${r1((R() - 0.5) * 90)}, y: ${r1(-40 - R() * 90)}, duration: ${r2(2.2 + R() * 2)}, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(d / 2.6))}, immediateRender: false }, ${r2(t0 + R())});`);
    }
    return s;
  };

  // ======================= A: the cold tower at dusk (crane up) =======================
  const TX = 540, TY = 1760, [wx, wy] = sillOf(TX, TY, 1);
  const A = shot(S, 'A', 0, tB, { cam: [1.12, 540, 1250], layers: [
    [0, `${sky('sirhind-skyA', ['#0c1632', '#2a3e72', '#a08aa0'], -300, 1500)}${stars(46, 6, 800)}${moon(900, 640, 44)}`],
    [0.15, `<g id="sirhind-a-bdw">${birds('sirhind-a-bd', 5, 1000, 700, 0.8)}</g>`],
    [0.3, `<g filter="url(#sirhind-dusk)">${akaliFort('sirhind-a-ft', 900, 1566, 0.6)}</g>${townLine('sirhind-a-t1', -700, 1800, 1570, 11, { col: '#27335a', hi: '#303e66', h: 190 })}`],
    [0.65, `${townLine('sirhind-a-t2', -700, 1800, 1700, 17, { col: '#1c2644', hi: '#222e50', h: 240, wMin: 100, lit: '#ffb850' })}`],
    [1, `${field(31, 1744, '#141c34', { amp: 14 })}${coldTower('sirhind-a-tw', TX, TY, 1)}
      <circle cx="${wx}" cy="${wy - 80}" r="320" fill="url(#lampG)" opacity="0.5"/>
      ${lampS('sirhind-a-l1', wx - 36, wy - 2, 0.62)}${lampS('sirhind-a-l2', wx + 36, wy - 2, 0.62)}`],
    [1.2, `${field(33, 1856, '#0e1428', { amp: 10 })}
      <g id="sirhind-a-gw1">${mug('sirhind-a-g1', 250, 1900, 1.5, false, 'spear', { pose: 8 })}</g><g id="sirhind-a-gw2">${mug('sirhind-a-g2', 840, 1910, 1.55, true, 'spear', { pose: 8, phase: true })}</g>`],
  ] });
  truck(A, 0, tB, 0, -330, 'power1.inOut'); cam(A, 0, tB, [1.22, 540, 1230], 'power1.inOut');
  S.J(`move('#sirhind-a-bdw', 0, ${tB}, { x: 0 }, { x: -1500 }); jog('#sirhind-a-g1', 0.1, ${r2(tB - 0.1)}); jog('#sirhind-a-g2', 0.1, ${r2(tB - 0.1)});
    move('#sirhind-a-gw1', 0.1, ${r2(tB - 0.1)}, { x: 0 }, { x: 150 }, 'sine.inOut'); move('#sirhind-a-gw2', 0.1, ${r2(tB - 0.1)}, { x: 0 }, { x: -130 }, 'sine.inOut');`);
  flap('sirhind-a-bd', 5, 0, tB); burn('sirhind-a-l1', 0, tB); burn('sirhind-a-l2', 0.1, tB);
  drift(S, 1560, 'rgba(120,140,190,0.16)', 3);
  title(S, 't1', w('छोटे'), r2(tB - 0.04 - w('छोटे')), 'छोटे साहिबज़ादे', { top: 300, size: 96 });
  sfx(S, 'bell', 0.15, 0.32, { len: 2.2, fout: 0.5 }); sfx(S, 'deep', 0.3, 0.3, { len: 2.0, fout: 0.5 });

  // ======================= B: the first lamp, close at the window (push in) =======================
  const B = shot(S, 'B', tB, tC, { cam: [1.0, 540, 1000], layers: [
    [0, stoneWall('sirhind-b-w', -700, 1780, -600, 2500, { base: '#3a4664', dark: '#1c243e', lite: '#4c5a7e' })],
    [0.4, `<rect x="-700" y="1400" width="2480" height="30" fill="#5a688c" class="ol"/><rect x="-700" y="1430" width="2480" height="44" fill="#0a1020" opacity="0.4"/><rect x="-700" y="180" width="2480" height="26" fill="#5a688c" class="ol"/>`],
    [0.8, `${towerWindow('sirhind-b-wn', 540, 1090, 2.6)}
      <circle cx="540" cy="880" r="520" fill="url(#lampG)" opacity="0.4"/>
      ${lampS('sirhind-b-l1', 540, 1084, 2.4)}
      <g id="sirhind-b-mt"><g transform="translate(660,900)"><ellipse rx="8" ry="4" fill="#e8dcc0"/><ellipse cx="-9" cy="-4" rx="10" ry="4" fill="#f4ecd4" transform="rotate(-24 -9 -4)"/><ellipse cx="9" cy="-4" rx="10" ry="4" fill="#f4ecd4" transform="rotate(24 9 -4)"/></g></g>
      <g id="sirhind-b-shd" opacity="0.34"><g transform="translate(120,1800) scale(2.1)"><circle cy="-150" r="24" fill="#05081a"/><path d="M-34,-128 L34,-128 L46,0 L-46,0 Z" fill="#05081a"/></g></g>
      ${glints(S, [[300, 700, 1], [860, 560, 0.8], [210, 1300, 0.9], [900, 1290, 1], [430, 1560, 0.7], [760, 1480, 0.8]], tB, tC)}`],
    [1, `${field(41, 1812, '#0e1428', { amp: 8 })}<circle id="sirhind-b-tg" cx="120" cy="1760" r="230" fill="url(#lampG)" opacity="0.55"/>
      <g id="sirhind-b-gw">${mug('sirhind-b-g', 120, 1892, 0.62, false, 'torch')}</g>`],
  ] });
  cam(B, tB, r2(tC - tB), [1.42, 540, 930], 'power1.inOut');
  S.J(`move('#sirhind-b-gw', ${tB}, ${r2(tC - tB)}, { x: 0 }, { x: 760 }); move('#sirhind-b-tg', ${tB}, ${r2(tC - tB)}, { x: 0 }, { x: 760 }); move('#sirhind-b-shd', ${tB}, ${r2(tC - tB)}, { x: 0 }, { x: 900 });
    jog('#sirhind-b-g', ${tB}, ${r2(tC - tB)}, 0.3); flick('#sirhind-b-g', ${tB}, ${r2(tC - tB)});
    tl.fromTo('#sirhind-b-mt', { x: -90 }, { x: 90, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: 5, immediateRender: false }, ${tB});
    tl.fromTo('#sirhind-b-mt', { y: -50 }, { y: 50, duration: 0.45, ease: 'sine.inOut', yoyo: true, repeat: 8, immediateRender: false }, ${tB});`);
  burn('sirhind-b-l1', tB, tC - tB);
  fog(S, tB, 540, 880, '#53648e');
  kw(S, 'k1', w('बाबा'), r2(tC - 0.1 - w('बाबा')), 'बाबा ज़ोरावर सिंह', { top: 300, size: 64 });
  sfx(S, 'bell', tB + 0.05, 0.3, { len: 1.8, fout: 0.4 }); sfx(S, 'swell', r2(tC - 0.05), 0.2);

  // ======================= C: the two lamps side by side (truck along the sill) =======================
  const C = shot(S, 'C', tC, tD, { cam: [1.0, 540, 1000], layers: [
    [0, stoneWall('sirhind-c-w', -700, 1780, -600, 2500, { base: '#38445f', dark: '#1a2238', lite: '#4a587a' })],
    [0.4, `<rect x="-700" y="1560" width="2480" height="34" fill="#5a688c" class="ol"/><rect x="-700" y="1594" width="2480" height="50" fill="#0a1020" opacity="0.4"/>`],
    [1, `${towerWindow('sirhind-c-wn', 540, 1310, 3.2)}
      <circle cx="540" cy="1000" r="640" fill="url(#lampG)" opacity="0.4"/>
      ${lampS('sirhind-c-l1', 400, 1304, 2.3)}${lampS('sirhind-c-l2', 680, 1304, 2.3, { lit: false })}
      ${sparks(S, 680, 1100, r2(tC + 0.32), 10, 90, ['#ffe2a6', '#fff4d6'])}
      ${glints(S, [[250, 1260, 1], [840, 1250, 0.9], [540, 1380, 0.8], [980, 1400, 0.7]], tC, tD)}`],
    [1.5, `<g id="sirhind-c-gw">${mug('sirhind-c-g', 690, 2010, 1.9, false, 'torch', { pose: -150 })}</g>`],
  ] });
  truck(C, tC, r2(tD - tC), 110, 0, 'sine.inOut'); cam(C, tC, r2(tD - tC), [1.1, 540, 1030], 'power1.inOut');
  S.J(`tl.fromTo('#sirhind-c-l2-fl', { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power2.out', immediateRender: false }, ${r2(tC + 0.3)});
    tl.fromTo('#sirhind-c-l2-gl', { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out', immediateRender: false }, ${r2(tC + 0.3)});
    arms('#sirhind-c-g', ${r2(tC + 0.05)}, 70, 0, 0.5); flick('#sirhind-c-g', ${tC}, ${r2(tD - tC)});`);
  burn('sirhind-c-l1', tC, tD - tC); S.J(`flick('#sirhind-c-l2-fl', ${r2(tC + 0.5)}, ${r2(tD - tC - 0.5)}); `); pulse('#sirhind-c-l2-gl', r2(tC + 0.8), tD - tC - 0.8, 0.8, 1);
  whip(S, tC, B, C, 'x', 1);
  kw(S, 'k2', w('बाबा', 2), r2(5.4 - w('बाबा', 2)), 'बाबा फ़तेह सिंह', { top: 300, size: 64 });
  sfx(S, 'whoosh', tC - 0.1, 0.35); sfx(S, 'bell', tC + 0.3, 0.3, { len: 1.3, fout: 0.4 });

  // ======================= D: Sirhind and the governor's army =======================
  const rowsD = denseRanks({ y0: 1590, y1: 1800, k0: 0.5, k1: 0.82, rows: 5, xL: -110, xR: 1190, fit: 0.85 });
  const D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 960], layers: [
    [0, `${sky('sirhind-skyD', ['#4a526c', '#8a8c9c', '#d4c2a8'], -200, 1500)}
      <ellipse cx="260" cy="600" rx="520" ry="70" fill="url(#smokeG)" opacity="0.55"/><ellipse cx="860" cy="860" rx="560" ry="80" fill="url(#smokeG)" opacity="0.5"/><ellipse cx="420" cy="1040" rx="600" ry="70" fill="url(#smokeG)" opacity="0.45"/>
      <circle cx="840" cy="640" r="260" fill="url(#sunG)" opacity="0.4"/>`],
    [0.2, `<g id="sirhind-d-bdw">${birds('sirhind-d-bd', 6, 900, 820, 0.9, '#3a3a50')}</g>`],
    [0.3, `${townLine('sirhind-d-t1', -700, 1800, 1390, 21, { col: '#6c7290', hi: '#7a809c', h: 210, lights: false })}
      <g filter="url(#sirhind-grey)">${akaliFort('sirhind-d-ft', 540, 1430, 0.82)}</g>
      ${pennant('sirhind-d-p1', 97, 1432 - 392 * 0.82, 0.55, false, '#2f7f4a', '#e8d8a0', 300)}${pennant('sirhind-d-p2', 983, 1432 - 392 * 0.82, 0.55, true, '#2f7f4a', '#e8d8a0', 300)}${pennant('sirhind-d-p3', 724, 1432 - 606 * 0.82, 0.5, true, '#2f7f4a', '#e8d8a0', 300)}`],
    [0.55, `${townLine('sirhind-d-t2', -700, 1800, 1540, 25, { col: '#5a607c', hi: '#666c88', h: 150, lights: false })}`],
    [1, `${field(51, 1560, '#8a7e6c', { amp: 12 })}
      <g id="sirhind-d-rk">${ranks('sirhind-d-r', rowsD, (i) => (i % 4 === 1 ? 'spear' : 'musket'))}</g>
      <g id="sirhind-d-hs">${rider('sirhind-d-h1', 210, 1700, 0.74, false, 'spear', { horse: '#f2eee6', coat: '#6a2a30', pose: 8 })}${rider('sirhind-d-h2', 880, 1704, 0.74, true, 'spear', { horse: '#3a2418', coat: '#2f5a44', pose: 8 })}</g>`],
    [1.25, `${field(53, 1886, '#7a6e5c', { amp: 8 })}${banner('sirhind-d-bn', 330, 1900, 1.0, false, '#2f6a4a', '#e8d8a0', 780)}${pennant('sirhind-d-pf', 790, 1900, 1.0, true, '#2f7f4a', '#e8d8a0', 700)}`],
  ] });
  truck(D, tD, r2(tE - tD), 70, 0, 'sine.inOut'); cam(D, tD, r2(tE - tD), [1.08, 540, 1000], 'power1.inOut');
  S.J(`wave('#sirhind-d-bn-flag', ${tD}, ${r2(tE - tD)}, 7, 0.4); wave('#sirhind-d-pf-flag', ${tD}, ${r2(tE - tD)}, 7, 0.45); wave('#sirhind-d-p1-flag', ${tD}, ${r2(tE - tD)}, 8, 0.4); wave('#sirhind-d-p2-flag', ${tD}, ${r2(tE - tD)}, 8, 0.42); wave('#sirhind-d-p3-flag', ${tD}, ${r2(tE - tD)}, 8, 0.38);
    bob('#sirhind-d-h1-h', ${tD}, ${r2(tE - tD)}, 5, 0.5); bob('#sirhind-d-h2-h', ${r2(tD + 0.2)}, ${r2(tE - tD - 0.2)}, 5, 0.55);`);
  S.J(`move('#sirhind-d-bdw', ${tD}, ${r2(tE - tD)}, { x: 0 }, { x: -700 });`); flap('sirhind-d-bd', 6, tD, tE - tD);
  drift(S, 1700, 'rgba(190,170,140,0.18)', 3);
  whip(S, tD, C, D, 'x', -1);
  kw(S, 'k3', w('सरहिंद'), r2(7.45 - w('सरहिंद')), 'सरहिंद · वज़ीर ख़ान', { top: 300, size: 64 });
  sfx(S, 'horn', tD + 0.1, 0.35, { len: 1.7, fout: 0.4 }); sfx(S, 'drumBed', tD, 0.25, { len: 1.9, fout: 0.4 });

  // ======================= E: the escort on the road =======================
  const dustE = [[300, 1790, 0.8], [880, 1810, 0.9], [1020, 1740, 0.7], [140, 1800, 0.8]].map(([x, y, k], i) => puff(S, x, y, r2(tE + 0.1 + i * 0.35), k, 1.3, 'smokeG')).join('');
  const E = shot(S, 'E', tE, tF, { cam: [1.0, 540, 960], layers: [
    [0, `${sky('sirhind-skyE', ['#141c40', '#5a4a78', '#e29a70'], -200, 1500)}${stars(24, 4, 500)}${moon(840, 560, 40)}`],
    [0.12, `<g id="sirhind-e-bdw">${birds('sirhind-e-bd', 5, 160, 780, 0.8, '#1a1830')}</g>`],
    [0.2, `${townLine('sirhind-e-t1', -700, 1800, 1500, 31, { col: '#2c3050', hi: '#38405e', h: 150, lit: '#ffc060' })}`],
    [0.5, `${field(61, 1580, '#2a2a40', { amp: 14 })}${tree('sirhind-e-tr1', 120, 1600, 1.2)}${tree('sirhind-e-tr2', 980, 1596, 1.0)}${tree('sirhind-e-tr3', 700, 1590, 0.8)}`],
    [0.9, `${field(62, 1620, '#4a4256', { amp: 10 })}<path d="M380,1620 L700,1620 L1700,2200 L-620,2200 Z" fill="#8a7a6c"/><path d="M380,1620 L700,1620 L1700,2200 L1500,2200 L560,1636 Z" fill="#6a5c52" opacity="0.5"/>`],
    [1, `<g id="sirhind-e-rd">
        ${[80, 380, 700, 1000].map((x, i) => rider(`sirhind-e-b${i}`, x, 1650, 0.62, false, 'torch', { horse: ['#3a2418', '#f2eee6', '#5a3a22', '#2a1a14'][i], coat: MUG[i], cap: CAPS[i] })).join('')}
        ${[150, 310, 790, 960].map((x, i) => rider(`sirhind-e-m${i}`, x, 1752, 0.74, false, 'torch', { horse: ['#5a3a22', '#2a1a14', '#3a2418', '#f2eee6'][i], coat: MUG[i + 1], cap: CAPS[i + 1] })).join('')}
        ${[590].map((x) => rider('sirhind-e-m4', x, 1700, 0.68, false, 'torch', { horse: '#2a1a14', coat: MUG[2], cap: CAPS[0] })).join('')}
        ${mug('sirhind-e-br1', 330, 1862, 0.95, false, 'none', { pose: 8 })}${mug('sirhind-e-br2', 760, 1862, 0.95, false, 'none', { pose: 8, phase: true })}
        ${litter('sirhind-e-lt', 545, 1862, 1.08)}
        <path d="M${545 - 160},1500 L${545 - 196},1500 M${545 + 160},1500 L${545 + 196},1500" stroke="#2a1608" stroke-width="7" stroke-linecap="round"/>
        ${lanternS('sirhind-e-n1', 545 - 196, 1500, 1.25, { glow: 250 })}${lanternS('sirhind-e-n2', 545 + 196, 1500, 1.25, { glow: 250 })}
        ${rider('sirhind-e-f0', 90, 1880, 0.98, false, 'torch', { horse: '#3a2418', coat: MUG[0], cap: CAPS[1] })}${rider('sirhind-e-f1', 1000, 1884, 0.98, false, 'torch', { horse: '#5a3a22', coat: MUG[2], cap: CAPS[0] })}
      </g>`],
    [1.4, `${dustE}<path d="M-100,1960 q40,-90 80,0 M10,1960 q30,-120 70,0 M900,1960 q40,-100 80,0 M1010,1960 q30,-80 70,0" stroke="#10101c" stroke-width="12" fill="none" stroke-linecap="round"/>`],
  ] });
  truck(E, tE, r2(tF - tE), 240, 0, 'none');
  S.J(`move('#sirhind-e-rd', ${tE}, ${r2(tF - tE)}, { x: 0 }, { x: 240 }); gallop('#sirhind-e-rd', ${tE}, ${r2(tF - tE)}, 0.2, 18); flick('#sirhind-e-rd', ${tE}, ${r2(tF - tE)});
    ${['br1', 'br2'].map((n, i) => `tl.fromTo('#sirhind-e-${n} .la', { attr: { transform: 'rotate(${i ? 12 : -12})' } }, { attr: { transform: 'rotate(${i ? -12 : 12})' }, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: ${Math.floor((tF - tE) / 0.3)}, immediateRender: false }, ${tE});
      tl.fromTo('#sirhind-e-${n} .lb', { attr: { transform: 'rotate(${i ? -12 : 12})' } }, { attr: { transform: 'rotate(${i ? 12 : -12})' }, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: ${Math.floor((tF - tE) / 0.3)}, immediateRender: false }, ${tE});
      tl.fromTo('#sirhind-e-${n} .bb', { y: 0 }, { y: -6, duration: 0.15, ease: 'sine.inOut', yoyo: true, repeat: ${Math.floor((tF - tE) / 0.15)}, immediateRender: false }, ${tE});`).join('\n    ')}
    ${['b0', 'b1', 'b2', 'b3', 'm0', 'm1', 'm2', 'm3', 'm4', 'f0', 'f1'].map((n, i) => `bob('#sirhind-e-${n}-h', ${r2(tE + (i % 4) * 0.04)}, ${r2(tF - tE)}, 7, 0.2);`).join(' ')}`);
  S.J(`move('#sirhind-e-bdw', ${tE}, ${r2(tF - tE)}, { x: 0 }, { x: 500 });`); flap('sirhind-e-bd', 5, tE, tF - tE);
  burn('sirhind-e-n1', tE, tF - tE); burn('sirhind-e-n2', tE + 0.1, tF - tE);
  drift(S, 1720, 'rgba(160,130,110,0.16)', 3);
  gust(S, tE);
  kw(S, 'k4', r2(w('हाथ') - 0.08), r2(9.3 - w('हाथ') + 0.08), 'वज़ीर ख़ान के हाथ', { top: 300, size: 64 });
  sfx(S, 'gallopBed', tE, 0.4, { len: 1.8, fout: 0.3 }); sfx(S, 'deep', tE + 0.3, 0.3, { len: 1.5, fout: 0.4 });

  // ======================= F: the governor's hall =======================
  const F = shot(S, 'F', tF, tG, { cam: [1.0, 540, 1000], layers: [
    [0, `${hall('sirhind-f-hl', { wall: '#4a2a30', hang: '#b8903c', floor: '#5a3424' })}
      ${[-60, 100, 980, 1140].map((nx, i) => `<path d="M${nx - 70},640 L${nx - 70},470 Q${nx},340 ${nx + 70},470 L${nx + 70},640 Z" fill="#1c0c10" stroke="#c89a3a" stroke-width="8"/><path d="M${nx - 48},640 L${nx - 48},480 Q${nx},390 ${nx + 48},480 L${nx + 48},640 Z" fill="#3a1c1c"/><circle cx="${nx}" cy="560" r="110" fill="url(#lampG)" opacity="0.42"/>`).join('')}
      <path d="M300,760 L780,760 L780,800 Q750,830 720,800 Q690,830 660,800 Q630,830 600,800 Q570,830 540,800 Q510,830 480,800 Q450,830 420,800 Q390,830 360,800 Q330,830 300,800 Z" fill="#8a1e30" class="ol"/><path d="M300,764 L780,764" stroke="#e0b040" stroke-width="6"/>
      <path d="M300,1000 Q540,950 780,1000 L780,1360 L300,1360 Z" fill="#2a1216" opacity="0.65"/><path d="M300,1000 Q540,950 780,1000" fill="none" stroke="#e0b040" stroke-width="7"/>
      ${lanternS('sirhind-f-n1', 230, 720, 0.9)}${lanternS('sirhind-f-n2', 850, 720, 0.9)}`],
    [0.9, `${dais('sirhind-f-ds', 540, 1700, 0.95)}${carpet('sirhind-f-cp', 540, 1706, 2060, 380, 1140)}`],
    [1, `${lampS('sirhind-f-l1', 462, 1816, 1.5)}${lampS('sirhind-f-l2', 618, 1816, 1.5)}${foldedRobe('sirhind-f-rb', 540, 1905, 0.8)}
      ${motes('sirhind-f-m', 22, 150, 930, 1300, 1800, 71, '#ffe2a6', tF, tG - tF)}
      ${man('sirhind-f-c1', PAL.akbar, 'man', 0.74, { X: 100, Y: 1740, arms: P.rest() })}${man('sirhind-f-c2', PAL.azim, 'man', 0.86, { X: 160, Y: 1812, arms: P.rest() })}${man('sirhind-f-c3', PAL.ghazi, 'man', 1.0, { X: 108, Y: 1894, arms: P.rest() })}
      ${man('sirhind-f-c4', PAL.azim, 'man', 0.74, { X: 980, Y: 1744, flip: true, arms: P.rest() })}${man('sirhind-f-c5', PAL.akbar, 'man', 0.86, { X: 922, Y: 1816, flip: true, arms: P.rest() })}${man('sirhind-f-c6', PAL.ghazi, 'man', 1.0, { X: 972, Y: 1898, flip: true, arms: P.rest() })}`],
  ] });
  cam(F, tF, r2(tG - tF), [1.14, 540, 1200], 'power1.inOut');
  burn('sirhind-f-l1', tF, tG - tF); burn('sirhind-f-l2', tF + 0.1, tG - tF); S.J(`flick('#sirhind-f-n1', ${tF}, ${r2(tG - tF)}); flick('#sirhind-f-n2', ${tF}, ${r2(tG - tF)});`);
  S.J(['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((n, i) => `blink('#sirhind-f-${n}', ${r2(tF + 0.4 + i * 0.22)});`).join(' ') + ` nod('#sirhind-f-c2', ${r2(tF + 0.9)}, 0, 4, 0.5); nod('#sirhind-f-c5', ${r2(tF + 1.1)}, 0, 4, 0.5);`);
  fog(S, tF, 540, 1000, '#c8a888');
  kw(S, 'k5', w('इस्लाम'), r2(11.0 - w('इस्लाम')), 'इस्लाम क़बूल?', { top: 300, size: 64 });
  sfx(S, 'thud', tF + 0.05, 0.4); sfx(S, 'swell', r2(tF + 1.2), 0.18);

  // ======================= G: two flames at floor level =======================
  const G = shot(S, 'G', tG, tH, { cam: [1.0, 540, 1200], layers: [
    [0, `${sky('sirhind-g-bk', ['#10080c', '#2a1418', '#4a2a26'], 100, 1300)}
      <g filter="url(#soft)"><rect x="140" y="300" width="70" height="1000" fill="#5a2a22"/><rect x="880" y="300" width="70" height="1000" fill="#5a2a22"/><circle cx="330" cy="760" r="90" fill="url(#lampG)" opacity="0.6"/><circle cx="760" cy="720" r="110" fill="url(#lampG)" opacity="0.6"/><circle cx="560" cy="540" r="70" fill="url(#lampG)" opacity="0.5"/></g>
      <rect x="-700" y="1240" width="2480" height="900" fill="#2a1418"/>`],
    [0.6, `${robeHem('sirhind-g-h0', 150, 1380, 0.9, '#2e5a3a', '#e0b040', true)}${robeHem('sirhind-g-h1', 330, 1330, 0.72, '#3a4a5a', '#e0b040', true)}${robeHem('sirhind-g-h2', 760, 1330, 0.72, '#6a4a2a', '#e0b040', true)}${robeHem('sirhind-g-h3', 940, 1380, 0.9, '#2e5a3a', '#e0b040', true)}`],
    [1, `${carpet('sirhind-g-cp', 540, 1330, 2300, 560, 1900)}
      ${lampStand('sirhind-g-s1', 190, 1470, 0.85)}${lampStand('sirhind-g-s2', 890, 1470, 0.85)}${lampStand('sirhind-g-s3', 120, 1720, 1.25)}${lampStand('sirhind-g-s4', 950, 1720, 1.25)}
      ${lampS('sirhind-g-l1', 450, 1650, 2.3)}${lampS('sirhind-g-l2', 640, 1650, 2.3)}
      ${robeHem('sirhind-g-h4', 250, 1560, 1.1, '#6a2a30', '#e0b040', true)}${robeHem('sirhind-g-h5', 840, 1560, 1.1, '#3a4a5a', '#e0b040', true)}`],
    [1.3, `${motes('sirhind-g-m', 16, 100, 980, 1500, 1900, 83, '#e8d8b8', tG, tH - tG)}${puff(S, 300, 1790, r2(tG + 0.4), 1.2, 1.4, 'smokeG')}${puff(S, 800, 1800, r2(tG + 0.5), 1.1, 1.4, 'smokeG')}`],
  ] });
  cam(G, tG, r2(tH - tG), [1.5, 540, 1500], 'power1.inOut');
  ['s1', 's2', 's3', 's4'].forEach((n, i) => {
    const t = r2(tG + 0.4 + i * 0.05);
    S.J(`rot('#sirhind-g-${n}-ln', ${t}, 0, 44, 0.25, 'power2.out', ' 0 -38'); rot('#sirhind-g-${n}-ln', ${r2(t + 1.2)}, 44, 0, 0.5, 'power2.inOut', ' 0 -38');`);
    burn(`sirhind-g-${n}`, tG, tH - tG);
  });
  burn('sirhind-g-l1', tG, tH - tG); burn('sirhind-g-l2', tG + 0.1, tH - tG);
  S.J(['h0', 'h1', 'h2', 'h3', 'h4', 'h5'].map((n, i) => `wave('#sirhind-g-${n}-rb', ${r2(tG + 0.4)}, 1.8, 3, 0.3);`).join(' '));
  snow(S, { n: 34, r: [2, 5], speed: 30, wind: 1100, op: [0.35, 0.7], col: '#d8c8a8', streak: 90, t0: r2(tG + 0.3), t1: r2(tG + 1.9), fin: 0.2, fout: 0.4 });
  whip(S, tG, F, G, 'x', 1);
  kw(S, 'k6', w('दोनों'), r2(13.6 - w('दोनों')), 'दोनों ने इनकार किया', { top: 300, size: 64 });
  sfx(S, 'whoosh', tG - 0.1, 0.4); sfx(S, 'deep', tG + 0.6, 0.35, { len: 2.0, fout: 0.5 });

  // ======================= H: gold in the high window =======================
  const HX = 540, HY = 1700, [hwx, hwy] = sillOf(HX, HY, 1);
  const H = shot(S, 'H', tH, tI, { cam: [1.1, 540, 1180], layers: [
    [0, `${sky('sirhind-skyH', ['#2a3a6e', '#b88aa0', '#ffe0b0'], -200, 1500)}${sun(780, 1250, 70)}${rays('sirhind-h-ray', 780, 1250, 18, 1900, '#fff2c8', 0.13)}`],
    [0.3, `${townLine('sirhind-h-t1', -700, 1800, 1560, 41, { col: '#7a6288', hi: '#88729a', h: 200, lights: false })}`],
    [0.6, `${townLine('sirhind-h-t2', -700, 1800, 1672, 45, { col: '#5a4a6e', hi: '#665478', h: 220, wMin: 100, lights: false })}`],
    [1, `${field(71, 1700, '#463c58', { amp: 10 })}${coldTower('sirhind-h-tw', HX, HY, 1, { base: '#7a7ea0', dark: '#4a4a6a', lite: '#9a9cb8' })}
      <circle id="sirhind-h-lt" cx="${hwx}" cy="${hwy - 90}" r="460" fill="url(#glowGold)" opacity="0"/>
      ${lampS('sirhind-h-l1', hwx - 40, hwy - 2, 0.72)}${lampS('sirhind-h-l2', hwx + 40, hwy - 2, 0.72)}
      <g id="sirhind-h-bdw">${birds('sirhind-h-bd', 6, 520, 330, 0.9, '#2a2038')}</g>`],
    [1.15, `${field(73, 1790, '#3a3248', { amp: 8 })}
      ${man('sirhind-h-p1', PAL.envoy, 'man', 0.95, { X: 250, Y: 1850, arms: P.rest() })}${man('sirhind-h-p2', { ...PAL.young, crown: '#2a4a8a' }, 'man', 0.9, { X: 430, Y: 1870, arms: P.rest() })}
      ${man('sirhind-h-p3', PAL.mother, 'man', 0.9, { X: 680, Y: 1868, arms: P.rest() })}${man('sirhind-h-p4', { ...PAL.envoy, crown: '#e8e0cc', cloth: '#c8b898', torso: '#c8b898' }, 'man', 0.95, { X: 860, Y: 1850, flip: true, arms: P.rest() })}`],
  ] });
  truck(H, tH, r2(tI - tH), 0, -130, 'sine.inOut'); cam(H, tH, r2(tI - tH), [1.18, 540, 1160], 'power1.inOut');
  const tz = w('शहादत');
  ['l1', 'l2'].forEach((n, i) => {
    S.J(`tl.to('#sirhind-h-${n}-fl', { opacity: 0, duration: 0.5, ease: 'power2.inOut' }, ${r2(tz - 0.1 + i * 0.05)}); tl.to('#sirhind-h-${n}-gf', { opacity: 1, duration: 0.5, ease: 'power2.inOut' }, ${r2(tz - 0.1 + i * 0.05)});
      tl.to('#sirhind-h-${n}-gg', { opacity: 0.5, duration: 0.7, ease: 'power2.out' }, ${r2(tz - 0.1)}); tl.to('#sirhind-h-${n}-gl', { opacity: 0.3, duration: 0.5 }, ${r2(tz)}); flick('#sirhind-h-${n}-gf', ${r2(tz + 0.4)}, ${r2(tI - tz - 0.4)});`);
    S.J(`flick('#sirhind-h-${n}-fl', ${tH}, ${r2(tz - tH)});`);
  });
  S.J(`tl.to('#sirhind-h-lt', { opacity: 0.55, duration: 1.0, ease: 'power2.out' }, ${r2(tz)});
    rot('#sirhind-h-ray', ${tH}, 0, 14, ${r2(tI - tH)}, 'none');
    move('#sirhind-h-bdw', ${r2(tz)}, 1.7, { x: 0, y: 0, opacity: 1 }, { x: 420, y: -620, opacity: 0.2 }, 'power1.in');
    ${['p1', 'p2', 'p3', 'p4'].map((n, i) => `nod('#sirhind-h-${n}', ${r2(tz + 0.2 + i * 0.12)}, 0, 24, 0.7);`).join(' ')}`);
  flap('sirhind-h-bd', 6, r2(tz), 1.7);
  goldIn(S, r2(tz + 0.1), 0.5, 0.3, 0.9);
  weather.embers(S, { t0: r2(tz), t1: tI });
  fog(S, tH, 540, 900, '#f0d49a');
  title(S, 't2', tz, r2(tI - 0.1 - tz), 'शहादत', { top: 300, size: 110 });
  sfx(S, 'bell', tH + 0.1, 0.3, { len: 2.0, fout: 0.5 }); sfx(S, 'swell', r2(tz + 0.3), 0.25);

  // ======================= I: one lamp in the cold tower room =======================
  const breathI = [0.5, 1.3, 2.1, 2.9].map((dt) => breath(S, 240, 1580 - 196 * 1.85, r2(tI + dt), 1.8, 1)).join('');
  const I = shot(S, 'I', tI, tJ, { cam: [1.0, 540, 1000], layers: [
    [0, `${stoneWall('sirhind-i-w', -700, 1780, -600, 2500, { base: '#2e3856', dark: '#161c32', lite: '#404c70' })}
      <path d="M840,520 L940,520 L800,1500 L520,1500 Z" fill="#9ab4e8" opacity="0.12"/><path d="M850,540 Q890,490 930,540 L930,860 L850,860 Z" fill="#aac6f4" opacity="0.5" class="ol"/>`],
    [0.55, `<path d="M10,1580 L10,800 Q10,560 215,560 Q420,560 420,800 L420,1580 Z" fill="#7a88ac" class="ol"/><path d="M52,1580 L52,810 Q52,606 215,606 Q378,606 378,810 L378,1580 Z" fill="#080c1c" class="ol" style="stroke-width:4"/>
      <ellipse cx="215" cy="1584" rx="230" ry="16" fill="#05081a" opacity="0.5"/>
      <g id="sirhind-i-gw">${mug('sirhind-i-g', 215, 1580, 1.85, false, 'spear', { pose: 8 })}</g>${breathI}`],
    [1, `${frostLedge('sirhind-i-lg', 130, 1010, 1640, 1860, 7)}
      ${shawlS('sirhind-i-sh', 330, 1790, 1.5)}${lampS('sirhind-i-l', 680, 1780, 3.0)}
      ${glints(S, [[300, 1700, 1], [760, 1690, 0.8], [980, 1750, 0.9], [170, 1770, 0.7], [560, 1850, 0.6]], tI, tJ)}`],
  ] });
  cam(I, tI, r2(tJ - tI), [1.2, 530, 1120], 'power1.inOut');
  burn('sirhind-i-l', tI, tJ - tI);
  S.J(`blink('#sirhind-i-g', ${r2(tI + 0.9)}); blink('#sirhind-i-g', ${r2(tI + 2.2)}); tl.fromTo('#sirhind-i-gw', { y: 0 }, { y: -4, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: 1, immediateRender: false }, ${tI});`);
  frost(S, r2(tI + 0.4), 2.4, 0.3); frostOff(S, r2(tJ - 0.3), 0.3);
  whip(S, tI, H, I, 'x', 1);
  kw(S, 'k7', w('माता'), r2(w('कुछ') - 0.08 - w('माता')), 'माता गुजरी जी', { top: 300, size: 64 });
  sfx(S, 'whoosh', tI - 0.1, 0.3); sfx(S, 'bell', tI + 0.1, 0.25, { len: 2.4, fout: 0.6 }); sfx(S, 'deep', tI + 0.3, 0.25, { len: 2.4, fout: 0.6 });

  // ======================= J: dawn at the tower (pull back) =======================
  const JX = 600, JY = 1700, [jwx, jwy] = sillOf(JX, JY, 1);
  const wispJ = [0, 1].map((i) => puff(S, jwx - 36 + i * 72, jwy - 70, r2(tJ + 0.2 + i * 0.3), 0.35, 1.8, 'smokeG', 3)).join('');
  const J = shot(S, 'J', tJ, S.dur, { cam: [1.2, 560, 1120], layers: [
    [0, `${sky('sirhind-skyJ', ['#5a78a8', '#e8b8a0', '#fff0d0'], -200, 1500)}${sun(850, 1420, 80)}${rays('sirhind-j-ray', 850, 1420, 22, 1900, '#fff2c8', 0.17)}`],
    [0.3, `${townLine('sirhind-j-t1', -700, 1800, 1580, 51, { col: '#8a7088', hi: '#9a8098', h: 190, lights: false })}${akaliFort('sirhind-j-ft', 220, 1584, 0.55)}`],
    [0.6, `${townLine('sirhind-j-t2', -700, 1800, 1684, 55, { col: '#6a5a78', hi: '#786886', h: 210, wMin: 100, lights: false })}`],
    [1, `${field(81, 1700, '#5a4e68', { amp: 10 })}${coldTower('sirhind-j-tw', JX, JY, 1, { base: '#8a88a8', dark: '#5a5878', lite: '#aaa8c4' })}
      <circle id="sirhind-j-lt" cx="${JX}" cy="1500" r="560" fill="url(#glowGold)" opacity="0.55"/>
      ${lampS('sirhind-j-l1', jwx - 36, jwy - 2, 0.62, { lit: false })}${lampS('sirhind-j-l2', jwx + 36, jwy - 2, 0.62, { lit: false })}
      ${wispJ}<g id="sirhind-j-bdw">${birds('sirhind-j-bd', 7, 540, 380, 1.5, '#3a2c44')}</g>`],
    [1.15, `${field(83, 1828, '#4a405a', { amp: 8 })}
      ${mug('sirhind-j-g1', 260, 1900, 1.35, false, 'spear', { pose: 36 })}${mug('sirhind-j-g2', 560, 1920, 1.4, true, 'spear', { pose: 36 })}${mug('sirhind-j-g3', 850, 1900, 1.35, true, 'spear', { pose: 36, phase: true })}`],
  ] });
  cam(J, tJ, r2(S.dur - tJ), [1.0, 540, 1000], 'power1.inOut');
  S.J(`move('#sirhind-j-lt', ${tJ}, ${r2(S.dur - tJ)}, { y: 700 }, { y: -450 }, 'power1.inOut'); rot('#sirhind-j-ray', ${tJ}, 0, 10, ${r2(S.dur - tJ)}, 'none');
    move('#sirhind-j-bdw', ${r2(tJ + 0.1)}, 2.0, { x: 0, y: 0, opacity: 1 }, { x: -380, y: -700, opacity: 0.3 }, 'power1.in');`);
  flap('sirhind-j-bd', 7, r2(tJ + 0.1), 2.0);
  drift(S, 1560, 'rgba(255,226,206,0.34)', 3);
  fog(S, tJ, 540, 960, '#f2dcc8');
  kw(S, 'k8', w('कुछ'), r2(S.dur - 0.3 - w('कुछ')), 'कुछ ही समय बाद', { top: 300, size: 64 });
  sfx(S, 'bell', tJ + 0.1, 0.28, { len: 2.0, fout: 0.5 }); sfx(S, 'swell', r2(tJ + 1.0), 0.2);

  scenes.push(S);
}
