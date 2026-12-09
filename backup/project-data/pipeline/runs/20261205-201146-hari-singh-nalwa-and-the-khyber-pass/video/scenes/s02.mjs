// s02 (1834-1836): Peshawar is taken, two years pass, Jamrud rises at the mouth of the Khyber.
// Six shots: A the column rides to Peshawar, B the flag changes at the gate, C two years pass over the wall,
// D the ground is marked at the mouth of the pass, E the walls rise, F the finished fort and its flag.
import { sky, peaks, field, man, PAL, P, shot, cam, truck, truckSet, whip, fog, kw, title, r1, r2, jawan, sawar, heroRide, denseRanks,
  nishanSahib, afghanBanner, fortJamrud, nalwaKhyberBg, akaliFort, rocks, sun, moon, stars, cloudBank, glow, glints, puff, rays,
  contactShadow, footing, poplar, tent, akaliCannon, campfire } from '../kit.mjs';
import { birds, flap, stoneWork, groundMark, townBehind, scaffold } from '../new/s02.mjs';

// soldiers in ranks, back to front: rows [[y, k, x0, n, dx], ...] (denseRanks); keep(x) lets a scene take a half of a row
const ranks = (pre, rows, type, weapon, flipOf, keep = () => true, o = {}) => rows.map(([y, k, x0, n, dx], r) =>
  [...Array(n)].map((_, i) => { const x = r1(x0 + i * dx); return keep(x) ? jawan(`${pre}${r}-${i}`, x, y, k, flipOf(x, i), type, weapon(i), { phase: i % 2 === 1, ...o }) : ''; }).join('')).join('');

