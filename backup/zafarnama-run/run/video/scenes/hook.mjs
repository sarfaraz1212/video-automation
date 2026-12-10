import { sky, peaks, field, man, PAL, P, shot, cam, truck, whip, fog, title, r1, r2, rng, seedOf,
  sun, moon, stars, rocks, deodar, cloudBank, hillFort, jawan, nishanSahib, lamp, flames, glow, goldIn, puff, hall, rays, glints } from '../kit.mjs';
import { kalgi, scroll, scrollSpec, canopySeat, mughalArches, thornCloth, tentInterior, gateDoors } from '../new/hook.mjs';

export default function ({ open, sfx, scenes }) {
  const [S, w] = open('hook');
  // shot times come from the words (scene.json: A 0, B 2.06, C 4.04, D 6.92, E 8.19)
  const tB = r2(w('जिसके') - 0.1), tC = r2(w('और') - 0.1), tD = r2(w('उसने') - 0.2), tE = r2(w('औरंगज़ेब') - 0.1);

  // ---------- small helpers: birds, drifting motes, embers ----------
  const bird = (id, x, y, s) => `<g id="${id}" transform="translate(${x},${y}) scale(${s})"><path d="M-22,0 Q-11,-15 0,0 Q11,-15 22,0" fill="none" stroke="#2a1e32" stroke-width="4.5" stroke-linecap="round"/></g>`;
  const motes = (id, seed, n, [x0, x1], [y0, y1], col, t0, d, rise = -60) => {
    const R = rng(seed); let s = '';
    for (let i = 0; i < n; i++) {
      const dur = r1(2.2 + R() * 2);
      s += `<circle id="${id}${i}" cx="${r1(x0 + R() * (x1 - x0))}" cy="${r1(y0 + R() * (y1 - y0))}" r="${r1(2 + R() * 3)}" fill="${col}" opacity="0"/>`;
      S.J(`tl.fromTo('#${id}${i}', { x: 0, y: 0, opacity: 0.8 }, { x: ${r1(-60 + R() * 140)}, y: ${r1(rise - R() * 40)}, opacity: 0, duration: ${dur}, ease: 'none', repeat: ${Math.ceil(d / dur)}, immediateRender: true }, ${r2(t0 + R() * 1.2)});`);
    }
    return s;
  };
  // a Khalsa bearer: the Nishan Sahib stands upright in the hand, the pole behind the hand (jawan pose -25: hand 78*k out from the body)
  const handDx = (k) => r1(77.8 * k);

  // =====================================================================================================
  // A: the open gate of Anandpur at dusk; a lone Khalsa warrior with the Nishan Sahib walks away from it
  // =====================================================================================================
  const birdsA = [[880, 760, 0.9], [760, 840, 0.7], [640, 700, 0.8], [1010, 900, 0.6], [520, 800, 0.65]].map(([x, y, s], i) => bird(`hook-Ab${i}`, x, y, s)).join('');
  const hx = 470, hy = 1815, hk = 1.9, fk = 1.6;
  const A = shot(S, 'A', 0, tB, { cam: [1.12, 540, 1100], layers: [
    [0, `${sky('hook-skyA', ['#1c2548', '#6a4a82', '#f4a868'])}${rays('hook-rayA', 600, 1150, 22, 1900, '#ffd9a0', 0.13)}${sun(600, 1150, 62)}
      ${cloudBank(-200, 1300, 770, 26, 30, 5, '#b86a82', '#e8a088', 34, 66)}${cloudBank(-100, 1250, 960, 22, 28, 8, '#d88a7a', '#ffc08c', 30, 58)}${cloudBank(-200, 1300, 1060, 14, 26, 9, '#e89a80', '#ffd09a', 26, 48)}${birdsA}`],
    [0.3, peaks(11, 1345, { rock: '#6a4a72', shade: '#523a62', snow: '#f8c8a8', snowS: '#d89a98', hMin: 200, hMax: 480, n: 6, valley: 40 })],
    [0.5, peaks(12, 1430, { rock: '#3e3256', shade: '#2e2644', hMin: 90, hMax: 240, n: 8, line: 0, valley: 30 })],
    [0.8, `${field(13, 1480, '#3a2e46', { amp: 30 })}
      ${hillFort(740, 1360, 0.5, { wall: '#caa078', top: '#e0b88e', dark: '#7a5a46', rock: '#4a3e52' })}${gateDoors(740, 1360, 0.5)}
      ${field(14, 1580, '#2e2438', { amp: 26 })}
      <path d="M740,1318 C734,1380 700,1440 640,1500" fill="none" stroke="#a8847a" stroke-width="34" stroke-linecap="round"/>
      <path d="M640,1500 C560,1580 400,1660 300,1860" fill="none" stroke="#a8847a" stroke-width="72" stroke-linecap="round"/>`],
    [1, `${field(15, 1775, '#241c2e', { amp: 12 })}
      <g id="hook-Agrp">${nishanSahib('hook-An', hx - handDx(hk), hy, fk, { h: 560 })}${jawan('hook-Aw', hx, hy, hk, true, 'khalsa', 'none', { pose: -25 })}</g>
      ${motes('hook-Ad', 41, 14, [60, 1020], [1480, 1780], '#ffd9a8', 0, tB, -50)}`],
    [1.4, rocks(94, [[-10, 1962, 1.5], [1090, 1968, 1.8]], '#1c1626', false)],
  ] });
  cam(A, 0, tB, [1.24, 500, 1170]);
  S.J(`wave('#hook-An-flag', 0, ${tB}, 5, 0.42); jog('#hook-Aw', 0.2, ${r2(tB - 0.3)}, 0.4, 9);
    move('#hook-Agrp', 0.2, ${r2(tB - 0.3)}, { x: 0 }, { x: -64 }, 'power1.inOut');
    ${[0, 1, 2, 3, 4].map((i) => `tl.fromTo('#hook-Ab${i}', { x: 0, y: 0 }, { x: ${-380 - i * 40}, y: ${-30 - i * 14}, duration: ${tB}, ease: 'none', immediateRender: true }, 0); tl.fromTo('#hook-Ab${i} path', { scaleY: 1 }, { scaleY: -0.5, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil(tB / 0.2)}, immediateRender: true }, ${r2(i * 0.07)});`).join('\n    ')}`);
  title(S, 't1', 0.04, r2(tB - 0.04 - 0.04), 'क़िला छूट गया', { top: 300, size: 100 });
  sfx(S, 'stormBed', 0, 0.35, { len: 3.2, fout: 1.2 });
  sfx(S, 'swell', 0.25, 0.3);

  // =====================================================================================================
  // B: two gold lights on a dark ridge: two kalgi plumes on a rock, two Khalsa warriors bow beside them
  // =====================================================================================================
  const kx1 = 450, ky1 = 1348, kx2 = 610, ky2 = 1351;
  const stone = (x, y, rx) => `<ellipse cx="${x}" cy="${y + 3}" rx="${rx}" ry="11" fill="#3a2e48" class="ol" style="stroke-width:3"/>`;
  const B = shot(S, 'B', tB, tC, { cam: [1.04, 540, 1260], layers: [
    [0, `${sky('hook-skyB', ['#0c1230', '#40295a', '#c0605a'])}${stars(46, 3, 760)}${glow(S, 540, 1180, 640, 'glowGold', [[r2(tB + 0.1), 0.5, 0.5, 1.4, 0.7]])}`],
    [0.3, peaks(21, 1295, { rock: '#34264e', shade: '#261c3c', snow: '#a8789a', snowS: '#8a6088', hMin: 260, hMax: 560, n: 6, valley: 50 })],
    [0.55, peaks(22, 1450, { rock: '#1e1830', shade: '#16122a', hMin: 100, hMax: 260, n: 8, line: 0, valley: 30 })],
    [0.9, `${field(23, 1620, '#1c1630', { amp: 36 })}${rocks(27, [[120, 1690, 1.7], [960, 1700, 1.9], [300, 1720, 1.1], [790, 1730, 1.2]], '#3a2e4a', false)}${rocks(24, [[540, 1650, 3.6]], '#54425e', false)}
      <ellipse cx="540" cy="1380" rx="230" ry="30" fill="url(#glowGold)" opacity="0.55"/><ellipse cx="540" cy="1740" rx="460" ry="70" fill="url(#glowGold)" opacity="0.22"/>`],
    [1, `${stone(kx1, ky1, 50)}${stone(kx2, ky2, 50)}
      ${glow(S, kx1, ky1 - 120, 250, 'glowGold', [[r2(tB + 0.15), 0.9, 0.5, 1.2, 0.5]])}${glow(S, kx2, ky2 - 120, 250, 'glowGold', [[r2(tB + 0.3), 0.9, 0.5, 1.2, 0.5]])}
      ${kalgi('hook-Bk1', kx1, ky1, 1.3)}${kalgi('hook-Bk2', kx2, ky2, 1.15)}
      ${motes('hook-Be', 52, 12, [kx1 - 40, kx2 + 40], [ky2 - 260, ky2 - 120], '#ffcf7a', tB, tC - tB, -260)}`],
    [1.1, `${jawan('hook-Bw1', 250, 1790, 1.9, false, 'khalsa', 'none', { pose: 6, poseL: -6, fear: true })}${jawan('hook-Bw2', 830, 1790, 1.9, true, 'khalsa', 'none', { pose: 6, poseL: -6, phase: true, fear: true })}`],
    [1.4, rocks(26, [[-30, 1990, 1.7], [1110, 1996, 1.9]], '#120e1c', false)],
  ] });
  cam(B, tB, r2(tC - tB), [1.24, 540, 1330]);
  S.J(`rot('#hook-Bw1 .ln', ${r2(tB + 0.35)}, 0, 8, 0.8, 'power2.out', ' 0 -40'); rot('#hook-Bw2 .ln', ${r2(tB + 0.45)}, 0, 8, 0.8, 'power2.out', ' 0 -40');
    tl.fromTo('#hook-Bw1 .bb', { y: 0 }, { y: 14, duration: 0.8, ease: 'power2.out', immediateRender: false }, ${r2(tB + 0.35)}); tl.fromTo('#hook-Bw2 .bb', { y: 0 }, { y: 14, duration: 0.8, ease: 'power2.out', immediateRender: false }, ${r2(tB + 0.45)});
    tl.fromTo('#hook-Bk1-gl, #hook-Bk2-gl', { opacity: 0.55 }, { opacity: 1, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil((tC - tB) / 0.6)}, immediateRender: true }, ${tB});
    tl.fromTo('#hook-Bk1-pl, #hook-Bk2-pl', { attr: { transform: 'rotate(-1.4 0 -100)' } }, { attr: { transform: 'rotate(1.4 0 -100)' }, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil((tC - tB) / 0.7)}, immediateRender: true }, ${tB});`);
  fog(S, tB, 540, 1300, '#f2c88a');
  title(S, 't2', r2(w('बेटे') - 0.1), 1.6, 'बेटे शहीद', { top: 300, size: 100 });
  goldIn(S, r2(w('शहीद')), 0.28, 0.25, 0.9);
  sfx(S, 'bell', tB + 0.05, 0.4); sfx(S, 'deep', tB + 0.1, 0.35);

  // =====================================================================================================
  // C: a night jungle path: five Khalsa warriors in single file, the Nishan Sahib above the branches, a torn saffron cloth on a thorn
  // =====================================================================================================
  const dk = (svg, a, b) => svg.replace(/#2e5a3e/g, a).replace(/#4a2e1a/g, b);
  const treeLine = (seed, y, k0, k1, n, a, b) => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += dk(deodar(-700 + (2500 * i) / (n - 1) + (R() - 0.5) * 50, y + R() * 40, k0 + R() * (k1 - k0)), a, b); return s; };
  const WK = [[215, 1840, 1.5], [390, 1775, 1.32], [570, 1722, 1.18], [740, 1682, 1.07], [890, 1650, 0.97]];
  const walk = WK.map(([x, y, k], i) => {
    const flag = i === 2 ? nishanSahib('hook-Cn', x + handDx(k), y, 1.0, { h: 820 }) : '';
    return `<g id="hook-Cwk${i}">${flag}${jawan(`hook-Cj${i}`, x, y, k, false, 'khalsa', i === 2 ? 'none' : i === 4 ? 'spear' : 'sword', i === 2 ? { pose: -25 } : { phase: i % 2 === 1 })}</g>`;
  }).join('');
  const leafy = (cx, cy, n, seed, col) => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += `<ellipse cx="${r1(cx + (R() - 0.5) * 380)}" cy="${r1(cy + (R() - 0.2) * 190)}" rx="${r1(28 + R() * 20)}" ry="${r1(10 + R() * 8)}" transform="rotate(${r1(R() * 180)} ${r1(cx)} ${r1(cy)})" fill="${col}"/>`; return s; };
  const mist = [[300, 1560], [820, 1620], [560, 1500], [1000, 1560]].map(([x, y], i) => `<ellipse id="hook-Cm${i}" cx="${x}" cy="${y}" rx="${420 + i * 40}" ry="70" fill="url(#smokeG)" opacity="0.32"/>`).join('');
  const C = shot(S, 'C', tC, tD, { layers: [
    [0, `${sky('hook-skyC', ['#050a1c', '#101c3e', '#26305a'])}${stars(70, 5, 700)}${moon(830, 650, 56)}
      <ellipse cx="300" cy="880" rx="420" ry="34" fill="#34406a" opacity="0.5"/><ellipse cx="700" cy="760" rx="360" ry="26" fill="#2e3a64" opacity="0.45"/>`],
    [0.3, `${field(30, 1320, '#0a1424', { amp: 40 })}${treeLine(32, 1330, 1.0, 1.5, 16, '#0b1626', '#08101c')}`],
    [0.55, `${field(33, 1470, '#0e1c1e', { amp: 30 })}${treeLine(34, 1480, 1.0, 1.4, 12, '#12262a', '#0a1414')}${mist}`],
    [1, `${field(31, 1590, '#142218', { amp: 30 })}
      <path d="M-120,1900 C150,1860 250,1800 380,1776 S620,1710 720,1686 S900,1650 1250,1590" fill="none" stroke="#4a4858" stroke-width="150" stroke-linecap="round"/>
      <path d="M-120,1900 C150,1860 250,1800 380,1776 S620,1710 720,1686 S900,1650 1250,1590" fill="none" stroke="#5e5a6c" stroke-width="96" stroke-linecap="round"/>
      ${rocks(36, [[80, 1700, 0.5], [960, 1590, 0.4], [300, 1640, 0.35]], '#2a2c3a', false)}
      ${walk}${thornCloth('hook-Cth', 790, 1938, 1.3)}
      ${motes('hook-Cd', 61, 10, [100, 1000], [1500, 1780], '#aac0e8', tC, tD - tC, -40)}`],
    [1.15, `<rect x="-900" y="-1400" width="2900" height="4200" fill="#0a1840" opacity="0.26"/>`],
    [1.3, `<g id="hook-Clv1">${leafy(60, 330, 46, 71, '#04080f')}</g><g id="hook-Clv2">${leafy(1050, 280, 46, 72, '#04080f')}</g>
      <path d="M-100,220 C100,300 260,330 420,420 M1180,170 C980,250 860,320 700,380" fill="none" stroke="#04080f" stroke-width="22" stroke-linecap="round"/>
      <path d="M-60,2000 L-30,1830 L0,2000 M30,2000 L70,1860 L100,2000 M980,2000 L1010,1850 L1040,2000 M1060,2000 L1110,1880 L1140,2000" fill="none" stroke="#04080f" stroke-width="12" stroke-linecap="round"/>`],
  ] });
  truck(C, tC, r2(tD - tC), 110, 0, 'none');
  S.J(`${WK.map(([, , k], i) => `jog('#hook-Cj${i}', ${tC}, ${r2(tD - tC)}, 0.38, 11); move('#hook-Cwk${i}', ${tC}, ${r2(tD - tC)}, { x: 0, y: 0 }, { x: 100, y: -22 }, 'none');`).join('\n    ')}
    wave('#hook-Cn-flag', ${tC}, ${r2(tD - tC)}, 5, 0.4); cloak('#hook-Cth', ${tC}, ${r2(tD - tC)}, 7); wave('#hook-Clv1', ${tC}, ${r2(tD - tC)}, 1.6, 0.9); wave('#hook-Clv2', ${tC}, ${r2(tD - tC)}, 1.6, 1.1);
    ${[0, 1, 2, 3].map((i) => `tl.fromTo('#hook-Cm${i}', { x: ${-90 + i * 30} }, { x: ${140 - i * 40}, duration: ${r2(tD - tC)}, ease: 'none', immediateRender: true }, ${tC});`).join('\n    ')}`);
  whip(S, tC, B, C, 'x', 1);
  title(S, 't3', r2(w('जंगलों') - 0.1), 2.2, 'जंगलों में', { top: 300, size: 100 });
  sfx(S, 'drumBed', tC, 0.3, { len: r2(tD - tC + 0.2), fin: 0.2, fout: 0.5 }); sfx(S, 'whoosh', r2(tC - 0.12), 0.3);

  // =====================================================================================================
  // D: a reed pen in lamplight writes by itself on a blank scroll; a Khalsa companion keeps watch at the tent flap
  // =====================================================================================================
  const SC = { x: 540, y: 1560, k: 1 }, spec = scrollSpec({ w: 300, h: 230, lines: 5 });
  const wx = (lx) => r1(SC.x + SC.k * lx), wy = (ly) => r1(SC.y + SC.k * ly);
  const row0 = spec.rows[0], row1 = spec.rows[1];
  const lampX = 830, lampY = 1560, lampK = 2.0;
  const D = shot(S, 'D', tD, tE, { cam: [1.05, 540, 1260], layers: [
    [0, `${tentInterior('hook-Dt')}${glow(S, lampX, 1440, 680, 'lampG', [[r2(tD), 0.95, 0.3, 1.0, 0.3]])}`],
    [0.6, `<rect x="300" y="1560" width="600" height="38" fill="#6a4224" class="ol"/><rect x="300" y="1560" width="600" height="8" fill="#8a5a34"/>
      <rect x="318" y="1598" width="34" height="104" fill="#5a3418" class="ol"/><rect x="848" y="1598" width="34" height="104" fill="#5a3418" class="ol"/>
      <ellipse cx="600" cy="1706" rx="330" ry="14" fill="rgba(0,0,0,0.35)"/>`],
    [1, `<g transform="translate(334,1560)"><ellipse cx="0" cy="2" rx="40" ry="8" fill="rgba(0,0,0,0.4)"/><path d="M-26,0 L-30,-40 Q0,-52 30,-40 L26,0 Z" fill="#b08a3a" class="ol"/><ellipse cx="0" cy="-42" rx="30" ry="9" fill="#1a1014" class="ol" style="stroke-width:3"/>
        <ellipse id="hook-Dr0" cx="0" cy="-42" rx="14" ry="4" fill="none" stroke="#6a5a8a" stroke-width="2" opacity="0"/><ellipse id="hook-Dr1" cx="0" cy="-42" rx="14" ry="4" fill="none" stroke="#6a5a8a" stroke-width="2" opacity="0"/></g>
      ${scroll('hook-Dsc', SC.x, SC.y, SC.k, { mode: 'open', w: 300, h: 230, lines: 5 })}
      ${lamp(lampX, lampY, lampK)}${flames('hook-Dfl', lampX, lampY - 46, 0.19)}
      ${puff(S, lampX, lampY - 150, r2(tD + 0.2), 0.55, 1.3, 'smokeG', 4)}${puff(S, lampX + 6, lampY - 150, r2(tD + 0.75), 0.55, 1.3, 'smokeG', 4)}
      <g id="hook-Dmoth" transform="translate(${lampX},${lampY - 150})"><path d="M0,0 L-11,-7 L-8,5 Z M0,0 L11,-7 L8,5 Z" fill="#efe2c0" stroke="${'#2b1a14'}" stroke-width="1.5"/></g>
      <g transform="translate(${wx(row0.xr)},${wy(row0.y)})"><g id="hook-Dpen"><path d="M0,0 L84,-232" stroke="#2b1a14" stroke-width="16" stroke-linecap="round"/><path d="M4,-10 L84,-232" stroke="#9a6a30" stroke-width="9" stroke-linecap="round"/>
        <path d="M30,-82 L38,-86 M52,-146 L60,-150" stroke="#5a3a18" stroke-width="3"/><path d="M0,0 L9,-14 L-3,-16 Z" fill="#2b1a14"/></g></g>`],
    [1.1, `${jawan('hook-Dg', 200, 1700, 1.35, false, 'khalsa', 'spear', {})}`],
  ] });
  cam(D, tD, r2(tE - tD), [1.34, 520, 1400]);
  const L0 = r2(tD + 0.1), L1 = r2(tD + 0.65), pen = (lx, ly) => `x: ${r1(SC.k * lx - SC.k * row0.xr)}, y: ${r1(SC.k * ly - SC.k * row0.y)}`;
  S.J(`tl.fromTo('#hook-Dpen', { y: -34, x: 0 }, { y: 0, x: 0, duration: 0.12, ease: 'power2.in', immediateRender: true }, ${r2(tD - 0.02)});
    tl.fromTo('#hook-Dsc-cr0', { attr: { x: ${row0.xr}, width: 0 } }, { attr: { x: ${row0.xl - 4}, width: ${r1(row0.xr - row0.xl + 8)} }, duration: 0.5, ease: 'none', immediateRender: true }, ${L0});
    tl.to('#hook-Dpen', { ${pen(row0.xl, row0.y)}, duration: 0.5, ease: 'none' }, ${L0});
    tl.to('#hook-Dpen', { ${pen(row1.xr, row1.y)}, duration: 0.06, ease: 'power1.inOut' }, ${r2(L0 + 0.5)});
    tl.fromTo('#hook-Dsc-cr1', { attr: { x: ${row1.xr}, width: 0 } }, { attr: { x: ${row1.xl - 4}, width: ${r1(row1.xr - row1.xl + 8)} }, duration: 0.5, ease: 'none', immediateRender: true }, ${L1});
    tl.to('#hook-Dpen', { ${pen(row1.xl, row1.y)}, duration: 0.5, ease: 'none' }, ${L1});
    flick('#hook-Dfl', ${tD}, ${r2(tE - tD)});
    tl.to('#hook-Dmoth', { keyframes: [{ x: 44, y: -30, duration: 0.22 }, { x: 0, y: -62, duration: 0.22 }, { x: -46, y: -22, duration: 0.22 }, { x: -10, y: 18, duration: 0.22 }, { x: 38, y: -14, duration: 0.22 }, { x: 0, y: 0, duration: 0.22 }], ease: 'sine.inOut' }, ${tD});
    ${[0, 1].map((i) => `tl.fromTo('#hook-Dr${i}', { attr: { rx: 10, ry: 3 }, opacity: 0.8 }, { attr: { rx: 30, ry: 9 }, opacity: 0, duration: 0.7, ease: 'power1.out', repeat: 2, immediateRender: true }, ${r2(tD + 0.1 + i * 0.35)});`).join('\n    ')}`);
  whip(S, tD, C, D, 'x', -1);
  title(S, 't4', 7.0, 1.15, 'एक ख़त', { top: 300, size: 100 });
  sfx(S, 'deep', tD, 0.35); sfx(S, 'whoosh', r2(tD - 0.12), 0.3);

  // =====================================================================================================
  // E: the empty Mughal hall: a raised cushion seat under a canopy, the sealed farman before it, courtiers waiting in two rows
  // =====================================================================================================
  const robes = [['#2e5a3a', '#7a2a2a'], ['#3a4a7a', '#c8a040'], ['#8a3a2a', '#e8dcc4'], ['#5a3a6a', '#c8a040']];
  const court = (i) => ({ ...PAL.akbar, robe: robes[i % 4][0], sleeve: robes[i % 4][0], cloth: robes[i % 4][0], robeStripe: robes[i % 4][1], eg: 'lak' });
  const CL = [[425, 1510, 0.95], [365, 1585, 1.05], [290, 1690, 1.2], [190, 1830, 1.35]];    // far to near; the right row mirrors it
  const rows = [...CL.map(([x, y, k], i) => [x, y, k, i]), ...CL.map(([x, y, k], i) => [1080 - x, y, k, i + 4])];
  const courtiers = [0, 1, 2, 3].flatMap((d) => rows.filter((r) => r[3] % 4 === d)).map(([x, y, k, i]) => man(`hook-Ec${i}`, court(i), 'man', k, { X: x, Y: y, arms: P.rest(), flip: x > 540 })).join('');
  const floorLines = [...Array(9)].map((_, i) => `<path d="M540,1400 L${-300 + i * 210},2000" stroke="#b49c76" stroke-width="3" opacity="0.7"/>`).join('') + [1440, 1500, 1580, 1690, 1830, 1990].map((y) => `<path d="M-900,${y} L2000,${y}" stroke="#b49c76" stroke-width="3" opacity="0.7"/>`).join('');
  const column = (x) => `<g data-k="prop cut-ok"><rect x="${x - 46}" y="500" width="92" height="1500" fill="#f0e6cc" class="ol"/><rect x="${x - 70}" y="470" width="140" height="44" fill="#d8a830" class="ol"/><rect x="${x - 62}" y="1900" width="124" height="60" fill="#d8c8a0" class="ol"/><path d="M${x - 16},520 L${x - 16},1900 M${x + 16},520 L${x + 16},1900" stroke="#cdbb94" stroke-width="5"/></g>`;
  const E = shot(S, 'E', tE, S.dur, { cam: [1.0, 540, 1060], layers: [
    [0, `${hall('hook-hl', { wall: '#5a3038', hang: '#c8a040', floor: '#7a4a2e' })}<rect x="-900" y="-1400" width="2900" height="2092" fill="#3a1c24"/>${mughalArches('hook-Ear', -120, 1200, 1400, 640, 5)}
      ${glow(S, 540, 1150, 560, 'glowL', [[r2(tE + 0.1), 0.5, 0.4, 2.2, 0.4]])}`],
    [0.5, `<rect x="-900" y="1400" width="2900" height="700" fill="#d2bc94"/>${floorLines}
      <path d="M480,1440 L600,1440 L615,1510 L665,1585 L740,1690 L825,1830 L904,1950 L176,1950 L255,1830 L340,1690 L415,1585 L465,1510 Z" fill="#9a1e2e" class="ol"/>
      <path d="M492,1450 L588,1450 L602,1512 L650,1588 L722,1694 L805,1834 L868,1930 L212,1930 L275,1834 L358,1694 L430,1588 L478,1512 Z" fill="none" stroke="#e0b040" stroke-width="6"/>
      ${canopySeat('hook-Eth', 540, 1440, 0.9)}
      ${lamp(352, 1438, 1.5)}${lamp(728, 1438, 1.5)}${flames('hook-Efl1', 352, 1402, 0.14)}${flames('hook-Efl2', 728, 1402, 0.14)}`],
    [0.8, `${scroll('hook-Efm', 540, 1566, 1.3, { mode: 'rolled' })}
      ${glow(S, 540, 1540, 260, 'glowGold', [[r2(tE + 0.3), 0.6, 0.4, 2.0, 0.4]])}
      ${motes('hook-Edm', 83, 16, [320, 800], [1000, 1420], '#ffe6b0', tE, S.dur - tE, -40)}`],
    [1, courtiers],
    [1.3, `${column(-20)}${column(1100)}`],
  ] });
  cam(E, tE, r2(S.dur - tE), [1.24, 540, 1160]);
  S.J(`flick('#hook-Efl1', ${tE}, ${r2(S.dur - tE)}); flick('#hook-Efl2', ${tE}, ${r2(S.dur - tE)});
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `blink('#hook-Ec${i}', ${r2(tE + 0.7 + i * 0.31)}); rot('#hook-Ec${i}-upper', ${r2(tE + 0.2 + (i % 4) * 0.2)}, -1, 1.2, 1.6, 'sine.inOut', ' 0 -80');`).join('\n    ')}
    tl.fromTo('#hook-Efm', { y: 0 }, { y: -4, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: 2, immediateRender: false }, ${r2(tE + 0.6)});`);
  whip(S, tE, D, E, 'y', 1);
  title(S, 't5', r2(w('कैसा') - 0.3), 2.3, 'कैसा ख़त?', { top: 300, size: 100 });
  sfx(S, 'impact', tE, 0.45); sfx(S, 'swell', r2(tE + 0.1), 0.3);
  // a title's light-sweep bar waits at the left edge from time 0 (the engine renders its first state at once); keep it invisible until its title starts
  S.J(`tl.set(['#hook-t1 .bar', '#hook-t2 .bar', '#hook-t3 .bar', '#hook-t4 .bar', '#hook-t5 .bar'], { opacity: 0 }, 0);`);

  scenes.push(S);
}
