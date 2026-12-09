// hook: "जिसे गुरु गोबिंद सिंह जी ने, दस लाख की फ़ौज लिखा… उसके सामने, चालीस भूखे सिंह, एक कच्ची गढ़ी में, कैसे टिके?"
// A  a Singh under the Nishan Sahib at dawn (the flag stands for the Guru the line names; the Guru is never drawn)
// B  the Mughal host to the horizon        C  the few on the garhi wall, the host below
// D  the last grain from an empty sack     E  the garhi on its small hill, the host closing, the question
import { sky, peaks, field, jawan, FIG, banner, pennant, nishanSahib, nihangSikh, akaliThrong, akaliSeed, cloudBank, sun, rays, glints, breath,
  contactShadow, rng, shot, cam, truck, whip, gust, fog, kw, title, r1, r2 } from '../kit.mjs';
import { kachiGarhi, kachiGarhiMounts, kachiGarhiWall } from '../cast.mjs';
import { emptySack, grainPile, grainFall } from '../new/hook.mjs';

const COATS = ['#2f5a46', '#7a2a2a', '#a8803a', '#2a3a5a', '#5a3a52', '#8a6a3a', '#3a5a3a'];
const CAPS = ['#e8e0cc', '#2f7f6f', '#b8243a', '#d8c070', '#3a3a46', '#f2ead8'];

// dense ranks of the Mughal host: [y, k, x0, n, dx] rows, back to front; every man is a jawan in the host's own colours
function host(pre, rows, seed, o = {}) {
  const Rn = rng(seed); let s = '';
  rows.forEach(([y, k, x0, n, dx], j) => {
    let g = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + i * dx + (Rn() - 0.5) * dx * 0.22, yy = y + (Rn() - 0.5) * 7 * k;
      const wpn = Rn() < 0.58 ? 'spear' : 'musket';
      g += jawan(`${pre}${j}-${i}`, r1(x), r1(yy), k, false, 'dogra', wpn, { coat: COATS[Math.floor(Rn() * COATS.length)], capCol: CAPS[Math.floor(Rn() * CAPS.length)], phase: i % 2 === 1, pose: wpn === 'spear' ? 6 + Math.floor(Rn() * 6) : undefined });
    }
    s += `<g id="${pre}row${j}">${g}</g>`;
  });
  return s;
}
// a far host as silhouettes (one path per man): scaled to the depth it stands at
const throng = (sc, y, rows, step, col, tip, x0 = -500, x1 = 1600) => `<g transform="translate(0,${y}) scale(${sc})">${akaliThrong(x0 / sc, x1 / sc, 0, rows, step, col, tip)}</g>`;
const birds = (id, pts) => pts.map(([x, y, k], i) => `<g id="${id}w${i}"><g transform="translate(${x},${y}) scale(${k})"><g id="${id}${i}"><path d="M-17,2 Q-9,-12 0,0 Q9,-12 17,2" stroke="#2a2630" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g></g>`).join('');
const motes = (id, n, seed, x0, x1, y0, y1, col, r0 = 2, r1_ = 5, op = 0.6) => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${r1(x0 + R() * (x1 - x0))}" cy="${r1(y0 + R() * (y1 - y0))}" r="${r1(r0 + R() * (r1_ - r0))}" fill="${col}" opacity="${r2(0.25 + R() * op)}"/>`; return `<g id="${id}">${s}</g>`; };
const dustBand = (id, y, x0, x1, n, seed, sc = 1, op = 0.5) => { const R = rng(seed); let s = ''; for (let i = 0; i < n; i++) s += `<ellipse cx="${r1(x0 + R() * (x1 - x0))}" cy="${r1(y + (R() - 0.5) * 70 * sc)}" rx="${r1((110 + R() * 150) * sc)}" ry="${r1((26 + R() * 30) * sc)}" fill="url(#hook-dustG)" opacity="${r2(op * (0.5 + R() * 0.5))}"/>`; return `<g id="${id}">${s}</g>`; };
const singh = (id, x, y, k, o = {}) => nihangSikh(id, { x, y, s: FIG('man', k), pose: 'rest', item: 'sword', ...o });

