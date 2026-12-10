// guru: "ये थे… गुरु गोबिंद सिंह जी, सिखों के दसवें गुरु. सिर्फ़ नौ साल की उम्र में … सोलह सौ निन्यानवे में … ख़ालसा पंथ की नींव … सिख योद्धाओं की एक क़ौम."
// The Gurus, the Sahibzade and the Panj Pyare are never drawn: the Nishan Sahib, a lamp, an empty seat, a closed gate, a sealed farman and
// a saffron cloth stand for them. Ten shots, each with a camera move and the transition into it.
import { sky, peaks, field, man, PAL, P, shot, cam, truck, truckSet, whip, gust, fog, kw, title, r1, r2, ik, SH, jawan, nishanSahib, pennant, sun, moon, rays, glow, goldIn, burst, puff, hall, lamp, hillFort, akaliFort, rocks, deodar, stars, weather, glints, HILL_PROFILE, toWorld, shake } from '../kit.mjs';
import { diya, ledge, gaddi, takhtSeat, farman, arcade, cityline, townHouses } from '../new/guru.mjs';

// ---- people: Sikh warriors, elders and Mughal courtiers (palettes drawn from the kit's own) ----
const WP = (cloth, clothSh, crown, crownSh, o = {}) => ({ ...PAL.envoy, cloth, torso: cloth, sleeve: cloth, clothSh, crown, crownSh, hair: '#18100c', beard: '#18100c', stacheCol: '#18100c', border: '#e0b040', belt: '#e0b040', legs: '#efe6d0', ...o });
const WARS = [WP('#efe6d0', '#d4c4a4', '#f0902a', '#c8701a'), WP('#e8902a', '#b8701a', '#2a4a8a', '#1a3070'), WP('#2a4a8a', '#1a3070', '#f4efe4', '#cbbfa6'), WP('#2a4a8a', '#1a3070', '#f0902a', '#c8701a')];
const ELD = (cloth, clothSh, crown, crownSh) => WP(cloth, clothSh, crown, crownSh, { beard: '#ece8e0', hair: '#ece8e0', stacheCol: '#ece8e0', beardType: 'long', skin: '#c8946a', skinSh: '#a8744a' });
const ELDERS = [ELD('#efe6d0', '#d4c4a4', '#f0902a', '#c8701a'), ELD('#e8902a', '#b8701a', '#f4efe4', '#cbbfa6'), ELD('#2a4a8a', '#1a3070', '#f4efe4', '#cbbfa6')];
const COURT = [{ ...PAL.azim, crown: '#f4efe4', crownSh: '#cbbfa6' }, { ...PAL.akbar }, { ...PAL.azim, cloth: '#7a2a3a', sleeve: '#7a2a3a', robe: '#7a2a3a', clothSh: '#5a1a28' }, { ...PAL.akbar, robe: '#2a4a6a', cloth: '#2a4a6a', sleeve: '#2a4a6a', clothSh: '#1a3450' }];
const FOLD = { R: ik(SH.R, [16, -372], (a, b) => a[1] > b[1]), L: ik(SH.L, [-16, -372], (a, b) => a[1] > b[1]) };   // both hands joined at the chest
// a toon whose head group <p>-hd can drop (a bowed head with the eyes still open)
const person = (p, pal, k, o) => man(p, pal, 'man', k, o).replace(`<g transform="translate(0,0)"><g id="${p}-nod">`, `<g transform="translate(0,0)" id="${p}-hd"><g id="${p}-nod">`);
const COAT = ['#2a4a8a', '#e08a20', '#efe6d0', '#2a4a8a', '#c8582a', '#efe6d0'], CAP = ['#f0902a', '#2a4a8a', '#f0902a', '#efe6d0', '#f0902a', '#d8a030'], CAPS = ['#f0902a', '#f0902a', '#f0902a', '#2a4a8a', '#f0902a', '#f4efe4'];

