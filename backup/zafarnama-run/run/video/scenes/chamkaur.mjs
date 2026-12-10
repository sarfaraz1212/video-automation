import { sky, stars, sun, moon, field, rocks, rays, glow, glints, drift, puff, goldIn, weather, snow, banner, nishanSahib, campfire, tent, sawar, man, P, ik, SH, FIG, denseRanks, akaliThrong, akaliSeed, fortJamrud, groundFight, unit, card, northArrow, label, labelIn, clash, pushBack, loss, place, drawArrow, arrow, ground, formation, shot, cam, truck, whip, gust, fog, kw, title, r1, r2, rng } from '../kit.mjs';
import { sides, cloudStreaks, mudWall, garhiHill, garhiTop, kalgiStaff, steelSpear, archer, shaft, ladder, deskScroll, goldScript, moth, crow, torchPost, farVillage, groundLight, sikh, sikhMan, mughal, ranksOf } from '../new/chamkaur.mjs';

export default function ({ open, sfx, scenes, RIVERS }) {
  sides();
  akaliSeed(7);
  const [S, w] = open('chamkaur');
  // ---------------- the times: every shot starts on its word, as in the plan ----------------
  const tB = r2(w('गुरु', 1) - 0.2), tC = r2(w('चालीस') - 0.1), tD = r2(w('सामने') - 0.1), tE = r2(w('कि') - 0.12), tF = r2(w('उसे') - 0.1), tG = r2(w('यहीं') - 0.2);
  const tH = r2(w('बाबा') - 0.1), tI = r2(w('मैदान') - 0.1), tJ = r2(w('और', 2) - 0.2), tK = r2(w('साथियों') - 0.2), tL = r2(w('गुरु', 3) - 0.1), tHit = w('उतरे');
  const END = S.dur;
  // ---------------- small helpers ----------------
  S.defs += `<filter id="chamkaur-night" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.42 0 0 0 0  0 0.5 0 0 0.01  0 0 0.78 0 0.05  0 0 0 1 0"/></filter>
    <radialGradient id="chamkaur-dustG"><stop offset="0" stop-color="#e0c090" stop-opacity="0.8"/><stop offset="0.6" stop-color="#c8a478" stop-opacity="0.45"/><stop offset="1" stop-color="#b08c64" stop-opacity="0"/></radialGradient>`;
  const wv = (sel, t0, t1, a = 7, per = 0.45) => S.J(`wave('${sel}', ${r2(t0)}, ${r2(t1 - t0)}, ${a}, ${per});`);
  const fl = (sel, t0, t1) => S.J(`flick('${sel}', ${r2(t0)}, ${r2(t1 - t0)});`);
  const pulse = (sel, t0, t1, lo = 0.6, hi = 1, per = 0.55) => S.J(`tl.fromTo('${sel}', { opacity: ${lo} }, { opacity: ${hi}, duration: ${per}, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor((t1 - t0) / per))}, immediateRender: false }, ${r2(t0)});`);
  const flap = (id, t0, t1) => { const n = Math.max(1, Math.floor((t1 - t0) / 0.2)); S.J(`tl.fromTo('#${id}-wl', { attr: { transform: 'rotate(-26)' } }, { attr: { transform: 'rotate(22)' }, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: ${n}, immediateRender: false }, ${r2(t0)}); tl.fromTo('#${id}-wr', { attr: { transform: 'rotate(26)' } }, { attr: { transform: 'rotate(-22)' }, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: ${n}, immediateRender: false }, ${r2(t0)});`); };
  const loopMove = (id, t0, t1, pts, cycle) => S.J(`tl.to('#${id}', { keyframes: [${pts.map(([x, y]) => `{ x: ${x}, y: ${y}, duration: ${r2(cycle / pts.length)} }`).join(', ')}], easeEach: 'sine.inOut', repeat: ${Math.ceil((t1 - t0) / cycle)} }, ${r2(t0)});`);
  const tufts = (seed, y, x0, x1, col, n, h = 30) => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const x = r1(x0 + R() * (x1 - x0)), yy = r1(y + R() * 30); s += `<path d="M${x},${yy} l${r1(-7 - R() * 4)},${-h} M${x},${yy} l${r1(R() * 3)},${r1(-h - 8 - R() * 8)} M${x},${yy} l${r1(8 + R() * 4)},${r1(-h + 4)}" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/>`; } return s; };
  const dustDrift = (y, n = 3, a = 0.3) => drift(S, y, `rgba(214,172,124,${a})`, n);
  const wpn = (r, i, set) => set[(r * 3 + i) % set.length];
  // a row of Sikh men: wfn(r, i) names the weapon; 'bow' means an archer who carries a bow
  const sikhRows = (pre, rows, wfn) => ranksOf(pre, rows, (id, r, i, x, y, k) => { const wp = wfn(r, i); return wp === 'bow' ? archer(id, x, y, k, i + r, { carry: true }) : sikh(id, x, y, k, false, wp, i + r, wp === 'spear' || wp === 'musket' ? { pose: 0 } : {}); });
  const mgRows = (pre, rows, wfn) => ranksOf(pre, rows, (id, r, i, x, y, k) => { const wp = wfn(r, i); return mughal(id, x, y, k, false, wp, i + r, wp === 'spear' || wp === 'musket' ? { pose: 0 } : {}); });
  const hostWeapon = (r, i) => ['spear', 'musket', 'spear', 'musket', 'spear'][(i * 2 + r) % 5];
  const pick = (a, b) => a[1] > b[1];
  const joined = () => ({ R: ik(SH.R, [10, -352], pick), L: ik(SH.L, [-10, -352], pick) });

  // =====================================================================================================================
  // A 0 - tB: the mud garhi on its low hill at dusk, the Nishan Sahib on its roof, sentries, crows, dust; a crane up toward the roof
  // =====================================================================================================================
  const GA = garhiHill('chamkaur-gA', 540, 1500, 0.86, { fieldY: 1650, seed: 31 });
  const sentA = [[488, 1019, 0, 'spear'], [592, 1019, 1, 'sword'], [240, 1242, 2, 'spear'], [330, 1242, 3, 'spear'], [750, 1242, 4, 'sword'], [840, 1242, 5, 'spear']]
    .map(([x, y, i, wp]) => sikh(`chamkaur-sA${i}`, x, y, 0.28, false, wp, i, wp === 'spear' ? { pose: 0 } : {})).join('');
  const crowsA = [0, 1, 2, 3, 4].map((i) => crow(`chamkaur-crA${i}`, 250 + i * 150, 700 + (i % 3) * 60, 0.5 + (i % 2) * 0.14)).join('');
  const A = shot(S, 'A', 0, tB, { cam: [1.0, 540, 1190], layers: [
    [0, `${sky('chamkaur-skyA', ['#2b3a5c', '#9a5a7c', '#f2ae70'])}${rays('chamkaur-rayA', 780, 1290, 22, 2000, '#ffd9a0', 0.1)}${sun(780, 1290, 70)}${cloudStreaks(14, 540, 7, { col: '#7a5a86', hi: '#e8a07c', rx: 280, h: 150 })}${cloudStreaks(22, 800, 6, { col: '#a8688a', hi: '#f0b088', rx: 220, h: 90 })}${cloudStreaks(23, 1080, 6, { col: '#c07890', hi: '#ffd098', rx: 200, h: 60, op: 0.8 })}`],
    [0.25, `${field(41, 1290, '#6a5a5c', { amp: 18 })}${farVillage(7, 1298, -300, 1500, '#463a48', 0.8)}`],
    [0.6, `${field(42, 1430, '#7a6a56', { amp: 30 })}${farVillage(8, 1440, -300, 1500, '#3a3240', 1.2)}`],
    [1, `${GA.svg}${field(43, 1660, '#7e7650', { amp: 22 })}<path d="M500,1502 L580,1502 L800,1700 L1000,1920 L180,1920 L330,1700 Z" fill="#a8885c" opacity="0.85"/><path d="M520,1506 L560,1506 L720,1700 L760,1920 L300,1920 L380,1700 Z" fill="#bc9c6c" opacity="0.6"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${-100 + i * 30},${1700 + i * 36} Q540,${1680 + i * 36} ${1180 + i * 10},${1700 + i * 36}" fill="none" stroke="#6a6240" stroke-width="5" opacity="0.4"/>`).join('')}${nishanSahib('chamkaur-nsA', 540, 1019, 0.62)}${sentA}`],
    [1.15, crowsA],
    [1.25, `${field(44, 1860, '#4a4030', { amp: 12 })}${rocks(94, [[110, 1890, 1.1], [980, 1900, 1.2]], '#6a5848', false)}${tufts(45, 1850, -200, 1300, '#3a3622', 26, 36)}`],
  ] });
  cam(A, 0, tB, [1.2, 540, 1130], 'none');
  truck(A, 0, tB, 0, -110, 'power1.inOut');
  wv('#chamkaur-nsA-flag', 0, tB, 7);
  [0, 1, 2, 3, 4].forEach((i) => { flap(`chamkaur-crA${i}`, 0, tB); loopMove(`chamkaur-crA${i}`, 0, tB, [[70, -26], [140, 6], [70, 34], [0, 0]].map(([x, y]) => [x * (i % 2 ? -1 : 1), y]), 2.4 + i * 0.3); });
  dustDrift(1500, 3, 0.3);
  title(S, 't1', 0.4, 2.55, 'चमकौर की कच्ची गढ़ी', { top: 300, size: 88 });
  sfx(S, 'deep', 0.05, 0.5, { len: 2.6, fout: 0.8 }); sfx(S, 'horn', 0.9, 0.24, { len: 2.0, fout: 0.8 });

  // =====================================================================================================================
  // B tB - tC: the Sikhs climb to the roof with bows, spears and torches and take their posts, the Nishan Sahib upright above the gate
  // =====================================================================================================================
  const wallB = mudWall('chamkaur-wB', { x0: -500, x1: 1600, yTop: 1000, base: 1400, deckD: 160, gates: [{ x: 700, w: 190, h: 330 }], seed: 11 });
  const crowsB = [0, 1, 2].map((i) => crow(`chamkaur-crB${i}`, 300 + i * 240, 640 + (i % 2) * 70, 0.5 + (i % 2) * 0.12)).join('');
  const rowsB = [[985, 0.9, 40, 5, 250], [925, 0.84, 120, 5, 205], [865, 0.78, 20, 4, 280]];
  const bx = [[40, 290, 520, 870, 1050], [150, 360, 580, 800, 960], [60, 330, 800, 1010]];
  const wB = [['spear', 'torch', 'musket', 'spear', 'torch'], ['bow', 'spear', 'bow', 'torch', 'spear'], ['spear', 'bow', 'musket', 'bow']];
  const menB = rowsB.map((rw, r) => `<g id="chamkaur-Bg${r}">${bx[r].map((x, i) => { const wp = wB[r][i], id = `chamkaur-Bm${r}${i}`; return wp === 'bow' ? archer(id, x, rw[0], rw[1], i + r, { carry: true }) : sikh(id, x, rw[0], rw[1], false, wp, i + r, wp === 'spear' || wp === 'musket' ? { pose: 0 } : {}); }).join('')}</g>`).join('');
  const B = shot(S, 'B', tB, tC, { cam: [1.0, 540, 1000], layers: [
    [0, `${sky('chamkaur-skyB', ['#2a3560', '#9a5a72', '#f2a060'])}${cloudStreaks(33, 330, 7, { col: '#7a5a86', hi: '#e8a07c', rx: 280, h: 120 })}${cloudStreaks(34, 600, 6, { col: '#a8688a', hi: '#f0b088', rx: 230, h: 90 })}${cloudStreaks(35, 850, 6, { col: '#c07890', hi: '#ffd098', rx: 200, h: 70, op: 0.85 })}`],
    [0.3, `<g transform="translate(0,380)">${field(51, 790, '#5a4a54', { amp: 14 })}${farVillage(9, 798, -300, 1500, '#3e3444', 1.0)}</g>${crowsB}`],
    [1, `<g transform="translate(0,380)">${wallB}<clipPath id="chamkaur-Bclip"><rect x="-900" y="-400" width="2900" height="1396"/></clipPath>${ladder('chamkaur-ldB0', 330, 1000, 380, 14)}${ladder('chamkaur-ldB1', 900, 1000, 380, 14)}
        ${torchPost('chamkaur-tpB0', 120, 930, 0.62)}${torchPost('chamkaur-tpB1', 1000, 930, 0.62)}${nishanSahib('chamkaur-nsB', 700, 925, 0.62)}
        <g clip-path="url(#chamkaur-Bclip)">${menB}</g>${field(52, 1415, '#6a5a42', { amp: 14 })}${tufts(53, 1425, -200, 1300, '#3a3622', 18, 34)}</g>`],
  ] });
  cam(B, tB, r2(tC - tB), [1.1, 560, 1180], 'none');
  [0, 1, 2].forEach((i) => { flap(`chamkaur-crB${i}`, tB, tC); loopMove(`chamkaur-crB${i}`, tB, tC, [[60, -20], [120, 8], [60, 30], [0, 0]].map(([x, y]) => [x * (i % 2 ? -1 : 1), y]), 2.2 + i * 0.3); });
  wv('#chamkaur-nsB-flag', tB, tC, 7);
  [0, 1, 2].forEach((r) => { S.J(`move('#chamkaur-Bg${r}', ${r2(tB + 0.04 * r)}, ${0.85 - 0.08 * r}, { y: ${230 + 40 * r} }, { y: 0 }, 'power2.out'); jog('#chamkaur-Bg${r}', ${r2(tB + 0.04 * r)}, ${0.85 - 0.08 * r}, 0.27);`); });
  fl('#chamkaur-tpB0', tB, tC); fl('#chamkaur-tpB1', tB, tC);
  [[0, 1], [0, 4], [1, 3]].forEach(([r, i]) => fl(`#chamkaur-Bm${r}${i}`, tB, tC));
  kw(S, 'k1', r2(tB + 0.05), 1.3, 'गुरु जी के साथ', { top: 300 });
  sfx(S, 'drumBed', tB, 0.3, { len: 1.3, fout: 0.4 }); sfx(S, 'bell', r2(tB + 0.05), 0.34, { len: 1.3, fout: 0.5 });
  whip(S, tB, A, B, 'x', 1);

  // =====================================================================================================================
  // C tC - tD: forty Sikhs stand shoulder to shoulder along the roof, small against the pale sky; a truck along the line
  // =====================================================================================================================
  const wallC = mudWall('chamkaur-wC', { x0: -500, x1: 1700, yTop: 1010, base: 1410, deckD: 170, gates: [{ x: 600, w: 230, h: 340 }], seed: 12, brick: '#c09068', top: '#d0a474' });
  const crowsC = [0, 1, 2].map((i) => crow(`chamkaur-crC${i}`, 200 + i * 280, 560 + (i % 2) * 80, 0.46 + (i % 2) * 0.1)).join('');
  const rowsC = [[1010, 1.1, -130, 18, 78], [950, 1.02, 0, 13, 88], [890, 0.94, 40, 9, 110]];
  const wC = (r, i) => (r === 0 ? (i % 3 === 1 ? 'musket' : 'spear') : r === 1 ? (i % 3 === 0 ? 'bow' : i % 2 ? 'spear' : 'musket') : 'spear');
  const C = shot(S, 'C', tC, tD, { cam: [1.0, 540, 1000], layers: [
    [0, `${sky('chamkaur-skyC', ['#7a96c0', '#c8c8d0', '#f4e4c8'])}${cloudStreaks(61, 330, 7, { col: '#dcd8e4', hi: '#ffffff', rx: 280, h: 110, op: 0.85 })}${cloudStreaks(62, 560, 6, { col: '#d4d0de', hi: '#fbf6ee', rx: 240, h: 90, op: 0.8 })}${cloudStreaks(63, 830, 6, { col: '#dcd8e4', hi: '#ffffff', rx: 220, h: 70, op: 0.75 })}`],
    [0.3, `<g transform="translate(0,380)">${field(61, 800, '#9a8a6a', { amp: 12 })}${farVillage(13, 806, -300, 1700, '#7a6e58', 0.9)}</g>${crowsC}`],
    [1, `<g transform="translate(0,380)">${wallC}${nishanSahib('chamkaur-nsC', 905, 950, 0.9)}${sikhRows('chamkaur-Cm', rowsC, wC)}${field(62, 1420, '#7a6a48', { amp: 14 })}${tufts(64, 1430, -200, 1900, '#4a4630', 20, 34)}</g>`],
  ] });
  truck(C, tC, r2(tD - tC), 150, 0, 'none');
  [0, 1, 2].forEach((i) => { flap(`chamkaur-crC${i}`, tC, tD); loopMove(`chamkaur-crC${i}`, tC, tD, [[60, -20], [120, 8], [60, 30], [0, 0]].map(([x, y]) => [x * (i % 2 ? -1 : 1), y]), 2.0 + i * 0.3); });
  [0, 1, 2].forEach((r) => S.J(`bob('#chamkaur-Cm-r${r}', ${r2(tC + 0.2 + r * 0.25)}, ${r2(tD - tC - 0.3)}, 3, ${0.9 + r * 0.15});`));
  wv('#chamkaur-nsC-flag', tC, tD, 7);
  glints(S, [[300, 900, 1], [640, 940, 1.2], [960, 920, 1], [170, 1000, 0.9], [1180, 980, 1]], tC, tD);
  dustDrift(1100, 2, 0.2);
  kw(S, 'k2', r2(tC + 0.1), 2.2, 'चालीस के क़रीब सिख', { dark: true, top: 300 });
  sfx(S, 'yell', r2(tC + 0.1), 0.22, { len: 1.4, fout: 0.5 }); sfx(S, 'drum', tC, 0.4, { len: 1.5, fout: 0.4 });
  gust(S, tC);

  // =====================================================================================================================
  // D tD - tE: a dark sea of the Mughal host on the plain at dawn: far silhouettes, ranks, banners, horsemen; a crane up over the host
  // =====================================================================================================================
  const HZ = 900;
  const midD = denseRanks({ y0: 1075, y1: 1155, k0: 0.26, k1: 0.32, rows: 3, xL: -140, xR: 1220, fit: 0.85 });
  const nearD = denseRanks({ y0: 1260, y1: 1620, k0: 0.44, k1: 0.62, rows: 4, xL: -140, xR: 1220, fit: 0.85 });
  const ridersD = [[200, 1500, 0.5, false, 0], [850, 1500, 0.5, true, 1], [510, 1610, 0.58, false, 2], [1010, 1620, 0.58, true, 3], [130, 1750, 0.68, false, 4], [740, 1760, 0.68, true, 5]]
    .map(([x, y, k, fp, i]) => sawar(`chamkaur-rdD${i}`, x, y, k, fp, 'balti', i % 2 ? 'sword' : 'spear', ['#3a2418', '#6a4a2a', '#2a1a14', '#d8cfc0', '#4a3022', '#8a6a4a'][i])).join('');
  const D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 1190], layers: [
    [0, `${sky('chamkaur-skyD', ['#26346a', '#b86a8c', '#fbc88c'])}${rays('chamkaur-rayD', 540, 1000, 24, 2000, '#ffe0b0', 0.12)}${sun(540, 990, 86)}${cloudStreaks(71, 520, 7, { col: '#6a5a8a', hi: '#e8a0a0', rx: 280, h: 130 })}${cloudStreaks(72, 760, 6, { col: '#9a6a90', hi: '#f6b8a0', rx: 220, h: 80, op: 0.8 })}`],
    [0.2, `${field(71, HZ, '#4a3e44', { amp: 8 })}${akaliThrong(-250, 1350, HZ - 20, 6, 17, '#2c2630', '#c9ccd6')}${akaliThrong(-250, 1350, HZ + 98, 3, 24, '#241e28', '#c9ccd6')}`],
    [0.5, `${mgRows('chamkaur-mD', midD, hostWeapon)}${banner('chamkaur-bnD0', 280, 1070, 0.36, false, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnD1', 760, 1075, 0.36, true, '#2f7a4a', '#e8e0d0')}`],
    [1, `${mgRows('chamkaur-nD', nearD, hostWeapon)}${banner('chamkaur-bnD2', 330, 1500, 0.6, false, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnD3', 700, 1470, 0.58, true, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnD4', 960, 1560, 0.62, true, '#2f7a4a', '#e8e0d0')}${ridersD}`],
    [1.2, puff(S, 300, 1850, tD + 0.1, 1.6, 1.6, 'chamkaur-dustG', 4) + puff(S, 860, 1860, tD + 0.4, 1.6, 1.6, 'chamkaur-dustG', 4)],
  ] });
  cam(D, tD, r2(tE - tD), [1.1, 540, 1040], 'none');
  truck(D, tD, r2(tE - tD), 0, -120, 'power1.inOut');
  [0, 1].forEach((i) => wv(`#chamkaur-bnD${i}-flag`, tD, tE, 6)); [2, 3, 4].forEach((i) => wv(`#chamkaur-bnD${i}-flag`, tD, tE, 7));
  [0, 1, 2, 3, 4, 5].forEach((i) => S.J(`bob('#chamkaur-rdD${i}-h', ${r2(tD + 0.1 * i)}, ${r2(tE - tD - 0.2)}, 4, 0.8);`));
  dustDrift(1200, 3, 0.28);
  kw(S, 'k3', r2(tD + 0.1), 1.55, 'सामने इतनी बड़ी फ़ौज', { top: 300 });
  sfx(S, 'horn', tD, 0.28, { len: 1.8, fout: 0.6 }); sfx(S, 'drumBed', r2(tD + 0.05), 0.3, { len: 1.6, fout: 0.4 });
  whip(S, tD, C, D, 'x', -1);

  // =====================================================================================================================
  // E tE - tF: the Zafarnama scroll lies open in lamplight, a gold line of script rises from it; a Khalsa companion reads at the lamp
  // =====================================================================================================================
  let panels = '';
  for (let i = 0; i < 12; i++) panels += `<path d="M${-900 + i * 260},-200 L${-900 + i * 260},1650" stroke="#1a100c" stroke-width="10"/><path d="M${-880 + i * 260},-200 L${-880 + i * 260},1650" stroke="#4a3226" stroke-width="3" opacity="0.6"/>`;
  const alcove = `<path d="M60,900 L60,520 Q200,330 340,520 L340,900 Z" fill="#150c08"/><path d="M60,900 L60,520 Q200,330 340,520 L340,900" fill="none" stroke="#6a4a2e" stroke-width="12"/>`;
  const mx = 830, my = 1600, ms = FIG('man', 2.15);
  const E = shot(S, 'E', tE, tF, { cam: [1.0, 540, 1000], layers: [
    [0, `<rect x="-900" y="-1400" width="2900" height="4200" fill="#2a1c18"/>${panels}<path d="M-900,360 L2000,360" stroke="#120a06" stroke-width="30"/>${alcove}${glow(S, 200, 760, 300, 'lampG', [[tE, 0.5, 0.4, 1.4, 0.6]])}<rect x="-900" y="1648" width="2900" height="800" fill="#1a110c"/><path d="M-900,1700 L2000,1700 M-900,1790 L2000,1790" stroke="#2a1c14" stroke-width="5"/>`],
    [1, `${glow(S, 300, 1250, 560, 'lampG', [[tE + 0.05, 0.9, 0.3, 1.2, 0.5], [tE + 1.0, 0.85, 0.3, 0.6, 0.5]])}
        ${man('chamkaur-rdr', { ...SIKHP(), }, 'man', 2.15, { X: mx, Y: my, pose: 'kneel', flip: true, arms: { R: [-100, -6], L: [10, -6] }, ex: { e: 'O', m: 'N' } })}
        ${deskScroll('chamkaur-desk', 500, 1380, 1.0)}
        ${goldScript('chamkaur-gs', 440, 1250, 8, 9)}
        <g id="chamkaur-lampE"><g transform="translate(170,1380) scale(1.7)" data-k="prop cut-ok"><circle cx="0" cy="-40" r="90" fill="url(#lampG)"/><path d="M-22,0 L22,0 L16,-22 L-16,-22 Z" fill="#d8a830" class="ol" style="stroke-width:3"/><g class="fl"><path d="M0,-24 C-10,-40 -4,-56 0,-64 C4,-56 10,-40 0,-24 Z" fill="#ffd36a"/></g></g></g>
        ${moth('chamkaur-mothE', 230, 1270)}`],
  ] });
  cam(E, tE, r2(tF - tE), [1.35, 520, 1200], 'none');
  fl('#chamkaur-lampE', tE, tF);
  loopMove('chamkaur-mothE', tE, tF, [[-50, -40], [-90, 10], [-40, 50], [10, 20], [40, -20], [0, -50]], 1.6);
  [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => S.J(`tl.fromTo('#chamkaur-gs-g${i}', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out', immediateRender: false }, ${r2(tE + 0.35 + i * 0.13)}); tl.fromTo('#chamkaur-gs-p${i}', { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.45, ease: 'power1.inOut', immediateRender: false }, ${r2(tE + 0.35 + i * 0.13)}); tl.fromTo('#chamkaur-gs-g${i}', { y: 0 }, { y: -10, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: 3, immediateRender: false }, ${r2(tE + 0.9 + i * 0.13)});`));
  S.J(`nod('#chamkaur-rdr', ${r2(tE + 0.05)}, 0, 14, 0.5); nod('#chamkaur-rdr', ${r2(tE + 1.1)}, 14, 6, 0.6, 'sine.inOut');`);
  glints(S, [[300, 1090, 1.1], [420, 1020, 0.9], [560, 1070, 1.2], [650, 1130, 0.8]], tE + 0.5, tF);
  kw(S, 'k4', r2(tE + 0.13), 1.7, 'अपने ख़त में', { top: 300 });
  sfx(S, 'whoosh', r2(tE + 0.3), 0.3); sfx(S, 'swell', r2(tE + 1.2), 0.34, { len: 2.0, fout: 0.5 });
  fog(S, tE, 540, 1000, '#f2dcb0');

  // =====================================================================================================================
  // F tF - tG: the host fills the plain from edge to edge, grey sky, banners in front, the gold words 'दस लाख' glow over it; a slow pull back
  // =====================================================================================================================
  const HF = 860;
  const midF = denseRanks({ y0: 1040, y1: 1120, k0: 0.24, k1: 0.3, rows: 3, xL: -140, xR: 1220, fit: 0.85 });
  const nearF = denseRanks({ y0: 1230, y1: 1590, k0: 0.42, k1: 0.6, rows: 4, xL: -140, xR: 1220, fit: 0.85 });
  const F = shot(S, 'F', tF, tG, { cam: [1.2, 540, 980], layers: [
    [0, `${sky('chamkaur-skyF', ['#3c4456', '#7a7f8c', '#c2bcae'])}${cloudStreaks(81, 380, 7, { col: '#4e5464', hi: '#9aa0aa', rx: 300, h: 150 })}${cloudStreaks(82, 640, 6, { col: '#6a707e', hi: '#b4b4b8', rx: 240, h: 100, op: 0.85 })}${glow(S, 540, 520, 420, 'glowGold', [[tF + 0.2, 0.8, 0.4, 0.9, 0.6], [tF + 1.55, 0.7, 0.3, 0.5, 0.7]])}`],
    [0.2, `${field(81, HF, '#4a423e', { amp: 8 })}${akaliThrong(-250, 1350, HF - 10, 6, 17, '#262a34', '#b8bcc8')}${akaliThrong(-250, 1350, HF + 100, 4, 22, '#1e222c', '#b8bcc8')}`],
    [0.5, `${mgRows('chamkaur-mF', midF, hostWeapon)}${banner('chamkaur-bnF0', 200, 1050, 0.34, false, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnF1', 540, 1060, 0.34, false, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnF2', 880, 1050, 0.34, true, '#2f7a4a', '#e8e0d0')}`],
    [1, `${mgRows('chamkaur-nF', nearF, hostWeapon)}${banner('chamkaur-bnF3', 250, 1520, 0.58, false, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnF4', 560, 1560, 0.6, true, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnF5', 880, 1520, 0.58, false, '#2f7a4a', '#e8e0d0')}`],
  ] });
  cam(F, tF, r2(tG - tF), [1.0, 540, 960], 'none');
  [0, 1, 2, 3, 4, 5].forEach((i) => wv(`#chamkaur-bnF${i}-flag`, tF, tG, 7));
  dustDrift(1250, 3, 0.25);
  title(S, 't6', r2(tF + 0.1), 2.3, 'दस लाख', { top: 290, size: 118 });
  kw(S, 'k6', r2(tF + 0.55), 1.8, 'गुरु जी के अपने शब्द', { top: 500, size: 58 });
  sfx(S, 'horn', tF, 0.26, { len: 2.3, fout: 0.8 }); sfx(S, 'deep', r2(tF + 0.2), 0.45, { len: 2.4, fout: 0.8 });
  gust(S, tF);

  // =====================================================================================================================
  // G tG - tH: Sikh archers on the roof loose volleys over the parapet at the host far below, two lit kalgis at the wall top; a truck along the parapet
  // =====================================================================================================================
  const wallG = mudWall('chamkaur-wG', { x0: -500, x1: 1900, yTop: 1585, base: 2200, deckD: 160, seed: 14, brick: '#c09068', top: '#d0a474' });
  const rowsG = [[1570, 0.82, [40, 330, 1040, 1300]], [1515, 0.76, [190, 470, 1150, 1400]], [1460, 0.7, [90, 400, 1090]]];
  let menG = '', arrowsG = '';
  const aimers = [];
  rowsG.forEach(([y, k, xs], r) => xs.forEach((x, i) => { const id = `chamkaur-Ga${r}${i}`; menG += archer(id, x, y, k, i + r * 2); aimers.push({ id, x, y, k }); }));
  const volley = [r2(tG + 0.35), r2(tG + 1.1)];
  aimers.forEach((a, n) => volley.forEach((t0, v) => { const t = r2(t0 + (n % 6) * 0.06 + (n % 2) * 0.03); a['t' + v] = t; arrowsG += shaft(`chamkaur-Gs${n}-${v}`, a.x + 96 * a.k, a.y - 165 * a.k, 0, r1(120 * a.k)); }));
  const G = shot(S, 'G', tG, tH, { cam: [1.0, 540, 1000], layers: [
    [0, `${sky('chamkaur-skyG', ['#5f8ac0', '#bcd0e0', '#f8ecd0'])}${cloudStreaks(91, 360, 7, { col: '#e4e4ee', hi: '#ffffff', rx: 280, h: 110, op: 0.85 })}${cloudStreaks(92, 780, 6, { col: '#dcd8e2', hi: '#fbf6ee', rx: 240, h: 90, op: 0.8 })}`],
    [0.2, `${field(91, 1190, '#a89870', { amp: 8 })}${akaliThrong(-250, 1500, 1135, 3, 16, '#4a4036', '#c9ccd6')}`],
    [0.5, `${field(92, 1320, '#b8a278', { amp: 18 })}${akaliThrong(-250, 1500, 1225, 3, 26, '#2a2420', '#c9ccd6')}${banner('chamkaur-bnG0', 400, 1330, 0.3, false, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnG1', 900, 1340, 0.3, true, '#2f7a4a', '#e8e0d0')}`],
    [1, `${wallG}${nishanSahib('chamkaur-nsG', 560, 1500, 0.7)}${kalgiStaff('chamkaur-kgG1', 700, 1575, 0.8)}${kalgiStaff('chamkaur-kgG2', 800, 1580, 0.8)}${menG}${arrowsG}`],
  ] });
  truck(G, tG, r2(tH - tG), 170, 0, 'none');
  cam(G, tG, r2(tH - tG), [1.06, 560, 1010], 'none');
  wv('#chamkaur-nsG-flag', tG, tH, 7);
  pulse('#chamkaur-kgG1-gl', tG, tH, 0.65, 1, 0.5); pulse('#chamkaur-kgG2-gl', tG, tH, 0.65, 1, 0.55);
  aimers.forEach((a, n) => [0, 1].forEach((v) => {
    const t = a['t' + v], dx = 980 + (n % 4) * 40, up = -70 - (n % 3) * 18, dy = 70 + (n % 5) * 14;
    S.J(`tl.set('#${a.id}-s0', { opacity: 0 }, ${t}); tl.set('#${a.id}-s1', { opacity: 1 }, ${t}); tl.set('#${a.id}-s1', { opacity: 0 }, ${r2(t + 0.5)}); tl.set('#${a.id}-s0', { opacity: 1 }, ${r2(t + 0.55)});
      tl.fromTo('#chamkaur-Gs${n}-${v}', { x: 0, y: 0, opacity: 1 }, { x: ${r1(dx * 0.4)}, y: ${up}, duration: 0.34, ease: 'power1.out', immediateRender: false }, ${t}); tl.to('#chamkaur-Gs${n}-${v}', { x: ${dx}, y: ${dy}, opacity: 0, duration: 0.62, ease: 'power1.in' }, ${r2(t + 0.34)});`);
  }));
  dustDrift(1300, 3, 0.22);
  kw(S, 'k7', r2(tG + 0.15), 1.7, 'बड़े साहिबज़ादे', { dark: true, top: 300 });
  volley.forEach((t, v) => { sfx(S, 'snap', t, 0.28, { from: 1.9, len: 0.7, fout: 0.2 }); sfx(S, 'whoosh', r2(t + 0.1), 0.26); });
  whip(S, tG, F, G, 'x', 1);

  // =====================================================================================================================
  // H tH - tI: two gold kalgis cross the dusty courtyard toward the gate while Sikh warriors line both sides and bow; the first has a steel spear beside it
  // =====================================================================================================================
  const lineK = [0.95, 0.78, 0.64, 0.52, 0.43], lineY = [1790, 1590, 1445, 1345, 1280], lineX = [120, 210, 280, 335, 380];
  const bowT = [0.15, 0.55, 0.9, 1.2, 1.45];
  let menH = '';
  [4, 3, 2, 1, 0].forEach((d) => [0, 1].forEach((side) => { const x = side ? 1080 - lineX[d] : lineX[d]; menH += sikhMan(`chamkaur-Hm${side}${d}`, d * 2 + side, lineK[d], { X: x, Y: lineY[d], arms: joined(), ex: { e: 'O', m: 'N' }, flip: !!side }); }));
  const dur = r2(tI - tH);
  const H = shot(S, 'H', tH, tI, { cam: [1.0, 540, 1000], layers: [
    [0, `${sky('chamkaur-skyH', ['#7a7c8e', '#c8b890', '#f0d898'])}${cloudStreaks(101, 400, 7, { col: '#a89c9c', hi: '#f2dca8', rx: 280, h: 130, op: 0.85 })}${glow(S, 540, 1000, 600, 'glowGold', [[tH + 0.2, 0.55, 0.5, 1.4, 0.7]])}`],
    [0.5, `${fortJamrud('chamkaur-gH', 540, 1200, 1.05)}${field(101, 1200, '#b49a6c', { amp: 8 })}${[0, 1, 2, 3, 4, 5, 6].map((i) => `<ellipse cx="${120 + i * 150}" cy="${1250 + (i % 3) * 120}" rx="${160 + (i % 2) * 40}" ry="14" fill="#d4bc8c" opacity="0.4"/>`).join('')}`],
    [1, `${menH}${steelSpear('chamkaur-spH', 420, 1770, 1.0)}${kalgiStaff('chamkaur-kgH1', 500, 1760, 1.0)}${kalgiStaff('chamkaur-kgH2', 610, 1766, 1.0)}`],
  ] });
  cam(H, tH, dur, [1.12, 540, 1100], 'none');
  const glide = (id, x0, y0, s0, x1, y1, s1, t0, d) => S.J(`tl.fromTo('#${id}', { attr: { transform: 'translate(${x0},${y0}) scale(${s0})' } }, { attr: { transform: 'translate(${x1},${y1}) scale(${s1})' }, duration: ${r2(d)}, ease: 'sine.inOut', immediateRender: false }, ${r2(t0)});`);
  glide('chamkaur-kgH1', 500, 1760, 1.0, 512, 1330, 0.52, tH + 0.15, dur - 0.3); glide('chamkaur-kgH2', 610, 1766, 1.0, 590, 1334, 0.52, tH + 0.15, dur - 0.3); glide('chamkaur-spH', 420, 1770, 1.0, 462, 1336, 0.52, tH + 0.15, dur - 0.3);
  pulse('#chamkaur-kgH1-gl', tH, tI, 0.65, 1, 0.5); pulse('#chamkaur-kgH2-gl', tH, tI, 0.65, 1, 0.6);
  S.J(`tl.fromTo('#chamkaur-spH-gl', { opacity: 0.2 }, { opacity: 1, duration: 0.35, ease: 'sine.inOut', yoyo: true, repeat: ${Math.floor(dur / 0.35)}, immediateRender: false }, ${tH});`);
  [0, 1, 2, 3, 4].forEach((d) => [0, 1].forEach((side) => { const t = r2(tH + bowT[d]), a = side ? -16 : 16; S.J(`rot('#chamkaur-Hm${side}${d}-upper', ${t}, 0, ${a}, 0.22, 'power2.out', ' 0 -80'); rot('#chamkaur-Hm${side}${d}-upper', ${r2(t + 0.26)}, ${a}, 0, 0.24, 'power2.inOut', ' 0 -80');`); }));
  weather.gold(S, { t0: tH, t1: tI });
  goldIn(S, r2(tH + 0.5), 0.3, 0.3, 0.8);
  kw(S, 'k8', r2(tH + 0.15), 2.4, 'अजीत सिंह · जुझार सिंह', { dark: true, top: 300 });
  sfx(S, 'swell', r2(tH + 0.4), 0.36, { len: 2.2, fout: 0.6 }); sfx(S, 'bell', r2(tH + 0.3), 0.3, { len: 2.2, fout: 0.8 });
  fog(S, tH, 540, 1150, '#f4e0a8');

  // =====================================================================================================================
  // I tI - tJ: board: the saffron block of the garhi holds the mud fort, the green blocks of the host ring it; the saffron block surges out through the gate and strikes
  // =====================================================================================================================
  const ring = formation(12, 'ring', 540, 1010, { r: 400, a0: 0, a1: 360, squash: 0.72 });
  const out = ring.map(([x, y, r]) => [r1(540 + (x - 540) * 1.5), r1(1010 + (y - 1010) * 1.5), r]);
  const greens = ring.map(([x, y, r], i) => unit(`chamkaur-hu${i}`, 'mughal', i % 4 === 1 ? 'cavalry' : 'infantry', out[i][0], out[i][1], out[i][2], 0.6)).join('');
  const wings = [[160, 640, 24], [920, 640, -24], [150, 1250, -20], [930, 1250, 20]].map(([x, y, r], i) => unit(`chamkaur-gw${i}`, 'mughal', 'cavalry', x, y, r, 0.6)).join('');
  const sikhU = [['chamkaur-s1', 470, 1010], ['chamkaur-s2', 610, 1010], ['chamkaur-s3', 540, 1095]].map(([id, x, y]) => unit(id, 'sikh', 'infantry', x, y, 0, 0.62)).join('');
  let fieldsI = '';
  { const R = rng(412); for (let i = 0; i < 16; i++) fieldsI += `<ellipse cx="${r1(R() * 1100)}" cy="${r1(420 + R() * 1000)}" rx="${r1(70 + R() * 90)}" ry="${r1(30 + R() * 36)}" fill="${i % 2 ? '#a8b070' : '#b4a068'}" opacity="0.3"/>`; }
  const I = shot(S, 'I', tI, tJ, { kind: 'board', cam: [1.0, 540, 960], layers: [
    [0, `${ground(411, 'plateau')}${fieldsI}`],
    [1, `${garhiTop('chamkaur-gI', 540, 1010, 330, 250, { gate: 76 })}${greens}${wings}${sikhU}
        ${arrow('chamkaur-ia', [[540, 1080], [540, 930], [540, 800]], 'sikh', 24)}
        ${clash(S, 540, 756, tHit, 0.9, ['chamkaur-hu9', 'chamkaur-s1'])}
        ${label('chamkaur-lbl', 540, 1246, 'चमकौर की गढ़ी', 54)}${card('chamkaur-cdS', 190, 1260, 'sikh')}${card('chamkaur-cdM', 900, 580, 'mughal')}${northArrow(985, 1250)}`],
  ] });
  cam(I, tI, r2(tJ - tI), [1.18, 540, 890], 'none');
  ring.forEach(([x, y, r], i) => place(S, `chamkaur-hu${i}`, r2(tI + 0.05 + (i % 6) * 0.04), 0.7, [x, y, r], 'power2.out'));
  labelIn(S, 'chamkaur-lbl', r2(tI + 0.3));
  drawArrow(S, 'chamkaur-ia', r2(tI + 0.0), 0.24);
  place(S, 'chamkaur-s1', r2(tHit - 1.05), 0.5, [540, 905, 0], 'power1.in'); place(S, 'chamkaur-s1', r2(tHit - 0.55), 0.5, [540, 800, 0], 'power1.out');
  place(S, 'chamkaur-s2', r2(tHit - 0.95), 0.5, [545, 910, 0], 'power1.in'); place(S, 'chamkaur-s2', r2(tHit - 0.45), 0.5, [592, 806, 0], 'power1.out');
  pushBack(S, ['chamkaur-hu9', 'chamkaur-hu8', 'chamkaur-hu10'], ['chamkaur-s1', 'chamkaur-s2'], tHit, { dir: [0, -1], dist: 110, loss: 0.8 });
  kw(S, 'k9', r2(tI + 0.1), 1.9, 'मैदान में', { top: 300 });
  sfx(S, 'drum', tI, 0.4, { len: 1.2, fout: 0.4 });
  whip(S, tI, H, I, 'y', 1);

  // =====================================================================================================================
  // J tJ - tK: the sortie at the garhi gate: hard fighting in dust; on 'शहीद' a gold flash fills the frame, the two kalgi lights stand steady above the melee
  // =====================================================================================================================
  const fortJ = `${fortJamrud('chamkaur-gJ', 250, 1590, 0.62)}${nishanSahib('chamkaur-nsJ', 250, 1243, 0.4)}${kalgiStaff('chamkaur-kgJ1', 330, 1404, 0.55)}${kalgiStaff('chamkaur-kgJ2', 410, 1408, 0.55)}`;
  const J = groundFight(S, 'J', tJ, tK, {
    back: [
      [0, `${sky('chamkaur-skyJ', ['#6a4a3a', '#c08a58', '#f0c888'])}${cloudStreaks(111, 600, 7, { col: '#8a6a54', hi: '#e8b878', rx: 300, h: 140 })}${cloudStreaks(112, 880, 6, { col: '#a88260', hi: '#f0cc90', rx: 240, h: 90, op: 0.85 })}`],
      [0.3, `${field(111, 1230, '#8a6c50', { amp: 10 })}${akaliThrong(-250, 1500, 1190, 4, 22, '#3a2c26', '#c9ccd6')}`],
      [0.5, `${field(112, 1330, '#a8885c', { amp: 14 })}${akaliThrong(-250, 1500, 1290, 3, 28, '#2e2420', '#c9ccd6')}`],
      [0.6, fortJ],
      [0.8, `${banner('chamkaur-bnJ0', 800, 1585, 0.78, true, '#2f7a4a', '#e8e0d0')}${banner('chamkaur-bnJ1', 960, 1580, 0.7, true, '#2f7a4a', '#e8e0d0')}${puff(S, 560, 1540, tJ + 0.1, 1.6, 1.8, 'chamkaur-dustG', 4)}${puff(S, 760, 1560, tJ + 0.5, 1.5, 1.6, 'chamkaur-dustG', 4)}`],
      [0.95, `${puff(S, 300, 1800, tJ + 0.02, 1.5, 1.4, 'chamkaur-dustG', 5)}${puff(S, 420, 1700, tJ + 0.08, 1.2, 1.3, 'chamkaur-dustG', 4)}${puff(S, 520, 1830, tJ + 0.16, 1.4, 1.3, 'chamkaur-dustG', 4)}${puff(S, 760, 1790, tJ + 0.3, 1.3, 1.3, 'chamkaur-dustG', 4)}`],
    ],
    ground: { y: 1560, col: '#b49470', seed: 131 },
    atk: { type: 'dogra', weapon: (i) => (i % 2 ? 'spear' : 'sword') }, def: { type: 'balti', weapon: (i) => (i % 2 ? 'sword' : 'spear') },
    falls: 2, punchAt: r2(w('शहीद') - tJ),
  });
  // the charge breaks out: the attackers lunge forward with weapons raised, the defenders brace and lean back, the frame tilts and settles
  S.J(`tl.fromTo('.chamkaur-J-A .ln', { attr: { transform: 'rotate(8 0 -40)' } }, { attr: { transform: 'rotate(20 0 -40)' }, duration: 0.3, ease: 'power2.out', immediateRender: false }, ${r2(tJ + 0.05)});
    tl.fromTo('.chamkaur-J-A .ln', { attr: { transform: 'rotate(20 0 -40)' } }, { attr: { transform: 'rotate(0 0 -40)' }, duration: 0.5, ease: 'power2.inOut', immediateRender: false }, ${r2(tJ + 0.5)});
    tl.fromTo('.chamkaur-J-D .ln', { attr: { transform: 'rotate(0 0 -40)' } }, { attr: { transform: 'rotate(-12 0 -40)' }, duration: 0.25, ease: 'power2.out', immediateRender: false }, ${r2(tJ + 0.08)});
    tl.fromTo('.chamkaur-J-D .ln', { attr: { transform: 'rotate(-12 0 -40)' } }, { attr: { transform: 'rotate(0 0 -40)' }, duration: 0.6, ease: 'power2.inOut', immediateRender: false }, ${r2(tJ + 0.55)});
    tl.fromTo('.chamkaur-J-A .wa:not(.long)', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(-70)' }, duration: 0.22, ease: 'power2.out', immediateRender: false }, ${r2(tJ + 0.04)});
    tl.fromTo('.chamkaur-J-A .wa:not(.long)', { attr: { transform: 'rotate(-70)' } }, { attr: { transform: 'rotate(0)' }, duration: 0.12, ease: 'power2.in', immediateRender: false }, ${r2(tJ + 0.3)});
    tl.fromTo('.chamkaur-J-A .wa.long', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(34)' }, duration: 0.22, ease: 'power2.out', immediateRender: false }, ${r2(tJ + 0.04)});
    tl.fromTo('.chamkaur-J-A .wa.long', { attr: { transform: 'rotate(34)' } }, { attr: { transform: 'rotate(0)' }, duration: 0.12, ease: 'power2.in', immediateRender: false }, ${r2(tJ + 0.3)});
    tl.fromTo('#${J.sid}-tr', { rotation: -4, scale: 1.18, svgOrigin: '540 1300' }, { rotation: 0, scale: 1, svgOrigin: '540 1300', duration: 0.45, ease: 'power2.out', immediateRender: false }, ${r2(tJ + 0.2)});`);
  wv('#chamkaur-nsJ-flag', tJ, tK, 7); [0.8, 1.0].forEach((k, i) => wv(`#chamkaur-bnJ${i}-flag`, tJ, tK, 7));
  pulse('#chamkaur-kgJ1-gl', tJ, tK, 0.75, 1, 0.45); pulse('#chamkaur-kgJ2-gl', tJ, tK, 0.75, 1, 0.5);
  weather.embers(S, { t0: tJ, t1: tK, col: '#e8c890' });
  goldIn(S, w('शहीद'), 0.9, 0.3, 0.95);
  title(S, 't10', w('शहीद'), 1.12, 'शहीद', { top: 330, size: 140 });
  sfx(S, 'impact', tJ, 0.45);
  whip(S, tJ, I, J, 'x', 1, { strong: true });

  // =====================================================================================================================
  // K tK - tL: by torchlight the companions stand in a ring round the Nishan Sahib, palms joined, asking him to leave under the cover of the dark
  // =====================================================================================================================
  const ringK = [...Array(8)].map((_, i) => { const a = ((22.5 + i * 45) * Math.PI) / 180; return { i, x: r1(540 + Math.cos(a) * 360), y: r1(1630 + Math.sin(a) * 105), k: r2(0.82 + 0.16 * Math.sin(a)) }; }).sort((a, b) => a.y - b.y);
  const menK = ringK.map((m) => sikhMan(`chamkaur-Km${m.i}`, m.i, m.k, { X: m.x, Y: m.y, arms: joined(), ex: { e: 'O', m: 'N' }, flip: m.x > 540 })).join('');
  const K = shot(S, 'K', tK, tL, { cam: [1.0, 540, 1100], layers: [
    [0, `${sky('chamkaur-skyK', ['#050c1e', '#10204a', '#2a3460'])}${stars(120, 21, 900)}`],
    [0.7, `<g filter="url(#chamkaur-night)">${mudWall('chamkaur-wK', { x0: -500, x1: 1600, yTop: 940, base: 1450, deckD: 90, seed: 15, merlonH: 30 })}</g>`],
    [1, `${field(191, 1450, '#2a2230', { amp: 8 })}${glow(S, 540, 1560, 480, 'lampG', [[tK, 0.55, 0.3, 1.0, 0.4]])}${torchPost('chamkaur-tpK0', 110, 1650, 0.95)}${torchPost('chamkaur-tpK1', 975, 1670, 1.0)}${torchPost('chamkaur-tpK2', 290, 1520, 0.7)}${torchPost('chamkaur-tpK3', 800, 1515, 0.7)}
        ${nishanSahib('chamkaur-nsK', 540, 1630, 0.95)}${menK}`],
  ] });
  cam(K, tK, r2(tL - tK), [1.12, 540, 1190], 'none');
  wv('#chamkaur-nsK-flag', tK, tL, 5, 0.6);
  [0, 1, 2, 3].forEach((i) => fl(`#chamkaur-tpK${i}`, tK, tL));
  ringK.forEach((m, n) => S.J(`nod('#chamkaur-Km${m.i}', ${r2(tK + 0.15 + n * 0.06)}, 0, 8, 0.35); nod('#chamkaur-Km${m.i}', ${r2(tK + 0.7 + n * 0.04)}, 8, 2, 0.4);`));
  glints(S, [[150, 480, 0.6], [420, 380, 0.5], [760, 430, 0.6], [940, 560, 0.5]], tK, tL);
  kw(S, 'k11', r2(tK + 0.1), 1.2, 'साथियों के कहने पर', { top: 300 });
  sfx(S, 'bell', tK, 0.3, { len: 1.4, fout: 0.5 }); sfx(S, 'deep', r2(tK + 0.1), 0.4, { len: 1.3, fout: 0.5 });
  fog(S, tK, 540, 1300, '#3a4a74');

  // =====================================================================================================================
  // L tL - END: a small light slips out of the back gate into the dark fields, the Nishan Sahib stays upright on the roof, the Sikhs watch from the wall
  // =====================================================================================================================
  const GL = garhiHill('chamkaur-gL', 400, 1500, 0.8, { fieldY: 1650, seed: 32, soil: '#5a4a3a', soilHi: '#7a6450', soilSh: '#3a2e24', wall: '#6a5240', dark: '#4a3a2c' });
  const watchL = [[370, 1052, 0], [430, 1052, 1], [140, 1260, 2], [200, 1260, 3], [260, 1260, 4], [540, 1260, 5], [600, 1260, 6], [660, 1260, 7], [880, 1300, 8], [940, 1300, 9], [1120, 1300, 10], [1180, 1300, 11]]
    .map(([x, y, i]) => sikh(`chamkaur-wL${i}`, x, y, 0.27, false, i % 2 ? 'sword' : 'spear', i + 1, i % 2 ? {} : { pose: 0 })).join('');
  const fires = [[850, 1240], [915, 1224], [985, 1244], [1040, 1228], [880, 1216], [960, 1212]].map(([x, y], i) => `<g id="chamkaur-cfL${i}">${campfire(`chamkaur-cfl${i}`, x, y, 0.16 + (i % 3) * 0.02)}</g>`).join('');
  const tents = [[820, 1238, 0.2], [945, 1240, 0.22], [1010, 1238, 0.2], [900, 1232, 0.18]].map(([x, y, k], i) => tent(x, y, k, '#2a2a3a', '#4a2a2a', i % 2 === 1)).join('');
  const hostGlow = `<ellipse cx="930" cy="1236" rx="520" ry="70" fill="#ff8a3a" opacity="0.22"/><ellipse cx="930" cy="1236" rx="300" ry="36" fill="#ffb060" opacity="0.2"/>`;
  const L = shot(S, 'L', tL, END, { cam: [1.0, 540, 1050], layers: [
    [0, `${sky('chamkaur-skyL', ['#040a1e', '#14204a', '#3a3460'])}${stars(120, 22, 1000)}${moon(800, 520, 60)}`],
    [0.25, `<g transform="translate(0,150)">${hostGlow}${field(121, 1236, '#0c1428', { amp: 8 })}${tents}${fires}</g>`],    [1, `<g transform="translate(0,150)"><g filter="url(#chamkaur-night)">${GL.svg}${watchL}${mudWall('chamkaur-wL', { x0: 800, x1: 1800, yTop: 1320, base: 1500, deckD: 50, seed: 16, merlonH: 24, gates: [{ x: 960, w: 90, h: 150 }] })}</g>${nishanSahib('chamkaur-nsL', 400, 1052, 0.6)}${field(122, 1500, '#101830', { amp: 16 })}${groundLight('chamkaur-ltL', 960, 1504, 0.7)}</g>`],
    [1.1, `<ellipse cx="900" cy="1560" rx="620" ry="70" fill="#ff8a3a" opacity="0.1"/><path d="M960,1504 Q1060,1560 1100,1600 Q1180,1650 1260,1710" fill="none" stroke="#ffd890" stroke-width="22" stroke-linecap="round" opacity="0.16"/>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${520 + i * 130}" cy="${1566 + (i % 2) * 26}" rx="${70 + (i % 3) * 20}" ry="9" fill="#ff9a48" opacity="0.2"/>`).join('')}${tufts(125, 1530, -200, 1400, '#101a30', 40, 62)}${tufts(128, 1585, -200, 1400, '#0c1428', 30, 80)}${tufts(126, 1640, -200, 1400, '#0c1428', 24, 38)}${tufts(127, 1740, -200, 1400, '#0a1224', 20, 46)}${rocks(95, [[160, 1700, 1.0], [700, 1780, 1.2]], '#1a2238', false)}`],
    [1.25, `${field(123, 1860, '#070d1c', { amp: 10 })}${tufts(124, 1850, -200, 1400, '#0a1224', 24, 34)}`],
  ] });
  truck(L, tL, r2(END - tL - 0.1), 200, 0, 'sine.inOut');
  cam(L, tL, r2(END - tL - 0.1), [1.12, 580, 1090], 'none');
  glints(S, [[240, 1600, 0.6], [440, 1640, 0.7], [620, 1590, 0.8], [820, 1620, 0.7], [1000, 1660, 0.6], [700, 1680, 0.6]], tL + 0.2, END);
  wv('#chamkaur-nsL-flag', tL, END, 6, 0.55);
  [0, 1, 2, 3, 4, 5, 6].forEach((i) => S.J(`flick('#chamkaur-cfL${i}', ${tL}, ${r2(END - tL)});`));
  S.J(`flick('#chamkaur-ltL', ${tL}, ${r2(END - tL)});`);
  S.J(`tl.fromTo('#chamkaur-ltL', { attr: { transform: 'translate(960,1504) scale(0.7)' } }, { attr: { transform: 'translate(1060,1590) scale(0.95)' }, duration: 1.2, ease: 'sine.inOut', immediateRender: false }, ${r2(tL + 0.35)});
    tl.to('#chamkaur-ltL', { attr: { transform: 'translate(1240,1700) scale(1.3)' }, duration: 2.0, ease: 'sine.inOut' }, ${r2(tL + 1.55)});`);
  glints(S, [[1010, 1450, 0.6], [1100, 1530, 0.5]], tL + 0.4, END);
  kw(S, 'k12', r2(tL + 0.15), 3.2, 'रात में गढ़ी से निकले', { top: 300 });
  sfx(S, 'whoosh', r2(tL + 0.3), 0.3); sfx(S, 'deep', r2(tL + 0.2), 0.4, { len: 2.4, fout: 0.8 }); sfx(S, 'stormBed', tL, 0.22, { len: 3.4, fout: 1.0 });
  whip(S, tL, K, L, 'x', -1);

  scenes.push(S);
}

// the Sikh companion who reads: a blue robe, a blue dastar, a full black beard
function SIKHP() { return { skin: '#c98e64', skinSh: '#a8704a', armband: false, band: '#c9ccd6', shoe: '#3a2418', hw: 'pagriPlain', hair: '#1a1410', beard: '#1a1410', beardHi: '#3a3030', beardType: 'full', stache: 'plain', stacheCol: '#1a1410', lid: 5, browW: 8, neck: false, cloth: '#2a4a8a', clothSh: '#1f3a6a', border: '#e0b040', torso: '#2a4a8a', sleeve: '#2a4a8a', legs: '#e8e0cc', belt: '#e8902a', sash: '#e8902a', crown: '#1f3a8a', crownSh: '#142a66' }; }