export default function ({ open, sfx, scenes }) {
  const [S, w] = open('s02');
  S.defs += `<radialGradient id="s02-dust"><stop offset="0" stop-color="#e8d0a0" stop-opacity="0.85"/><stop offset="1" stop-color="#e8d0a0" stop-opacity="0"/></radialGradient>`;
  const tB = r2(w('पेशावर') - 0.1), tC = r2(w('और') - 0.1), tD = r2(w('ख़ैबर') - 0.2), tE = r2(w('जमरूद') - 0.1), tF = r2(w('क़िलाबंदी') + 0.15);
  const dB = r2(tC - tB), dC = r2(tD - tC), dD = r2(tE - tD), dE = r2(tF - tE), dF = r2(S.dur - tF);

  // ============ A: the general rides at the head of the Khalsa column across the plain at dawn ============
  const rowsA = denseRanks({ y0: 1500, y1: 1700, k0: 0.41, k1: 0.73, rows: 4, xL: -150, xR: 1230, fit: 0.9 });
  const colA = ranks('s02-ca', rowsA, 'khalsa', (i) => (i % 5 === 2 ? 'sword' : 'musket'), () => true);
  const A = shot(S, 'A', 0, tB, { cam: [1.0, 540, 960], layers: [
    [0, `${sky('s02-skyA', ['#1a2848', '#b87a8a', '#f8d49a'])}${rays('s02-rayA', 800, 700, 26, 1800, '#fff2c8', 0.16)}${sun(800, 700, 80)}${cloudBank(-200, 1300, 420, 90, 10, 21, '#f0b898', '#ffe2c0')}${cloudBank(-100, 1250, 600, 60, 8, 22, '#f6c8a0', '#ffe8c8', 60, 110)}`],
    [0.15, birds('s02-A-bd', 6, 11, 360, 520, 360, 1)],
    [0.3, peaks(11, 1330, { rock: '#6a7a9c', shade: '#4e5c80', hMin: 200, hMax: 520, n: 7, snow: '#fbeee6', snowS: '#d8c4d0' })],
    [0.5, `${peaks(12, 1420, { rock: '#8a7c8c', shade: '#6c6278', snow: '#f8ecec', snowS: '#d8c8d4', hMin: 110, hMax: 230, n: 8 })}<ellipse cx="540" cy="1400" rx="1200" ry="120" fill="url(#s02-dust)" opacity="0.7"/>`],
    [0.8, `${field(51, 1450, '#b4a070', { amp: 20, hi: '#d8c08a' })}${field(52, 1500, '#a89460', { amp: 24 })}`],
    [1, `<g id="s02-A-col">${colA}</g><g id="s02-A-ns">${nishanSahib('s02-nsA1', 620, 1620, 0.95, { flip: true })}${nishanSahib('s02-nsA2', 880, 1600, 0.9, { flip: true })}</g>
      <g id="s02-A-ride">${sawar('s02-sw1', 690, 1700, 0.76, true, 'khalsa', 'sword')}${sawar('s02-sw2', 960, 1680, 0.7, true, 'khalsa', 'sword')}${heroRide('s02-nw', PAL.nalwa, { X: 300, Y: 1790, k: 0.88, flip: true, arms: P.swordUp(), kind: 'hero' })}</g>
      ${[0, 1, 2, 3].map((i) => puff(S, 450 + i * 36, 1790, r2(0.1 + i * 0.4), 1.1, 1.3, 'smokeG')).join('')}`],
    [1.15, field(53, 1850, '#8f7c4a', { amp: 12 })],
    [1.4, rocks(94, [[-60, 2000, 1.3], [1150, 1990, 1.5]], '#7a6a5a', false)],
  ] });
  truck(A, 0, tB, -70, 0, 'none');
  cam(A, 0, tB, [1.07, 540, 1010], 'power1.inOut');
  S.J(`jog('#s02-A-col', 0, ${tB}, 0.34); move('#s02-A-col', 0, ${tB}, { x: 0 }, { x: -240 }, 'none'); gallop('#s02-A-ride', 0, ${tB}); bob('#s02-A-ride', 0, ${tB}, 7, 0.17);
    wave('#s02-nsA1-flag', 0, ${tB}, 7); wave('#s02-nsA2-flag', 0, ${tB}, 7); blink('#s02-nw', 0.8);
    ${flap('s02-A-bd', 6, 0, tB)} move('#s02-A-bd', 0, ${tB}, { x: -160 }, { x: 260 }, 'none');`);
  title(S, 't1', 0.3, r2(tB - 0.38), '1834', { top: 300, size: 150 });
  sfx(S, 'drumBed', 0, 0.35, { len: r2(tB + 0.2), fout: 0.3 });
  sfx(S, 'gallopBed', 0, 0.3, { len: r2(tB + 0.1), fout: 0.25 });

  // ============ B: the gate of Peshawar, the old green banner comes down, the Nishan Sahib goes up ============
  const FXB = 450, FYB = 1560, KB = 0.8;
  const rowsB = denseRanks({ y0: 1600, y1: 1840, k0: 0.54, k1: 0.9, rows: 3, xL: -80, xR: 1350, fit: 1.0 });
  const wB = (i) => (i % 4 === 1 ? 'sword' : 'musket');
  const B = shot(S, 'B', tB, tC, { cam: [1.0, 540, 1000], layers: [
    [0, `${sky('s02-skyB', ['#3a6aa8', '#a8c8e0', '#f8e4c0'])}${sun(170, 900, 60)}${cloudBank(-200, 1300, 480, 90, 9, 31, '#fbf0e0', '#ffffff')}`],
    [0.3, peaks(41, 1260, { rock: '#8d93ad', shade: '#6f7792', snow: '#f6f2ee', snowS: '#d6d6e2', hMin: 200, hMax: 460, n: 7 })],
    [0.45, `${field(44, 1360, '#b8a47c', { amp: 28 })}`],
    [0.6, `${townBehind('s02-B-tw', -200, 1300, FYB - 60, 5)}${[-120, 60, 1040, 1180].map((x) => poplar(x, FYB - 16, 0.6)).join('')}`],
    [0.8, field(43, FYB - 4, '#b6a478', { amp: 8 })],
    [1, `<path d="M${FXB - 70},${FYB} L${FXB + 70},${FYB} L${FXB + 330},1960 L${FXB - 330},1960 Z" fill="#cfb584"/><path d="M${FXB - 70},${FYB} L${FXB - 330},1960 M${FXB + 70},${FYB} L${FXB + 330},1960" stroke="#a88c5c" stroke-width="6" fill="none"/>
      <g id="s02-B-bnW">${afghanBanner('s02-bn', FXB, FYB - 320, 0.45, false)}</g><g id="s02-B-nsW">${nishanSahib('s02-nsB', FXB, FYB - 320, 0.45)}</g>
      ${akaliFort('s02-pf', FXB, FYB, KB, { gx: 0 })}
      ${[0, 1, 2].map((i) => puff(S, FXB - 60 + i * 60, FYB + 20, r2(tB + 0.2 + i * 0.4), 1.0, 1.2, 'smokeG')).join('')}
      <g id="s02-B-L">${ranks('s02-bl', rowsB, 'khalsa', wB, () => false, (x) => x < FXB)}</g><g id="s02-B-R">${ranks('s02-br', rowsB, 'khalsa', wB, () => true, (x) => x >= FXB)}</g>`],
    [1.1, birds('s02-B-bd', 6, 31, 460, 1270, 700, 0.9)],
    [1.4, rocks(91, [[-60, 2000, 1.3], [1140, 1990, 1.5]], '#7a6a52', false)],
  ] });
  cam(B, tB, dB, [1.2, 480, 1230], 'power1.inOut');
  truck(B, tB, dB, 40, 0, 'none');
  S.J(`jog('#s02-B-L', ${tB}, ${dB}, 0.32); jog('#s02-B-R', ${tB}, ${dB}, 0.32);
    move('#s02-B-L', ${tB}, ${dB}, { x: 0 }, { x: 90 }, 'none'); move('#s02-B-R', ${tB}, ${dB}, { x: 0 }, { x: -170 }, 'none');
    tl.set('#s02-B-nsW', { y: 330 }, 0);
    move('#s02-B-bnW', ${r2(tB + 0.2)}, 0.6, { y: 0 }, { y: 300 }, 'sine.inOut');
    move('#s02-B-nsW', ${r2(tB + 0.65)}, 0.8, { y: 330 }, { y: 0 }, 'power2.out');
    wave('#s02-bn-flag', ${tB}, 0.9, 4); wave('#s02-nsB-flag', ${r2(tB + 0.65)}, ${r2(dB - 0.65)}, 8);
    ${flap('s02-B-bd', 6, tB, dB)} move('#s02-B-bd', ${r2(tB + 0.3)}, 1.1, { x: 0, y: 0, opacity: 1 }, { x: -170, y: -320, opacity: 0 }, 'power1.in');`);
  whip(S, tB, A, B, 'x', 1);
  title(S, 't2', r2(tB + 0.15), r2(dB - 0.3), 'पेशावर पर क़ब्ज़ा', { top: 300, size: 88 });
  sfx(S, 'whoosh', r2(tB - 0.12), 0.3);
  sfx(S, 'horn', r2(tB + 0.1), 0.3, { len: 1.2, fout: 0.4 });
  sfx(S, 'drum', r2(tB + 0.2), 0.35, { len: 0.9, fout: 0.3 });

  // ============ C: two years pass over the Peshawar wall: sun and moon cross twice, the sentry paces, the governor watches the west ============
  const FXC = 540, FYC = 1560, KC = 0.95;
  const C = shot(S, 'C', tC, tD, { cam: [1.15, 560, 1300], layers: [
    [0, `<g id="s02-C-day">${sky('s02-skyC1', ['#2c64b4', '#8cb8e0', '#f6ecd0'])}${cloudBank(-200, 1300, 520, 90, 9, 41, '#fbf4e6', '#ffffff')}</g>
      <g id="s02-C-night" opacity="0">${sky('s02-skyC2', ['#050a22', '#1a2450', '#4a3868'])}${stars(90, 43, 1000)}${glints(S, [[170, 330, 0.7], [430, 270, 0.6], [700, 380, 0.8], [930, 300, 0.6], [300, 560, 0.5], [840, 600, 0.5]], tC + 0.1, tD)}</g>
      <g id="s02-C-sun">${sun(540, 720, 80)}</g><g id="s02-C-moon">${moon(540, 720, 64)}</g>`],
    [0.3, peaks(61, 1330, { rock: '#7a7a9c', shade: '#5c5c80', snow: '#f6f0ee', snowS: '#d6d0e0', hMin: 180, hMax: 420, n: 7 })],
    [0.6, `${townBehind('s02-C-tw', -200, 1300, FYC - 60, 9)}${[-120, 60, 1040, 1180].map((x) => poplar(x, FYC - 16, 0.62)).join('')}`],
    [0.8, field(62, FYC - 4, '#b6a478', { amp: 8 })],
    [0.9, `${field(64, 1690, '#c2ac7c', { amp: 14, hi: '#d8c490' })}${field(65, 1800, '#a8925e', { amp: 16 })}`],
    [1, `<path d="M${FXC - 70},${FYC} L${FXC + 70},${FYC} L${FXC + 340},1960 L${FXC - 340},1960 Z" fill="#cfb584"/>
      <path d="M${FXC - 40},${FYC + 20} L${FXC - 200},1960 M${FXC + 40},${FYC + 20} L${FXC + 200},1960" stroke="#a88c5c" stroke-width="5" fill="none" opacity="0.7"/>
      ${nishanSahib('s02-nsC', FXC, FYC - 330, 0.5)}
      ${akaliFort('s02-pfC', FXC, FYC, KC, { gx: 0 })}
      ${contactShadow(170, 1745, 330)}${tent(170, 1740, 0.85, '#d8ccb0', '#b8243a', false, 's02-tcL')}
      ${contactShadow(930, 1700, 300)}${tent(930, 1695, 0.8, '#cdbf9c', '#b8243a', true, 's02-tcR')}
      ${rocks(84, [[70, 1655, 0.55], [1010, 1630, 0.5], [610, 1900, 0.5], [450, 1930, 0.4]], '#8a7458', false)}${contactShadow(70, 1657, 90)}${contactShadow(1010, 1632, 80)}${contactShadow(610, 1902, 90)}
      ${contactShadow(330, 1880, 160)}${campfire('s02-cfC', 330, 1880, 0.6)}
      ${contactShadow(840, 1930, 230)}${akaliCannon('s02-cnC', 840, 1930, 0.6, true, false)}
      ${jawan('s02-sp1', 560, 1780, 0.66, false, 'khalsa', 'musket')}${jawan('s02-sp2', 700, 1655, 0.55, true, 'khalsa', 'musket')}${jawan('s02-sp3', 150, 1850, 0.7, false, 'khalsa', 'sword')}
      <g id="s02-C-snW">${contactShadow(220, 1640, 90)}${jawan('s02-sn', 220, 1640, 0.6, false, 'khalsa', 'musket')}</g>
      ${man('s02-nwC', PAL.nalwa, 'hero', 0.75, { X: 830, Y: 1740, flip: true, arms: P.point() })}`],
    [1.4, rocks(92, [[-60, 2000, 1.3], [1140, 1990, 1.5]], '#7a6a52', false)],
    [3, `<rect id="s02-C-tint" x="-900" y="-1400" width="2900" height="4200" fill="#0a1450" opacity="0" pointer-events="none"/>`],
  ] });
  cam(C, tC, dC, [1.0, 540, 1000], 'power1.inOut');
  const per = r2(dC / 4);
  const pass = (sel, t) => `tl.fromTo('${sel}', { x: -700 }, { x: 700, duration: ${per}, ease: 'none', immediateRender: false }, ${r2(t)});
    tl.fromTo('${sel}', { y: 650 }, { y: 0, duration: ${r2(per / 2)}, ease: 'sine.out', immediateRender: false }, ${r2(t)});
    tl.fromTo('${sel}', { y: 0 }, { y: 650, duration: ${r2(per / 2)}, ease: 'sine.in', immediateRender: false }, ${r2(t + per / 2)});`;
  const dark = (t, a, to) => `tl.fromTo('#s02-C-night', { opacity: ${1 - to} }, { opacity: ${to}, duration: ${a}, ease: 'sine.inOut', immediateRender: false }, ${r2(t)});
    tl.fromTo('#s02-C-tint', { opacity: ${(1 - to) * 0.38} }, { opacity: ${to * 0.38}, duration: ${a}, ease: 'sine.inOut', immediateRender: false }, ${r2(t)});`;
  S.J(`tl.set('#s02-C-sun', { x: -700, y: 650 }, 0); tl.set('#s02-C-moon', { x: -700, y: 650 }, 0);
    ${pass('#s02-C-sun', tC)} ${pass('#s02-C-moon', tC + per)} ${pass('#s02-C-sun', tC + per * 2)} ${pass('#s02-C-moon', tC + per * 3)}
    ${dark(tC + 0.18, 0.15, 1)} ${dark(tC + 0.6, 0.12, 0)} ${dark(tC + 0.86, 0.14, 1)}
    jog('#s02-C-snW', ${tC}, ${dC}, 0.4); move('#s02-C-snW', ${tC}, ${dC}, { x: 0 }, { x: 150 }, 'none');
    wave('#s02-nsC-flag', ${tC}, ${dC}, 8); blink('#s02-nwC', ${r2(tC + 0.4)}); nod('#s02-nwC', ${r2(tC + 0.5)}, 0, -4, 0.4);`);
  fog(S, tC, 540, 900, '#f2d9b0');
  title(S, 't3', r2(tC + 0.12), r2(dC - 0.25), 'दो साल बाद', { top: 300, size: 100 });
  sfx(S, 'bell', r2(tC + 0.1), 0.3);
  sfx(S, 'swell', r2(tC + 0.45), 0.3, { len: 1.3, fout: 0.4 });

  // ============ D: the mouth of the Khyber at dusk: the general points, the masons lay the first stones ============
  const FYD = 1700;
  const D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 1000], layers: [
    [0, nalwaKhyberBg('s02-kd')],
    [0.2, birds('s02-D-kt', 5, 71, 600, 560, 420, 1.3)],
    [0.75, `${field(71, 1480, '#c49a64', { amp: 18, hi: '#e0b880' })}${rocks(72, [[110, 1492, 1.0], [300, 1484, 0.8], [800, 1484, 0.9], [980, 1496, 1.1]], '#8a6040', false)}
      <path d="M500,1480 L580,1480 L800,1960 L260,1960 Z" fill="#d8b078" opacity="0.85"/><ellipse cx="540" cy="1480" rx="760" ry="90" fill="url(#s02-dust)" opacity="0.7"/>`],
    [1, `${groundMark('s02-D-gm', 140, 580, FYD, 130)}${stoneWork('s02-D-fd', 190, 530, FYD, 2, 8)}
      ${rocks(73, [[650, 1650, 0.7], [720, 1668, 0.55]], '#a89070', false)}${contactShadow(650, 1652, 110)}${contactShadow(722, 1670, 80)}
      ${jawan('s02-dm0', 215, 1625, 0.57, false, 'dogra', 'axe')}${jawan('s02-dm1', 320, 1610, 0.55, false, 'dogra', 'none')}${jawan('s02-dm2', 425, 1625, 0.57, true, 'dogra', 'axe')}${jawan('s02-dm3', 510, 1612, 0.55, true, 'dogra', 'none')}
      <g id="s02-D-hl">${jawan('s02-dh0', 1000, 1760, 0.72, true, 'dogra', 'sack')}${jawan('s02-dh1', 880, 1790, 0.76, true, 'dogra', 'sack', { phase: true })}${jawan('s02-dh2', 760, 1750, 0.7, true, 'dogra', 'sack')}</g>
      ${man('s02-nwD', PAL.nalwa, 'hero', 0.85, { X: 800, Y: 1810, flip: true, arms: P.point() })}
      ${puff(S, 400, 1720, r2(tD + 0.5), 1.0, 1.0, 'smokeG')}${puff(S, 480, 1720, r2(tD + 0.85), 1.0, 1.0, 'smokeG')}${puff(S, 700, 1790, r2(tD + 0.2), 1.1, 1.3, 'smokeG')}`],
    [1.4, rocks(75, [[-80, 2000, 1.4], [1160, 1990, 1.5]], '#6a4a30', false)],
  ] });
  cam(D, tD, dD, [1.2, 540, 1300], 'power1.inOut');
  const hammer = (sel, t, d) => `tl.fromTo('${sel} .wa', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(-70)' }, duration: 0.22, ease: 'power2.in', yoyo: true, repeat: ${Math.ceil(d / 0.22)}, immediateRender: false }, ${t});`;
  S.J(`tl.set(['#s02-D-fd-c0', '#s02-D-fd-c1'], { opacity: 0 }, 0);
    tl.fromTo('#s02-D-fd-c0', { y: -70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, ease: 'bounce.out', immediateRender: false }, ${r2(tD + 0.45)});
    tl.fromTo('#s02-D-fd-c1', { y: -70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, ease: 'bounce.out', immediateRender: false }, ${r2(tD + 0.8)});
    ${hammer('#s02-dm0', r2(tD + 0.3), dD)} ${hammer('#s02-dm2', r2(tD + 0.45), dD)}
    jog('#s02-D-hl', ${tD}, ${dD}, 0.34); move('#s02-D-hl', ${tD}, ${dD}, { x: 0 }, { x: -330 }, 'none');
    swing('#s02-nwD', ${r2(tD + 0.3)}, 0, -18, 0.3, 'back.out(1.4)'); blink('#s02-nwD', ${r2(tD + 0.9)});
    ${flap('s02-D-kt', 5, tD, dD)} move('#s02-D-kt', ${tD}, ${dD}, { x: -90, y: 20 }, { x: 90, y: -30 }, 'sine.inOut');`);
  whip(S, tD, C, D, 'x', -1);
  title(S, 't4', r2(tD + 0.12), r2(dD - 0.22), 'ख़ैबर का मुहाना', { top: 300, size: 92 });
  sfx(S, 'whoosh', r2(tD - 0.12), 0.3);
  sfx(S, 'drumBed', tD, 0.3, { len: dD, fout: 0.25 });
  sfx(S, 'thud', r2(tD + 0.5), 0.45);

  // ============ E: the walls and towers of Jamrud rise course by course while men haul stone ============
  const FXE = 540, FYE = 1620, KE = 0.9, topE = r1(FYE - 640 * KE), flatE = [[-900, FYE + 10], [2000, FYE + 10]];
  const workers = [[140, 1660, 0.6], [250, 1720, 0.7], [380, 1680, 0.64], [700, 1690, 0.65], [820, 1740, 0.72], [940, 1670, 0.62], [60, 1790, 0.82], [1020, 1790, 0.82], [330, 1780, 0.78], [610, 1760, 0.74], [880, 1800, 0.84]];
  const E = shot(S, 'E', tE, tF, { cam: [1.0, 540, 960], layers: [
    [0, nalwaKhyberBg('s02-ke')],
    [0.2, birds('s02-E-kt', 4, 72, 540, 540, 460, 1.3)],
    [0.75, `${field(81, FYE - 20, '#bf9560', { amp: 12, hi: '#e0b880' })}${rocks(82, [[90, FYE - 8, 1.0], [260, FYE - 14, 0.8], [830, FYE - 14, 0.9], [990, FYE - 6, 1.1]], '#8a6040', false)}<ellipse cx="540" cy="${FYE - 20}" rx="760" ry="90" fill="url(#s02-dust)" opacity="0.7"/>`],
    [1, `${footing({ 0: 0 } && flatE, FXE - 500 * KE - 12, FXE + 500 * KE + 12, FYE, { wall: '#946a44', dark: '#6a4a2a', ledge: 10, sink: 10, id: 's02-E-fp' })}
      <clipPath id="s02-E-clip"><rect id="s02-E-clipr" x="-300" y="${FYE + 8}" width="1680" height="0"/></clipPath><g clip-path="url(#s02-E-clip)">${fortJamrud('s02-jE', FXE, FYE, KE)}</g>
      ${scaffold('s02-E-sc1', FXE - 400, FYE, 170, 400)}${scaffold('s02-E-sc2', FXE + 400, FYE, 170, 400)}
      ${rocks(83, [[470, 1680, 0.6], [640, 1700, 0.5]], '#b8a078', false)}${contactShadow(470, 1682, 100)}${contactShadow(640, 1702, 80)}
      <g id="s02-E-w">${workers.map(([x, y, k], i) => jawan(`s02-ew${i}`, x, y, k, x > 540, 'dogra', i % 3 === 2 ? 'axe' : 'sack', { phase: i % 2 === 1 })).join('')}</g>
      ${[[300, 1640], [780, 1640], [540, 1660]].map(([x, y], i) => puff(S, x, y, r2(tE + 0.2 + i * 0.35), 1.1, 1.2, 'smokeG')).join('')}`],
    [1.4, rocks(85, [[-80, 2000, 1.4], [1160, 1990, 1.5]], '#6a4a30', false)],
  ] });
  truckSet(E, 0, 230);
  truck(E, tE, dE, 0, -230, 'power1.inOut');
  S.J(`tl.fromTo('#s02-E-clipr', { attr: { y: ${FYE + 8}, height: 0 } }, { attr: { y: ${topE}, height: ${r1(FYE + 8 - topE)} }, duration: ${r2(dE * 0.8)}, ease: 'steps(12)', immediateRender: false }, ${r2(tE + 0.1)});
    jog('#s02-E-w', ${tE}, ${dE}, 0.36); move('#s02-E-w', ${tE}, ${dE}, { x: 0 }, { x: 0 }, 'none');
    ${flap('s02-E-kt', 4, tE, dE)} move('#s02-E-kt', ${tE}, ${dE}, { x: -100, y: 10 }, { x: 100, y: -40 }, 'sine.inOut');`);
  fog(S, tE, 540, 1000, '#f0c898');
  title(S, 't5', r2(tE + 0.4), r2(dE - 0.45), '1836', { top: 300, size: 150 });
  sfx(S, 'thud', r2(tE + 0.3), 0.45);
  sfx(S, 'thud', r2(tE + 0.8), 0.45);

  // ============ F: the finished fort fills the mouth of the pass; the Nishan Sahib goes up on the burj and the sentries salute ============
  const FXF = 540, FYF = 1650, KF = 1.0;
  const F = shot(S, 'F', tF, S.dur, { cam: [1.28, 540, 1400], layers: [
    [0, nalwaKhyberBg('s02-kf', { sky: ['#2a1a4a', '#8a3a5a', '#e8703a', '#ffb868'], sunY: 1000 })],
    [0.2, birds('s02-F-kt', 5, 73, 540, 520, 480, 1.2)],
    [0.75, `${field(91, FYF - 20, '#b88a58', { amp: 12, hi: '#e8b070' })}${rocks(92, [[90, FYF - 8, 1.0], [250, FYF - 14, 0.8], [840, FYF - 14, 0.9], [990, FYF - 6, 1.1]], '#7a5030', false)}<ellipse cx="540" cy="${FYF - 20}" rx="760" ry="90" fill="url(#s02-dust)" opacity="0.6"/>`],
    [1, `<g id="s02-F-nsW">${nishanSahib('s02-nsF', FXF, FYF - 380 * KF, 0.5)}</g>
      ${footing(flatE.map(([x]) => [x, FYF + 10]), FXF - 500 * KF - 12, FXF + 500 * KF + 12, FYF, { wall: '#946a44', dark: '#6a4a2a', ledge: 10, sink: 10, id: 's02-F-fp' })}
      ${fortJamrud('s02-jF', FXF, FYF, KF)}
      <g id="s02-F-sent">${[[200, 1738, 0.5, 'musket'], [318, 1712, 0.45, 'none'], [415, 1746, 0.56, 'sword'], [668, 1718, 0.48, 'sword'], [775, 1748, 0.57, 'musket'], [890, 1714, 0.45, 'none']]
        .map(([x, y, k, wp], i) => `${contactShadow(x, y + 2, 80 * k / 0.5)}${jawan(`s02-fs${i}`, x, y, k, x > 540, 'khalsa', wp)}`).join('')}</g>
      ${rocks(96, [[150, 1850, 0.5], [560, 1790, 0.35], [930, 1800, 0.45], [380, 1945, 0.45], [720, 1950, 0.4]], '#7a5030', false)}
      ${[[150, 1850, 90], [930, 1800, 80], [380, 1945, 80], [720, 1950, 70]].map(([x, y, wd]) => contactShadow(x, y + 2, wd)).join('')}
      ${contactShadow(260, 1850, 280)}${tent(260, 1845, 0.7, '#d8ccb0', '#b8243a', false, 's02-tfL')}
      ${contactShadow(835, 1865, 270)}${tent(835, 1860, 0.68, '#cdbf9c', '#b8243a', true, 's02-tfR')}
      ${contactShadow(545, 1840, 130)}${campfire('s02-cfF', 545, 1840, 0.5)}
      ${nishanSahib('s02-nsF1', 420, 1930, 0.42)}${nishanSahib('s02-nsF2', 680, 1925, 0.4, { flip: true })}
      ${[[70, 1800], [470, 1770], [610, 1775], [1010, 1860], [90, 1930], [610, 1935], [980, 1930]].map(([x, y]) => `<path d="M${x - 14},${y} Q${x - 12},${y - 22} ${x - 20},${y - 34} Q${x - 4},${y - 22} ${x},${y - 40} Q${x + 4},${y - 22} ${x + 18},${y - 32} Q${x + 8},${y - 18} ${x + 14},${y} Z" fill="#8a7a3c" stroke="#5a4a24" stroke-width="2"/>`).join('')}
      ${glow(S, FXF, 1000, 330, 'glowGold', [[r2(tF + 0.95), 0.8, 0.3, 0.6, 0.7]])}
      ${puff(S, 300, 1700, r2(tF + 0.3), 1.0, 1.4, 'smokeG')}${puff(S, 780, 1700, r2(tF + 0.6), 1.0, 1.4, 'smokeG')}`],
    [1.4, rocks(95, [[-80, 2000, 1.4], [1160, 1990, 1.5]], '#5a3a28', false)],
  ] });
  cam(F, tF, dF, [1.0, 540, 1000], 'power2.inOut');
  truck(F, tF, dF, 0, -50, 'power1.inOut');
  S.J(`tl.set('#s02-F-nsW', { y: 300 }, 0); move('#s02-F-nsW', ${r2(tF + 0.45)}, 0.9, { y: 300 }, { y: 0 }, 'power2.out');
    wave('#s02-nsF-flag', ${r2(tF + 0.45)}, ${r2(dF - 0.45)}, 8); wave('#s02-nsF1-flag', ${tF}, ${dF}, 6); wave('#s02-nsF2-flag', ${tF}, ${dF}, 6);
    flick('#s02-cfF', ${tF}, ${dF});
    cheer('#s02-F-sent', ${r2(tF + 1.2)}, 0.3);
    ${flap('s02-F-kt', 5, tF, dF)} move('#s02-F-kt', ${tF}, ${dF}, { x: -120, y: 10 }, { x: 120, y: -40 }, 'sine.inOut');`);
  whip(S, tF, E, F, 'y', -1);
  title(S, 't6', r2(tF + 0.12), r2(dF - 0.35), 'जमरूद की क़िलाबंदी', { top: 300, size: 88 });
  sfx(S, 'whoosh', r2(tF - 0.12), 0.3);
  sfx(S, 'horn', r2(tF + 0.2), 0.3, { len: 1.3, fout: 0.4 });
  sfx(S, 'swell', r2(tF + 0.6), 0.3, { len: 1.4, fout: 0.5 });

  scenes.push(S);
}
