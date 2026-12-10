// end: 1708 the gifts to the Khalsa warrior, 1710 Chappar Chiri, the two lamps of Sirhind, the talwar and the pen, the greeting at sunrise.
// No Guru, no Sahibzada, no Panj Pyara is drawn: the Nishan Sahib, the camp, two lamps, a raised talwar and a pen stand for them.
import { sky, peaks, field, man, PAL, P, shot, cam, truck, whip, fog, title, r1, r2, rng, jawan, nishanSahib, pennant, tent, campfire, poplar, denseRanks, rays, sun, glow, goldIn, sparks, burst, puff, glints, ik, SH, fk, campaignMap, mapFrame, card, labelIn, place_, unit, place, arrow, drawArrow, clash, pushBack, loss, stamp, stampIn, northArrow, mapFight, LEGEND, akaliFort, akaliTalwar, weather, cloudBank, lamp, rad } from '../kit.mjs';
import { nagara, stoneTable, foldedCloth, arrowBundle, quiver, scrollDesk, reedPen, inkTrail, sirhindTower } from '../new/end.mjs';

// ---------------- the Khalsa of 1708: blue coats, saffron and white turbans ----------------
const KC = ['#2a4a8a', '#34589e', '#1f3a7a'], KH = ['#f0902a', '#2a4a8a', '#f4f0e8', '#f0902a'];
const K1 = PAL.mahan;
const K2 = { ...PAL.mahan, cloth: '#e8e0d0', clothSh: '#cfc6b0', torso: '#e8e0d0', sleeve: '#e8e0d0', legs: '#e8e0d0', crown: '#2a4a8a', crownSh: '#1f3a6a', dastarBand: '#f0902a', sash: '#2a4a8a', belt: '#2a4a8a', border: '#2a4a8a' };
const K3 = { ...PAL.nalwaYoung, cloth: '#2a4a8a', clothSh: '#1f3a6a', torso: '#2a4a8a', sleeve: '#2a4a8a', crown: '#f0902a', crownSh: '#c8701a', border: '#f0902a', sash: '#f0902a', belt: '#f0902a', beard: '#2a1e18', beardType: 'full', stache: 'curl' };
const lowEl = (a, b) => a[1] > b[1];
const prayer = () => ({ R: ik(SH.R, [26, -392], lowEl), L: ik(SH.L, [-26, -392], lowEl) });
const crowd = (pre, rows, wpn, o = {}) => rows.map(([y, k, x0, n, dx], r) => { let s = ''; for (let i = 0; i < n; i++) s += jawan(`${pre}${r}-${i}`, r1(x0 + i * dx), y, k, !!o.flip, 'dogra', wpn(i + r * 3), { coat: KC[(i + r) % 3], capCol: KH[(i * 5 + r * 2) % 4], phase: i % 2 === 1, ...(o.o || {}) }); return s; }).join('');
const few = (pre, list) => list.map(([x, y, k, flip, wpn, jo], i) => jawan(`${pre}${i}`, x, y, k, flip, 'dogra', wpn, { coat: KC[i % 3], capCol: KH[(i * 3 + 1) % 4], phase: i % 2 === 1, ...(jo || {}) })).join('');
const tufts = (seed, y0, y1, n, col) => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = r1(-60 + R() * 1200), y = r1(y0 + R() * (y1 - y0)), h = r1(14 + R() * 22); s += `<path d="M${x - 6},${y} L${x - 2},${r1(y - h)} L${x + 1},${r1(y - h * 0.6)} L${x + 5},${r1(y - h * 1.1)} L${x + 8},${y} Z" fill="${col}"/>`; } return s; };
const WPN = (i) => (i % 4 === 0 ? 'sword' : 'spear');