// ranks that recede: rows [[y, k, x0, n, dx]] from the back (small, high) to the front (big, low), no bare ground between them
const rowsFor = ({ yEnd, k0, k1, n, xL = -160, xR = 1240, fit = 0.74 }) => {
  const ks = [...Array(n)].map((_, i) => k0 * (k1 / k0) ** (i / (n - 1))), ys = [0];
  for (let i = 1; i < n; i++) ys.push(ys[i - 1] + 0.42 * 254 * ks[i]);
  const off = yEnd - ys[n - 1];
  return ks.map((k, i) => { const dx = 100 * k * fit, x0 = xL - (i % 2 ? dx / 2 : 0); return [r1(ys[i] + off), r1(k * 1000) / 1000, r1(x0), Math.ceil((xR - x0) / dx) + 1, r1(dx)]; });
};
// one <g id="pre-r{i}"> per row of Khalsa warriors (jawan rig, khalsa dress, turbans in saffron and blue); returns the rows as strings
const crowdRows = (pre, rows, o = {}) => rows.map(([y, k, x0, n, dx], ri) => {
  let s = '';
  for (let i = 0; i < n; i++) {
    const v = (ri * 5 + i * 3) % 6, weapon = o.weapon ? o.weapon(ri, i) : (v === 4 ? 'sword' : 'spear');
    s += jawan(`${pre}-${ri}-${i}`, r1(x0 + i * dx), y, k, false, 'khalsa', weapon, { coat: COAT[v], capCol: (o.caps || CAPS)[(ri + i * 2) % 6], phase: i % 2 === 1 });
  }
  return `<g id="${pre}-r${ri}">${s}</g>`;
});
const birds = (S, id, pts, k, t0, d, dx, col = '#2a1a2a') => {
  S.J(`move('#${id}', ${r2(t0)}, ${r2(d)}, { x: 0 }, { x: ${dx} }, 'none'); flick('#${id}', ${r2(t0)}, ${r2(d)});`);
  return `<g id="${id}">${pts.map(([x, y]) => `<g transform="translate(${x},${y}) scale(${k})"><g class="fl"><path d="M-22,3 Q-11,-14 0,0 Q11,-14 22,3" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"/></g></g>`).join('')}</g>`;
};
// soft ground mist / dust that drifts: ellipses of a radial gradient
const haze = (S, id, y, t0, d, dx, op, n, grad = 'snowDustG', rx = 520) => {
  S.J(`move('#${id}', ${r2(t0)}, ${r2(d)}, { x: 0 }, { x: ${dx} }, 'none');`);
  return `<g id="${id}" opacity="${op}">${[...Array(n)].map((_, i) => `<ellipse cx="${r1(-100 + i * (1250 / n) + (i % 2) * 60)}" cy="${r1(y + (i % 3) * 36)}" rx="${r1(rx - (i % 2) * 120)}" ry="${r1(70 + (i % 3) * 22)}" fill="url(#${grad})"/>`).join('')}</g>`;
};
const hillPath = (fn, fill, x0 = -900, x1 = 1980) => { let d = `M${x0},2600 L${x0},${r1(fn(x0))}`; for (let x = x0 + 60; x <= x1; x += 60) d += ` L${x},${r1(fn(x))}`; return `<path d="${d} L${x1},2600 Z" fill="${fill}"/>`; };
const rim = (fn, col, x0 = -900, x1 = 1980, dy = 3) => { let d = `M${x0},${r1(fn(x0) + dy)}`; for (let x = x0 + 60; x <= x1; x += 60) d += ` L${x},${r1(fn(x) + dy)}`; return `<path d="${d}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" opacity="0.7"/>`; };
const tufts = (seed, fn, x0, x1, step, col, sc = 1) => { let s = ''; for (let x = x0; x <= x1; x += step) { const y = fn(x), h = (14 + ((x * 7 + seed) % 5) * 5) * sc; s += `<path d="M${x - 9 * sc},${r1(y + 6)} L${x - 3 * sc},${r1(y - h)} L${x + 2 * sc},${r1(y + 2)} L${x + 8 * sc},${r1(y - h * 0.8)} L${x + 12 * sc},${r1(y + 6)} Z" fill="${col}"/>`; } return s; };
// a garland of marigolds hanging between two points
const garland = (x0, y0, x1, y1, sag, n = 24) => { let s = `<path d="M${x0},${y0} Q${r1((x0 + x1) / 2)},${r1((y0 + y1) / 2 + sag * 2)} ${x1},${y1}" fill="none" stroke="#6a4a1e" stroke-width="4"/>`; for (let i = 1; i < n; i++) { const t = i / n, x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * (x0 + x1) / 2 + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1; s += `<circle cx="${r1(x)}" cy="${r1(y + 8)}" r="${i % 2 ? 11 : 9}" fill="${i % 3 ? '#f0902a' : '#f6c040'}" class="ol" style="stroke-width:2.5"/>`; } return s; };
// stones and grass for a foreground layer along the bottom of a shot
const foreground = (seed, y, col, rockCol) => `${tufts(seed, () => y, -120, 1220, 58, col, 2.4)}${rockCol ? rocks(seed + 1, [[70, y + 40, 1.7], [1010, y + 60, 2.0]], rockCol, false) : ''}`;