export default function ({ open, sfx, scenes }) {
  const [S, w] = open('hook');
  akaliSeed(7);
  S.defs += `<radialGradient id="hook-dustG"><stop offset="0" stop-color="#ecd2a2" stop-opacity="0.7"/><stop offset="1" stop-color="#ecd2a2" stop-opacity="0"/></radialGradient>
    <linearGradient id="hook-hazeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d8aa" stop-opacity="0"/><stop offset="1" stop-color="#f6d8aa" stop-opacity="0.7"/></linearGradient>`;

  const tB = r2(w('दस') - 0.1), tC = r2(w('उसके') - 0.15), tD = r2(w('भूखे') - 0.2), tE = r2(w('कच्ची') - 0.1);
  const flapAll = (id, n, t0, t1) => { for (let i = 0; i < n; i++) S.J(`tl.fromTo('#${id}${i}', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1,-0.55)' }, duration: ${r2(0.2 + (i % 3) * 0.04)}, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor((t1 - t0) / (0.2 + (i % 3) * 0.04)))}, immediateRender: true }, ${r2(t0)});`); };

  // ============================== A: a Singh at dawn under the Nishan Sahib ==============================
  // close-up: his head centre is at world y 1418; the flag top stays below the title strip (screen y 470) all through the push
  const A = shot(S, 'A', 0, tB, { cam: [1.2, 540, 1500], layers: [
    [0, `${sky('hook-skyA', ['#16243e', '#5a7aa4', '#f6dcae'])}${rays('hook-rayA', 540, 1420, 26, 1900, '#fff2c8', 0.2)}${sun(540, 1480, 70)}
      ${cloudBank(-300, 1400, 700, 50, 9, 7, '#c88a8c', '#f4c8a8')}${cloudBank(-200, 1500, 930, 40, 8, 9, '#e0a88e', '#fbe2bc', 60, 120)}
      ${birds('hook-bdA', [[820, 800, 1.1], [900, 860, 0.8], [250, 760, 0.9]])}`],
    [0.3, `${peaks(11, 1440, { n: 7, hMin: 70, hMax: 190, valley: 30, rock: '#7a84a8', shade: '#66709a', line: 0 })}`],
    [0.55, `${peaks(23, 1560, { n: 6, hMin: 50, hMax: 130, valley: 20, rock: '#5c6890', shade: '#4a5680', line: 0 })}${field(31, 1640, '#7a7a68', { amp: 24 })}
      ${[[90, 1650, 0.8], [190, 1660, 0.6], [930, 1650, 0.7]].map(([x, y, k]) => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-8" y="-60" width="16" height="60" fill="#3a2a1e"/><circle cx="0" cy="-90" r="64" fill="#3f5a3a" class="ol"/><circle cx="-40" cy="-70" r="40" fill="#4a6a42" class="ol"/><circle cx="40" cy="-70" r="40" fill="#4a6a42" class="ol"/></g>`).join('')}`],
    [1, `${field(41, 1800, '#a08a64', { amp: 20 })}${contactShadow(330, 1866, 90)}${nishanSahib('hook-nsA', 330, 1860, 1.1)}${contactShadow(540, 1898, 200)}
      ${singh('hook-nA', 540, 1900, 2.3)}${glints(S, [[505, 1352, 0.5], [610, 1520, 0.4], [455, 1700, 0.45]], 0.2, tB)}`],
    [1.4, `${field(42, 1960, '#7a6a4c', { amp: 14 })}${motes('hook-mA', 16, 5, -100, 1180, 1100, 1900, '#fff2c8', 2, 5, 0.5)}
      <g transform="translate(120,1980)">${[0, 1, 2, 3, 4].map((i) => `<path d="M${i * 22 - 40},0 l-8,-70 M${i * 22 - 40},0 l4,-84 M${i * 22 - 40},0 l16,-62" stroke="#6a7a3a" stroke-width="5" stroke-linecap="round" fill="none"/>`).join('')}</g>`],
  ] });
  cam(A, 0, tB, [1.55, 540, 1420], 'none');
  S.J(`rot('#hook-rayA', 0, 0, 7, ${tB}, 'none'); wave('#hook-nsA-flag', 0, ${tB}, 5, 0.42);
    tl.fromTo('#hook-nA .hdr', { attr: { transform: 'translate(0,0) rotate(-1.4)' } }, { attr: { transform: 'translate(0,0) rotate(1.4)' }, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: 2, immediateRender: false }, 0);
    tl.fromTo('#hook-nA .up', { attr: { transform: 'rotate(-0.8)' } }, { attr: { transform: 'rotate(0.8)' }, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: 1, immediateRender: false }, 0);
    move('#hook-mA', 0, ${tB}, { x: 0, y: 0 }, { x: 70, y: -40 }, 'none');
    ${[0, 1, 2].map((i) => `move('#hook-bdAw${i}', 0, ${tB}, { x: 0, y: 0 }, { x: ${70 + i * 30}, y: ${-30 - i * 10} }, 'none');`).join(' ')}`);
  flapAll('hook-bdA', 3, 0, tB);

  // ============================== B: the host to the horizon ==============================
  const rowsB = [[1560, 0.5, -90, 28, 48], [1650, 0.62, -110, 22, 60], [1750, 0.76, -120, 18, 74]];
  const hostB = host('hook-hB', rowsB, 31);
  const B = shot(S, 'B', tB, tC, { cam: [1.1, 540, 1480], layers: [
    [0, `${sky('hook-skyB', ['#2a3558', '#c0806a', '#f6d49a'])}${rays('hook-rayB', 540, 1250, 22, 1900, '#ffe8b8', 0.16)}${sun(560, 1230, 80)}
      ${cloudBank(-300, 1400, 760, 50, 9, 13, '#b87a86', '#f2c09e')}${cloudBank(-200, 1500, 1000, 40, 8, 17, '#d89a88', '#fbdcae', 60, 120)}
      ${birds('hook-bdB', [[200, 900, 1], [300, 960, 0.8]])}`],
    [0.2, `${peaks(51, 1240, { n: 8, hMin: 60, hMax: 150, valley: 24, rock: '#8a8aa8', shade: '#767aa0', line: 0 })}`],
    [0.4, `${field(52, 1230, '#b8a07a', { amp: 10 })}${throng(0.26, 1226, 4, 44, '#6a5a6a', '#e0d8c8')}${throng(0.36, 1262, 4, 42, '#5a4c60', '#e0d8c8')}
      ${[[140, 1262, 0.2, '#2f7f6f'], [420, 1266, 0.22, '#b8243a'], [700, 1264, 0.2, '#2f7f6f'], [940, 1268, 0.22, '#d8a030']].map(([x, y, k, c], i) => banner(`hook-bfB${i}`, x, y, k, i % 2 === 1, c, '#f2d890')).join('')}
      <rect x="-200" y="1190" width="1500" height="180" fill="url(#hook-hazeG)"/>`],
    [0.7, `${field(53, 1330, '#a8906a', { amp: 12 })}${throng(0.5, 1340, 4, 40, '#4a4054', '#e8e0d0')}${throng(0.62, 1420, 3, 40, '#40384a', '#e8e0d0')}
      ${[[90, 1430, 0.34, '#2f7f6f'], [380, 1440, 0.36, '#7a2a2a'], [650, 1432, 0.34, '#2f7f6f'], [960, 1442, 0.36, '#d8a030']].map(([x, y, k, c], i) => banner(`hook-bmB${i}`, x, y, k, i % 2 === 0, c, '#f2d890')).join('')}
      ${dustBand('hook-dsB1', 1400, -200, 1300, 7, 3, 1.0, 0.5)}`],
    [1, `${field(54, 1500, '#9a8460', { amp: 16 })}${hostB}
      ${[[250, 1650, 0.62, '#2f7f6f', false], [780, 1650, 0.62, '#b8243a', true]].map(([x, y, k, c, f], i) => banner(`hook-bnB${i}`, x, y, k, f, c, '#f2d890')).join('')}
      ${pennant('hook-pnB0', 520, 1560, 0.62, false, '#2f7f6f', '#f2d890')}
      ${glints(S, [[170, 1380, 0.6], [540, 1330, 0.5], [880, 1390, 0.6], [330, 1470, 0.5], [740, 1480, 0.5]], tB, tC)}`],
    [1.3, `${dustBand('hook-dsB2', 1860, -200, 1300, 6, 9, 1.3, 0.45)}${motes('hook-mB', 14, 8, -100, 1300, 1300, 1900, '#fff0cc', 2, 5, 0.5)}`],
  ] });
  cam(B, tB, r2(tC - tB), [1.2, 540, 1500], 'none');
  truck(B, tB, r2(tC - tB), 70, 0, 'none');
  S.J(`rot('#hook-rayB', ${tB}, 0, 5, ${r2(tC - tB)}, 'none');
    ${[0, 1, 2, 3].map((i) => `wave('#hook-bfB${i}-flag', ${tB}, ${r2(tC - tB)}, 4, 0.4);`).join(' ')} ${[0, 1, 2, 3].map((i) => `wave('#hook-bmB${i}-flag', ${tB}, ${r2(tC - tB)}, 5, 0.38);`).join(' ')}
    wave('#hook-bnB0-flag', ${tB}, ${r2(tC - tB)}, 6, 0.36); wave('#hook-bnB1-flag', ${tB}, ${r2(tC - tB)}, 6, 0.4); wave('#hook-pnB0-flag', ${tB}, ${r2(tC - tB)}, 6, 0.34);
    move('#hook-dsB1', ${tB}, ${r2(tC - tB)}, { x: 0 }, { x: -110 }, 'none'); move('#hook-dsB2', ${tB}, ${r2(tC - tB)}, { x: 0 }, { x: -200 }, 'none'); move('#hook-mB', ${tB}, ${r2(tC - tB)}, { x: 0, y: 0 }, { x: -90, y: -30 }, 'none');
    ${[0, 1].map((i) => `move('#hook-bdBw${i}', ${tB}, ${r2(tC - tB)}, { x: 0, y: 0 }, { x: ${100 + i * 40}, y: -30 }, 'none');`).join(' ')}`);
  flapAll('hook-bdB', 2, tB, tC);
  whip(S, tB, A, B, 'x', 1);

  // ============================== C: the few on the garhi wall, the host below ==============================
  const gC = kachiGarhiMounts(540, 1560, 0.45);
  const wallMen = [];
  for (let i = 0; i < 8; i++) wallMen.push([540 - 262 + i * 70 + (i % 2) * 6, gC.parapet.y - 7, 0.4]);       // back row, a little higher and smaller
  for (let i = 0; i < 8; i++) wallMen.push([540 - 232 + i * 66 + (i % 3) * 5, gC.parapet.y + 2, 0.45]);          // front row
  const menC = wallMen.map(([x, y, k], i) => singh(`hook-sC${i}`, r1(x), r1(y), k, i % 5 === 2 ? { pose: 'swordUp' } : {})).join('');
  const rowsC = [[1640, 0.45, -100, 31, 43], [1728, 0.55, -110, 25, 52], [1822, 0.66, -120, 21, 63]];
  const C = shot(S, 'C', tC, tD, { cam: [1.7, 700, 880], layers: [
    [0, `${sky('hook-skyC', ['#2a3a64', '#8aa0bc', '#f8dcaa'])}${rays('hook-rayC', 540, 1230, 22, 1900, '#fff2c8', 0.16)}${sun(300, 1250, 70)}${cloudBank(-300, 1400, 640, 50, 9, 21, '#b8a0b0', '#f6dcc0')}`],
    [0.3, `${peaks(61, 1330, { n: 8, hMin: 50, hMax: 130, valley: 20, rock: '#8a90ae', shade: '#7880a4', line: 0 })}`],
    [0.5, `${field(62, 1400, '#b8a47c', { amp: 8 })}${throng(0.4, 1380, 4, 44, '#5a4c60', '#e0d8c8')}${throng(0.55, 1440, 3, 42, '#4a4054', '#e0d8c8')}${dustBand('hook-dsC1', 1440, -200, 1300, 6, 5, 1.0, 0.45)}`],
    [0.85, `${field(63, 1556, '#a8906a', { amp: 6 })}${kachiGarhi(540, 1560, 0.45)}
      ${nishanSahib('hook-nsC', gC.roof.x, gC.roof.y, 0.5, { flip: true })}${menC}
      ${glints(S, [[470, 1010, 0.4], [600, 1000, 0.4], [700, 1020, 0.35]], tC, tD)}`],
    [1, `${field(64, 1600, '#9a8460', { amp: 10 })}${host('hook-hC', rowsC, 71)}
      ${banner('hook-bnC0', 180, 1730, 0.55, false, '#2f7f6f', '#f2d890')}${banner('hook-bnC1', 930, 1730, 0.55, true, '#b8243a', '#f2d890')}`],
    [1.3, `${dustBand('hook-dsC2', 1900, -200, 1300, 6, 11, 1.3, 0.4)}${motes('hook-mC', 12, 12, -100, 1300, 1000, 1900, '#fff0cc', 2, 5, 0.5)}`],
  ] });
  cam(C, tC, r2(tD - tC), [0.9, 540, 1250], 'power2.inOut');
  S.J(`rot('#hook-rayC', ${tC}, 0, 5, ${r2(tD - tC)}, 'none'); wave('#hook-nsC-flag', ${tC}, ${r2(tD - tC)}, 6, 0.4); wave('#hook-bnC0-flag', ${tC}, ${r2(tD - tC)}, 6, 0.38); wave('#hook-bnC1-flag', ${tC}, ${r2(tD - tC)}, 6, 0.42);
    move('#hook-dsC1', ${tC}, ${r2(tD - tC)}, { x: 0 }, { x: -70 }, 'none'); move('#hook-dsC2', ${tC}, ${r2(tD - tC)}, { x: 0 }, { x: -140 }, 'none'); move('#hook-mC', ${tC}, ${r2(tD - tC)}, { x: 0, y: 0 }, { x: -60, y: -20 }, 'none');`);
  fog(S, tC, 540, 1000, '#f4e4c8');

  // ============================== D: the last grain ==============================
  const sD = FIG('man', 1.25), floorD = 1800, handY = r1(floorD - 346 * sD);
  const mouthY = r1(handY + 190 * 0.62);
  const menD = [[250, 'hook-dB'], [760, 'hook-dC'], [960, 'hook-dD']];
  const breathD = [470, 760, 960, 250].map((x, i) => breath(S, x + 18, floorD - 440 * sD + (i % 2 ? 14 : 0), r2(tD + 0.25 + i * 0.3), 0.8, i % 2 ? -1 : 1)).join('');
  const D = shot(S, 'D', tD, tE, { cam: [1.1, 540, 1280], layers: [
    [0, `${sky('hook-skyD', ['#6a7a9c', '#d8b8a0', '#f8e8c8'])}${cloudBank(-300, 1400, 400, 40, 9, 31, '#e8c8b8', '#fbeede')}${birds('hook-bdD', [[180, 520, 0.9], [860, 460, 0.8]])}`],
    [0.6, `${kachiGarhiWall(540, 1745, 560, 1.2)}`],
    [1, `${field(81, 1755, '#a8906a', { amp: 8 })}${contactShadow(470, 1800, 220)}
      ${singh('hook-dA', 470, floorD, 1.25, { pose: 'namaste', item: null })}${emptySack('hook-sk', 470, handY, 0.62)}${grainPile('hook-gp', 470, 1806, 0.8)}
      ${menD.map(([x, id], i) => singh(id, x, floorD + (i % 2 ? 14 : 0), 1.25, { flip: i === 1 })).join('')}
      ${glints(S, [[300, 1380, 0.4], [820, 1400, 0.35]], tD, tE)}`],
    [1.3, `${breathD}${motes('hook-mD', 10, 15, -100, 1300, 1000, 1900, '#fff0cc', 2, 4, 0.5)}${field(82, 1950, '#7a6a4c', { amp: 10 })}`],
  ] });
  cam(D, tD, r2(tE - tD), [1.55, 470, 1420], 'power2.inOut');
  grainFall(S, 'hook-sk', r2(tD + 0.5), 1806 - mouthY - 10, 7, 'hook-gp', 0.62);
  // the men beside him pull their sashes tight (the arms are swung in toward the belt)
  S.J(`${menD.map(([, id], i) => `tl.fromTo('#${id} .aA', { attr: { transform: 'rotate(10)' } }, { attr: { transform: 'rotate(-26)' }, duration: 0.3, ease: 'power2.inOut', yoyo: true, repeat: 1, immediateRender: false }, ${r2(tD + 0.35 + i * 0.12)});
      tl.fromTo('#${id} .aAf', { attr: { transform: 'rotate(-6)' } }, { attr: { transform: 'rotate(-46)' }, duration: 0.3, ease: 'power2.inOut', yoyo: true, repeat: 1, immediateRender: false }, ${r2(tD + 0.35 + i * 0.12)});
      tl.fromTo('#${id} .aB', { attr: { transform: 'rotate(-10)' } }, { attr: { transform: 'rotate(26)' }, duration: 0.3, ease: 'power2.inOut', yoyo: true, repeat: 1, immediateRender: false }, ${r2(tD + 0.45 + i * 0.12)});
      tl.fromTo('#${id} .aBf', { attr: { transform: 'rotate(6)' } }, { attr: { transform: 'rotate(46)' }, duration: 0.3, ease: 'power2.inOut', yoyo: true, repeat: 1, immediateRender: false }, ${r2(tD + 0.45 + i * 0.12)});`).join('\n')}
    tl.fromTo('#hook-dA .hdr', { attr: { transform: 'translate(0,0) rotate(0)' } }, { attr: { transform: 'translate(0,0) rotate(5)' }, duration: 0.45, ease: 'sine.inOut', yoyo: true, repeat: 1, immediateRender: false }, ${r2(tD + 0.45)});
    tl.fromTo('#hook-sk', { attr: { transform: 'rotate(6)' } }, { attr: { transform: 'rotate(-6)' }, duration: 0.12, ease: 'sine.inOut', yoyo: true, repeat: 5, immediateRender: false }, ${r2(tD + 0.45)});
    move('#hook-mD', ${tD}, ${r2(tE - tD)}, { x: 0, y: 0 }, { x: 40, y: -20 }, 'none');`);
  whip(S, tD, C, D, 'y', 1);

  // ============================== E: the garhi on its small hill, the host closing ==============================
  const gE = kachiGarhiMounts(540, 1600, 0.34);
  const rowsEL = [[1640, 0.4, 70, 6, 52], [1700, 0.46, 20, 6, 60]];
  const rowsER = [[1640, 0.4, 700, 6, 52], [1700, 0.46, 650, 6, 60]];
  const rowsEF = [[1830, 0.62, 80, 12, 78]];
  const E = shot(S, 'E', tE, S.dur, { cam: [1.0, 540, 1220], layers: [
    [0, `${sky('hook-skyE', ['#22345c', '#d89a7a', '#fbe0a8'])}${rays('hook-rayE', 540, 1300, 26, 1900, '#fff2c8', 0.22)}${sun(540, 1350, 90)}
      ${cloudBank(-300, 1400, 780, 50, 9, 41, '#c88a8c', '#f6cca8')}${cloudBank(-200, 1500, 1020, 40, 8, 43, '#e0a88e', '#fbe2bc', 60, 120)}
      ${birds('hook-bdE', [[300, 760, 1.2], [380, 830, 0.9], [700, 700, 1.0], [790, 790, 0.8], [520, 880, 0.7]])}`],
    [0.3, `${peaks(91, 1400, { n: 8, hMin: 60, hMax: 160, valley: 24, rock: '#8a8aa8', shade: '#767aa0', line: 0 })}`],
    [0.5, `${field(92, 1470, '#b8a07a', { amp: 8 })}${throng(0.38, 1450, 4, 44, '#5a4c60', '#e0d8c8')}${throng(0.5, 1500, 3, 42, '#4a4054', '#e0d8c8')}
      <rect x="-200" y="1360" width="1500" height="170" fill="url(#hook-hazeG)"/>${dustBand('hook-dsE1', 1500, -200, 1300, 6, 17, 1.0, 0.45)}`],
    [0.8, `${field(93, 1596, '#a8906a', { amp: 6 })}${kachiGarhi(540, 1600, 0.34)}${nishanSahib('hook-nsE', gE.roof.x, gE.roof.y, 0.42, { flip: true })}`],
    [1, `${field(94, 1640, '#9a8460', { amp: 10 })}<g id="hook-hEL">${host('hook-hL', rowsEL, 101)}</g><g id="hook-hER">${host('hook-hR', rowsER, 103)}</g><g id="hook-hEF">${host('hook-hF', rowsEF, 105)}</g>
      ${banner('hook-bnE0', 120, 1700, 0.5, false, '#2f7f6f', '#f2d890')}${banner('hook-bnE1', 960, 1700, 0.5, true, '#b8243a', '#f2d890')}`],
    [1.3, `${dustBand('hook-dsE2', 1900, -200, 1300, 6, 19, 1.3, 0.4)}${motes('hook-mE', 14, 20, -100, 1300, 1000, 1900, '#fff0cc', 2, 5, 0.5)}`],
  ] });
  cam(E, tE, r2(S.dur - tE), [1.22, 540, 1260], 'none');
  const dE = r2(S.dur - tE);
  S.J(`rot('#hook-rayE', ${tE}, 0, 5, ${dE}, 'none'); wave('#hook-nsE-flag', ${tE}, ${dE}, 6, 0.4); wave('#hook-bnE0-flag', ${tE}, ${dE}, 6, 0.38); wave('#hook-bnE1-flag', ${tE}, ${dE}, 6, 0.42);
    move('#hook-hEL', ${tE}, ${dE}, { x: 0, y: 0 }, { x: 70, y: 0 }, 'power1.inOut'); move('#hook-hER', ${tE}, ${dE}, { x: 0, y: 0 }, { x: -70, y: 0 }, 'power1.inOut'); move('#hook-hEF', ${tE}, ${dE}, { x: 0, y: 0 }, { x: 0, y: -26 }, 'power1.inOut');
    move('#hook-dsE1', ${tE}, ${dE}, { x: 0 }, { x: -60 }, 'none'); move('#hook-dsE2', ${tE}, ${dE}, { x: 0 }, { x: -120 }, 'none'); move('#hook-mE', ${tE}, ${dE}, { x: 0, y: 0 }, { x: -60, y: -25 }, 'none');
    ${[0, 1, 2, 3, 4].map((i) => `tl.fromTo('#hook-bdEw${i}', { x: ${(i % 2 ? 1 : -1) * 60}, y: 0 }, { x: ${(i % 2 ? -1 : 1) * 60}, duration: ${r2(1.3 + i * 0.15)}, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(dE / (1.3 + i * 0.15)))}, immediateRender: false }, ${tE});
      tl.fromTo('#hook-bdE${i}', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1,-0.55)' }, duration: 0.22, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(dE / 0.22))}, immediateRender: true }, ${tE});`).join('\n')}`);
  gust(S, tE);

  // ============================== text and sound ==============================
  title(S, 't1', 0.12, r2(tB - 0.12 - 0.08), 'ज़फ़रनामा', { top: 300, size: 100 });
  title(S, 't2', r2(tB + 0.14), r2(tC - tB - 0.28), 'दस लाख?', { top: 300, size: 104 });
  const tCh = r2(w('चालीस') - 0.2);
  kw(S, 'k3', tCh, 0.72, 'चालीस', { dark: true, top: 300, size: 100 });
  kw(S, 'k4', r2(tCh + 0.74), 1.0, 'भूखे', { dark: true, top: 300, size: 100 });
  kw(S, 'k5', r2(w('कच्ची') - 0.02), 0.92, 'कच्ची गढ़ी', { dark: true, top: 300, size: 96 });
  const tK = r2(w('कैसे') - 0.02);
  title(S, 't6', tK, r2(S.dur - tK - 0.04), 'कैसे टिके?', { top: 300, size: 104, hold: true });

  sfx(S, 'riser', tB, 0.3, { from: 1.4, len: 2.2, fout: 0.3 }); sfx(S, 'deep', 0.1, 0.4); sfx(S, 'impact', tB, 0.5);
  sfx(S, 'drumBed', tB, 0.28, { len: r2(tC - tB + 0.3), fout: 0.5 }); sfx(S, 'horn', r2(tB + 0.3), 0.28, { len: 2.0, fout: 0.7 });
  sfx(S, 'deep', tC, 0.4); sfx(S, 'horn', r2(tC + 0.1), 0.25, { len: 1.3, fout: 0.5 });
  sfx(S, 'whoosh', r2(tD - 0.1), 0.3); sfx(S, 'thud', r2(tD + 0.85), 0.5);
  sfx(S, 'drumBed', tE, 0.3, { len: r2(S.dur - tE), fout: 0.7 }); sfx(S, 'deep', tE, 0.4); sfx(S, 'swell', r2(tK - 1.0), 0.3);
  scenes.push(S);
}