export default function ({ open, sfx, scenes, RIVERS }) {
  const [S, w] = open('end');
  const tB = r2(w('बंदा') - 0.1), tC = r2(w('नगाड़ा') - 0.1), tD = r2(w('और') - 0.1), tE = r2(w('पंजाब') - 0.1), tF = r2(w('और', 2) - 0.2), tG = r2(w('जिसके') - 0.3);
  const tH = r2(w('शहीद') - 0.2), tI = r2(w('गुरु', 2) - 0.2), tJ = r2(w('और', 3) - 0.2), tK = r2(w('ज़ुल्म') - 0.1), tL = r2(w('वाहेगुरु') - 0.15), tM = r2(w('वाहेगुरु', 2) - 0.2);
  const FATEH = w('फ़तेह');

  // little life: birds that cross, mist that drifts, smoke that rises
  const birds = (id, pts, t0, d, dx, dy, k = 1) => pts.map(([x, y], i) => {
    S.J(`tl.fromTo('#${id}-m${i}', { x: 0, y: 0 }, { x: ${dx + i * 14}, y: ${dy - i * 6}, duration: ${r2(d)}, ease: 'none', immediateRender: true }, ${r2(t0)});
      tl.fromTo('#${id}-w${i}', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1,0.4)' }, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(d / 0.2))}, immediateRender: false }, ${r2(t0 + i * 0.05)});`);
    return `<g transform="translate(${x},${y}) scale(${k})"><g id="${id}-m${i}"><g id="${id}-w${i}"><path d="M-24,0 Q-12,-18 0,-2 Q12,-18 24,0" fill="none" stroke="#2a1e30" stroke-width="4.5" stroke-linecap="round"/></g></g></g>`;
  }).join('');
  const mist = (id, y, n, seed, op = 0.3, grad = 'glowL') => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) { s += `<ellipse id="${id}-${i}" cx="${r1(-100 + R() * 1280)}" cy="${r1(y + (R() - 0.5) * 50)}" rx="${r1(360 + R() * 260)}" ry="${r1(46 + R() * 40)}" fill="url(#${grad})" opacity="${op}"/>`; S.J(`tl.fromTo('#${id}-${i}', { x: ${r1(-90 - R() * 60)} }, { x: ${r1(100 + R() * 90)}, duration: ${S.dur}, ease: 'none', immediateRender: true }, 0);`); } return s; };
  const smoke = (x, y, t0, t1, k = 1) => { let s = ''; for (let t = t0; t < t1; t += 0.9) s += puff(S, x, y, r2(t), k, 1.7, 'smokeG'); return s; };
  const spin = (id, t0, t1) => `rot('#${id}', ${t0}, 0, 9, ${r2(t1 - t0)}, 'none');`;
  const wav = (id, t0, t1, a = 6, per = 0.45) => `wave('#${id}-flag', ${t0}, ${r2(t1 - t0)}, ${a}, ${per});`;
  const T = (id, t, d, text, o = {}) => title(S, id, r2(t), r2(d), text, { top: 300, size: 100, ...o });

  // ====================================================================================================
  // A  the camp at dawn: Nishan Sahib upright, the gifts on a stone table (no figure of the Guru)
  // ====================================================================================================
  const tbA = `<g transform="translate(330,1740) scale(1.4)">${stoneTable('end-tbA', 0, 0, 440)}${nagara('end-ngA', -128, -132, 0.62)}${foldedCloth('end-fcA', -4, -132, 116)}${arrowBundle('end-abA', 124, -138, 0.66, -8)}</g>`;
  const A = shot(S, 'A', 0, tB, { cam: [1.0, 540, 1340], layers: [
    [0, `${sky('end-skyA', ['#1c2a4a', '#6c78a6', '#f2c090', '#ffe2ae'])}${rays('end-rayA', 560, 1240, 26, 1800, '#fff0c0', 0.17)}${sun(560, 1240, 96)}${birds('end-bdA', [[150, 840], [236, 900], [320, 830]], 0, tB, 520, -60, 0.9)}`],
    [0.3, `${peaks(311, 1420, { rock: '#5d6c94', shade: '#4a5a84', line: 0, hMin: 120, hMax: 320, n: 7 })}${mist('end-msA', 1400, 3, 41, 0.4)}${peaks(312, 1490, { rock: '#46567a', shade: '#38466a', line: 0, hMin: 60, hMax: 170, n: 9 })}`],
    [0.6, `${field(313, 1520, '#566a46', { amp: 16 })}${tent(-10, 1556, 0.5, '#e6d8b8', '#c8701a', false, 'end-tnA1')}${tent(200, 1566, 0.46, '#d8ccb0', '#2a4a8a', true, 'end-tnA2')}${tent(930, 1560, 0.5, '#e6d8b8', '#c8701a', true, 'end-tnA3')}${tent(1090, 1572, 0.48, '#d8ccb0', '#2a4a8a', false, 'end-tnA4')}${campfire('end-cfA1', 620, 1580, 0.3)}${campfire('end-cfA2', 150, 1610, 0.26)}${smoke(620, 1530, 0.1, tB, 1.1)}${smoke(150, 1560, 0.4, tB, 0.9)}`],
    [1, `${field(314, 1650, '#62764a', { amp: 18 })}${tufts(81, 1670, 1850, 40, '#4e6238')}${nishanSahib('end-nsA', 820, 1752, 1.15)}${few('end-A', [[170, 1668, 0.74, false, 'spear'], [480, 1664, 0.76, true, 'sword']])}${tbA}${few('end-Af', [[20, 1800, 0.92, false, 'spear'], [706, 1796, 0.92, true, 'sword'], [930, 1790, 0.9, true, 'spear'], [610, 1850, 0.96, true, 'sword']])}`],
    [1.3, `${field(315, 1912, '#4e6038', { amp: 10 })}`],
  ] });
  cam(A, 0, tB, [1.08, 560, 1390], 'none');
  S.J(`${spin('end-rayA', 0, tB)} ${wav('end-nsA', 0, tB)}`);
  S.J(`tl.fromTo('#end-abA-h2', { opacity: 1 }, { opacity: 0.55, duration: 0.5, yoyo: true, repeat: 3, immediateRender: false }, 0.2);`);
  T('t1', w('सत्रह'), r2(tB - 0.05 - w('सत्रह')), '1708', { size: 120 });
  sfx(S, 'drumBed', 0.05, 0.2, { len: 2.4, fout: 0.6 }); sfx(S, 'swell', 1.9, 0.3);

  // ====================================================================================================
  // B  a Khalsa warrior kneels with joined palms before the upright flag; the camp watches
  // ====================================================================================================
  const B = shot(S, 'B', tB, tC, { cam: [1.06, 540, 1200], layers: [
    [0, `${sky('end-skyB', ['#1c2a4a', '#8a86b0', '#f6c08a', '#ffe0a8'])}${rays('end-rayB', 250, 1190, 22, 1800, '#fff0c0', 0.14)}${sun(250, 1190, 90)}${glow(S, 330, 1190, 760, 'glowGold', [[tB, 0.8, 0.4, 0.7, 0.6]])}${birds('end-bdB', [[700, 760], [790, 820]], tB, 1.5, 300, -40, 0.8)}`],
    [0.35, `${peaks(321, 1440, { rock: '#5d6c94', shade: '#4a5a84', line: 0, hMin: 110, hMax: 280, n: 7 })}${mist('end-msB', 1430, 2, 43, 0.35)}${field(322, 1510, '#566a46', { amp: 14 })}`],
    [0.6, `${tent(60, 1560, 0.6, '#e6d8b8', '#c8701a', false, 'end-tnB1')}${tent(990, 1566, 0.62, '#d8ccb0', '#2a4a8a', true, 'end-tnB2')}${few('end-B', [[210, 1600, 0.62, false, 'spear'], [300, 1612, 0.66, false, 'sword'], [880, 1606, 0.64, true, 'spear'], [790, 1614, 0.68, true, 'sword'], [140, 1624, 0.7, false, 'spear'], [940, 1626, 0.7, true, 'spear']])}`],
    [1, `${field(323, 1670, '#62764a', { amp: 16 })}${tufts(83, 1690, 1860, 36, '#4e6238')}${man('end-Bk', K1, 'man', 1.7, { X: 380, Y: 1750, pose: 'kneel', arms: prayer(), ex: { e: 'C', m: 'N' } })}${nishanSahib('end-nsB', 760, 1752, 1.2)}${man('end-Bf', K2, 'man', 1.7, { X: 836, Y: 1750, arms: { L: ik(SH.L, [-100, -330], lowEl), R: ik(SH.R, [-50, -300], lowEl) }, ex: { e: 'O', m: 'N' } })}`],
  ] });
  cam(B, tB, r2(tC - tB), [1.2, 560, 1330], 'none');
  whip(S, tB, A, B, 'x', 1);
  S.J(`${spin('end-rayB', tB, tC)} ${wav('end-nsB', tB, tC)} nod('#end-Bk', ${r2(tB + 0.3)}, 0, 14, 0.5);`);
  title(S, 't2', w('बंदा'), r2(tC - 0.1 - w('बंदा')), 'बंदा सिंह बहादुर', { top: 300, size: 92 });
  sfx(S, 'swell', r2(tB + 0.5), 0.28); sfx(S, 'drum', r2(tB + 0.05), 0.4, { len: 1.0, fout: 0.3 });

  // ====================================================================================================
  // C  the nagara is struck, the Nishan Sahib rises over it, gold sparks from the drumhead
  // ====================================================================================================
  const strikes = [0.1, 0.44, 0.78, 1.12, 1.46].map((d) => r2(w('नगाड़ा') + d));
  const DX = 450, DY = 1745, DK = 2.0, HEAD = [DX, r1(DY - 68 * DK)];
  const dr = (id, X, flip) => man(id, K1, 'man', 1.75, { X, Y: 1792, flip, arms: { R: ik(SH.R, [flip ? 112 : 106, -262], lowEl), L: P.rest().L }, ex: { e: 'O', m: 'O' } });
  const sparksC = strikes.map((t) => burst(S, HEAD[0], HEAD[1], t, 210, 'glowGold', 0.45) + sparks(S, HEAD[0], HEAD[1] - 20, t, 14, 190, ['#ffd770', '#fff0b0', '#ffffff'])).join('');
  const C = shot(S, 'C', tC, tD, { cam: [1.0, 540, 1220], layers: [
    [0, `${sky('end-skyC', ['#2a2a54', '#b8604a', '#f8b86a', '#ffe6a8'])}${glow(S, 560, 1250, 800, 'glowGold', [[tC, 0.85, 0.4, 1.0, 0.5]])}${rays('end-rayC', 560, 1250, 22, 1800, '#fff0c0', 0.14)}`],
    [0.4, `${peaks(331, 1450, { rock: '#6a5a84', shade: '#544a6e', line: 0, hMin: 100, hMax: 260, n: 7 })}${mist('end-msC', 1440, 2, 47, 0.35)}${field(332, 1520, '#566a46', { amp: 12 })}${tent(110, 1566, 0.5, '#e6d8b8', '#c8701a', false, 'end-tnC1')}${tent(970, 1568, 0.52, '#d8ccb0', '#2a4a8a', true, 'end-tnC2')}`],
    [0.8, `${field(333, 1680, '#62764a', { amp: 14 })}${tufts(87, 1700, 1880, 30, '#4e6238')}${pennant('end-pnC1', 140, 1700, 0.85, false, '#f0902a', '#2a4a8a')}${pennant('end-pnC2', 920, 1706, 0.85, true, '#f0902a', '#2a4a8a')}<g id="end-nsCw">${nishanSahib('end-nsC', 680, 1670, 1.05)}</g>${few('end-C', [[160, 1730, 0.84, false, 'sword', { pose: -140 }], [840, 1740, 0.86, true, 'sword', { pose: -140 }]])}`],
    [1, `${dr('end-Cd1', 300, false)}${nagara('end-ngC', DX, DY, DK, { sticks: false })}${dr('end-Cd2', 600, true)}`],
    [1.3, sparksC],
  ] });
  cam(C, tC, r2(tD - tC), [1.2, 520, 1330], 'power2.in');
  whip(S, tC, B, C, 'x', -1);
  S.J(`tl.fromTo('#end-nsCw', { y: 330 }, { y: 0, duration: 0.8, ease: 'power2.out', immediateRender: true }, ${tC}); ${spin('end-rayC', tC, tD)} ${wav('end-nsC', tC, tD, 7)} ${wav('end-pnC1', tC, tD, 8, 0.35)} ${wav('end-pnC2', tC, tD, 8, 0.35)}`);
  strikes.forEach((t) => {
    for (const [p, fl] of [['end-Cd1', false], ['end-Cd2', true]]) S.J(`swing('#${p}', ${r2(t - 0.16)}, 0, -24, 0.14, 'power2.out'); swing('#${p}', ${t}, -24, 0, 0.1, 'power2.in'); bob('#end-ngC', ${t}, 0.12, 7, 0.06);`);
    sfx(S, 'drum', t, 0.45, { len: 0.5, fout: 0.2 });
  });
  title(S, 't3', w('नगाड़ा'), r2(tD - 0.08 - w('नगाड़ा')), 'नगाड़ा और निशान साहिब', { top: 300, size: 90 });
  sfx(S, 'impact', r2(w('नगाड़ा') + 0.1), 0.5); sfx(S, 'horn', r2(tC + 0.5), 0.3, { len: 1.2, fout: 0.4 });

  // ====================================================================================================
  // D  five arrows bound in saffron, lifted in both hands, the heads catching gold light
  // ====================================================================================================
  const dX = 540, dY = 1872, dS = 0.946;                                 // FIG('man', 2.2)
  const up = { R: ik(SH.R, [52, -392], lowEl), L: ik(SH.L, [-52, -392], lowEl) }, lo = { R: ik(SH.R, [52, -262], lowEl), L: ik(SH.L, [-52, -262], lowEl) };
  const hand = (side) => [r1(dX + (side === 'R' ? 1 : -1) * 52 * dS), r1(dY - 392 * dS)];
  const bunY = r1(dY - 392 * dS - 14), bunAng = -9, tips = [-9, -4.5, 0, 4.5, 9].map((a) => { const ang = rad(bunAng + a), L = 150 * 1.7; return [r1(540 + L * Math.cos(ang)), r1(bunY + L * Math.sin(ang))]; });
  const D = shot(S, 'D', tD, tE, { cam: [1.05, 540, 1230], layers: [
    [0, `${sky('end-skyD', ['#4a2a4a', '#d0703a', '#ffc860', '#fff0c0'])}${glow(S, 540, 1330, 820, 'glowGold', [[tD, 0.9, 0.3, 1.2, 0.5]])}${rays('end-rayD', 540, 1330, 24, 1800, '#fff4c8', 0.2)}`],
    [0.6, `${peaks(341, 1500, { rock: '#8a5a5a', shade: '#6a4a52', line: 0, hMin: 90, hMax: 220, n: 7 })}${field(342, 1620, '#7a7a4a', { amp: 12 })}`],
    [1, `${field(343, 1760, '#6a7a46', { amp: 12 })}${tufts(91, 1780, 1900, 24, '#55683a')}${quiver('end-qvD', 880, 1862, 2.1)}${man('end-Dk2', K2, 'man', 1.45, { X: 240, Y: 1826, arms: prayer(), ex: { e: 'C', m: 'N' } })}<g id="end-Dw">${man('end-Dk', K1, 'man', 2.2, { X: dX, Y: dY, arms: up, ex: { e: 'O', m: 'S' } })}<g id="end-Dbd">${arrowBundle('end-abD', 540, bunY, 1.7, bunAng)}<circle cx="${hand('R')[0]}" cy="${hand('R')[1]}" r="17" fill="${K1.skin}" class="ol"/><circle cx="${hand('L')[0]}" cy="${hand('L')[1]}" r="17" fill="${K1.skin}" class="ol"/></g></g>`],
    [1.3, `${glints(S, tips.map(([x, y]) => [x, y, 1.1]), tD + 0.4, tE)}${sparks(S, tips[2][0], tips[2][1], r2(tD + 0.55), 16, 150)}`],
  ] });
  cam(D, tD, r2(tE - tD), [1.22, 560, 1420], 'power1.in');
  fog(S, tD, 540, 1300, '#ffe2a0');
  const dA1 = r1(lo.R[0] - up.R[0]), dA2 = r1(lo.R[1] - up.R[1]), dL1 = r1(lo.L[0] - up.L[0]), dL2 = r1(lo.L[1] - up.L[1]), rise = r1(130 * dS);
  S.J(`rot('#end-Dk-RA', ${tD}, ${dA1}, 0, 0.95, 'power2.out'); rot('#end-Dk-RF', ${tD}, ${dA2}, 0, 0.95, 'power2.out'); rot('#end-Dk-LA', ${tD}, ${dL1}, 0, 0.95, 'power2.out'); rot('#end-Dk-LF', ${tD}, ${dL2}, 0, 0.95, 'power2.out');
    tl.fromTo('#end-Dbd', { y: ${rise} }, { y: 0, duration: 0.95, ease: 'power2.out', immediateRender: true }, ${tD}); ${spin('end-rayD', tD, tE)} nod('#end-Dk2', ${r2(tD + 0.4)}, 0, 12, 0.5);`);
  goldIn(S, r2(tD + 0.55), 0.4, 0.3, 0.7);
  title(S, 't4', w('पाँच'), r2(tE - 0.05 - w('पाँच')), 'पाँच तीर', { top: 300, size: 110 });
  sfx(S, 'unsheath', r2(tD + 0.1), 0.3); sfx(S, 'swell', r2(tD + 0.9), 0.3);

  // ====================================================================================================
  // E  the Khalsa column marches north under the Nishan Sahib, the nagara beating at its head
  // ====================================================================================================
  const rowsE = denseRanks({ y0: 1640, y1: 1830, k0: 0.55, k1: 0.82, rows: 6, xL: -320, xR: 1300, fit: 0.7 });
  const poplars = [...Array(17)].map((_, i) => poplar(-120 + i * 82, 1476 + (i % 3) * 8, 0.42 + (i % 4) * 0.04)).join('');
  const furrows = (y0, n, col) => [...Array(n)].map((_, i) => `<path d="M-900,${y0 + i * 26} Q540,${y0 + i * 26 - 24 - i * 3} 2000,${y0 + i * 26 + 8}" fill="none" stroke="${col}" stroke-width="${3 + i}" opacity="0.5"/>`).join('');
  const E = shot(S, 'E', tE, tF, { layers: [
    [0, `${sky('end-skyE', ['#4a7ac0', '#9cc0e4', '#f0e4c0'])}${sun(830, 1020, 70)}${cloudBank(-200, 1300, 560, 50, 9, 7, '#fff6e8', '#ffffff')}${birds('end-bdE', [[120, 700], [210, 760], [300, 690], [190, 640]], tE, 2.8, 900, -80, 0.9)}`],
    [0.4, `${peaks(351, 1470, { rock: '#7a92b4', shade: '#6a82a4', line: 0, hMin: 60, hMax: 150, n: 9 })}${field(352, 1480, '#9ab868', { amp: 10 })}${poplars}`],
    [0.7, `${field(353, 1540, '#86ac52', { amp: 16 })}${furrows(1560, 4, '#6f9640')}`],
    [1, `${field(354, 1620, '#7aa04a', { amp: 14 })}${furrows(1650, 6, '#628a3a')}<g id="end-Egrp"><g id="end-Ecol">${crowd('end-Ek', rowsE, (i) => (i % 5 === 0 ? 'sword' : i % 7 === 3 ? 'musket' : 'spear'))}${jawan('end-Ebr', 470, 1836, 0.9, false, 'dogra', 'none', { coat: '#1f3a7a', capCol: '#f0902a' })}${jawan('end-Edr', 640, 1832, 0.9, false, 'dogra', 'none', { coat: '#2a4a8a', capCol: '#f4f0e8', pose: -50 })}</g>${nishanSahib('end-nsE', 502, 1838, 1.3)}${nagara('end-ngE', 800, 1832, 1.5, { sticks: false })}${pennant('end-pnE', 340, 1800, 0.9, false, '#f0902a', '#2a4a8a')}</g>`],
    [1.3, `${puff(S, 130, 1810, r2(tE + 0.2), 1.5, 1.6, 'smokeG')}${puff(S, 90, 1830, r2(tE + 1.0), 1.6, 1.6, 'smokeG')}${puff(S, 150, 1800, r2(tE + 1.8), 1.5, 1.6, 'smokeG')}`],
  ] });
  truck(E, tE, r2(tF - tE), 110, 0, 'none');
  whip(S, tE, D, E, 'x', 1);
  S.J(`jog('#end-Ecol', ${tE}, ${r2(tF - tE)}); move('#end-Egrp', ${tE}, ${r2(tF - tE)}, { x: 0 }, { x: 230 }, 'none'); ${wav('end-nsE', tE, tF, 7)} ${wav('end-pnE', tE, tF, 8, 0.35)}
    tl.fromTo('#end-Edr .wa', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(-22)' }, duration: 0.17, ease: 'sine.inOut', yoyo: true, repeat: ${Math.floor((tF - tE) / 0.17) - 1}, immediateRender: false }, ${tE});
    bob('#end-ngE', ${tE}, ${r2(tF - tE)}, 5, 0.17);`);
  title(S, 't5', w('पंजाब'), r2(tF - 0.1 - w('पंजाब')), 'पंजाब की ओर', { top: 300, size: 104 });
  sfx(S, 'drumBed', tE, 0.25, { len: 2.6, fout: 0.5 }); sfx(S, 'horn', r2(tE + 0.3), 0.25, { len: 1.5, fout: 0.4 });

  // ====================================================================================================
  // F  the map: the saffron Khalsa column meets the green army of Sirhind at Chappar Chiri; the green block breaks, its card is stamped
  // ====================================================================================================
  LEGEND.khalsa = { fill: '#f0902a', edge: '#1f3a8a', name: 'ख़ालसा' };
  LEGEND.sirhind = { fill: '#2f8a4a', edge: '#1a5a2a', name: 'सरहिंद' };
  const M = campaignMap('end-map', [75.6, 77.6, 29.9, 31.5], [90, 500, 900], RIVERS, { kind: 'valley' });
  const FR = mapFrame(M, 'end-fr', { title: 'पंजाब · सन् १७१०' });
  const CP = M.pt(30.74, 76.72), SIR = M.pt(30.64, 76.38), tHit = w('जंग'), tMapA = r2(tHit - 0.5), tWazir = w('वज़ीर'), tMara = w('मारा');
  const kU = ['end-kU1', 'end-kU2', 'end-kU3'], sU = ['end-sU1', 'end-sU2', 'end-sU3'];
  const kStart = [[830, 1262, -60], [892, 1226, -60], [858, 1306, -60]], kHold = [[676, 950, -62], [716, 916, -62], [668, 990, -62]];
  const sStart = [[452, 870, 100], [436, 930, 100], [458, 992, 100]], sHold = [[540, 880, 118], [548, 934, 112], [538, 838, 120]];
  const F = shot(S, 'F', tF, tG, { kind: 'map', cam: [1.0, 540, 930], layers: [
    [0, M.svg],
    [0.2, FR.over],
    [1, `${place_('end-pS', SIR[0], SIR[1], 'सरहिंद', { r: 12, size: 54, dy: -38 })}${place_('end-pC', CP[0], CP[1], 'चप्पड़ चिड़ी', { r: 12, size: 56, dy: -168 })}${northArrow(170, 640)}
      ${arrow('end-arK', [[812, 1262], [748, 1150], [690, 1040], [636, 962]], 'khalsa', 26)}
      ${sU.map((id, i) => unit(id, 'sirhind', 'infantry', ...sStart[i], 0.62)).join('')}${kU.map((id, i) => unit(id, 'khalsa', 'infantry', ...kStart[i], 0.62)).join('')}
      ${card('end-cdK', 902, 1120, 'khalsa', 'ख़ालसा')}${card('end-cdS', 262, 1130, 'sirhind', 'वज़ीर ख़ान')}${stamp('end-stS', 262, 1086, 'clash', 1.0)}
      ${clash(S, CP[0], CP[1], tHit, 0.9, [...kU, ...sU], { silent: true })}
      ${mapFight(S, 'end-mf', { x: CP[0], y: CP[1], dir: [-0.8, -0.5], t0: tMapA, t1: tG, atk: 'khalsa', def: 'sirhind', n: 14, r: 22 })}`],
  ] });
  cam(F, tF, r2(tG - tF), [1.4, 600, 905], 'power1.inOut');
  whip(S, tF, E, F, 'x', -1);
  kU.forEach((id, i) => place(S, id, r2(tF + 0.45 + i * 0.12), 1.7, kHold[i]));
  sU.forEach((id, i) => place(S, id, r2(tF + 0.9 + i * 0.1), 1.3, sHold[i]));
  drawArrow(S, 'end-arK', r2(tF + 0.25), 1.6, { silent: true });
  pushBack(S, sU, kU, tHit, { dir: [-0.8, -0.5], dist: 90, loss: 0.75, silent: true });
  sU.forEach((id) => loss(S, id, tMara, 0, 0.5));
  labelIn(S, 'end-pS-t', r2(tF + 0.5)); labelIn(S, 'end-pC-t', w('चप्पड़'));
  S.J(`tl.fromTo('#end-cdK', { attr: { transform: 'translate(902,1120) scale(0)' }, opacity: 0 }, { attr: { transform: 'translate(902,1120) scale(1)' }, opacity: 1, duration: 0.35, ease: 'back.out(1.9)', immediateRender: false }, ${r2(tF + 0.3)});
    tl.fromTo('#end-cdS', { attr: { transform: 'translate(262,1130) scale(0)' }, opacity: 0 }, { attr: { transform: 'translate(262,1130) scale(1)' }, opacity: 1, duration: 0.35, ease: 'back.out(1.9)', immediateRender: false }, ${tWazir});
    tl.to('#end-cdS', { opacity: 0.55, duration: 0.4 }, ${r2(tMara + 0.3)});`);
  stampIn(S, 'end-stS', r2(tMara + 0.22));
  T('t6', w('सत्रह', 2), 1.2, '1710', { size: 120 });
  T('t7', w('चप्पड़'), r2(tMara + 0.3 - w('चप्पड़')), 'चप्पड़ चिड़ी', { size: 104 });
  sfx(S, 'drum', r2(tF + 0.05), 0.35, { len: 1.5, fout: 0.4 }); sfx(S, 'horn', r2(tHit - 0.9), 0.3, { len: 1.4, fout: 0.4 });

  // ====================================================================================================
  // G  Sirhind's tower at first light: the two small lamps still burning in its window, warriors below in silence
  // ====================================================================================================
  const TX = 380, TY = 1700, TK = 0.7;
  const below = (pre, ex) => [[96, 1752, 0.82, K1, false], [212, 1784, 0.86, K2, false], [330, 1748, 0.8, K3, true], [470, 1786, 0.86, K1, true], [590, 1756, 0.82, K2, true], [700, 1780, 0.84, K3, true]].map(([x, y, k, pal, flip], i) => man(`${pre}${i}`, pal, 'man', k, { X: x, Y: y, flip, arms: P.rest(), ex })).join('');
  const G = shot(S, 'G', tG, tH, { layers: [
    [0, `${sky('end-skyG', ['#1e2848', '#6a6c9c', '#e8aa9a', '#ffe4b4'])}${sun(800, 1260, 74)}${glow(S, 800, 1260, 520, 'glowL', [[tG, 0.5, 0.5, 1.2, 0.5]])}`],
    [0.3, `${peaks(361, 1440, { rock: '#5a5a88', shade: '#48487a', line: 0, hMin: 80, hMax: 230, n: 8 })}${akaliFort('end-fG', 860, 1470, 0.42)}${mist('end-msG', 1450, 3, 53, 0.38)}`],
    [0.65, `${field(362, 1560, '#566a46', { amp: 12 })}${[0, 1, 2, 3, 4, 5].map((i) => poplar(30 + i * 190, 1590, 0.5)).join('')}${mist('end-msG2', 1600, 2, 59, 0.3)}`],
    [1, `${field(363, 1690, '#5e7248', { amp: 10 })}${tufts(93, 1710, 1900, 30, '#4a5e34')}${sirhindTower('end-twG', TX, TY, TK)}${below('end-Gw', { e: 'O', m: 'N' })}${birds('end-bdG', [[330, 700], [390, 668], [440, 704], [360, 636], [420, 640]], r2(tG + 0.5), 1.6, 330, -420, 0.8)}`],
  ] });
  truck(G, tG, r2(tH - tG), 0, -70, 'sine.inOut');
  whip(S, tG, F, G, 'y', 1);
  S.J(`flick('#end-twG-w', ${tG}, ${r2(tH - tG)}); tl.fromTo('#end-twG-w .lmp', { opacity: 0.75 }, { opacity: 1, duration: 0.2, yoyo: true, repeat: 9, ease: 'sine.inOut', immediateRender: false }, ${tG});`);
  title(S, 't8', w('जिसके'), r2(tH - 0.1 - w('जिसके')), 'जिसके हुक्म पर', { top: 300, size: 100 });
  sfx(S, 'bell', r2(tG + 0.1), 0.35); sfx(S, 'deep', r2(tG + 0.2), 0.3);

  // ====================================================================================================
  // H  the two lamps turn gold, the light spreads over the tower, the warriors bow their heads together
  // ====================================================================================================
  const H = shot(S, 'H', tH, tI, { cam: [1.0, 540, 1000], layers: [
    [0, `${sky('end-skyH', ['#5a2a3a', '#d8803a', '#ffd088', '#fff2c8'])}${sun(800, 1260, 74)}${rays('end-rayH', 800, 1260, 20, 1800, '#fff0c0', 0.12)}`],
    [0.3, `${peaks(371, 1440, { rock: '#7a5a78', shade: '#624a68', line: 0, hMin: 80, hMax: 230, n: 8 })}${akaliFort('end-fH', 860, 1470, 0.42)}${mist('end-msH', 1450, 3, 61, 0.4)}`],
    [0.65, `${field(372, 1560, '#6a7248', { amp: 12 })}${[0, 1, 2, 3, 4, 5].map((i) => poplar(30 + i * 190, 1590, 0.5)).join('')}`],
    [1, `${field(373, 1690, '#6e7a48', { amp: 10 })}${tufts(97, 1710, 1900, 30, '#55683a')}${sirhindTower('end-twH', TX, TY, TK)}${below('end-Hw', { e: 'C', m: 'N' })}`],
    [1.3, `${glow(S, TX, 1250, 820, 'glowGold', [[r2(tH + 0.35), 0.9, 0.9, 1.0, 0.6]])}${birds('end-bdH', [[330, 700], [390, 668], [440, 704], [360, 636]], r2(tH + 0.3), 1.6, 300, -380, 0.8)}`],
  ] });
  cam(H, tH, r2(tI - tH), [1.15, 380, 1130], 'power1.inOut');
  fog(S, tH, 400, 1250, '#ffd88a');
  S.J(`flick('#end-twH-w', ${tH}, ${r2(tI - tH)}); ${spin('end-rayH', tH, tI)}
    tl.to('#end-twH-w-gf1', { opacity: 1, duration: 0.6 }, ${r2(tH + 0.2)}); tl.to('#end-twH-w-gf2', { opacity: 1, duration: 0.6 }, ${r2(tH + 0.35)});
    tl.fromTo('#end-twH-w-gold', { opacity: 0, attr: { r: 120 } }, { opacity: 0.95, attr: { r: 620 }, duration: 1.3, ease: 'power2.out', immediateRender: false }, ${r2(tH + 0.25)});`);
  for (let i = 0; i < 6; i++) S.J(`nod('#end-Hw${i}', ${r2(tH + 0.7 + i * 0.03)}, 0, 24, 0.6);`);
  weather.embers(S, { t0: r2(tH + 0.2), t1: tI, fin: 0.4, fout: 0.3 });
  title(S, 't9', r2(tH + 0.05), r2(tI - 0.1 - tH - 0.05), 'छोटे साहिबज़ादे', { top: 300, size: 100 });
  sfx(S, 'bell', r2(tH + 0.2), 0.35); sfx(S, 'swell', r2(tH + 0.9), 0.3);

  // ====================================================================================================
  // I  a Khalsa warrior raises a talwar into the saffron dawn, the blade throws a gold flash over the Nishan Sahib (no figure of the Guru)
  // ====================================================================================================
  const iX = 400, iY = 1830, iS = 0.946, tw = (() => { const [a1, a2] = P.swordHigh().R, t1 = rad(a1), t2 = rad(a1 + a2), S0 = SH.R; const el = [S0[0] - 105 * Math.sin(t1), S0[1] + 105 * Math.cos(t1)]; return [r1(iX + iS * (el[0] - 410 * Math.sin(t2))), r1(iY + iS * (el[1] + 410 * Math.cos(t2)))]; })();
  const tUp = r2(w('तलवार') - 0.1);
  const I = shot(S, 'I', tI, tJ, { cam: [1.0, 540, 1050], layers: [
    [0, `${sky('end-skyI', ['#3a2a58', '#d8704a', '#f6b068', '#ffe8b0'])}${rays('end-rayI', 280, 1110, 28, 1800, '#fff4d0', 0.18)}${sun(280, 1110, 100)}${birds('end-bdI', [[640, 700], [730, 760], [820, 690]], tI, 3, 380, -60, 0.9)}`],
    [0.35, `${peaks(381, 1430, { rock: '#8a6a88', shade: '#6e5470', hMin: 160, hMax: 380, n: 6, snow: '#ffe8d8', snowS: '#f0b8a8', line: 0.4 })}${mist('end-msI', 1440, 2, 67, 0.36)}${field(382, 1510, '#76784a', { amp: 12 })}`],
    [0.7, `${field(383, 1640, '#6e7e4a', { amp: 14 })}${tufts(99, 1660, 1880, 34, '#566a38')}${nishanSahib('end-nsI', 770, 1722, 1.55)}`],
    [1, `${few('end-I', [[170, 1790, 0.86, false, 'sword'], [650, 1796, 0.88, true, 'sword']])}${man('end-Ih', K1, 'man', 2.2, { X: iX, Y: iY, arms: P.swordHigh(), ex: { e: 'O', m: 'O' } })}`],
    [1.3, `${burst(S, tw[0], tw[1], tUp, 260, 'glowL', 0.7)}${sparks(S, tw[0], tw[1], tUp, 18, 190)}${glow(S, 770, 1180, 560, 'glowGold', [[tUp, 0.8, 0.2, 0.7, 0.7]])}${glints(S, [[tw[0] - 20, tw[1] + 30, 1.2], [tw[0] + 30, tw[1] + 90, 0.9]], tUp, tJ)}`],
  ] });
  cam(I, tI, r2(tJ - tI), [1.1, 520, 1090], 'none');
  whip(S, tI, H, I, 'x', 1);
  S.J(`${spin('end-rayI', tI, tJ)} ${wav('end-nsI', tI, tJ)} swing('#end-Ih', ${r2(tUp - 0.25)}, 60, 0, 0.45, 'power2.out'); arms('#end-I0', ${r2(tUp + 0.1)}, 0, -164, 0.35, 'back.out(1.6)'); arms('#end-I1', ${r2(tUp + 0.22)}, 0, -164, 0.35, 'back.out(1.6)');`);
  title(S, 't10', w('तलवार'), r2(tJ - 0.1 - w('तलवार')), 'तलवार भी', { top: 300, size: 110 });
  sfx(S, 'unsheath', tUp, 0.4); sfx(S, 'impact', r2(tUp + 0.15), 0.5);

  // ====================================================================================================
  // J  a reed pen moves over the scroll in lamplight, a thread of gold ink following; a Khalsa warrior bends over the desk
  // ====================================================================================================
  const jX = 330, jY = 1790, jS = 0.946, penK = 2.6, grip = [r1(17 * penK * 0.5), r1(-32 * penK * 0.5)];
  const zig = [[0, 0], [26, -8], [34, 4], [58, -6], [66, 6], [92, -2]], tip0 = [404, 1506];
  const ink = inkTrail('end-Jin', zig.map(([dx, dy]) => [tip0[0] + dx, tip0[1] + dy]), 4);
  const wr = zig.map(([dx, dy]) => ik(SH.R, [r1((tip0[0] + dx + grip[0] - jX) / jS), r1((tip0[1] + dy + grip[1] - jY) / jS)], lowEl));
  const tW = r2(tJ + 0.35), segD = 0.26;
  const wallJ = `<rect x="-900" y="-1400" width="2900" height="4200" fill="#241814"/><circle cx="640" cy="1330" r="900" fill="url(#glowL)" opacity="0.5"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<path d="M${-200 + i * 160},300 L${-200 + i * 160},1700" stroke="#33221a" stroke-width="8"/>`).join('')}
    ${[150, 540, 930].map((x, i) => `<path d="M${x - 110},1000 L${x - 110},560 Q${x},380 ${x + 110},560 L${x + 110},1000 Z" fill="#150e0a" stroke="#6a4428" stroke-width="7"/><path d="M${x - 110},830 L${x + 110},830 M${x - 110},680 L${x + 110},680" stroke="#6a4428" stroke-width="6"/>${[0, 1, 2, 3].map((j) => `<ellipse cx="${x - 70 + j * 46}" cy="${i % 2 ? 806 : 808}" rx="14" ry="22" fill="#d8c496" stroke="${'#2b1a14'}" stroke-width="3"/>`).join('')}${[0, 1, 2].map((j) => `<ellipse cx="${x - 50 + j * 50}" cy="656" rx="14" ry="22" fill="#c8b080" stroke="#2b1a14" stroke-width="3"/>`).join('')}`).join('')}`;
  const J = shot(S, 'J', tJ, tK, { cam: [1.0, 540, 1280], layers: [
    [0, wallJ],
    [0.6, `<rect x="-900" y="1640" width="2900" height="700" fill="#4a2420"/><path d="M-900,1640 L2000,1640" stroke="#2b1a14" stroke-width="6"/><path d="M-900,1700 Q540,1680 2000,1700 M-900,1790 Q540,1770 2000,1790" stroke="#6a3a30" stroke-width="5" fill="none" opacity="0.6"/>`],
    [1, `${scrollDesk('end-dkJ', 600, 1700, 520).replace('<g transform="translate(600,1700)"', '<g transform="translate(600,1700) scale(1.5)"')}<g id="end-Jlm">${lamp(900, 1500, 1.9)}</g>${ink.svg}${man('end-Jw', K1, 'man', 2.2, { X: jX, Y: jY, arms: { R: wr[0], L: ik(SH.L, [-70, -270], lowEl) }, ex: { e: 'O', m: 'N' } })}<g id="end-Jpw">${reedPen('end-Jpn', tip0[0], tip0[1], penK)}</g>${glints(S, [[470, 1480, 0.9], [520, 1500, 0.7], [440, 1470, 0.8]], r2(tW + 0.2), tK)}`],
  ] });
  cam(J, tJ, r2(tK - tJ), [1.4, 560, 1400], 'power1.inOut');
  fog(S, tJ, 560, 1500, '#f2b366');
  S.J(`tl.fromTo('#end-Jlm .lmp', { opacity: 0.7 }, { opacity: 1, duration: 0.19, yoyo: true, repeat: 14, ease: 'sine.inOut', immediateRender: false }, ${tJ});
    nod('#end-Jw', ${r2(tJ + 0.15)}, 0, 22, 0.5);
    tl.to('#end-Jpw', { keyframes: [${zig.slice(1).map(([dx, dy]) => `{ x: ${dx}, y: ${dy}, duration: ${segD}, ease: 'none' }`).join(', ')}] }, ${tW});
    tl.fromTo(['#end-Jin', '#end-Jin-i'], { attr: { 'stroke-dashoffset': ${ink.len} } }, { attr: { 'stroke-dashoffset': 0 }, duration: ${r2(segD * 5)}, ease: 'none', immediateRender: false }, ${tW});
    ${wr.slice(1).map(([a1, a2], i) => `rot('#end-Jw-RA', ${r2(tW + i * segD)}, ${r1(wr[i][0] - wr[0][0])}, ${r1(a1 - wr[0][0])}, ${segD}, 'none'); rot('#end-Jw-RF', ${r2(tW + i * segD)}, ${r1(wr[i][1] - wr[0][1])}, ${r1(a2 - wr[0][1])}, ${segD}, 'none');`).join(' ')}`);
  title(S, 't11', w('क़लम'), r2(tK - 0.1 - w('क़लम')), 'क़लम भी', { top: 300, size: 110 });
  sfx(S, 'whoosh', r2(tJ + 0.1), 0.3); sfx(S, 'swell', r2(tJ + 1.2), 0.25);

  // ====================================================================================================
  // K  a talwar and a reed pen crossed on a saffron cloth over the scroll in gold light; a warrior with a hand on his heart
  // ====================================================================================================
  const kdX = 540, kdY = 1780, kdK = 1.6, topY = r1(kdY - kdK * 145);
  const K = shot(S, 'K', tK, tL, { cam: [1.25, 540, 1330], layers: [
    [0, `${sky('end-skyK', ['#5a2a2a', '#d8803a', '#ffd88a', '#fff2c8'])}${rays('end-rayK', 540, 1050, 30, 1800, '#fff4c8', 0.22)}${glow(S, 540, 1050, 760, 'glowGold', [[tK, 0.8, 0.4, 1.4, 0.6]])}`],
    [0.6, `<rect x="-900" y="1500" width="2900" height="900" fill="#4a2a1e"/><path d="M-900,1500 L2000,1500" stroke="#2b1a14" stroke-width="6"/>${[90, 990].map((x) => `<path d="M${x - 80},1500 L${x - 80},1000 Q${x},860 ${x + 80},1000 L${x + 80},1500 Z" fill="#2a1810" stroke="#6a4428" stroke-width="6"/>`).join('')}${lamp(150, 1500, 1.8)}${lamp(930, 1500, 1.8)}`],
    [1, `${man('end-Kw', K1, 'man', 2.2, { X: 540, Y: 1690, arms: { L: ik(SH.L, [-16, -372], (a, b) => a[0] < b[0]), R: P.rest().R }, ex: { e: 'C', m: 'N' } })}
      ${scrollDesk('end-dkK', kdX, kdY, 520).replace(`<g transform="translate(${kdX},${kdY})"`, `<g transform="translate(${kdX},${kdY}) scale(${kdK})"`)}
      <path d="M200,${r1(topY - 28)} L930,${r1(topY - 28)} L900,${r1(topY + 32)} L170,${r1(topY + 32)} Z" fill="#f0902a" class="ol"/><path d="M200,${r1(topY - 28)} L930,${r1(topY - 28)} L918,${r1(topY - 16)} L188,${r1(topY - 16)} Z" fill="#f8a840"/><path d="M182,${r1(topY + 22)} L908,${r1(topY + 22)}" stroke="#e0b040" stroke-width="5"/>
      <g id="end-Ktw" transform="translate(${kdX - 20},${r1(topY + 2)}) rotate(-92) scale(1.25) translate(0,-170)">${akaliTalwar()}</g>
      ${reedPen('end-Kpn', 452, r1(topY + 24), 3.2, 48)}`],
    [1.3, `${sparks(S, 540, r1(topY + 20), r2(tK + 0.3), 18, 220)}${glints(S, [[430, r1(topY + 8), 1.3], [660, r1(topY + 28), 1.1], [540, r1(topY - 20), 1.2]], tK, tL)}`],
  ] });
  cam(K, tK, r2(tL - tK), [1.0, 540, 1250], 'power1.inOut');
  whip(S, tK, J, K, 'x', -1);
  S.J(`${spin('end-rayK', tK, tL)}`);
  title(S, 't12', r2(tK + 0.1), r2(tL - 0.1 - tK - 0.1), 'तलवार भी, क़लम भी', { top: 300, size: 100 });
  sfx(S, 'clang', r2(tK + 0.25), 0.4); sfx(S, 'swell', r2(tK + 1.2), 0.3); sfx(S, 'bell', r2(tK + 0.5), 0.3);

  // ====================================================================================================
  // L  the Nishan Sahib at sunrise fills the frame; Khalsa ranks cheer below as the greeting is said
  // M  the flag held to the end on a clear picture
  // ====================================================================================================
  const rowsL = denseRanks({ y0: 1660, y1: 1860, k0: 0.56, k1: 0.9, rows: 5, xL: -110, xR: 1190, fit: 0.66 });
  const finale = (pre, o) => [
    [0, `${sky(`end-sky${pre}`, o.sky)}${rays(`end-ray${pre}`, 480, o.sunY, 30, 1800, '#fff4d0', 0.2)}<circle cx="480" cy="${o.sunY}" r="470" fill="url(#sunG)"/><circle cx="480" cy="${o.sunY}" r="${o.sunR}" fill="#fff0c8"/>${birds(`end-bd${pre}`, [[160, 900], [260, 960], [360, 880], [240, 820]], o.t0, 3.4, 700, -120, 1)}`],
    [0.35, `${peaks(o.seed, 1440, { rock: '#8a6a88', shade: '#6e5470', hMin: 170, hMax: 400, n: 6, snow: '#ffe8d8', snowS: '#f0b8a8', line: 0.4 })}${mist(`end-ms${pre}`, 1440, 2, o.seed + 3, 0.34)}${field(o.seed + 1, 1520, '#76784a', { amp: 12 })}${[0, 1, 2, 3, 4, 5, 6].map((i) => poplar(10 + i * 170, 1540, 0.46)).join('')}`],
    [0.8, `${field(o.seed + 2, 1620, '#6e7e4a', { amp: 14 })}${nishanSahib(`end-ns${pre}`, 430, 1770, o.fk, { h: 560, w: 230 })}${pennant(`end-pa${pre}`, 110, 1730, 0.95, false, '#f0902a', '#2a4a8a')}${pennant(`end-pb${pre}`, 980, 1736, 0.95, true, '#f0902a', '#2a4a8a')}`],
    [1, `<g id="end-${pre}-army">${crowd(`end-${pre}k`, rowsL, (i) => (i % 3 === 0 ? 'sword' : 'spear'))}</g>`],
    [1.3, `${field(o.seed + 4, 1930, '#4e6038', { amp: 8 })}`],
  ];
  const L = shot(S, 'L', tL, tM, { layers: finale('L', { sky: ['#35235a', '#d0604a', '#f8a860', '#fff0c0'], sunY: 1210, sunR: 150, seed: 391, fk: 1.7, t0: tL }) });
  truck(L, tL, r2(tM - tL), 0, -70, 'sine.inOut');
  fog(S, tL, 540, 1200, '#ffe2a8');
  S.J(`${spin('end-rayL', tL, tM)} ${wav('end-nsL', tL, tM, 6, 0.45)} ${wav('end-paL', tL, tM, 8, 0.35)} ${wav('end-pbL', tL, tM, 8, 0.35)}
    cheer('#end-L-army', ${r2(w('वाहेगुरु') + 0.05)}, 0.5); cheer('#end-L-army', ${r2(w('ख़ालसा') + 0.05)}, 0.5);`);
  title(S, 't13', w('वाहेगुरु'), r2(tM - 0.1 - w('वाहेगुरु')), 'वाहेगुरु जी का ख़ालसा', { top: 300, size: 100, sweep: 0.5 });
  sfx(S, 'swell', r2(tL + 0.1), 0.3); sfx(S, 'drum', r2(tL + 0.15), 0.4, { len: 1.2, fout: 0.4 });

  const Mm = shot(S, 'M', tM, S.dur, { layers: finale('M', { sky: ['#2a1a4a', '#c8604a', '#f8b060', '#fff0c0'], sunY: 1130, sunR: 170, seed: 411, fk: 1.8, t0: tM }) });
  truck(Mm, tM, r2(S.dur - tM), 0, -120, 'power1.out');
  fog(S, tM, 540, 1200, '#ffe9b8');
  S.J(`${spin('end-rayM', tM, S.dur)} ${wav('end-nsM', tM, S.dur, 6, 0.45)} ${wav('end-paM', tM, S.dur, 8, 0.35)} ${wav('end-pbM', tM, S.dur, 8, 0.35)}
    cheer('#end-M-army', ${r2(tM + 0.35)}, 0.5); cheer('#end-M-army', ${r2(FATEH + 0.05)}, 0.5);`);
  weather.gold(S, { t0: tM });
  title(S, 't14', w('वाहेगुरु', 2), r2(S.dur - w('वाहेगुरु', 2)), 'वाहेगुरु जी की फ़तेह!', { top: 300, size: 100, sweep: 0.5, hold: true });
  goldIn(S, FATEH, 0.5, 0.2, 0.9);
  sfx(S, 'swell', r2(tM + 0.1), 0.3); sfx(S, 'impact', FATEH, 0.55); sfx(S, 'yell', FATEH, 0.22, { len: 1.8, fout: 0.6 }); sfx(S, 'drumBed', r2(tM + 0.2), 0.25, { len: 3.5, fout: 1.0 });

  scenes.push(S);
}