export default function ({ open, sfx, scenes, RIVERS }) {
  const [S, w] = open('guru');
  const tB = r2(w('गुरु') - 0.1), tC = r2(w('सिखों') - 0.1), tD = r2(w('सिर्फ़') - 0.1), tE = r2(w('जब') - 0.1), tF = r2(w('औरंगज़ेब') - 0.15);
  const tG = r2(w('तब') - 0.1), tH = r2(w('फिर') - 0.1), tI = r2(w('उन्होंने') - 0.1), tJ = r2(w('सिख') - 0.1), end = r2(S.dur);

  const shots = {};
  const mk = (name, t0, t1, o) => (shots[name] = shot(S, name, t0, t1, o));

  // =========================================================== A: dawn on a hill, the Nishan Sahib rising
  {
    const crest = (x) => 1500 + 0.00022 * (x - 540) ** 2, far = (x) => 1420 + 0.00012 * (x - 300) ** 2;
    const aX = [203, 313, 423, 657, 767, 877];
    const men = aX.map((x, i) => jawan(`guru-A-m${i}`, x, r1(crest(x)), 1.3, x > 540, 'khalsa', 'none', { coat: COAT[i], capCol: CAP[i], phase: i % 2 === 1 })).join('');
    const A = mk('A', 0, tB, { cam: [1.0, 540, 960], layers: [
      [0, `${sky('guru-skyA', ['#2c3a66', '#b87a86', '#ffd9a4'])}${sun(640, 1130, 118, 'guru-A-sun')}${rays('guru-A-ray', 640, 1130, 22, 1900, '#fff2c8', 0.17, 0.045)}`],
      [0.3, `${peaks(11, 1400, { n: 7, hMin: 160, hMax: 360, rock: '#7a6a98', shade: '#5c5080', snow: '#ffe6d0', snowS: '#f2c8b8', line: 0.25, valley: 50 })}${peaks(12, 1500, { n: 6, hMin: 100, hMax: 240, rock: '#5a5a7a', shade: '#44446a', line: 0.1 })}${haze(S, 'guru-A-mist', 1400, 0, tB, 60, 0.55, 5)}${birds(S, 'guru-A-bd', [[-120, 840], [-60, 800], [-170, 790], [-20, 860], [-250, 830]], 0.9, 0, tB, 1250)}`],
      [0.6, `${hillPath(far, '#5a6a46')}${rim(far, '#8a9a5a')}${[-120, 60, 980, 1160].map((x, i) => deodar(x, r1(far(x) + 10), 0.8 + (i % 2) * 0.2)).join('')}`],
      [1, `${nishanSahib('guru-A-ns', 540, r1(crest(540)), 1.1)}${hillPath(crest, '#8a8450')}${rim(crest, '#c8b870')}${tufts(3, crest, -80, 1160, 70, '#6a7040')}${rocks(8, [[490, r1(crest(490) + 14), 0.45], [598, r1(crest(598) + 16), 0.4]], '#8a7a66', false)}<g id="guru-A-men">${men}</g>`],
      [1.35, `${foreground(9, 1690, '#4a5030', '#6a6050')}`],
    ] });
    truck(A, 0, tB, 0, -110);
    cam(A, 0, tB, [1.05, 540, 985], 'none');
    S.J(`move('#guru-A-ns', 0.1, 1.55, { y: 150 }, { y: 0 }, 'power2.out'); arms('#guru-A-men', 0.15, 0, -140, 0.55, 'power2.out'); wave('#guru-A-ns-flag', 0, ${tB}, 6, 0.4); rot('#guru-A-ray', 0, 0, 14, ${tB}, 'none');`);
    kw(S, 'tA', w('ये'), r2(tB - 0.04 - w('ये')), 'ये थे…');
    sfx(S, 'riser', tB, 0.3, { len: 2.6, fout: 0.5 }); sfx(S, 'swell', 0.9, 0.2);
  }

  // =========================================================== B: gold light behind the Nishan Sahib, a ring of warriors bows
  {
    const spots = [[330, 1500, 1.0], [750, 1500, 1.0], [200, 1580, 1.25], [880, 1580, 1.25], [400, 1650, 1.45], [680, 1650, 1.45], [135, 1760, 1.65], [945, 1760, 1.65]];
    const ppl = spots.map(([x, y, k], i) => person(`guru-B-p${i}`, WARS[i % 4], k, { X: x, Y: y, arms: FOLD, ex: { e: 'O', m: 'N' } })).join('');
    const B = mk('B', tB, tC, { cam: [1.0, 540, 1000], layers: [
      [0, `${sky('guru-skyB', ['#6a2a1e', '#e8a040', '#ffe9b0'])}<circle cx="540" cy="1000" r="560" fill="url(#glowGold)" opacity="0.5"/>${glow(S, 540, 1000, 700, 'glowGold', [[r2(tB + 0.05), 0.95, 0.35, 1.0, 0.3]])}${rays('guru-B-ray', 540, 1000, 28, 2100, '#fff0b8', 0.24, 0.045)}`],
      [0.4, `${peaks(21, 1480, { n: 6, hMin: 140, hMax: 300, rock: '#8a5a4a', shade: '#6a4038', snow: '#ffe8c0', snowS: '#f0c890', line: 0.2 })}${haze(S, 'guru-B-mist', 1470, tB, r2(tC - tB), -50, 0.5, 5, 'lampG')}`],
      [1, `${field(31, 1478, '#7a5028', { amp: 20, hi: '#e0b060' })}${nishanSahib('guru-B-ns', 540, 1505, 1.0, { w: 170 })}${ppl}`],
    ] });
    cam(B, tB, r2(tC - tB), [1.1, 540, 1040], 'none');
    truck(B, tB, r2(tC - tB), 0, -30);
    S.J(`wave('#guru-B-ns-flag', ${tB}, ${r2(tC - tB)}, 7, 0.35); rot('#guru-B-ray', ${tB}, 0, 6, ${r2(tC - tB)}, 'none');`);
    spots.forEach((_, i) => S.J(`tl.fromTo('#guru-B-p${i}-hd', { y: 0 }, { y: 40, duration: 0.45, ease: 'power2.out', immediateRender: false }, ${r2(tB + 0.28 + i * 0.05)}); nod('#guru-B-p${i}', ${r2(tB + 0.28 + i * 0.05)}, 0, ${i % 2 ? -7 : 7}, 0.45);`));
    weather.gold(S, { t0: tB, t1: tC });
    goldIn(S, r2(tB + 0.38), 0.5, 0.2, 0.7);
    title(S, 'tB', w('गुरु'), r2(tC - 0.04 - w('गुरु')), 'गुरु गोबिंद सिंह जी', { top: 300, size: 92 });
    sfx(S, 'impact', tB, 0.4); sfx(S, 'swell', tB, 0.25); sfx(S, 'drum', r2(tB + 0.1), 0.35, { len: 1.2, fout: 0.4 });
    whip(S, tB, shots.A, B, 'x', 1);
  }

  // =========================================================== C: ten lamps on a stone ledge, the tenth lit last and brightest
  {
    const xs = [...Array(9)].map((_, i) => 100 + i * 95).concat([985]);
    const lampT = (i) => (i < 9 ? r2(tC + 0.2 + i * 0.1) : r2(w('गुरु', 2) - 0.08));
    const yT = 1340, lampY = 1334;
    const lamps = xs.map((x, i) => diya(`guru-C-d${i}`, x, lampY, i < 9 ? 1.15 : 1.25, i < 9 ? {} : { big: true })).join('');
    const mx = [60, 170, 280, 390, 500, 610, 720, 830];
    const ppl = mx.map((x, i) => person(`guru-C-p${i}`, WARS[i % 4], 1.3, { X: x, Y: 1410 + (i % 2) * 10, arms: FOLD })).join('');
    const petals = [...Array(30)].map((_, i) => `<ellipse cx="${r1(30 + i * 36 + (i % 3) * 9)}" cy="${r1(1730 + (i * 53) % 170)}" rx="${r1(9 + (i % 3) * 2)}" ry="5" fill="${i % 2 ? '#f0902a' : '#f6c040'}" opacity="0.85"/>`).join('');
    const refl = xs.map((x, i) => `<ellipse id="guru-C-rf${i}" cx="${x}" cy="${1550 + (i === 9 ? 2 : 0)}" rx="${i < 9 ? 60 : 100}" ry="${i < 9 ? 9 : 14}" fill="url(#lampG)" opacity="0"/>`).join('');
    const C = mk('C', tC, tD, { cam: [1.0, 540, 960], layers: [
      [0, `${sky('guru-skyC', ['#1a1840', '#7a3a5c', '#f09a60'])}${stars(70, 5, 900)}${moon(800, 640, 62)}<circle cx="540" cy="1180" r="700" fill="url(#glowL)" opacity="0.4"/>`],
      [0.35, `${peaks(41, 1250, { n: 6, hMin: 90, hMax: 210, rock: '#4a3a62', shade: '#382a50', line: 0 })}${cityline(-800, 1900, 1240, 7, '#33244a')}`],
      [0.7, `<rect x="-900" y="1230" width="2900" height="700" fill="#2a1c30"/>${ppl}`],
      [1, `${ledge(-120, 1200, yT, 200)}<rect x="-900" y="1550" width="2900" height="500" fill="#2a1e22"/><circle cx="540" cy="1560" r="760" fill="url(#lampG)" opacity="0.2"/>${ledge(-300, 1380, 1566, 120, { stone: '#7a6a58', dark: '#4a3c30', top: '#a08c72' })}${refl}${lamps}${burst(S, 985, 1240, lampT(9), 300, 'glowGold', 0.9)}${petals}`],
    ] });
    truckSet(C, -20, 0);
    truck(C, tC, r2(tD - tC), 40, 0);
    cam(C, tC, r2(tD - tC), [1.04, 540, 985], 'none');
    xs.forEach((_, i) => { const t = lampT(i); S.J(`tl.fromTo('#guru-C-d${i}-fl', { opacity: 0 }, { opacity: 1, duration: 0.16, immediateRender: false }, ${t}); tl.fromTo('#guru-C-d${i}-gl', { opacity: 0 }, { opacity: ${i < 9 ? 0.9 : 1}, duration: ${i < 9 ? 0.3 : 0.6}, immediateRender: false }, ${t}); tl.fromTo('#guru-C-rf${i}', { opacity: 0 }, { opacity: ${i < 9 ? 0.7 : 0.95}, duration: 0.4, immediateRender: false }, ${t});`); });
    S.J(`flick('#guru-C-d0', ${tC}, ${r2(tD - tC)}); ${xs.map((_, i) => `flick('#guru-C-d${i}', ${tC}, ${r2(tD - tC)});`).join(' ')}`);
    mx.forEach((_, i) => S.J(`bob('#guru-C-p${i}-fig', ${r2(tC + i * 0.13)}, ${r2(tD - tC)}, 3, 0.8);`));
    weather.embers(S, { t0: r2(tC + 0.4), t1: tD });
    kw(S, 'tC', w('सिखों'), r2(tD - 0.04 - w('सिखों')), 'सिखों के दसवें गुरु');
    sfx(S, 'bell', r2(tC + 0.25), 0.4); sfx(S, 'bell', r2(tC + 0.85), 0.3); sfx(S, 'bell', lampT(9), 0.5); sfx(S, 'deep', lampT(9), 0.3);
    fog(S, tC, 540, 1300, '#f4c690');
  }

  // =========================================================== D: the small empty gaddi in a hall of elders, the number nine
  {
    const el = [[150, 1840, 1.55, 0], [930, 1840, 1.55, 1], [300, 1760, 1.35, 2], [780, 1760, 1.35, 0], [410, 1700, 1.2, 1], [670, 1700, 1.2, 2]];
    const back = el.slice(4).map(([x, y, k, c], i) => person(`guru-D-e${4 + i}`, ELDERS[c], k, { X: x, Y: y, arms: FOLD })).join('');
    const front = el.slice(0, 4).map(([x, y, k, c], i) => person(`guru-D-e${i}`, ELDERS[c], k, { X: x, Y: y, arms: FOLD })).join('');
    const D = mk('D', tD, tE, { cam: [1.0, 540, 1000], layers: [
      [0, `${hall('guru-D-hl', { wall: '#4a2438', hang: '#c8a040', floor: '#7a4a2e' })}${garland(160, 742, 920, 742, 150)}${garland(-300, 742, 160, 742, 80)}${garland(920, 742, 1380, 742, 80)}${glow(S, 540, 1560, 460, 'glowL', [[tD, 0.75, 0.3, 1.4, 0.4]])}<path d="M400,1700 L680,1700 L930,1990 L150,1990 Z" fill="#8a1e30"/><path d="M400,1700 L150,1990 M680,1700 L930,1990" stroke="#e0b040" stroke-width="8"/><path d="M426,1712 L654,1712 L866,1960 L214,1960 Z" fill="none" stroke="#c89a3a" stroke-width="4" opacity="0.7"/>`],
      [0.85, `<g id="guru-D-lamps">${lamp(60, 1700, 1.3)}${lamp(1020, 1700, 1.3)}</g>${nishanSahib('guru-D-ns', 540, 1712, 1.15)}${back}`],
      [1, `${gaddi('guru-D-g', 540, 1800, 1.2)}${front}<g id="guru-D-lamps2">${lamp(210, 1915, 1.5)}${lamp(870, 1915, 1.5)}</g>`],
    ] });
    cam(D, tD, r2(tE - tD), [1.1, 540, 1090], 'none');
    S.J(`wave('#guru-D-ns-flag', ${tD}, ${r2(tE - tD)}, 4, 0.5); ${el.map((_, i) => `bob('#guru-D-e${i}-fig', ${r2(tD + i * 0.11)}, ${r2(tE - tD)}, 2.5, 0.9);`).join(' ')} tl.to('#guru-D-lamps .lmp', { opacity: 0.7, duration: 0.2, yoyo: true, repeat: ${Math.round((tE - tD) / 0.2)}, ease: 'sine.inOut' }, ${tD});`);
    title(S, 'tD', w('सिर्फ़'), r2(tE - 0.04 - w('सिर्फ़')), 'सिर्फ़ 9 साल', { top: 300, size: 104 });
    sfx(S, 'thud', tD, 0.5); sfx(S, 'swell', r2(tD + 0.15), 0.25);
    whip(S, tD, shots.C, D, 'x', -1);
  }

  // =========================================================== E: one lamp before the closed gate of an old city at dusk
  {
    const prof = [[-900, 1560], [1980, 1560]];
    const sk = [[160, 1870, 1.55], [310, 1840, 1.4], [770, 1840, 1.4], [920, 1870, 1.55]];
    const ppl = sk.map(([x, y, k], i) => person(`guru-E-p${i}`, WARS[(i + 1) % 4], k, { X: x, Y: y, arms: FOLD })).join('');
    const E = mk('E', tE, tF, { cam: [1.25, 540, 1450], layers: [
      [0, `${sky('guru-skyE', ['#241c44', '#8a4a5a', '#f4a860'])}${sun(230, 1130, 95, 'guru-E-sun')}${rays('guru-E-ray', 230, 1130, 16, 1700, '#ffd9a0', 0.14, 0.05)}`],
      [0.45, `${peaks(51, 1420, { n: 6, hMin: 100, hMax: 230, rock: '#5a3a58', shade: '#442e48', snow: '#e8b8a0', snowS: '#c89890', line: 0.12 })}${cityline(-800, 1900, 1420, 11, '#4a2e48')}${birds(S, 'guru-E-cr', [[1180, 880], [1250, 820], [1320, 900], [1390, 850]], 1.1, tE, r2(tF - tE), -1500, '#1a1220')}`],
      [0.8, `${akaliFort('guru-E-f', 540, 1560, 0.78, { gx: 0, keep: false })}`],
      [1, `${field(61, 1556, '#6a4636', { amp: 14, hi: '#b8885a' })}<path d="M470,1560 L610,1560 L1010,2200 L70,2200 Z" fill="#8a6a4c"/><path d="M470,1560 L70,2200 M610,1560 L1010,2200" stroke="#5a4030" stroke-width="6" opacity="0.6"/>${ledge(380, 700, 1700, 100, { stone: '#8a7662', dark: '#5a4a3c', top: '#a8927a' })}${diya('guru-E-d', 540, 1690, 1.7, { lit: true })}${ppl}${haze(S, 'guru-E-dust', 1560, tE, r2(tF - tE), 140, 0.2, 4, 'lampG', 460)}`],
      [1.3, `${foreground(13, 1950, '#3a2a22', '#5a4636')}`],
    ] });
    cam(E, tE, r2(tF - tE), [1.0, 540, 1150], 'power1.inOut');
    S.J(`flick('#guru-E-d', ${tE}, ${r2(tF - tE)}); rot('#guru-E-ray', ${tE}, 0, 5, ${r2(tF - tE)}, 'none');`);
    sk.forEach((_, i) => S.J(`tl.fromTo('#guru-E-p${i}-hd', { y: 0 }, { y: 40, duration: 0.5, ease: 'power2.out', immediateRender: false }, ${r2(tE + 0.3 + i * 0.08)}); nod('#guru-E-p${i}', ${r2(tE + 0.3 + i * 0.08)}, 0, ${i % 2 ? -7 : 7}, 0.5); bob('#guru-E-p${i}-fig', ${r2(tE + 1 + i * 0.1)}, ${r2(tF - tE - 1)}, 2, 1);`));
    kw(S, 'tE', w('गुरु', 3), r2(tF - 0.04 - w('गुरु', 3)), 'गुरु तेग़ बहादुर जी');
    sfx(S, 'bell', r2(tE + 0.25), 0.4); sfx(S, 'deep', r2(tE + 0.3), 0.3);
    whip(S, tE, shots.D, E, 'x', 1);
  }

  // =========================================================== F: the Mughal hall, the farman is sealed
  {
    const tp = r2(w('हुक्म') - 0.02), FX = 540, FY = 1562, FK = 1.05;
    const cf = [[210, 1800, 1.35, 0], [340, 1760, 1.2, 1], [870, 1800, 1.35, 2], [740, 1760, 1.2, 3]];
    const bk = [[415, 1640, 1.0, 1], [668, 1640, 1.0, 0]];
    const pf = (arr, off) => arr.map(([x, y, k, c], i) => person(`guru-F-c${off + i}`, COURT[c], k, { X: x, Y: y, arms: FOLD })).join('');
    const F = mk('F', tF, tG, { cam: [1.0, 540, 1100], layers: [
      [0, `${hall('guru-F-hl', { wall: '#d8c49c', hang: '#2a5a8a', floor: '#e4d8c0' })}${arcade('guru-F-ar', 1700, 760)}${glow(S, 540, 1450, 520, 'glowL', [[tF, 0.5, 0.3, 1.6, 0.5]])}${lamp(190, 1290, 1.3)}${lamp(890, 1290, 1.3)}${lamp(540, 1210, 1.3)}<path d="M300,1700 L780,1700 L1330,2500 L-250,2500 Z" fill="#8a1e30"/><path d="M300,1700 L-250,2500 M780,1700 L1330,2500" stroke="#e0b040" stroke-width="8"/><path d="M340,1716 L740,1716 L1130,2300 L-50,2300" fill="none" stroke="#c89a3a" stroke-width="4" opacity="0.6"/>`],
      [0.85, `${pf(bk, 4)}`],
      [1, `${takhtSeat('guru-F-sd', 540, 1690, 0.85)}${farman('guru-F-fm', FX, FY, FK)}${puff(S, FX - 72 * FK, FY + 14 * FK, tp, 0.8, 1.0, 'smokeG')}${pf(cf, 0)}${lamp(120, 1900, 1.5)}${lamp(960, 1900, 1.5)}`],
    ] });
    cam(F, tF, r2(tG - tF), [1.4, 548, 1470], 'power1.inOut');
    S.J(`tl.set('#guru-F-fm-stamp', { y: -190 }, 0); tl.fromTo('#guru-F-fm-stamp', { y: -190 }, { y: -40, duration: ${r2(tp - 0.18 - tF - 0.2)}, ease: 'sine.inOut', immediateRender: false }, ${r2(tF + 0.2)});
      tl.fromTo('#guru-F-fm-stamp', { y: -40 }, { y: 0, duration: 0.18, ease: 'power3.in', immediateRender: false }, ${r2(tp - 0.18)}); tl.to('#guru-F-fm-mark', { opacity: 0.95, duration: 0.12 }, ${tp});
      ${[...cf, ...bk].map((_, i) => `bob('#guru-F-c${i}-fig', ${r2(tF + i * 0.12)}, ${r2(tG - tF)}, 2, 1);`).join(' ')} tl.to('.lmp', { opacity: 0.7, duration: 0.2, yoyo: true, repeat: ${Math.round((tG - tF) / 0.2)}, ease: 'sine.inOut' }, ${tF});`);
    weather.gold(S, { t0: tF, t1: tG });
    shake(S, tp, 9, 6);
    kw(S, 'tF', w('औरंगज़ेब'), r2(tG - 0.04 - w('औरंगज़ेब')), 'औरंगज़ेब का हुक्म', { dark: true });
    sfx(S, 'thud', tp, 0.6); sfx(S, 'impact', r2(tp + 0.02), 0.3);
    fog(S, tF, 540, 1200, '#f4e4c8');
  }

  // =========================================================== G: the climb up the hill road to the town, the Nishan Sahib and a saffron cloth on their shoulders
  {
    const yR = (x) => 1810 - 0.26 * (x + 80), kAt = (x) => Math.max(0.6, 1.0 - 0.38 * (x + 100) / 1200), tb = (x) => yR(x) - 64 - 0.00005 * (x - 540) ** 2;
    const dur = r2(tH - tG), N = 20, X0 = -380, carriers = { ns: 10, c1: 12, c2: 13 };
    let line = '';
    for (let i = 0; i < N; i++) {
      const x = X0 + 80 * i, y = r1(yR(x)), k = r1(kAt(x) * 1000) / 1000, carry = i === carriers.ns || i === carriers.c1 || i === carriers.c2;
      line += jawan(`guru-G-m${i}`, x, y, k, false, 'khalsa', carry ? 'none' : (i % 4 === 3 ? 'sword' : 'spear'), { coat: COAT[i % 6], capCol: CAPS[i % 6], phase: i % 2 === 1 });
    }
    const kn = kAt(X0 + 80 * carriers.ns), xn = X0 + 80 * carriers.ns;
    const pole = nishanSahib('guru-G-ns', r1(xn + 33 * kn), r1(yR(xn) - 91 * kn), r1(kn * 0.98 * 1000) / 1000);
    const xa = X0 + 80 * carriers.c1, xb = X0 + 80 * carriers.c2, kc = kAt((xa + xb) / 2), cy = yR((xa + xb) / 2) - 120 * kc;
    const hw = (xb - xa) / 2, hands = [-hw, hw].map((hx) => `<circle cx="${r1(hx + 6 * kc)}" cy="${r1(10 * kc)}" r="${r1(12 * kc)}" fill="#d9a070" class="ol" style="stroke-width:3"/>`).join('');
    const cloth = `<g transform="translate(${r1((xa + xb) / 2)},${r1(cy)}) rotate(-14.6)"><g id="guru-G-cl"><rect x="${r1(-hw - 46 * kc)}" y="${r1(-26 * kc)}" width="${r1(xb - xa + 92 * kc)}" height="${r1(52 * kc)}" rx="${r1(16 * kc)}" fill="#f6a030" class="ol"/><path d="M${r1(-hw - 30 * kc)},${r1(-6 * kc)} L${r1(hw + 30 * kc)},${r1(-6 * kc)}" stroke="#c8701a" stroke-width="${r1(4 * kc)}"/><rect x="${r1(-hw - 40 * kc)}" y="${r1(12 * kc)}" width="${r1(xb - xa + 80 * kc)}" height="${r1(8 * kc)}" fill="#e0b040"/>${hands}</g></g>`;
    const road = (() => { let a = '', b = ''; for (let x = -900; x <= 1980; x += 100) { a += `${x === -900 ? 'M' : 'L'}${x},${r1(yR(x) - 18)} `; b = `L${x},${r1(yR(x) + 30)} ` + b; } return `<path d="${a}${b}Z" fill="#cfae7c" class="ol" style="stroke-width:3"/><path d="${a.replace(/-18/g, '-4')}" fill="none" stroke="#a88858" stroke-width="3" opacity="0.6"/>`; })();
    const prof = toWorld(HILL_PROFILE, 640, 1230, 0.62);
    const town = townHouses(prof, 190, 1090, 8, { skip: [[640 - 340 * 0.62 - 12, 640 + 340 * 0.62 + 12]], k: 0.8 });
    const hillM = `<path d="M-900,2200 L-900,1640 Q-400,1560 169,1451 L1111,1451 Q1500,1540 1980,1610 L1980,2200 Z" fill="#566640"/>`;
    const G = mk('G', tG, tH, { cam: [1.0, 540, 960], layers: [
      [0, `${sky('guru-skyG', ['#34467a', '#e09a86', '#ffe2ae'])}${sun(760, 1010, 105, 'guru-G-sun')}${rays('guru-G-ray', 760, 1010, 20, 1800, '#fff0c0', 0.13, 0.05)}`],
      [0.3, `${peaks(71, 1150, { n: 7, hMin: 180, hMax: 380, rock: '#9a96b8', shade: '#7a76a0', snow: '#fff0e0', snowS: '#f0d0c8', line: 0.3 })}${haze(S, 'guru-G-mist', 1130, tG, dur, -80, 0.5, 5)}${birds(S, 'guru-G-bd', [[-150, 760], [-90, 720], [-200, 700], [-40, 780], [-260, 750]], 0.9, tG, dur, 1400)}`],
      [0.55, `${hillM}<path d="M600,1187 Q560,1300 700,1360 Q900,1400 1010,1458" fill="none" stroke="#c8a878" stroke-width="20" stroke-linecap="round"/>${hillFort(640, 1230, 0.62, { wall: '#e8d8b8', top: '#f4e8cc', dark: '#a8946e', rock: '#7a7048' })}${town.svg}${nishanSahib('guru-G-nsT', 640, r1(1230 - 420 * 0.62 - 2), 0.34)}${[110, 1160, 1230].map((x, i) => deodar(x, 1470, 0.7 + (i % 2) * 0.15)).join('')}${haze(S, 'guru-G-mist2', 1460, tG, dur, 70, 0.4, 4, 'snowDustG', 420)}`],
      [1, `${hillPath(tb, '#6e7a3c')}${rim(tb, '#a8b860')}${road}${tufts(5, (x) => yR(x) + 70, -80, 1160, 90, '#566030')}<g id="guru-G-line">${line}${pole}${cloth}</g>${rocks(61, [[90, 1960, 1.5], [1010, 2000, 1.7]], '#6a5a4a', false)}`],
    ] });
    truck(G, tG, dur, 60, -20, 'none');
    S.J(`move('#guru-G-line', ${tG}, ${dur}, { x: 0, y: 0 }, { x: 260, y: -68 }, 'none'); jog('#guru-G-line', ${tG}, ${dur}, 0.34, 13);
      bob('#guru-G-ns', ${tG}, ${dur}, 7, 0.17); bob('#guru-G-cl', ${tG}, ${dur}, ${r1(7 * kc)}, 0.17);
      wave('#guru-G-ns-flag', ${tG}, ${dur}, 6, 0.4); wave('#guru-G-nsT-flag', ${tG}, ${dur}, 4, 0.5); rot('#guru-G-ray', ${tG}, 0, 6, ${dur}, 'none');
      tl.fromTo('#guru-G-mist', { opacity: 0.5 }, { opacity: 0.08, duration: ${dur}, ease: 'sine.inOut', immediateRender: false }, ${tG});`);
    kw(S, 'tG', w('ज़िम्मेदारी'), r2(tH - 0.04 - w('ज़िम्मेदारी')), 'ज़िम्मेदारी कंधों पर', { dark: true });
    sfx(S, 'drum', tG, 0.35, { len: 2.4, fout: 0.8 }); sfx(S, 'whoosh', r2(tG - 0.2), 0.25);
    gust(S, tG, 1);
  }

  // =========================================================== H: 1699, the great gathering below the hill town
  {
    const dur = r2(tI - tH), rows = rowsFor({ yEnd: 1850, k0: 0.4, k1: 0.9, n: 7 });
    const cr = crowdRows('guru-H', rows);
    const fb = (rows[3][0] + rows[4][0]) / 2;
    const prof = toWorld(HILL_PROFILE, 540, 1210, 0.62);
    const town = townHouses(prof, 130, 960, 9, { skip: [[540 - 340 * 0.62 - 12, 540 + 340 * 0.62 + 12]], k: 0.8 });
    const H = mk('H', tH, tI, { cam: [1.0, 540, 960], layers: [
      [0, `${sky('guru-skyH', ['#1c3a78', '#3a6aaa', '#f4d8a8'])}${sun(250, 980, 110, 'guru-H-sun')}${glow(S, 540, 440, 400, 'glowGold', [[r2(w('सोलह') - 0.05), 0.85, 0.3, 1.2, 0.3]])}`],
      [0.3, `${peaks(81, 1120, { n: 7, hMin: 220, hMax: 430, rock: '#6a7aa4', shade: '#4e5c86', snow: '#f4f8ff', snowS: '#c8d8ee', line: 0.4 })}${birds(S, 'guru-H-bd', [[-120, 700], [-60, 660], [-170, 650], [-20, 720], [-230, 690]], 0.9, tH, dur, 1300, '#1a2a4a')}`],
      [0.55, `${hillFort(540, 1210, 0.62, { wall: '#e8dcc0', top: '#f4ead2', dark: '#b8a888', rock: '#6a7a3e' })}${town.svg}${nishanSahib('guru-H-nsT', 540, r1(1210 - 420 * 0.62 - 2), 0.42)}${[60, 1040, 1100].map((x, i) => deodar(x, 1420, 0.8 + (i % 2) * 0.2)).join('')}${field(91, 1402, '#7a8a46', { amp: 24 })}`],
      [1, `${cr.slice(0, 3).join('')}${nishanSahib('guru-H-ns2', 770, r1((rows[2][0] + rows[3][0]) / 2), 0.85, { w: 150 })}${cr[3]}${nishanSahib('guru-H-ns', 330, r1(fb), 1.1, { w: 170 })}${cr.slice(4).join('')}`],
      [1.3, `${pennant('guru-H-p1', 110, 1930, 1.0, false, '#f0902a', '#2a4a8a')}${pennant('guru-H-p2', 975, 1930, 1.0, true, '#f0902a', '#2a4a8a')}`],
    ] });
    truck(H, tH, dur, 0, -90);
    S.J(`wave('#guru-H-ns-flag', ${tH}, ${dur}, 7, 0.4); wave('#guru-H-ns2-flag', ${tH + 0.15}, ${dur}, 7, 0.42); wave('#guru-H-nsT-flag', ${tH}, ${dur}, 4, 0.5); wave('#guru-H-p1-flag', ${tH}, ${dur}, 7, 0.35); wave('#guru-H-p2-flag', ${tH + 0.1}, ${dur}, 7, 0.35);
      ${rows.map((_, i) => `bob('#guru-H-r${i}', ${r2(tH + i * 0.09)}, ${dur}, ${2 + (i % 3)}, ${r2(0.45 + (i % 3) * 0.1)});`).join(' ')}`);
    title(S, 'tH', w('सोलह'), r2(tI - 0.04 - w('सोलह')), '1699', { top: 330, size: 150 });
    sfx(S, 'drumBed', tH, 0.22, { len: dur, fout: 0.4 }); sfx(S, 'swell', r2(tH + 0.15), 0.25);
    whip(S, tH, shots.G, H, 'x', -1);
    console.log('H figures', rows.reduce((a, r) => a + r[3], 0));
  }

  // =========================================================== I: the Khalsa rises in rows on a saffron field round the Nishan Sahib
  {
    const dur = r2(tJ - tI), rows = rowsFor({ yEnd: 1850, k0: 0.42, k1: 0.95, n: 7 });
    const cr = crowdRows('guru-I', rows, { caps: CAPS });
    const fb = (rows[3][0] + rows[4][0]) / 2;
    const I = mk('I', tI, tJ, { cam: [1.0, 540, 1000], layers: [
      [0, `${sky('guru-skyI', ['#5a1e14', '#c0501a', '#ffd890'])}<circle cx="540" cy="1150" r="760" fill="url(#glowGold)" opacity="0.6"/>${glow(S, 540, 1100, 720, 'glowGold', [[r2(w('ख़ालसा') - 0.1), 0.9, 0.4, 1.8, 0.6]])}${rays('guru-I-ray', 540, 1150, 26, 2100, '#ffe6a0', 0.2, 0.045)}`],
      [0.4, `${peaks(101, 1400, { n: 6, hMin: 100, hMax: 240, rock: '#8a4a2a', shade: '#6a3820', snow: '#ffd8a0', snowS: '#f0b878', line: 0.15 })}${haze(S, 'guru-I-mist', 1400, tI, dur, -60, 0.5, 5, 'lampG')}`],
      [1, `${field(111, 1420, '#b87a30', { amp: 22, hi: '#f0c068' })}${cr.slice(0, 4).join('')}${nishanSahib('guru-I-ns', 540, r1(fb), 1.1, { w: 170 })}${cr.slice(4).join('')}`],
      [1.3, `${foreground(17, 1950, '#8a5a1e')}`],
    ] });
    cam(I, tI, dur, [1.1, 540, 1060], 'none');
    truck(I, tI, dur, 0, -20);
    S.J(`wave('#guru-I-ns-flag', ${tI}, ${dur}, 7, 0.4); rot('#guru-I-ray', ${tI}, 0, 8, ${dur}, 'none');
      ${rows.map((_, i) => `tl.fromTo('#guru-I-r${i}', { y: 34 }, { y: 0, duration: 0.5, ease: 'power2.out', immediateRender: true }, ${r2(tI + 0.05 + i * 0.12)}); bob('#guru-I-r${i}', ${r2(tI + 1.6 + i * 0.05)}, ${r2(dur - 1.6)}, ${2 + (i % 3)}, ${r2(0.5 + (i % 3) * 0.1)});`).join(' ')}`);
    weather.gold(S, { t0: tI, t1: tJ });
    goldIn(S, r2(w('ख़ालसा') + 0.1), 0.55, 0.25, 0.8);
    title(S, 'tI', w('ख़ालसा'), r2(tJ - 0.04 - w('ख़ालसा')), 'ख़ालसा पंथ', { top: 320, size: 118 });
    sfx(S, 'drum', tI, 0.4, { len: 1.6, fout: 0.5 }); sfx(S, 'swell', r2(w('ख़ालसा') - 0.1), 0.3); sfx(S, 'yell', w('नींव'), 0.3, { len: 1.2, fout: 0.5 });
    fog(S, tI, 540, 1300, '#ffe0a0');
    console.log('I figures', rows.reduce((a, r) => a + r[3], 0));
  }

  // =========================================================== J: a whole people of warriors, the camera pulls back
  {
    const dur = r2(end - tJ), rows = rowsFor({ yEnd: 1880, k0: 0.3, k1: 1.0, n: 8, xL: -200, xR: 1280, fit: 0.78 });
    const cr = crowdRows('guru-J', rows, { weapon: () => 'spear' });
    const flagAt = [[1, 230, 0.6], [1, 850, 0.6], [4, 540, 0.95]];
    // a flag stands between row ri and the next one: drawn after row ri, before row ri + 1, so the row in front hides its foot
    const ordered = [];
    cr.forEach((r, i) => { ordered.push(r); flagAt.filter(([ri]) => ri === i).forEach(([, x, k]) => ordered.push(nishanSahib(`guru-J-ns${x}`, x, r1((rows[i][0] + rows[i + 1][0]) / 2), k))); });
    const glintPts = [];
    [5, 6, 7].forEach((ri) => { const [y, k, x0, n, dx] = rows[ri]; for (let i = 3; i < n; i += 5) { const x = x0 + i * dx; if (x > 60 && x < 1020) glintPts.push([r1(x + 95.7 * k), r1(y - 538 * k), 0.5]); } });
    const J = mk('J', tJ, end, { cam: [1.25, 540, 1350], layers: [
      [0, `${sky('guru-skyJ', ['#7a3414', '#f0a040', '#fff0c0'])}<circle cx="540" cy="1180" r="800" fill="url(#glowGold)" opacity="0.7"/>${rays('guru-J-ray', 540, 1180, 30, 2200, '#fff4c8', 0.22, 0.04)}`],
      [0.3, `${peaks(121, 1340, { n: 7, hMin: 150, hMax: 330, rock: '#b07a50', shade: '#8a5a3a', snow: '#ffe8c8', snowS: '#f0c090', line: 0.2 })}${birds(S, 'guru-J-bd', [[-120, 760], [-60, 720], [-170, 710], [-20, 780]], 0.9, tJ, dur, 1300, '#4a2a1a')}`],
      [0.6, `${field(131, 1416, '#c99a50', { amp: 18 })}${haze(S, 'guru-J-dust', 1430, tJ, dur, 120, 0.4, 5, 'lampG', 480)}`],
      [1, `${ordered.join('')}${glints(S, glintPts, tJ, end)}`],
      [1.3, `${foreground(19, 1950, '#8a5a1e')}`],
    ] });
    cam(J, tJ, dur, [1.0, 540, 1080], 'power2.inOut');
    S.J(`${flagAt.map(([, x]) => `wave('#guru-J-ns${x}-flag', ${tJ}, ${dur}, 6, 0.4);`).join(' ')} rot('#guru-J-ray', ${tJ}, 0, 8, ${dur}, 'none');
      ${rows.map((_, i) => `bob('#guru-J-r${i}', ${r2(tJ + i * 0.07)}, ${dur}, ${2 + (i % 3)}, ${r2(0.5 + (i % 3) * 0.1)});`).join(' ')}`);
    title(S, 'tJ', w('सिख'), r2(end - 0.1 - w('सिख')), 'सिख योद्धाओं की क़ौम', { top: 300, size: 92 });
    sfx(S, 'yell', tJ, 0.35, { len: 1.8, fout: 0.6 }); sfx(S, 'drumBed', tJ, 0.25, { len: dur, fout: 1 });
    whip(S, tJ, shots.I, J, 'x', 1);
    console.log('J figures', rows.reduce((a, r) => a + r[3], 0));
  }

  scenes.push(S);
}
