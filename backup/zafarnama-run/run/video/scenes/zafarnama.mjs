// zafarnama (1705): the letter of victory. Guru Gobind Singh Ji is never drawn: the Nishan Sahib that does not bend, a pen that writes by
// itself, the open letter, the two kalgi lights and the empty raised seat stand for him and for the emperor.
import { sky, peaks, field, man, PAL, P, FIG, SH, ik, jawan, heroRide, sawar, shot, cam, truck, truckSet, whip, gust, fog, kw, title, r1, r2,
  glow, goldIn, rays, puff, glints, drift, weather, snow, burst, sparks, nishanSahib, lamp, tent, banner, rocks, cloudBank, moon, stars, sun,
  hall, fortJamrud, akaliFort, akaliThrong, nalwaThrone, footing, contactShadow } from '../kit.mjs';
import { scrollSheet, rolledScroll, waxSeal, reedPen, lowTable, deskTop, tentRoom, rug, carpetPersp, holyBook, kalgi, mudWall, hillock, skyline,
  longShadow, dais, cushion, hallArches, lampStand, bird, arrowFly, letterCase } from '../new/zafarnama.mjs';

export default function ({ open, sfx, scenes }) {
  const [S, w] = open('zafarnama');
  const Z = 'zafarnama';
  const tB = r2(w('उन्होंने') - 0.2), tC = r2(w('एक') - 0.1), tD = r2(w('ज़फ़रनामा') - 0.3), tE = r2(w('यानी') - 0.15), tF = r2(w('उसमें') - 0.2);
  const tG = r2(w('कि') - 0.2), tH = r2(w('जिन्होंने') - 0.2), tI = r2(w('उन') - 0.1), tJ = r2(w('चमकौर') - 0.2), tK = r2(w('दीवार') - 0.2);
  const tL = r2(w('ये') - 0.1), tM = r2(w('और') - 0.1), tN = r2(w('ज़्यादा') - 0.1), tO = r2(w('ये', 2) - 0.1), tP = r2(w('सोचिए') - 0.1);
  const tQ = r2(w('जिसके') - 0.1), tR = r2(w('वो') - 0.1), tS = r2(w('उसी', 2) - 0.1);
  const T = { A: 0, B: tB, C: tC, D: tD, E: tE, F: tF, G: tG, H: tH, I: tI, J: tJ, K: tK, L: tL, M: tM, N: tN, O: tO, P: tP, Q: tQ, R: tR, S: tS };
  const END = { A: tB, B: tC, C: tD, D: tE, E: tF, F: tG, G: tH, H: tI, I: tJ, J: tK, K: tL, L: tM, M: tN, N: tO, O: tP, P: tQ, Q: tR, R: tS, S: S.dur };
  const dur = (n) => r2(END[n] - T[n]);
  const id = (s) => `${Z}-${s}`;

  // ---------------------------------------------------------------- people
  const KB = { ...PAL.mahan, cloth: '#24408a', torso: '#24408a', sleeve: '#24408a', clothSh: '#1a2e68', crown: '#f0902a', crownSh: '#c8701a', dastarBand: '#24408a', border: '#f0902a', beard: '#1a1410', beardType: 'full', stacheCol: '#1a1410', gem: '#2f6fd6' };
  const KW = { ...KB, cloth: '#f4ead8', torso: '#f4ead8', sleeve: '#f4ead8', clothSh: '#d6c8a8', crown: '#24408a', crownSh: '#16286a', dastarBand: '#f0902a', border: '#24408a', sash: '#24408a', belt: '#24408a', beard: '#2a2420', hair: '#2a1e18' };
  const KC = { ...KB, cloak: '#2a3a6a', cloakHi: '#5a6aa8' };
  const MA = { ...PAL.azim, beard: '#3a3430' };
  const MB = { ...PAL.akbar };
  const MC = { ...PAL.azim, robe: '#7a2a3a', sleeve: '#7a2a3a', cloth: '#7a2a3a', clothSh: '#5a1a28', robeStripe: '#d8a830', crown: '#e8e0d0', crownSh: '#c8c0b0', kulla: '#7a2a3a', beard: '#2a2420' };
  const MD = { ...PAL.akbar, robe: '#2a4a6a', sleeve: '#2a4a6a', cloth: '#2a4a6a', crown: '#d8d0c0', kulla: '#2a4a6a', robeStripe: '#d8a830', beard: '#4a4440', beardHi: '#8a8480' };
  const ME = { ...PAL.akbar, robe: '#e8e0d0', sleeve: '#e8e0d0', cloth: '#e8e0d0', clothSh: '#c8c0b0', crown: '#2e5a3a', crownSh: '#1e4028', kulla: '#e8e0d0', robeStripe: '#d8a830', beard: '#d8d4cc', beardHi: '#9a948c', hair: '#8a8480' };
  const CY = { ...PAL.young }, CE = { ...PAL.envoy };
  const KCOAT = ['#24408a', '#2c4a9a', '#d8801a'], KCAP = ['#f4ead8', '#f0902a', '#24408a'];
  const kh = (jid, x, y, k, flip = false, weapon = 'none', o = {}) => { const v = Math.abs(Math.round(x)); return jawan(jid, x, y, k, flip, 'khalsa', weapon, { coat: KCOAT[v % 3], capCol: KCAP[(v + 1) % 3], ...o }); };
  const MCOAT = ['#2f6a4a', '#e8e0d0', '#6a2a3a'], MCAP = ['#e8e0d0', '#2f6a4a', '#d8c8a0'];
  const mg = (jid, x, y, k, flip = false, weapon = 'spear', o = {}) => { const v = Math.abs(Math.round(x)); return jawan(jid, x, y, k, flip, 'dogra', weapon, { coat: MCOAT[v % 3], capCol: MCAP[(v + 2) % 3], ...o }); };
  const ranks = (pre, rows, make) => rows.map(([y, k, x0, n, dx], r) => [...Array(n)].map((_, i) => make(`${pre}${r}-${i}`, r1(x0 + i * dx), y, k, i, r)).join('')).join('');
  // the arm that puts a hand on world (tx, ty): the figure stands at (X, Y) with scale s, its upper body lowered by dy (seated 230, kneeling 120)
  const reach = (side, X, Y, s, dy, tx, ty, flip = false, item) => { const a = ik(SH[side], [(flip ? -(tx - X) : tx - X) / s, (ty - Y) / s - dy], (p, q) => p[1] > q[1]); return item ? [...a, item] : a; };
  const chest = (side, o = {}) => ik(SH[side], [side === 'R' ? -14 : 14, o.y ?? -380], (p, q) => (side === 'R' ? p[0] > q[0] : p[0] < q[0]));
  const write = (sel, t, d) => `tl.fromTo('${sel}', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: ${d}, ease: 'none', immediateRender: true }, ${r2(t)});`;
  const flame = (sel, t0, t1) => `flick('${sel}', ${r2(t0)}, ${r2(t1 - t0)}); tl.fromTo('${sel} .lmp', { opacity: 0.8 }, { opacity: 1, duration: 0.2, yoyo: true, repeat: ${Math.max(1, Math.floor((t1 - t0) / 0.2))}, ease: 'sine.inOut', immediateRender: false }, ${r2(t0)});`;
  const dust = (t0, t1, col = '#ffe6a8', n = 22) => snow(S, { n, r: [1.5, 3.2], speed: -28, wind: 10, col, op: [0.3, 0.8], t0, t1, fin: 0.25, fout: 0.25 });
  // low drifting mist, only while its shot is up (kit drift() runs the whole scene): soft ellipses sliding across the screen
  const mist = (y0, rgb, a, n, t0, t1) => {
    for (let i = 0; i < n; i++) {
      const mid = `${Z}-ms${S.fx++}`;
      S.defs += `<radialGradient id="${mid}-g"><stop offset="0" stop-color="rgb(${rgb})" stop-opacity="${a}"/><stop offset="1" stop-color="rgb(${rgb})" stop-opacity="0"/></radialGradient>`;
      S.over += `      <ellipse id="${mid}" cx="${r1(S.R() * 1080)}" cy="${r1(y0 + i * 100 + S.R() * 70)}" rx="${r1(700 + S.R() * 500)}" ry="${r1(90 + S.R() * 50)}" fill="url(#${mid}-g)" opacity="0" pointer-events="none"/>\n`;
      S.J(`tl.fromTo('#${mid}', { x: ${r1(-160 - S.R() * 120)} }, { x: ${r1(180 + S.R() * 160)}, duration: ${r2(t1 - t0)}, ease: 'none', immediateRender: false }, ${r2(t0)}); tl.fromTo('#${mid}', { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, ${r2(t0)}); tl.to('#${mid}', { opacity: 0, duration: 0.3 }, ${r2(t1 - 0.3)});`);
    }
  };
  // grass tufts and pebbles along a ground line (foreground life)
  const tufts = (seed, y, n, x0 = -60, x1 = 1140, col = '#4a6a3a', col2 = '#7a9a52') => {
    const R = (() => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    let o = '';
    for (let i = 0; i < n; i++) {
      const x = r1(x0 + R() * (x1 - x0)), yy = r1(y + R() * 70), h = 24 + R() * 30;
      o += `<path d="M${x - 12},${yy} Q${x - 10},${r1(yy - h)} ${x - 18},${r1(yy - h - 6)} M${x},${yy} Q${x + 2},${r1(yy - h - 12)} ${x - 4},${r1(yy - h - 22)} M${x + 12},${yy} Q${x + 10},${r1(yy - h)} ${x + 20},${r1(yy - h - 4)}" stroke="${i % 2 ? col : col2}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
      if (i % 4 === 0) o += `<ellipse cx="${r1(x + 40)}" cy="${yy + 4}" rx="${r1(10 + R() * 12)}" ry="7" fill="#7a7468" class="ol" style="stroke-width:3"/>`;
    }
    return o;
  };

  // =============================================================== A: the Nishan Sahib in the wind
  const tj = r2(w('झुके') - 0.12);
  const A = shot(S, 'A', 0, tB, { cam: [1.04, 540, 1190], layers: [
    [0, `${sky(id('skyA'), ['#10162c', '#34305a', '#c0604a', '#f4b068'])}<circle cx="640" cy="1320" r="720" fill="url(#glowGold)" opacity="0.42"/>
      <g id="${id('a-cl1')}">${cloudBank(-300, 1400, 640, 150, 10, 31, '#2a2646', '#5a4a78', 100, 200)}</g>
      <g id="${id('a-cl2')}">${cloudBank(-400, 1500, 960, 120, 11, 32, '#3a2c52', '#8a5a78', 90, 170)}</g>
      <g id="${id('a-cl3')}">${cloudBank(-200, 1300, 1230, 80, 9, 33, '#6a3a5a', '#d88a6a', 70, 130)}</g>`],
    [0.3, peaks(41, 1350, { rock: '#2e2a4a', shade: '#1e1b36', line: 0, hMin: 120, hMax: 340, n: 7 })],
    [0.6, `${field(42, 1460, '#38283e', { amp: 36 })}${peaks(44, 1520, { rock: '#3a2c42', shade: '#2a2030', line: 0, hMin: 60, hMax: 150, n: 8 })}${field(45, 1560, '#42302e', { amp: 24 })}`],
    [1, `${field(43, 1660, '#4a3430', { amp: 20 })}${rocks(46, [[110, 1700, 0.5], [970, 1706, 0.55], [820, 1690, 0.35]], '#2e2430', false)}${tufts(13, 1850, 14, -40, 1120, '#3a2a28', '#6a4a40')}
      ${nishanSahib(id('a-ns'), 540, 1700, 1.15)}
      ${kh(id('a-j1'), 180, 1712, 0.98, false, 'spear')}${kh(id('a-j2'), 900, 1716, 0.98, true, 'spear')}${kh(id('a-j3'), 640, 1738, 1.05, false, 'none')}
      ${man(id('a-w1'), { ...KC, cloak: '#2a3a6a' }, 'man', 1.7, { X: 370, Y: 1800, arms: P.swordDown(), ex: { e: 'O', m: 'N' } })}
      ${man(id('a-w2'), { ...KW, cloak: '#8a3a2a', cloakHi: '#c8704a' }, 'man', 1.7, { X: 740, Y: 1806, flip: true, arms: P.swordDown(), ex: { e: 'O', m: 'N' } })}`],
    [1.3, rocks(47, [[-40, 1930, 1.5], [1130, 1920, 1.6]], '#241c28', false)],
  ] });
  cam(A, 0, tB, [1.17, 540, 1240], 'none');
  snow(S, { n: 46, r: [2, 4.5], speed: 40, wind: 1300, streak: 90, col: '#e0b890', op: [0.2, 0.55], t0: 0, t1: tB, fout: 0.4 });
  snow(S, { n: 22, r: [3, 6], speed: 90, wind: 1500, streak: 130, col: '#c8a888', op: [0.15, 0.4], t0: 0, t1: tB, fout: 0.4 });
  S.J(`wave('#${id('a-ns-flag')}', 0, ${tB}, 12, 0.28); cloak('#${id('a-w1')}', 0, ${tB}, 8); cloak('#${id('a-w2')}', 0, ${tB}, 8);
    move('#${id('a-cl1')}', 0, ${tB}, { x: 70 }, { x: -70 }); move('#${id('a-cl2')}', 0, ${tB}, { x: -50 }, { x: 60 }); move('#${id('a-cl3')}', 0, ${tB}, { x: 40 }, { x: -40 });
    blink('#${id('a-w1')}', 1.4); blink('#${id('a-w2')}', 2.2); brow('#${id('a-w1')}', 1.0, 8, 0.4); brow('#${id('a-w2')}', 1.0, 8, 0.4);`);
  title(S, 't1', tj, r2(tB - tj - 0.1), 'झुके नहीं', { top: 310, size: 118 });
  sfx(S, 'stormBed', 0, 0.3, { len: 4.0, fout: 0.7 }); sfx(S, 'swell', r2(tj - 0.3), 0.3, { len: 1.8, fout: 0.5 });

  // =============================================================== the lamplit tent: shared pieces
  const hdrY = 1580 - 280 + 96;
  // =============================================================== B: the pen and the scroll
  const B = shot(S, 'B', tB, tC, { cam: [1.0, 600, 1380], layers: [
    [0, `${sky(id('skyB'), ['#080c1e', '#141c40', '#2a2a58'])}${stars(70, 5, 1300)}`],
    [0.3, `${tentRoom(id('b-wall'), { hole: [170, 390, 560] })}<circle cx="900" cy="1050" r="820" fill="url(#lampG)" opacity="0.7"/>`],
    [0.45, kh(id('b-co'), 280, 1590, 1.9, false, 'spear')],
    [0.6, deskTop(id('b-desk'), 1290, { rx: 60, rw: 960 })],
    [1, `${scrollSheet(id('b-sc'), { x: 540, y: 1580, w: 880, h: 560, lines: 6, head: true, seed: 21, rot: -2 })}
      <g id="${id('b-penw')}">${reedPen(id('b-pen'), 754, hdrY, 1.0, 18)}</g>
      ${lamp(940, 1345, 2.3)}<g id="${id('b-lamp')}"></g>
      <g id="${id('b-moth')}"><path d="M-9,0 Q-4,-10 0,0 Q4,-10 9,0 Q4,6 0,2 Q-4,6 -9,0 Z" fill="#e8dcc0" class="ol" style="stroke-width:2" transform="translate(940,1130)"/></g>
      ${glints(S, [[430, 1380, 0.8], [640, 1415, 0.7], [560, 1450, 0.6]], tB + 0.5, tC)}`],
  ] });
  cam(B, tB, dur('B'), [1.28, 560, 1470], 'none');
  S.J(`${write(`#${id('b-sc-hd1')}`, tB + 0.1, 0.55)}${write(`#${id('b-sc-hd2')}`, tB + 0.65, 0.3)}${write(`#${id('b-sc-l0')}`, tB + 0.95, 0.4)}
    ${[1, 2, 3, 4, 5].map((i) => write(`#${id(`b-sc-l${i}`)}`, tB + 0.95 + i * 0.1, 0.5)).join('')}
    tl.fromTo('#${id('b-sc-hd')} rect', { opacity: 0 }, { opacity: 1, duration: 0.2, immediateRender: true }, ${r2(tB + 0.05)});
    tl.to('#${id('b-penw')}', { keyframes: [{ x: -428, y: 0, duration: 0.55, ease: 'none' }, { x: -20, y: 42, duration: 0.07 }, { x: -408, y: 42, duration: 0.23, ease: 'none' }, { x: 146, y: 104, duration: 0.06 }, { x: -450, y: 104, duration: 0.4, ease: 'none' }, { x: -430, y: 90, duration: 0.3 }] }, ${r2(tB + 0.1)});
    ${flame(`#${id('b-lamp')}`, tB, tC)}
    tl.to('#${id('b-moth')}', { keyframes: [{ x: 70, y: -40, duration: 0.3 }, { x: 10, y: -80, duration: 0.3 }, { x: -50, y: -30, duration: 0.3 }, { x: 20, y: 20, duration: 0.3 }, { x: 80, y: -50, duration: 0.3 }, { x: 0, y: -90, duration: 0.3 }] }, ${r2(tB)});
    blink('#${id('b-co')}', ${r2(tB + 1.1)});`);
  fog(S, tB, 250, 1150, '#f2dcb0');
  kw(S, 'k1', r2(tB + 0.12), 1.5, 'फ़ारसी में ख़त', { top: 300, size: 78 });
  sfx(S, 'whoosh', r2(tB - 0.15), 0.25, { len: 0.6 }); sfx(S, 'swell', r2(tB + 0.3), 0.25, { len: 1.6, fout: 0.5 });

  // =============================================================== C: the letter rolled and sealed
  const sC = FIG('man', 1.9), hxC = [380, 700], hyC = r1(1810 - 300 * sC - 12);
  const C = shot(S, 'C', tC, tD, { cam: [1.0, 540, 1400], layers: [
    [0, `${tentRoom(id('c-wall'), { poleX: 40 })}<circle cx="850" cy="1000" r="700" fill="url(#lampG)" opacity="0.6"/>`],
    [0.6, `<rect x="-900" y="2056" width="2900" height="1200" fill="#2e1612"/>${rug(id('c-rug'), -200, 1300, 1660, 2060)}${lampStand(id('c-ls'), 920, 1700, 1.45)}`],
    [1, `${man(id('c-co'), KW, 'man', 1.9, { X: hxC[0], Y: 1810, arms: P.offer(), ex: { e: 'O', m: 'N' } })}
      ${man(id('c-me'), KC, 'man', 1.9, { X: hxC[1], Y: 1815, flip: true, arms: P.offer(), ex: { e: 'O', m: 'N' } })}
      <g id="${id('c-scw')}">${rolledScroll(id('c-sc'), { x: hxC[0], y: hyC, len: 190, r: 24 })}${glints(S, [[hxC[0] + 38, hyC - 8, 0.7]], tC + 0.3, tD)}</g>`],
  ] });
  cam(C, tC, dur('C'), [1.2, 540, 1500], 'none');
  S.J(`tl.to('#${id('c-scw')}', { keyframes: [{ x: 160, y: -46, duration: 0.24, ease: 'power1.out' }, { x: 320, y: 5, duration: 0.24, ease: 'power1.in' }] }, ${r2(tC + 0.55)});
    nod('#${id('c-me')}', ${r2(tC + 0.75)}, 0, 18, 0.28); nod('#${id('c-me')}', ${r2(tC + 1.35)}, 18, 0, 0.3); cloak('#${id('c-me')}', ${tC}, ${dur('C')}, 6);
    blink('#${id('c-co')}', ${r2(tC + 0.4)}); face('#${id('c-me')}', ${r2(tC + 0.75)}, 'C'); face('#${id('c-me')}', ${r2(tC + 1.4)}, 'O');
    ${flame(`#${id('c-ls')}`, tC, tD)}`);
  whip(S, tC, B, C, 'x', 1);
  kw(S, 'k2', r2(tC + 0.08), 1.78, 'औरंगज़ेब को एक ख़त', { top: 300, size: 74 });
  sfx(S, 'thud', r2(tC + 0.62), 0.35, { len: 0.5 }); sfx(S, 'bell', r2(tC + 0.8), 0.25, { len: 1.1, fout: 0.5 });

  // =============================================================== D: the name blazing on the scroll
  const D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 1330], layers: [
    [0, `<rect x="-900" y="-1400" width="2900" height="4200" fill="#120a12"/>${rays(id('d-ray'), 540, 1540, 22, 2300, '#ffd060', 0.17)}<circle cx="540" cy="1500" r="760" fill="url(#glowGold)" opacity="0.55"/>`],
    [0.6, `${man(id('d-w1'), KB, 'man', 1.8, { X: 270, Y: 1520, arms: P.rest(), ex: { e: 'W', m: 'N' } })}${man(id('d-w2'), KW, 'man', 1.8, { X: 810, Y: 1520, flip: true, arms: P.rest(), ex: { e: 'W', m: 'N' } })}`],
    [0.8, deskTop(id('d-desk'), 1290, { rx: 70, rw: 940 })],
    [1, `${scrollSheet(id('d-sc'), { x: 540, y: 1590, w: 860, h: 500, lines: 2, seed: 31, ttl: true })}${burst(S, 540, 1590, tD + 0.45, 420, 'glowGold', 0.9)}
      ${lamp(100, 1380, 1.9)}${lamp(980, 1380, 1.9)}<g id="${id('d-l1')}"></g>`],
  ] });
  cam(D, tD, dur('D'), [1.17, 540, 1420], 'none');
  weather.gold(S, { t0: tD, t1: tE, n: 34, fin: 0.2, fout: 0.2 });
  S.J(`rot('#${id('d-ray')}', ${tD}, 0, 9, ${dur('D')}, 'none');
    tl.fromTo('#${id('d-sc')}', { scaleX: 0.25, transformOrigin: '50% 50%' }, { scaleX: 1, duration: 0.35, ease: 'power2.out', immediateRender: true }, ${tD});
    tl.fromTo('#${id('d-sc-ttl')}', { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.in', immediateRender: true }, ${r2(tD + 0.3)});
    tl.fromTo('#${id('d-sc-ttl')}', { scale: 1.12, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.5, ease: 'power2.out', immediateRender: false }, ${r2(tD + 0.45)});
    ${write(`#${id('d-sc-l0')}`, tD + 0.2, 0.3)}${write(`#${id('d-sc-l1')}`, tD + 0.25, 0.3)}
    blink('#${id('d-w1')}', ${r2(tD + 1.2)}); brow('#${id('d-w1')}', ${r2(tD + 0.5)}, -10, 0.2); brow('#${id('d-w2')}', ${r2(tD + 0.5)}, -10, 0.2);`);
  goldIn(S, r2(tD + 0.45), 0.55, 0.18, 0.7);
  whip(S, tD, C, D, 'x', -1);
  title(S, 't2', r2(tD + 0.25), 1.45, 'ज़फ़रनामा', { top: 300, size: 128 });
  sfx(S, 'swell', tD, 0.3, { len: 1.6, fout: 0.4 }); sfx(S, 'impact', r2(tD + 0.45), 0.45, { len: 1.4, fout: 0.5 });

  // =============================================================== E: the letter of victory and the flag
  const E = shot(S, 'E', tE, tF, { cam: [1.1, 540, 1290], layers: [
    [0, `${sky(id('skyE'), ['#080c1e', '#1a2250', '#5a3a58'])}${stars(90, 9, 1150)}${rays(id('e-ray'), 540, 1380, 26, 2200, '#ffd870', 0.2)}<circle cx="540" cy="1380" r="620" fill="url(#glowGold)" opacity="0.5"/>`],
    [0.4, peaks(61, 1500, { rock: '#1c1a34', shade: '#12102a', line: 0, hMin: 100, hMax: 280, n: 7 })],
    [0.8, `${field(62, 1560, '#2a2038', { amp: 24 })}${nishanSahib(id('e-ns'), 540, 1540, 1.0)}`],
    [1, `${field(63, 1700, '#34283a', { amp: 18 })}
      ${ranks(id('e-rk'), [[1800, 1.2, 60, 3, 120], [1830, 1.25, 700, 3, 120]], (jid, x, y, k, i) => kh(jid, x, y + (i % 2) * 14, k, x > 540, 'none'))}
      ${ranks(id('e-rk2'), [[1760, 1.1, 30, 1, 0], [1766, 1.1, 1020, 1, 0]], (jid, x, y, k) => kh(jid, x, y, k, x > 540, 'none'))}`],
    [1.15, `<g id="${id('e-scw')}">${scrollSheet(id('e-sc'), { x: 540, y: 1270, w: 520, h: 330, lines: 4, seed: 41 })}</g>`],
  ] });
  cam(E, tE, dur('E'), [1.0, 540, 1170], 'none');
  weather.gold(S, { t0: tE, t1: tF, n: 30, fin: 0.3, fout: 0.3 });
  S.J(`rot('#${id('e-ray')}', ${tE}, 0, 10, ${dur('E')}, 'none');
    tl.fromTo('#${id('e-scw')}', { y: 190, scale: 0.6, transformOrigin: '540px 1270px' }, { y: 0, scale: 1, duration: 0.95, ease: 'power2.out', immediateRender: true }, ${r2(tE + 0.1)});
    tl.fromTo('#${id('e-ns-flag')} > path', { scaleX: 0.06, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.9, ease: 'back.out(1.3)', immediateRender: true }, ${r2(tE + 0.35)});
    wave('#${id('e-ns-flag')}', ${r2(tE + 1.3)}, ${r2(dur('E') - 1.3)}, 9, 0.4);
    cheer('#${id('e-rk0-0')}', ${r2(tE + 0.9)}, 0.5); cheer('#${id('e-rk0-1')}', ${r2(tE + 0.95)}, 0.5); cheer('#${id('e-rk0-2')}', ${r2(tE + 1.0)}, 0.5);
    cheer('#${id('e-rk1-0')}', ${r2(tE + 0.92)}, 0.5); cheer('#${id('e-rk1-1')}', ${r2(tE + 0.97)}, 0.5); cheer('#${id('e-rk1-2')}', ${r2(tE + 1.02)}, 0.5);
    cheer('#${id('e-rk20-0')}', ${r2(tE + 0.9)}, 0.5); cheer('#${id('e-rk21-0')}', ${r2(tE + 0.95)}, 0.5);`);
  goldIn(S, r2(tE + 0.5), 0.4, 0.15, 0.6);
  fog(S, tE, 540, 1400, '#f6e2b0');
  title(S, 't3', r2(tE + 0.25), 2.1, 'जीत की चिट्ठी', { top: 300, size: 112 });
  sfx(S, 'swell', r2(tE + 0.1), 0.3, { len: 2.2, fout: 0.5 }); sfx(S, 'drum', r2(tE + 0.45), 0.35, { len: 1.2, fout: 0.4 }); sfx(S, 'impact', r2(tE + 0.5), 0.4, { len: 1.2, fout: 0.4 });

  // =============================================================== F: the lines of script, close
  const lnY = (i) => 1500 + (-320 + 78 + (i * ((320 - 76) - (-320 + 78))) / 5);
  const F = shot(S, 'F', tF, tG, { cam: [1.0, 540, 1330], layers: [
    [0, `<rect x="-900" y="-1400" width="2900" height="4200" fill="#0c0810"/><circle cx="150" cy="1000" r="760" fill="url(#lampG)" opacity="0.65"/>`],
    [0.6, man(id('f-rd'), KB, 'man', 1.5, { X: 150, Y: 1400, arms: P.rest(), ex: { e: 'O', m: 'N' } })],
    [0.8, deskTop(id('f-desk'), 1230, { rx: -40, rw: 1160 })],
    [1, `${scrollSheet(id('f-sc'), { x: 560, y: 1500, w: 1100, h: 640, lines: 6, seed: 33 })}
      <ellipse id="${id('f-ptr')}" cx="560" cy="${r1(lnY(0) - 10)}" rx="600" ry="52" fill="url(#glowGold)" opacity="0"/>
      <rect id="${id('f-ptr2')}" x="-60" y="${r1(lnY(0) + 12)}" width="1240" height="6" rx="3" fill="#fff3c0" opacity="0"/>
      ${lamp(1010, 1360, 1.6)}<g id="${id('f-lamp')}"></g>`],
  ] });
  truckSet(F, -90, 0); truck(F, tF, dur('F'), 180, 0, 'none'); cam(F, tF, dur('F'), [1.08, 540, 1350], 'none');
  dust(tF, tG, '#ffe6a8', 18);
  S.J(`tl.to('#${id('f-ptr')}', { keyframes: [${[0, 1, 2, 3, 4, 5].map((i) => `{ y: ${r1(lnY(i) - lnY(0))}, opacity: 0.85, duration: ${i ? 0.2 : 0.12}, ease: 'sine.inOut' }`).join(', ')}] }, ${r2(tF + 0.1)});
    tl.to('#${id('f-ptr2')}', { keyframes: [${[0, 1, 2, 3, 4, 5].map((i) => `{ y: ${r1(lnY(i) - lnY(0))}, opacity: 0.9, duration: ${i ? 0.2 : 0.12}, ease: 'sine.inOut' }`).join(', ')}] }, ${r2(tF + 0.1)});
    ${flame(`#${id('f-lamp')}`, tF, tG)} nod('#${id('f-rd')}', ${r2(tF + 0.2)}, 0, 8, 0.4); blink('#${id('f-rd')}', ${r2(tF + 0.9)});`);
  whip(S, tF, E, F, 'x', 1);
  kw(S, 'k3', r2(tF + 0.08), 1.42, 'साफ़ लिखा था', { top: 300, size: 78 });
  sfx(S, 'whoosh', r2(tF - 0.1), 0.25, { len: 0.6 }); sfx(S, 'deep', r2(tF + 0.1), 0.3, { len: 1.4, fout: 0.4 });

  // =============================================================== G: the oath on the low table
  const tY = 1800 - 150, yS = tY - 28;
  const sG = FIG('man', 1.9), eY = 1685;
  const G = shot(S, 'G', tG, tH, { cam: [1.0, 540, 1470], layers: [
    [0, `${tentRoom(id('g-wall'), { poleX: 40 })}<circle cx="540" cy="1100" r="780" fill="url(#lampG)" opacity="0.55"/>`],
    [0.5, `<rect x="-900" y="2056" width="2900" height="1200" fill="#2e1612"/>${rug(id('g-rug'), -200, 1300, 1660, 2060)}`],
    [0.8, `${man(id('g-qz'), ME, 'man', 1.5, { X: 540, Y: 1700, arms: { R: P.bless().R, L: P.rest().L }, ex: { e: 'O', m: 'N' } })}
      ${man(id('g-e1'), MA, 'man', 1.9, { X: 330, Y: eY, pose: 'seated', arms: { R: reach('R', 330, eY, sG, 230, 478, 1508), L: chest('L', { y: -392 }) }, ex: { e: 'O', m: 'N' } })}
      ${man(id('g-e2'), MC, 'man', 1.9, { X: 750, Y: eY, pose: 'seated', arms: { L: reach('L', 750, eY, sG, 230, 602, 1508), R: chest('R', { y: -392 }) }, ex: { e: 'O', m: 'N' } })}`],
    [1, `${lowTable(id('g-tb'), 540, 1800, 680, 150)}${holyBook(id('g-bk'), 540, yS, 0.72)}
      <g transform="translate(300,${yS + 8}) scale(1,0.4)">${scrollSheet(id('g-os'), { x: 0, y: 0, w: 300, h: 200, lines: 4, seed: 77 })}</g>
      ${waxSeal(id('g-sl'), 330, yS + 26, 17, { state: 'whole', seed: 3 })}
      ${lamp(800, yS - 8, 1.4)}<g id="${id('g-lamp')}"></g>`],
  ] });
  cam(G, tG, dur('G'), [1.22, 540, 1560], 'none');
  S.J(`${flame(`#${id('g-lamp')}`, tG, tH)}
    nod('#${id('g-e1')}', ${r2(tG + 0.8)}, 0, 10, 0.3); nod('#${id('g-e2')}', ${r2(tG + 0.85)}, 0, 10, 0.3); nod('#${id('g-e1')}', ${r2(tG + 1.4)}, 10, 0, 0.3); nod('#${id('g-e2')}', ${r2(tG + 1.45)}, 10, 0, 0.3);
    face('#${id('g-e1')}', ${r2(tG + 0.8)}, 'C', 'N'); face('#${id('g-e2')}', ${r2(tG + 0.85)}, 'C', 'N'); face('#${id('g-e1')}', ${r2(tG + 1.5)}, 'O', 'N'); face('#${id('g-e2')}', ${r2(tG + 1.55)}, 'O', 'N');
    tl.fromTo('#${id('g-sl')}', { scale: 1.8, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.18, ease: 'power3.in', immediateRender: true }, ${r2(tG + 1.15)});`);
  fog(S, tG, 540, 1300, '#f2dcb0');
  kw(S, 'k4', r2(tG + 0.1), 1.55, 'क़ुरान की क़सम', { top: 300, size: 78 });
  sfx(S, 'thud', r2(tG + 0.85), 0.35, { len: 0.5 }); sfx(S, 'bell', r2(tG + 1.1), 0.25, { len: 1.0, fout: 0.4 });

  // =============================================================== H: the envoys walk out into the dark
  const sH = FIG('man', 1.8);
  const H = shot(S, 'H', tH, tI, { cam: [1.0, 520, 1470], layers: [
    [0, `${sky(id('skyH'), ['#060a1c', '#101a40', '#2a2a58'])}${stars(70, 8, 1400)}`],
    [0.3, `${tentRoom(id('h-wall'), { hole: [700, 980, 520] })}<circle cx="300" cy="1100" r="760" fill="url(#lampG)" opacity="0.5"/>`],
    [0.6, `<rect x="-900" y="2056" width="2900" height="1200" fill="#2e1612"/>${rug(id('h-rug'), -200, 1300, 1670, 2060)}${lowTable(id('h-tb'), 260, 1790, 480, 150)}
      <g transform="translate(260,${1790 - 150 - 30 + 8}) scale(1,0.4)">${scrollSheet(id('h-os'), { x: 0, y: 0, w: 260, h: 180, lines: 4, seed: 77 })}</g>
      ${lamp(380, 1790 - 150 - 36, 1.4)}<g id="${id('h-lamp')}"></g>`],
    [1, `<g id="${id('h-e1w')}">${man(id('h-e1'), MA, 'man', 1.8, { X: 520, Y: 1780, arms: P.rest(), ex: { e: 'O', m: 'N' } })}</g>
      <g id="${id('h-e2w')}">${man(id('h-e2'), MC, 'man', 1.8, { X: 650, Y: 1790, arms: P.rest(), ex: { e: 'O', m: 'N' } })}</g>`],
  ] });
  truck(H, tH, dur('H'), 130, 0, 'none'); cam(H, tH, dur('H'), [1.08, 560, 1480], 'none');
  dust(tH, tI, '#cfd8ff', 16);
  S.J(`move('#${id('h-e1w')}', ${r2(tH + 0.1)}, ${r2(dur('H') - 0.25)}, { x: 0 }, { x: 330 }, 'none'); move('#${id('h-e2w')}', ${r2(tH + 0.1)}, ${r2(dur('H') - 0.25)}, { x: 0 }, { x: 310 }, 'none');
    jogT('#${id('h-e1')}', ${r2(tH + 0.1)}, ${r2(dur('H') - 0.25)}, 0.4, 13); jogT('#${id('h-e2')}', ${r2(tH + 0.14)}, ${r2(dur('H') - 0.25)}, 0.4, 13);
    ${flame(`#${id('h-lamp')}`, tH, tI)}
    tl.fromTo('#${id('h-wall-dl')}', { skewX: -3 }, { skewX: 3, duration: 0.5, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, ${tH});
    tl.fromTo('#${id('h-wall-dr')}', { skewX: 3 }, { skewX: -3, duration: 0.5, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, ${tH});`);
  whip(S, tH, G, H, 'x', -1);
  kw(S, 'k5', r2(tH + 0.12), 1.3, 'वादा तोड़ा', { top: 300, size: 84 });
  sfx(S, 'deep', tH, 0.3, { len: 1.5, fout: 0.4 }); sfx(S, 'whoosh', r2(tH + 0.2), 0.2, { len: 0.6 });

  // =============================================================== I: the cracked seal falls into the sand
  const sI = FIG('man', 1.7);
  const tFall = r2(tI + 0.75);
  const ripples = [...Array(14)].map((_, i) => `<path d="M${-200 + i * 160 + (i % 3) * 40},${1700 + (i % 5) * 46} q60,-12 120,0" stroke="#b88e58" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.7"/>`).join('');
  const I = shot(S, 'I', tI, tJ, { cam: [1.0, 540, 1560], layers: [
    [0, `${sky(id('skyI'), ['#2a2448', '#8a4a5a', '#e0985a', '#f4c07a'])}<circle cx="700" cy="1300" r="640" fill="url(#glowGold)" opacity="0.4"/>`],
    [0.4, `${peaks(71, 1420, { rock: '#8a5a62', shade: '#6a4450', line: 0, hMin: 60, hMax: 190, n: 8 })}${field(72, 1470, '#c89a68', { amp: 30 })}`],
    [0.8, `${field(73, 1580, '#d8b078', { amp: 22 })}`],
    [1, `${field(74, 1680, '#e0bc84', { amp: 12 })}${ripples}
      ${lowTable(id('i-tb'), 400, 1780, 560, 150)}
      <g transform="translate(450,${1780 - 150 - 26}) scale(1,0.7)">${rolledScroll(id('i-sc'), { x: 0, y: 0, len: 300, r: 22, rot: 6 })}</g>
      ${lamp(280, 1780 - 150 - 34, 1.5)}<g id="${id('i-lamp')}"></g>
      ${man(id('i-by'), KB, 'man', 1.7, { X: 830, Y: 1800, arms: P.rest(), ex: { e: 'O', m: 'N' } })}
      ${tufts(41, 1900, 8, 100, 1000, '#9a7a48', '#c8a468')}
      <g id="${id('i-fall')}">${waxSeal(id('i-sl'), 640, 1610, 34, { state: 'cracked', seed: 9 })}</g>
      ${puff(S, 650, 1840, tFall, 0.9, 1.1, 'smokeG')}${puff(S, 700, 1846, r2(tFall + 0.1), 0.6, 0.9, 'smokeG')}`],
  ] });
  cam(I, tI, dur('I'), [1.42, 640, 1760], 'none');
  mist(1700, '235,205,150', 0.3, 3, tI, tJ);
  S.J(`tl.fromTo('#${id('i-fall')}', { y: 0 }, { y: 232, duration: 0.42, ease: 'power2.in', immediateRender: false }, ${tFall - 0.42});
    tl.to('#${id('i-fall')}', { y: 214, duration: 0.14, ease: 'power2.out' }, ${tFall}); tl.to('#${id('i-fall')}', { y: 232, duration: 0.14, ease: 'power2.in' }, ${r2(tFall + 0.14)});
    tl.fromTo('#${id('i-sl-a')}', { x: 0, rotation: 0, transformOrigin: '50% 50%' }, { x: -34, y: 4, rotation: -22, duration: 0.4, ease: 'power2.out', immediateRender: false }, ${r2(tFall + 0.02)});
    tl.fromTo('#${id('i-sl-b')}', { x: 0, rotation: 0, transformOrigin: '50% 50%' }, { x: 34, y: 2, rotation: 18, duration: 0.4, ease: 'power2.out', immediateRender: false }, ${r2(tFall + 0.02)});
    tl.fromTo('#${id('i-lamp')}', { opacity: 1 }, { opacity: 0.4, duration: 1.2, immediateRender: false }, ${r2(tFall)});
    ${flame(`#${id('i-lamp')}`, tI, tJ)} brow('#${id('i-by')}', ${r2(tFall)}, -12, 0.2); face('#${id('i-by')}', ${r2(tFall)}, 'W', 'C'); blink('#${id('i-by')}', ${r2(tI + 0.4)}, 'O');`);
  fog(S, tI, 600, 1500, '#f2dcb8');
  kw(S, 'k6', r2(tI + 0.2), 1.9, 'कोई भरोसा नहीं', { top: 300, size: 80 });
  sfx(S, 'snap', tFall, 0.5, { len: 0.8, fout: 0.3 }); sfx(S, 'deep', r2(tI + 0.2), 0.3, { len: 2.2, fout: 0.6 });

  // =============================================================== J: Chamkaur and the Mughal command at dawn
  const hillJ = hillock(id('j-hill'), -260, 860, 1330, 1520, '#8a6a52', '#b08a68');
  const hillC = hillock(id('j-hc'), 430, 1130, 1580, 1720, '#9a7852', '#c09a68');
  const garhi = `${hillJ.svg}${footing(hillJ.profile, 40, 560, 1334, { wall: '#946a44', dark: '#6a4a2a', ledge: 10, id: id('j-fp') })}${fortJamrud(id('j-fort'), 300, 1334, 0.52)}${nishanSahib(id('j-ns'), 300, 1040, 0.33)}
    ${akaliThrong(150, 460, 1142, 1, 62, '#2a2030', '#c9ccd6')}${contactShadow(300, 1336, 540)}`;
  const guards = `${ranks(id('j-gl'), [[1618, 0.78, 462, 3, 48]], (jid, x, y, k, i) => mg(jid, x, y + (i % 2) * 8, k, false, i % 2 ? 'spear' : 'musket'))}
    ${ranks(id('j-gr'), [[1620, 0.78, 985, 2, 46]], (jid, x, y, k, i) => mg(jid, x, y + (i % 2) * 8, k, true, i % 2 ? 'musket' : 'spear'))}
    ${mg(id('j-g5'), 612, 1656, 0.86, false, 'spear')}${mg(id('j-g6'), 950, 1658, 0.86, true, 'spear')}`;
  const J = shot(S, 'J', tJ, tK, { cam: [1.06, 540, 1480], layers: [
    [0, `${sky(id('skyJ'), ['#2e2a5a', '#a85a7a', '#f09a6a', '#ffe0a0'])}${rays(id('j-ray'), 800, 1190, 20, 2200, '#fff0c0', 0.12)}${sun(800, 1190, 90)}
      <g id="${id('j-cl')}">${cloudBank(-200, 1300, 760, 90, 9, 51, '#8a5a7a', '#f0a888', 80, 160)}</g>
      ${bird(id('j-b1'), 160, 600, 1.0)}${bird(id('j-b2'), 280, 660, 0.8)}${bird(id('j-b3'), 90, 720, 0.7)}${bird(id('j-b4'), 360, 580, 0.9)}`],
    [0.3, peaks(81, 1320, { rock: '#8a6a84', shade: '#6a5068', line: 0, hMin: 70, hMax: 250, n: 8 })],
    [0.55, `${field(82, 1430, '#8a6a52', { amp: 16 })}${garhi}`],
    [0.9, `${field(84, 1700, '#9a7852', { amp: 10 })}${hillC.svg}${footing(hillC.profile, 480, 1080, 1584, { wall: '#8a6a44', dark: '#6a4a2a', ledge: 8, id: id('j-fp2') })}
      ${tent(790, 1584, 0.85, '#d8c8a0', '#2f6a4a', false, id('j-tent'))}${banner(id('j-bn'), 985, 1584, 0.6, true, '#2f7f6f', '#f2c230')}${guards}
      ${sawar(id('j-s1'), 560, 1780, 0.5, false, 'dogra', 'spear')}${sawar(id('j-s2'), 380, 1800, 0.55, false, 'dogra', 'sword')}`],
    [1.3, `${rocks(83, [[-30, 1950, 1.5], [1120, 1960, 1.5]], '#5a4438', false)}`],
  ] });
  truck(J, tJ, dur('J'), 0, -170, 'power1.inOut'); cam(J, tJ, dur('J'), [1.0, 540, 1470], 'none');
  snow(S, { n: 22, r: [2, 4], speed: 30, wind: 500, streak: 60, col: '#e8c8a0', op: [0.15, 0.4], t0: tJ, t1: tK, fin: 0.3, fout: 0.3 });
  S.J(`wave('#${id('j-bn-flag')}', ${tJ}, ${dur('J')}, 8, 0.4); wave('#${id('j-ns-flag')}', ${tJ}, ${dur('J')}, 9, 0.35); rot('#${id('j-ray')}', ${tJ}, 0, 7, ${dur('J')}, 'none');
    ${[1, 2, 3, 4].map((i) => `move('#${id(`j-b${i}`)}', ${r2(tJ + (i - 1) * 0.12)}, ${r2(dur('J') - 0.1)}, { x: 0, y: 0 }, { x: ${520 + i * 60}, y: ${-30 - i * 12} }, 'none'); bob('#${id(`j-b${i}`)}', ${tJ}, ${dur('J')}, 8, 0.2);`).join('')}
    move('#${id('j-cl')}', ${tJ}, ${dur('J')}, { x: 40 }, { x: -40 }); ${[0, 1, 2, 3, 4, 5, 6].map((i) => `bob('#${id(`j-gl0-${i % 4}`)}', ${r2(tJ + i * 0.07)}, 0.4, 3, 0.35);`).join('')}`);
  whip(S, tJ, I, J, 'x', 1);
  title(S, 't4', r2(tJ + 0.12), 1.8, 'चमकौर', { top: 300, size: 132 });
  sfx(S, 'horn', r2(tJ + 0.1), 0.3, { len: 2.0, fout: 0.6 }); sfx(S, 'drum', r2(tJ + 0.2), 0.3, { len: 1.4, fout: 0.4 });

  // =============================================================== K: behind the wall
  const arrows = [[720, 0.0, 1.0], [880, 0.18, 0.9], [610, 0.34, 1.1], [980, 0.5, 0.85], [800, 0.7, 1.0], [680, 0.9, 0.95], [930, 1.1, 0.9]];
  const K = shot(S, 'K', tK, tL, { cam: [1.0, 540, 1500], layers: [
    [0, `${sky(id('skyK'), ['#5a7ab0', '#b0c8e0', '#f8e4c0'])}${sun(210, 960, 60)}<g id="${id('k-cl')}">${cloudBank(-300, 1400, 620, 90, 9, 61, '#e8eef6', '#ffffff', 80, 150)}</g>`],
    [0.3, peaks(91, 1330, { rock: '#8a9ab8', shade: '#6a7a98', line: 0, hMin: 60, hMax: 200, n: 8 })],
    [0.5, `${field(92, 1380, '#b0a078', { amp: 20 })}${akaliThrong(360, 940, 1372, 2, 46, '#2a3a6a', '#c9ccd6')}${mudWall(id('k-fw'), 640, 1424, 760, 34)}${nishanSahib(id('k-ns'), 640, 1420, 0.42)}`],
    [0.8, `<g>${arrows.map(([y, t0, k], i) => arrowFly(id(`k-ar${i}`), 1300, y, k, 180 + (i % 2 ? 4 : -3))).join('')}</g>`],
    [1, `${field(93, 1700, '#a08460', { amp: 16 })}${banner(id('k-bn'), 240, 1740, 0.7, false, '#2f7f6f', '#f2c230')}
      ${ranks(id('k-gd'), [[1790, 1.5, 120, 3, 130], [1796, 1.5, 800, 2, 130]], (jid, x, y, k, i) => mg(jid, x, y, k, i % 2 === 1, i % 2 ? 'musket' : 'spear', { fear: true }))}
      ${man(id('k-gen'), MA, 'man', 2.2, { X: 560, Y: 1780, pose: 'kneel', arms: P.rest(), ex: { e: 'W', m: 'C' } })}`],
    [1.15, `${mudWall(id('k-wall'), 540, 1840, 1240, 300)}${tufts(17, 1880, 14, -60, 1140, '#6a5a3a', '#9a8458')}${puff(S, 300, 1830, r2(tK + 0.4), 0.9, 1.2, 'smokeG')}${puff(S, 800, 1835, r2(tK + 1.1), 0.9, 1.2, 'smokeG')}${puff(S, 560, 1832, r2(tK + 1.7), 0.7, 1.2, 'smokeG')}`],
  ] });
  truck(K, tK, dur('K'), 140, 0, 'none'); cam(K, tK, dur('K'), [1.08, 560, 1500], 'none');
  S.J(`${arrows.map(([y, t0], i) => `tl.fromTo('#${id(`k-ar${i}`)}', { x: 0, y: 0 }, { x: -1900, y: ${i % 2 ? 70 : -40}, duration: 0.55, ease: 'none', immediateRender: false }, ${r2(tK + 0.1 + t0)});`).join('')}
    wave('#${id('k-bn-flag')}', ${tK}, ${dur('K')}, 8, 0.4); wave('#${id('k-ns-flag')}', ${tK}, ${dur('K')}, 8, 0.4); move('#${id('k-cl')}', ${tK}, ${dur('K')}, { x: 30 }, { x: -30 });
    ${[0, 1, 2, 3, 4].map((i) => `bob('#${id(`k-gd${i < 3 ? 0 : 1}-${i < 3 ? i : i - 3}`)}', ${r2(tK + 0.2 + i * 0.13)}, 0.5, 6, 0.22);`).join('')}
    nod('#${id('k-gen')}', ${r2(tK + 0.3)}, 0, 10, 0.3); nod('#${id('k-gen')}', ${r2(tK + 0.9)}, 10, -4, 0.3); brow('#${id('k-gen')}', ${r2(tK + 0.3)}, -12, 0.2); blink('#${id('k-gen')}', ${r2(tK + 1.5)}, 'W');`);
  gust(S, tK);
  kw(S, 'k7', r2(tK + 0.15), 1.7, 'दीवार के पीछे', { top: 300, size: 80, dark: true });
  sfx(S, 'whoosh', r2(tK - 0.1), 0.25, { len: 0.8, fout: 0.3 }); sfx(S, 'thud', r2(tK + 0.9), 0.3, { len: 0.5 });

  // =============================================================== L: the marked line on the wide table
  const sL = FIG('man', 2.0);
  const L = shot(S, 'L', tL, tM, { cam: [1.32, 640, 1450], layers: [
    [0, `${tentRoom(id('l-wall'), { poleX: 40 })}<circle cx="540" cy="1100" r="800" fill="url(#lampG)" opacity="0.55"/>`],
    [0.8, deskTop(id('l-desk'), 1280, { rx: -20, rw: 1120 })],
    [1, `${scrollSheet(id('l-sc'), { x: 540, y: 1580, w: 1000, h: 560, lines: 6, seed: 51, gold: 3, goldSpan: [0.12, 0.62] })}
      <ellipse id="${id('l-sw')}" cx="540" cy="1580" rx="420" ry="260" fill="url(#glowGold)" opacity="0"/>
      ${lamp(70, 1350, 2.0)}${lamp(1010, 1350, 2.0)}<g id="${id('l-lamp')}"></g>`],
    [1.2, man(id('l-co'), KW, 'man', 2.0, { X: 940, Y: 1860, arms: { R: P.rest().R, L: reach('L', 940, 1860, sL, 0, 690, 1626) }, ex: { e: 'O', m: 'N' } })],
  ] });
  cam(L, tL, dur('L'), [1.0, 540, 1380], 'none');
  dust(tL, tM, '#ffe6a8', 22);
  S.J(`${write(`#${id('l-sc-gll')}`, tL + 0.6, 1.0)} tl.fromTo('#${id('l-sc-gl')}', { opacity: 0 }, { opacity: 1, duration: 0.5, immediateRender: true }, ${r2(tL + 0.6)}); tl.fromTo('#${id('l-sc-gl')}', { opacity: 1 }, { opacity: 0.55, duration: 0.5, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, ${r2(tL + 1.6)});
    tl.fromTo('#${id('l-sw')}', { x: -420, opacity: 0.8 }, { x: 420, opacity: 0.8, duration: ${r2(dur('L') - 0.3)}, ease: 'sine.inOut', immediateRender: true }, ${r2(tL + 0.1)});
    ${flame(`#${id('l-lamp')}`, tL, tM)} blink('#${id('l-co')}', ${r2(tL + 1.1)}); nod('#${id('l-co')}', ${r2(tL + 0.5)}, 0, 7, 0.4);`);
  fog(S, tL, 540, 1400, '#f2dcb0');
  kw(S, 'k8', r2(tL + 0.2), 2.4, 'ख़त में दर्ज', { top: 300, size: 80 });
  sfx(S, 'swell', r2(tL + 0.2), 0.25, { len: 2.5, fout: 0.6 }); sfx(S, 'whoosh', r2(tL + 0.6), 0.2, { len: 0.7 });

  // =============================================================== M and N: the skyline of the empire and its long shadow
  const SKY_Y = 1300;
  const crowdToons = (pre) => [[190, 1700, 1.15, CY, false], [380, 1760, 1.3, CE, false], [560, 1710, 1.15, CY, false], [720, 1770, 1.3, CE, true], [890, 1705, 1.15, CY, true]]
    .map(([x, y, k, pal, fl], i) => man(id(`${pre}-c${i}`), pal, 'young', k, { X: x, Y: y, flip: fl, arms: P.rest(), ex: { e: pre === 'n' ? 'W' : 'O', m: 'N' } })).join('');
  const city = (pre, litW) => `${skyline(id(`${pre}-sk`), { x: 540, y: SKY_Y, k: 0.8, lit: litW })}${akaliFort(id(`${pre}-ft`), 540, SKY_Y + 24, 0.6)}<rect x="-100" y="${SKY_Y - 420}" width="1300" height="470" fill="#3a1438" opacity="0.28"/>
    ${banner(id(`${pre}-b1`), 150, SKY_Y - 120, 0.42, false, '#2f7f6f', '#f2c230')}${banner(id(`${pre}-b2`), 930, SKY_Y - 120, 0.42, true, '#2f7f6f', '#f2c230')}`;
  const M = shot(S, 'M', tM, tN, { cam: [1.0, 540, 1330], layers: [
    [0, `${sky(id('skyM'), ['#3a1c3a', '#a8405a', '#f08a4a', '#ffd08a'])}${rays(id('m-ray'), 540, 1210, 18, 2200, '#ffd8a0', 0.1)}${sun(540, 1210, 130)}`],
    [0.35, city('m', true)],
    [0.7, `${field(101, SKY_Y + 6, '#4a2a3a', { amp: 14 })}${longShadow(id('m-sh'), 540, SKY_Y + 6, 680, { k: 0.8, op: 0.55 })}`],
    [1, `${akaliThrong(40, 1040, 1520, 3, 100, '#241628', '#6a5a7a')}${crowdToons('m')}`],
  ] });
  cam(M, tM, dur('M'), [1.1, 540, 1400], 'none');
  S.J(`rot('#${id('m-ray')}', ${tM}, 0, 6, ${dur('M')}, 'none'); wave('#${id('m-b1-flag')}', ${tM}, ${dur('M')}, 7, 0.4); wave('#${id('m-b2-flag')}', ${tM}, ${dur('M')}, 7, 0.4);
    tl.fromTo('#${id('m-sh')}', { scaleY: 0.82, svgOrigin: '540 ${SKY_Y + 6}' }, { scaleY: 1, duration: ${dur('M')}, ease: 'power1.out', immediateRender: true }, ${tM});
    ${[0, 1, 2, 3, 4].map((i) => `blink('#${id(`m-c${i}`)}', ${r2(tM + 0.5 + i * 0.35)});`).join('')}`);
  mist(1500, '150,90,120', 0.2, 3, tM, tN);
  whip(S, tM, L, M, 'x', 1);
  kw(S, 'k9', r2(tM + 0.08), 2.1, 'ज़ुल्म और झूठ पर टिकी सल्तनत', { top: 300, size: 62 });
  sfx(S, 'deep', tM, 0.35, { len: 2.2, fout: 0.5 }); sfx(S, 'drumBed', r2(tM + 0.1), 0.25, { len: 2.2, fout: 0.5 });

  const N = shot(S, 'N', tN, tO, { cam: [1.12, 540, 1500], layers: [
    [0, `${sky(id('skyN'), ['#4a3a6a', '#e07a5a', '#ffc880', '#fff0c8'])}<g id="${id('n-sung')}">${rays(id('n-ray'), 540, 1320, 22, 2400, '#fff4d0', 0.16)}${sun(540, 1320, 120)}</g>`],
    [0.35, city('n', true)],
    [0.7, `${field(111, SKY_Y + 6, '#6a4a48', { amp: 14 })}${longShadow(id('n-sh'), 540, SKY_Y + 6, 680, { k: 0.8, op: 0.55 })}`],
    [1, `${akaliThrong(40, 1040, 1520, 2, 100, '#3a2a30', '#8a7a7a')}${crowdToons('n')}`],
  ] });
  cam(N, tN, dur('N'), [1.0, 540, 1280], 'none');
  S.J(`rot('#${id('n-ray')}', ${tN}, 0, 10, ${dur('N')}, 'none'); tl.fromTo('#${id('n-sung')}', { y: 0 }, { y: -300, duration: ${dur('N')}, ease: 'power1.out', immediateRender: false }, ${tN});
    tl.fromTo('#${id('n-sh')}', { scaleY: 1, opacity: 0.55, svgOrigin: '540 ${SKY_Y + 6}' }, { scaleY: 0.3, opacity: 0.16, duration: ${r2(dur('N') - 0.2)}, ease: 'power1.inOut', immediateRender: false }, ${r2(tN + 0.1)});
    ${[...Array(16)].map((_, i) => `tl.to('#${id(`n-sk-w${i}`)}', { opacity: 0, duration: 0.25 }, ${r2(tN + 0.2 + i * 0.14)});`).join('')}
    wave('#${id('n-b1-flag')}', ${tN}, ${dur('N')}, 7, 0.4); wave('#${id('n-b2-flag')}', ${tN}, ${dur('N')}, 7, 0.4);
    ${[0, 1, 2, 3, 4].map((i) => `nod('#${id(`n-c${i}`)}', ${r2(tN + 0.2 + i * 0.1)}, 0, -9, 0.5);`).join('')}`);
  weather.gold(S, { t0: tN, t1: tO, n: 24, fin: 0.3, fout: 0.3 });
  fog(S, tN, 540, 1250, '#fbe6b8');
  kw(S, 'k10', r2(tN + 0.15), 2.0, 'ज़्यादा दिन नहीं', { top: 300, size: 82, dark: true });
  sfx(S, 'swell', tN, 0.3, { len: 2.5, fout: 0.6 }); sfx(S, 'whoosh', r2(tN + 0.3), 0.2, { len: 0.7 });

  // =============================================================== O: a clear plain, the flag on the ridge
  const O = shot(S, 'O', tO, tP, { cam: [1.0, 540, 1380], layers: [
    [0, `${sky(id('skyO'), ['#5a8ed0', '#a8d0f0', '#fff2cc'])}${rays(id('o-ray'), 760, 760, 18, 2400, '#ffffff', 0.16)}${sun(760, 760, 110)}
      <g id="${id('o-cl')}">${cloudBank(-300, 1400, 980, 80, 9, 71, '#f4f8ff', '#ffffff', 80, 150)}</g>
      ${bird(id('o-b1'), 100, 560, 1.0, '#2a3a5a')}${bird(id('o-b2'), 170, 610, 0.8, '#2a3a5a')}${bird(id('o-b3'), 40, 650, 0.7, '#2a3a5a')}`],
    [0.3, peaks(121, 1300, { rock: '#8a9ab8', shade: '#6a7a98', snow: '#ffffff', snowS: '#d8e4f4', line: 0.35, hMin: 140, hMax: 360, n: 7 })],
    [0.6, `${field(122, 1420, '#a8c07a', { amp: 26 })}${field(123, 1500, '#8aa862', { amp: 20 })}`],
    [1, `<path d="M-100,1720 Q300,1580 760,1660 Q1000,1690 1180,1700 L1180,2700 L-100,2700 Z" fill="#7a9a58" class="ol"/><path d="M-60,1730 Q300,1610 700,1672" fill="none" stroke="#a8c478" stroke-width="8" opacity="0.7"/>${tufts(23, 1790, 16, -40, 1120)}${tufts(29, 1930, 10, -40, 1120, '#3e5a2e', '#6a8a48')}
      ${nishanSahib(id('o-ns'), 270, 1650, 1.1)}
      ${kh(id('o-j1'), 420, 1692, 1.0, false, 'none')}${kh(id('o-j2'), 490, 1706, 1.08, false, 'none')}${kh(id('o-j3'), 560, 1700, 1.0, false, 'spear')}
      ${man(id('o-w1'), KB, 'man', 1.4, { X: 690, Y: 1760, arms: P.rest(), ex: { e: 'O', m: 'N' } })}${man(id('o-w2'), KW, 'man', 1.4, { X: 830, Y: 1772, arms: P.rest(), ex: { e: 'O', m: 'S' } })}`],
  ] });
  cam(O, tO, dur('O'), [1.14, 540, 1420], 'none');
  S.J(`wave('#${id('o-ns-flag')}', ${tO}, ${dur('O')}, 9, 0.4); rot('#${id('o-ray')}', ${tO}, 0, 8, ${dur('O')}, 'none'); move('#${id('o-cl')}', ${tO}, ${dur('O')}, { x: -20 }, { x: 40 });
    ${[1, 2, 3].map((i) => `move('#${id(`o-b${i}`)}', ${r2(tO + (i - 1) * 0.1)}, ${dur('O')}, { x: 0, y: 0 }, { x: ${620 + i * 50}, y: ${-20 - i * 10} }, 'none'); bob('#${id(`o-b${i}`)}', ${tO}, ${dur('O')}, 6, 0.2);`).join('')}
    blink('#${id('o-w1')}', ${r2(tO + 0.6)}); brow('#${id('o-w2')}', ${r2(tO + 0.2)}, 8, 0.3);`);
  whip(S, tO, N, O, 'x', -1);
  kw(S, 'k11', r2(tO + 0.08), 1.25, 'ये भी…', { top: 300, size: 92, dark: true });
  sfx(S, 'swell', tO, 0.3, { len: 1.4, fout: 0.4 }); sfx(S, 'horn', r2(tO + 0.1), 0.25, { len: 1.3, fout: 0.4 });

  // =============================================================== P: a lone rider on a moonlit ridge
  const P_ = shot(S, 'P', tP, tQ, { cam: [1.05, 540, 1400], layers: [
    [0, `${sky(id('skyP'), ['#050a1e', '#14204a', '#3a3460'])}${stars(120, 3, 1250)}${moon(800, 780, 70)}`],
    [0.3, peaks(131, 1340, { rock: '#2a3a5a', shade: '#1c2a46', snow: '#c8d4ec', snowS: '#8a9ac0', line: 0.25, hMin: 140, hMax: 340, n: 7 })],
    [0.6, `${field(132, 1450, '#3a4a6a', { amp: 26 })}${field(133, 1540, '#2e3c5c', { amp: 18 })}`],
    [1, `<path d="M-100,1700 Q300,1620 600,1640 Q900,1650 1180,1700 L1180,2700 L-100,2700 Z" fill="#3a4a6a" class="ol"/>${tufts(31, 1800, 12, -40, 1120, '#2a3a5a', '#4a5a8a')}<path d="M-60,1706 Q300,1630 600,1648" fill="none" stroke="#7a8ab4" stroke-width="7" opacity="0.7"/>
      ${heroRide(id('p-r'), KB, { X: 560, Y: 1660, k: 1.3, arms: P.rest(), ex: { e: 'O', m: 'N' }, coat: '#3a2a26', mane: '#120c0a' })}${letterCase(id('p-lc'), 425, 1500, 0.8, 14)}${contactShadow(560, 1664, 600)}`],
  ] });
  cam(P_, tP, dur('P'), [1.22, 560, 1440], 'none');
  mist(1580, '190,205,255', 0.22, 3, tP, tQ);
  S.J(`bob('#${id('p-r')}-h1', ${tP}, ${dur('P')}, 3, 0.7); blink('#${id('p-r')}', ${r2(tP + 0.5)}); nod('#${id('p-r')}', ${r2(tP + 0.3)}, 0, -4, 0.8);`);
  fog(S, tP, 540, 1200, '#dfe6ff');
  kw(S, 'k12', r2(tP + 0.1), 1.2, 'सोचिए…', { top: 300, size: 96 });
  sfx(S, 'deep', tP, 0.3, { len: 1.4, fout: 0.4 }); sfx(S, 'stormBed', tP, 0.14, { len: 1.4, fout: 0.4 });

  // =============================================================== Q: two gold lights over the dark plain
  const bowed = (pre, x, y, pal, flip) => man(id(pre), pal, 'man', 1.6, { X: x, Y: y, flip, arms: P.rest(), ex: { e: 'C', m: 'N' } });
  const Q = shot(S, 'Q', tQ, tR, { cam: [1.0, 540, 1300], layers: [
    [0, `${sky(id('skyQ'), ['#060a1e', '#101c44', '#2a2a5a'])}${stars(140, 7, 1250)}`],
    [0.4, `${peaks(141, 1400, { rock: '#141a38', shade: '#0e1228', line: 0, hMin: 60, hMax: 170, n: 8 })}${field(142, 1450, '#10142c', { amp: 20 })}`],
    [0.7, `${field(143, 1540, '#0c1026', { amp: 14 })}${kalgi(id('q-k1'), 400, 1240, 1.0)}${kalgi(id('q-k2'), 690, 1200, 1.1)}`],
    [1, `${field(144, 1730, '#0a0e22', { amp: 10 })}${bowed('q-w1', 200, 1840, KB, false)}${bowed('q-w2', 440, 1860, KW, false)}${bowed('q-w3', 660, 1850, KB, true)}${bowed('q-w4', 880, 1840, KW, true)}`],
  ] });
  cam(Q, tQ, dur('Q'), [1.14, 540, 1340], 'none');
  weather.embers(S, { t0: tQ, t1: tR, n: 20, fin: 0.3, fout: 0.3 });
  S.J(`tl.fromTo('#${id('q-k1-gl')}', { opacity: 0.6 }, { opacity: 1, duration: 0.5, yoyo: true, repeat: 4, ease: 'sine.inOut', immediateRender: false }, ${tQ});
    tl.fromTo('#${id('q-k2-gl')}', { opacity: 1 }, { opacity: 0.6, duration: 0.5, yoyo: true, repeat: 4, ease: 'sine.inOut', immediateRender: false }, ${tQ});
    tl.fromTo('#${id('q-k1')}', { y: 0 }, { y: -14, duration: 1.1, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, ${tQ}); tl.fromTo('#${id('q-k2')}', { y: 0 }, { y: -14, duration: 1.1, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, ${r2(tQ + 0.2)});
    ${[1, 2, 3, 4].map((i) => `nod('#${id(`q-w${i}`)}', ${r2(tQ + 0.15 + i * 0.08)}, 0, 20, 0.7, 'power2.out');`).join('')}`);
  whip(S, tQ, P_, Q, 'x', 1);
  kw(S, 'k13', r2(tQ + 0.1), 1.85, 'बेटे शहीद हो चुके', { top: 300, size: 74 });
  sfx(S, 'bell', r2(tQ + 0.2), 0.3, { len: 1.8, fout: 0.5 }); sfx(S, 'deep', r2(tQ + 0.1), 0.3, { len: 2.0, fout: 0.5 });

  // =============================================================== R and S: the great hall, the letter before the empty seat
  const cx = 540, hw = (y) => (230 + (530 * (y - 1490)) / (2000 - 1490)) / 2;
  const hallBack = (pre) => `<g transform="translate(0,-250)">${hall(id(`${pre}-hl`), { wall: '#3a1e2a', hang: '#a07828', floor: '#5a2a22' })}${hallArches(id(`${pre}-ar`), { recess: '#241020' })}</g>
    <circle cx="540" cy="900" r="760" fill="url(#lampG)" opacity="0.32"/>`;
  const court = (pre) => {
    const rows = [[1560, 0.95, MA], [1645, 1.2, MC], [1735, 1.5, MD], [1830, 1.8, MB]];
    return rows.map(([y, k, pal], i) => [-1, 1].map((sd) => man(id(`${pre}-c${i}${sd < 0 ? 'l' : 'r'}`), i === 1 ? { ...pal, cloak: '#4a2a3a', cloakHi: '#7a4a5a' } : pal, 'man', k, { X: r1(cx + sd * (hw(y) + 70 + k * 4)), Y: y, flip: sd > 0, arms: P.rest(), ex: { e: 'W', m: 'C' } })).join('')).join('');
  };
  const lampsRow = (pre) => [[1500, 0.55], [1580, 0.7], [1680, 0.9], [1800, 1.1]].map(([y, k], i) => [-1, 1].map((sd) => lampStand(id(`${pre}-hl-l${i}${sd < 0 ? 'l' : 'r'}`), r1(cx + sd * (hw(y) + 30 + k * 12)), y, k)).join('')).join('');
  const hallShot = (name, t0, t1, c0, o = {}) => {
    const n = name.toLowerCase(), dz = dais(id(`${n}-hz`), 540, 1530, 640, 3, 30);
    return shot(S, name, t0, t1, { cam: c0, layers: [
      [0, hallBack(n)],
      [0.5, `${carpetPersp(id(`${n}-cp`), cx, 1490, 2000, 230, 760)}${dz.svg}${nalwaThrone(540, dz.top, 0.6)}`],
      [0.8, `${lampsRow(n)}`],
      [1, `${court(n)}`],
      [1.1, `${cushion(id(`${n}-cu`), 540, 1700, 330)}<g transform="translate(540,1612) rotate(-3)">${scrollSheet(id(`${n}-lt`), { x: 0, y: 0, w: 320, h: 200, lines: 4, seed: 91 })}</g>
        ${o.seal ? waxSeal(id('s-sl'), 585, 1628, 30, { state: 'broken', gap: 12, seed: 9 }) : ''}
        ${o.shaft ? `<polygon id="${id('s-sh')}" points="470,-200 610,-200 760,1700 320,1700" fill="url(#glowGold)" opacity="0.5"/><circle id="${id('s-gg')}" cx="560" cy="1630" r="320" fill="url(#glowGold)" opacity="0.7"/>` : ''}`],
    ] });
  };
  const R = hallShot('R', tR, tS, [1.0, 540, 1380]);
  cam(R, tR, dur('R'), [1.18, 540, 1330], 'none');
  dust(tR, tS, '#ffe6a8', 22);
  S.J(`${[0, 1, 2, 3].map((i) => `${flame(`#${id(`r-hl-l${i}l`)}`, tR, tS)}`).join('')}
    cloak('#${id('r-c1l')}', ${tR}, ${dur('R')}, 4); cloak('#${id('r-c1r')}', ${tR}, ${dur('R')}, 4);
    ${['0l', '1r', '2l', '3r'].map((n, i) => `brow('#${id(`r-c${n}`)}', ${r2(tR + 0.15 + i * 0.05)}, -12, 0.2);`).join('')}`);
  fog(S, tR, 540, 1300, '#f2dcb0');
  kw(S, 'k14', r2(tR + 0.05), 1.5, 'उसी बादशाह को', { top: 300, size: 82 });
  sfx(S, 'impact', r2(tR + 0.05), 0.4, { len: 1.4, fout: 0.4 }); sfx(S, 'deep', r2(tR + 0.1), 0.3, { len: 1.5, fout: 0.4 });

  const S_ = hallShot('S', tS, S.dur, [1.12, 540, 1330], { seal: true, shaft: true });
  cam(S_, tS, r2(S.dur - tS - 1.0), [1.24, 540, 1390], 'power1.inOut');
  dust(tS, S.dur, '#fff0b8', 26);
  S.J(`${[0, 1, 2, 3].map((i) => `${flame(`#${id(`s-hl-l${i}l`)}`, tS, S.dur)}`).join('')}
    tl.fromTo('#${id('s-sh')}', { opacity: 0 }, { opacity: 0.5, duration: 0.8, ease: 'power2.out', immediateRender: true }, ${r2(tS + 0.1)});
    tl.fromTo('#${id('s-gg')}', { opacity: 0.3 }, { opacity: 0.9, duration: 0.9, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: true }, ${r2(tS + 0.1)});
    tl.fromTo('#${id('s-sl-a')}', { x: -4, rotation: 0, transformOrigin: '50% 50%' }, { x: -10, rotation: -5, duration: 0.5, immediateRender: false }, ${r2(tS + 0.3)});
    tl.fromTo('#${id('s-sl-b')}', { x: 4, rotation: 0, transformOrigin: '50% 50%' }, { x: 10, rotation: 4, duration: 0.5, immediateRender: false }, ${r2(tS + 0.3)});
    ${['0l', '1r', '2l', '3r'].map((n, i) => `blink('#${id(`s-c${n}`)}', ${r2(tS + 0.8 + i * 0.4)}, 'W');`).join('')}`);
  goldIn(S, r2(tS + 0.25), 0.5, 0.15, 0.8);
  whip(S, tS, R, S_, 'x', 1);
  title(S, 't5', r2(tS + 0.2), r2(S.dur - tS - 0.55), 'उसी की क़सम याद दिलाई', { top: 300, size: 88, hold: true });
  sfx(S, 'swell', tS, 0.3, { len: 2.5, fout: 0.8 }); sfx(S, 'bell', r2(tS + 0.5), 0.3, { len: 2.5, fout: 1 }); sfx(S, 'deep', r2(tS + 0.3), 0.3, { len: 3.0, fout: 1 });

  scenes.push(S);
}
