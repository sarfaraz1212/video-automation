// s03 — Jamrud, 1837: Akbar Khan's Afghans come up the Khyber, Hari Singh falls, the news is kept, the fort stands.
// Shots A..K follow work/s03/scene.json; times come from the words of the line.
import { sky, peaks, field, man, PAL, P, FIG, shot, cam, truck, truckSet, whip, fog, kw, title, r1, r2,
  jawan, sawar, nishanSahib, afghanBanner, fortJamrud, nalwaKhyberBg, hariSinghNalwa, akbarKhan, mahanSingh, denseRanks,
  puff, burst, glow, goldIn, rays, shake, breath, glints, weather, rocks, ground, ridge, unit, arrow, drawArrow, label, labelIn,
  place, pushBack, clash, northArrow, card, LEGEND, groundFight, contactShadow, flames, footing, ik, SH } from '../kit.mjs';
import { sikhCard, borderCairn, weaponStand, lampStand, tentInside, tentInsideDefs } from '../new/s03.mjs';

LEGEND.afghan = { fill: '#2e6a3a', edge: '#e8e0d0', name: 'अफ़ग़ान फ़ौज' };      // the Afghan side's colour on the board: plain green, as on their standards

// skies for the four times of day of the scene (the four stops of nalwaKhyberBg)
const DAWN = ['#3a3a6a', '#c47a7a', '#f2a868', '#fbe2ac'];
const DUSKY = ['#241a3e', '#5a3a5a', '#b8603a', '#e09050'];
const DUSTY = ['#5a4a58', '#a07a66', '#d8a870', '#ecd0a0'];
const DUSK = ['#1e1a3e', '#5a2e5a', '#c8583a', '#f2a050'];
const BRIGHT = ['#4a7ab8', '#a8c8e0', '#f6e2b0', '#fff0c8'];

export default function ({ open, sfx, scenes, RIVERS }) {
  const [S, w] = open('s03');
  const tB = r2(w('अकबर') - 0.2), tC = r2(w('जमरूद') - 0.2), tD = r2(w('हरि') - 0.1), tE = r2(w('शहीद') - 0.12), tF = r2(w('कहते') - 0.1);
  const tG = r2(w('मौत') - 0.1), tH = r2(w('छुपाई') - 0.1), tI = r2(w('क़िला') - 0.1), tJ = r2(w('सरहद') - 0.1), tK = r2(w('टिकी') - 0.1);
  const tHit = w('चढ़');                                    // the Afghans reach the walls

  S.defs += `<radialGradient id="s03-dustW"><stop offset="0" stop-color="#e8c898" stop-opacity="0.85"/><stop offset="1" stop-color="#d8b078" stop-opacity="0"/></radialGradient>
    <radialGradient id="s03-dustG"><stop offset="0" stop-color="#f4c890" stop-opacity="0.8"/><stop offset="1" stop-color="#e8b070" stop-opacity="0"/></radialGradient>${tentInsideDefs('s03-tn')}`;

  // ---------- small helpers ----------
  const khyber = (pre, skyC, o = {}) => nalwaKhyberBg(pre, { sky: skyC, sunY: 1150, ...o }).replace('url(#dustG)', 'url(#s03-dustG)');
  const fit = (list) => list.join('');
  let nb = 0;
  const bird = (x, y, k, t, d, dx, dy = 0) => {                 // a kite wheeling over the pass
    const id = `s03-bd${nb++}`;
    S.J(`move('#${id}', ${t}, ${d}, { x: 0, y: 0 }, { x: ${dx}, y: ${dy} }); tl.fromTo('#${id}-w', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1,-0.5)' }, duration: 0.32, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(d / 0.32))}, immediateRender: false }, ${t});`);
    return `<g transform="translate(${x},${y}) scale(${k})"><g id="${id}"><g id="${id}-w"><path d="M-30,0 Q-15,-18 0,0 Q15,-18 30,0 Q15,-6 0,7 Q-15,-6 -30,0 Z" fill="#2a1a1e"/></g></g></g>`;
  };
  // men standing behind the parapet of a Jamrud fort drawn at (fx, fy, fk): [dx, weapon, dy]; drawn BEFORE the fort so the wall hides their legs
  const wallMen = (pre, fx, fy, fk, list, kj, o = {}) => list.map(([dx, wpn, dy = 0], i) =>
    jawan(`${pre}${i}`, fx + dx * fk, fy - (292 + dy) * fk, kj, o.flip ? i % 2 === 1 : false, 'khalsa', wpn, { phase: i % 2 === 1 })).join('');
  // the fort on its ground: fort, contact shadow on the ground line, the Nishan Sahib planted on the tall burj
  const fortOn = (id, fx, fy, fk, flagK, o = {}) =>
    `${contactShadow(fx, fy + 3, 540 * fk)}${fortJamrud(id, fx, fy, fk)}${nishanSahib(`${id}n`, fx, fy - 552 * fk, flagK, o)}`;
  // Afghan ranks (the kit's balti rig: pakol, beard, brown chapan); rows from denseRanks(); one group per rank so a rank can march together
  const ranks = (pre, rows, wpn, flip = false) => rows.map(([y, k, x0, n, dx], ri) => `<g class="${pre}-r${ri}">${[...Array(n)].map((_, i) =>
    jawan(`${pre}${ri}_${i}`, r1(x0 + i * dx), y, k, flip, 'balti', wpn(i, ri), { phase: (i + ri) % 2 === 1 })).join('')}</g>`).join('');
  const weapons = (i, ri) => ['musket', 'sword', 'spear'][(i + ri) % 3];
  const standards = (pre, pts) => pts.map(([x, y, k], i) => afghanBanner(`${pre}${i}`, x, y, k, false)).join('');
  // add a layer in FRONT of everything in a shot made by groundFight (it builds its own layers)
  const addFront = (sh, svg) => {
    const i = S.shots.indexOf(`id="${sh.sid}-cam"`), j = S.shots.lastIndexOf('\n      </g></g></g>\n');     // the shot's own closing tags (the last in the page so far), not the first match, which sits inside the general's figure
    if (i < 0 || j < i) throw new Error('addFront: shot end not found');
    S.shots = `${S.shots.slice(0, j)}\n<g id="${sh.sid}-front" pointer-events="none">${svg}</g>${S.shots.slice(j)}`;
  };

  // =====================================================================================================
  // A — Jamrud at dawn (0 - tB): sentries on the wall, the Nishan Sahib, far dust on the road, kites
  // =====================================================================================================
  const FA = [540, 1540, 1.0];
  const sentriesA = wallMen('s03-sa', FA[0], FA[1], FA[2], [[-330, 'musket'], [-255, 'musket'], [-175, 'sword'], [175, 'musket'], [255, 'sword'], [335, 'musket']], 0.5);
  const A = shot(S, 'A', 0, tB, { cam: [1.0, 540, 960], layers: [
    [0, khyber('s03-kA', DAWN, { sunY: 1180 })],
    [0.3, `${bird(210, 640, 0.9, 0, tB, 330, -40)}${bird(860, 560, 0.7, 0.3, tB, -260, 30)}${bird(700, 760, 0.55, 0.1, tB, 220, -30)}`],
    [0.5, `${puff(S, 530, 1175, 0.2, 0.55, 1.6, 's03-dustW', 4)}${puff(S, 560, 1150, 1.1, 0.45, 1.6, 's03-dustW', 4)}${puff(S, 520, 1190, 1.9, 0.6, 1.6, 's03-dustW', 4)}`],
    [0.8, `${field(311, 1520, '#b8935e', { amp: 20, hi: '#e8c890' })}`],
    [1, `${sentriesA}${fortOn('s03-fA', ...FA, 0.65)}`],
    [1.25, `${field(312, 1730, '#a07c4c', { amp: 18 })}${rocks(313, [[140, 1760, 1.2], [930, 1790, 1.5]], '#7a6048', false)}`],
  ] });
  cam(A, 0, tB, [1.08, 540, 930], 'none');
  S.J(`wave('#s03-fAn-flag', 0, ${tB}, 6); bob('.s03-sa', 0, ${tB}, 2, 0.9);`);
  title(S, 'tA', 0.5, 2.1, '1837', { top: 300, size: 130 });
  sfx(S, 'drumBed', 0.2, 0.14, { len: 4.2, fout: 0.8 });
  sfx(S, 'horn', 0.5, 0.2, { len: 2.4, fout: 0.8 });

  // =====================================================================================================
  // B — Akbar Khan before his ranks, on a rock, pointing at the fort (tB - tC)
  // =====================================================================================================
  const PLAIN = 1300;
  const farB = ranks('s03-bf', denseRanks({ y0: 1385, y1: 1440, k0: 0.24, k1: 0.3, rows: 2, xL: 180, xR: 900, fit: 0.85 }), weapons);
  const midB = ranks('s03-bm', denseRanks({ y0: 1520, y1: 1600, k0: 0.42, k1: 0.5, rows: 2, xL: -80, xR: 1160, fit: 0.9 }), weapons);
  const nearB = ranks('s03-bn', denseRanks({ y0: 1720, y1: 1720, k0: 0.64, k1: 0.64, rows: 1, xL: 520, xR: 1200, fit: 0.9 }), weapons);
  const AK = FIG('man', 2.1);
  const B = shot(S, 'B', tB, tC, { cam: [1.0, 540, 960], layers: [
    [0, khyber('s03-kB', DUSKY, { sunY: 1220 })],
    [0.35, `${field(321, PLAIN, '#8e7048', { amp: 14 })}${fortOn('s03-fB', 540, PLAIN + 14, 0.34, 0.26)}${farB}${standards('s03-bsa', [[300, 1384, 0.2], [450, 1388, 0.2], [640, 1384, 0.2], [790, 1388, 0.2]])}`],
    [0.7, `${field(322, 1470, '#9a7a4e', { amp: 16 })}${midB}${standards('s03-bsb', [[160, 1520, 0.46], [500, 1526, 0.46], [840, 1520, 0.46], [1010, 1526, 0.46]])}`],
    [1, `${field(323, 1690, '#a8845a', { amp: 14 })}${nearB}${standards('s03-bsc', [[640, 1716, 0.62], [920, 1716, 0.62]])}${rocks(324, [[300, 1800, 2.6]], '#7a6048', false)}${akbarKhan('s03-ak', 290, 1620, AK, { arms: P.point() })}`],
    [1.2, `${puff(S, 700, 1540, tB + 0.1, 1.1, 1.5, 's03-dustW', 4)}${puff(S, 200, 1560, tB + 0.35, 1.0, 1.5, 's03-dustW', 4)}${puff(S, 960, 1740, tB + 0.6, 1.3, 1.5, 's03-dustW', 4)}${puff(S, 520, 1470, tB + 0.9, 0.8, 1.5, 's03-dustW', 4)}`],
  ] });
  const dB = r2(tC - tB);
  cam(B, tB, dB, [1.05, 540, 950], 'none');
  truck(B, tB, dB, 50, 0, 'none');
  S.J(`jog('.s03-bf-r0', ${tB}, ${dB}, 0.34); jog('.s03-bf-r1', ${tB}, ${dB}, 0.34); jog('.s03-bm-r0', ${tB}, ${dB}, 0.34); jog('.s03-bm-r1', ${tB}, ${dB}, 0.34); jog('.s03-bn-r0', ${tB}, ${dB}, 0.34);
    ${['bsa', 'bsb', 'bsc'].map((p) => `wave('#s03-${p}0-flag', ${tB}, ${dB}, 5); wave('#s03-${p}1-flag', ${tB}, ${dB}, 5);`).join(' ')} wave('#s03-fBn-flag', ${tB}, ${dB}, 5); nod('#s03-ak', ${r2(tB + 0.4)}, 0, 3, 0.4); cloak('#s03-ak', ${tB}, ${dB}, 3);`);
  move_(S, '.s03-bf-r0', tB, dB, 40); move_(S, '.s03-bf-r1', tB, dB, 40); move_(S, '.s03-bm-r0', tB, dB, 60); move_(S, '.s03-bm-r1', tB, dB, 60); move_(S, '.s03-bn-r0', tB, dB, 80);
  kw(S, 'kB', r2(tB + 0.05), r2(dB - 0.1), 'अकबर ख़ान · अफ़ग़ान फ़ौज');
  whip(S, tB, A, B, 'x', 1);
  sfx(S, 'whoosh', tB - 0.12, 0.3);
  sfx(S, 'horn', tB + 0.05, 0.2, { len: 1.8, fout: 0.6 });
  sfx(S, 'drumBed', tB, 0.16, { len: dB + 0.1, fout: 0.4 });

  // =====================================================================================================
  // C — the board: the Afghan blocks come up the pass and meet the walls of Jamrud (tC - tD)
  // =====================================================================================================
  const FBX = 540, FBY = 1310;
  const SKID = [0, 1, 2, 3].map((i) => `s03-bs${i}`), SKP = [[400, 1215], [488, 1196], [592, 1196], [680, 1215]];
  const AFID = [...Array(10)].map((_, i) => `s03-ba${i}`);
  const AF0 = [...Array(10)].map((_, i) => [r1(380 + (i % 5) * 76), r1(566 + Math.floor(i / 5) * 84)]);
  const AF1 = [[372, 1148], [452, 1134], [540, 1128], [628, 1134], [708, 1148], [374, 1066], [456, 1048], [540, 1044], [624, 1048], [706, 1066]];
  const boardUnits = SKP.map(([x, y], i) => unit(SKID[i], 'us', i % 2 ? 'cavalry' : 'infantry', x, y, 0, 0.5)).join('')
    + AF0.map(([x, y], i) => unit(AFID[i], 'afghan', i % 5 === 2 ? 'cavalry' : 'infantry', x, y, 0, 0.5)).join('');
  const arrows = [[[470, 560], [440, 700], [418, 820], [408, 890]], [[540, 540], [540, 680], [540, 800], [540, 890]], [[610, 560], [640, 700], [662, 820], [672, 890]]];
  const C = shot(S, 'C', tC, tD, { cam: [1.0, 540, 960], layers: [
    [1, `${ground(701, 'plateau')}<path d="M540,440 C500,600 580,760 540,900 C510,1000 560,1080 540,1160" fill="none" stroke="#e2cfa0" stroke-width="70" stroke-linecap="round" opacity="0.8"/>
      ${ridge(702, [[-60, 500], [180, 580], [380, 690], [430, 770]], 1.5)}${ridge(703, [[1140, 500], [900, 580], [700, 690], [650, 770]], 1.5)}${ridge(704, [[40, 880], [200, 960]], 1.1)}${ridge(705, [[1040, 880], [880, 970]], 1.1)}
      ${contactShadow(FBX, FBY + 4, 330)}${fortJamrud('s03-bfort', FBX, FBY, 0.4)}${nishanSahib('s03-bfortn', FBX, FBY - 552 * 0.4, 0.2)}
      ${arrows.map((pts, i) => arrow(`s03-bar${i}`, pts, 'afghan', 32)).join('')}
      ${boardUnits}
      ${label('s03-bjn', 540, 1420,'जमरूद', 64)}
      ${clash(S, 540, 1168, tHit, 0.95, [...SKID, ...AFID.slice(0, 5)], { silent: true, k: 0.9 })}
      ${sikhCard('s03-cdS', 170, 1262)}${card('s03-cdA', 905, 560, 'afghan', 'अफ़ग़ान फ़ौज')}${northArrow(985, 800)}`],
  ] });
  cam(C, tC, r2(tD - tC), [1.08, 540, 1010], 'none');
  arrows.forEach((_, i) => drawArrow(S, `s03-bar${i}`, r2(tC + 0.12 + i * 0.08), 0.62, { silent: i > 0 }));
  labelIn(S, 's03-bjn', w('जमरूद'));
  // the blocks follow their arrows down the pass (rows of five), reach the walls on the word चढ़
  AFID.forEach((id, i) => {
    const row = Math.floor(i / 5);
    place(S, id, r2(tC + 0.42 + (i % 5) * 0.05 + (1 - row) * 0.06), r2(tHit - tC - 0.5 - (1 - row) * 0.06), [...AF1[i], 0], 'power2.inOut');
  });
  pushBack(S, SKID, AFID.slice(0, 5), tHit, { dir: [0, 1], dist: 46, d: 0.6, twist: 5, follow: 0.5, silent: true });
  kw(S, 'kC', r2(tC + 0.05), r2(tD - tC - 0.15), 'अफ़ग़ान फ़ौज चढ़ आई');
  whip(S, tC, B, C, 'x', 1);
  sfx(S, 'whoosh', tC - 0.12, 0.3);
  sfx(S, 'drum', tC + 0.15, 0.3, { len: 1.2, fout: 0.4 });
  sfx(S, 'thud', tHit, 0.4);

  // =====================================================================================================
  // D — the wall of Jamrud under attack: the ground fight (tD - tE)
  // =====================================================================================================
  const DFX = 770, DFY = 1612, DFK = 0.85;
  const gunsD = wallMen('s03-dg', DFX, DFY, DFK, [[-250, 'aim'], [-170, 'sword'], [-90, 'aim'], [150, 'aim'], [230, 'sword'], [310, 'aim']], 0.42, { flip: true });
  const D = groundFight(S, 'D', tD, tE, {
    back: [
      [0, khyber('s03-kD', DUSTY, { sunY: 1090 })],
      [0.7, `${field(331, 1540, '#a8845a', { amp: 10 })}${gunsD}${fortOn('s03-fD', DFX, DFY, DFK, 0.5)}`],
    ],
    ground: { y: 1565, col: '#b49a70', seed: 332 },
    atk: { type: 'balti', weapon: (i) => (i % 2 ? 'sword' : 'musket') }, def: { type: 'khalsa', weapon: (i) => (i % 3 === 1 ? 'sword' : 'musket') },
    leader: { pal: PAL.nalwa, ex: { e: 'O', m: 'O' } },
  });
  // Afghan standards among the attackers, musket smoke rolling over the line (in front of everything)
  addFront(D, `${standards('s03-dsa', [[250, 1790, 0.95], [430, 1700, 0.8]])}${puff(S, 700, 1520, r2(tD + 0.1), 1.6, 1.5, 'smokeG', 5)}${puff(S, 1000, 1480, r2(tD + 0.45), 1.8, 1.4, 'smokeG', 5)}${puff(S, 560, 1640, r2(tD + 0.8), 1.5, 1.2, 'smokeG', 5)}${puff(S, 880, 1560, r2(tD + 1.1), 1.4, 1.2, 'smokeG', 4)}`);
  [[0.12, 0], [0.34, 2], [0.62, 3], [0.9, 5]].forEach(([dt, i]) => {                       // one flash, one musket sound each
    S.J(`fire('#s03-dg${i}', ${r2(tD + dt)});`); sfx(S, 'musket', tD + dt, 0.3);
  });
  S.J(`wave('#s03-dsa0-flag', ${tD}, ${r2(tE - tD)}, 7); wave('#s03-dsa1-flag', ${tD}, ${r2(tE - tD)}, 7); wave('#s03-fDn-flag', ${tD}, ${r2(tE - tD)}, 6);`);
  whip(S, tD, C, D, 'x', 1, { strong: true });
  kw(S, 'kD', r2(tD + 0.05), r2(tE - tD - 0.1), 'जमरूद की जंग');
  sfx(S, 'volley', tD + 0.05, 0.3, { len: 1.3, fout: 0.4 });

  // =====================================================================================================
  // E — a gold flash; in its light he sinks to one knee and his eyes close (tE - tF)
  // =====================================================================================================
  const NH = FIG('hero', 2.1);
  const E = shot(S, 'E', tE, tF, { cam: [1.0, 540, 960], layers: [
    [0, `${sky('s03-skyE', ['#5a3426', '#e0a040', '#fff0b0'])}${rays('s03-rE', 540, 1100, 24, 2000, '#fff2c8', 0.22)}${glow(S, 540, 1100, 700, 'glowGold', [[tE, 0.9, 0.3, 1.2, 0.5]])}`],
    [0.3, `${peaks(341, 1380, { rock: '#8a5a48', shade: '#6a4438', snow: '#ffe8c0', snowS: '#f0c8a0', hMin: 260, hMax: 520, n: 5 })}`],
    [0.6, `<rect x="-300" y="800" width="1800" height="640" fill="#3a2418" opacity="0.28"/>${field(343, 1398, '#8a6a46', { amp: 12 })}${footing([[-900, 1420], [2000, 1420]], 56, 604, 1420, { id: 's03-fEfp', wall: '#a08560', dark: '#7a664a', sink: 12, ledge: 16 })}${contactShadow(330, 1436, 560)}${fortJamrud('s03-fE', 330, 1420, 0.5)}`],
    [0.9, `${field(342, 1560, '#b08a58', { amp: 12 })}`],
    [1, `${hariSinghNalwa('s03-nE', 540, 1650, NH, { pose: 'kneel', arms: P.swordPlant(), ex: { e: 'O', m: 'N' } })}`],
    [1.2, `${puff(S, 300, 1700, tE + 0.2, 1.4, 1.6, 's03-dustW', 4)}${puff(S, 820, 1720, tE + 0.5, 1.2, 1.6, 's03-dustW', 4)}`],
  ] });
  cam(E, tE, r2(tF - tE), [1.1, 540, 1150], 'none');
  S.J(`rot('#s03-rE', ${tE}, 0, 14, ${r2(tF - tE)}, 'none'); nod('#s03-nE', ${r2(tE + 0.5)}, 0, 11, 0.9, 'power2.inOut'); face('#s03-nE', ${r2(tE + 0.7)}, 'C', 'N'); cloak('#s03-nE', ${tE}, ${r2(tF - tE)}, 3);`);
  goldIn(S, tE + 0.05, 0.95, 0.25, 0.95);
  shake(S, tE + 0.06, 14, 6);
  weather.gold(S, { t0: tE, t1: tF });
  whip(S, tE, D, E, 'x', -1);
  title(S, 'tE1', r2(tE + 0.02), 0.95, '30 अप्रैल 1837', { top: 290, size: 70 });
  kw(S, 'kE', r2(tE + 0.98), 0.96, 'हरि सिंह शहीद', { top: 420, size: 86 });
  sfx(S, 'thud', tE + 0.05, 0.4);
  sfx(S, 'swell', tE - 0.1, 0.3, { len: 2.0, fout: 0.7 });
  sfx(S, 'bell', tE + 0.9, 0.3, { len: 1.4, fout: 0.8 });

  // =====================================================================================================
  // F — a lamp-lit tent: two officers lean close, one lays a finger to his lips (tF - tG)
  // =====================================================================================================
  const OF = FIG('man', 2.0);
  const palO2 = { ...PAL.mahan, cloth: '#8a1e2c', torso: '#8a1e2c', sleeve: '#8a1e2c', crown: '#e8c040', crownSh: '#b8901a', dastarBand: '#8a1e2c', beard: '#4a4038', beardType: 'full' };
  const LIPS = [20, -452];                                          // the hand of officer 1 at his lips (toon units); the raised finger is drawn over it
  const shush = { R: ik(SH.R, LIPS, (a, b) => a[1] > b[1]), L: [10, -6] };
  const fingerF = `<g transform="translate(590,1600) scale(${OF})"><g id="s03-fo1-fing" transform="rotate(0 0 -80)"><rect x="${LIPS[0] - 8}" y="${LIPS[1] - 62}" width="16" height="66" rx="8" fill="${PAL.mahan.skin}" class="ol"/><path d="M${LIPS[0] - 2},${LIPS[1] - 40} L${LIPS[0] - 2},${LIPS[1] - 10}" stroke="${PAL.mahan.skinSh}" stroke-width="3" stroke-linecap="round"/><circle cx="${LIPS[0]}" cy="${LIPS[1]}" r="17" fill="${PAL.mahan.skin}" class="ol"/></g></g>`;
  const F = shot(S, 'F', tF, tG, { cam: [1.0, 540, 960], layers: [
    [0, tentInside('s03-tn', 1560)],
    [0.6, `${weaponStand('s03-ws', 240, 1560, 1.3)}`],
    [1, `${mahanSingh('s03-fo1', 590, 1600, OF, { arms: shush })}${fingerF}${man('s03-fo2', palO2, 'man', 2.0, { X: 900, Y: 1600, flip: true, arms: P.rest() })}${lampStand('s03-lp', 760, 1596, 0.65)}`],
    [1.2, `${puff(S, 700, 1000, tF + 0.2, 0.9, 1.8, 'smokeG', 3)}`],
  ] });
  cam(F, tF, r2(tG - tF), [1.1, 600, 1100], 'none');
  S.J(`rot('#s03-fo1-upper', ${tF}, 0, 5, 0.8, 'power2.out', ' 0 -80'); rot('#s03-fo1-fing', ${tF}, 0, 5, 0.8, 'power2.out', ' 0 -80'); rot('#s03-fo2-upper', ${tF}, 0, 5, 0.8, 'power2.out', ' 0 -80'); nod('#s03-fo1', ${r2(tF + 0.5)}, 0, 4, 0.5);
    tl.fromTo('#s03-F .lmp', { opacity: 1 }, { opacity: 0.75, duration: 0.2, yoyo: true, repeat: ${Math.floor((tG - tF) / 0.2)}, ease: 'sine.inOut', immediateRender: false }, ${tF});
    flick('#s03-F', ${tF}, ${r2(tG - tF)});
    tl.fromTo('#s03-tn', { x: 0 }, { x: 6, duration: 0.9, yoyo: true, repeat: ${Math.floor((tG - tF) / 0.9)}, ease: 'sine.inOut', immediateRender: false }, ${tF});`);
  fog(S, tF, 600, 1100, '#f4dfb0');
  kw(S, 'kF', r2(tF + 0.1), r2(tG - tF - 0.2), 'कहते हैं…');
  sfx(S, 'deep', tF - 0.1, 0.3, { len: 2.4, fout: 0.8 });
  sfx(S, 'bell', tF + 0.8, 0.22, { len: 1.4, fout: 0.8 });

  // =====================================================================================================
  // G — at dusk a rider slips out of the gate while the sentries stand firm (tG - tH)
  // =====================================================================================================
  const FG = [430, 1530, 0.95];
  const sentriesG = wallMen('s03-gs', FG[0], FG[1], FG[2], [[-330, 'torch'], [-250, 'musket'], [-170, 'musket'], [170, 'musket'], [250, 'torch'], [330, 'musket']], 0.47);
  const dG = r2(tH - tG);
  const G = shot(S, 'G', tG, tH, { cam: [1.0, 520, 960], layers: [
    [0, khyber('s03-kG', DUSK, { sunY: 1330 })],
    [0.8, `${field(351, 1500, '#8a6a46', { amp: 18 })}`],
    [1, `${sentriesG}${fortOn('s03-fG', ...FG, 0.62)}<g id="s03-gr">${sawar('s03-gh', 430, 1590, 0.42, false, 'khalsa', 'sword', '#3a2418')}</g>`],
    [1.15, `${puff(S, 470, 1580, tG + 0.2, 0.8, 1.2, 's03-dustW', 4)}${puff(S, 640, 1590, tG + 0.6, 0.9, 1.2, 's03-dustW', 4)}${puff(S, 820, 1595, tG + 1.0, 0.9, 1.2, 's03-dustW', 4)}`],
    [1.25, `${field(352, 1730, '#6a4e34', { amp: 16 })}`],
  ] });
  cam(G, tG, dG, [1.07, 700, 930], 'none');
  truck(G, tG, dG, 190, 0, 'none');
  S.J(`tl.fromTo('#s03-fG-doorL', { attr: { transform: 'translate(-74,0) scale(1,1) translate(74,0)' } }, { attr: { transform: 'translate(-74,0) scale(0.18,1) translate(74,0)' }, duration: 0.35, ease: 'power2.out', immediateRender: false }, ${r2(tG + 0.05)});
    tl.fromTo('#s03-fG-doorR', { attr: { transform: 'translate(74,0) scale(1,1) translate(-74,0)' } }, { attr: { transform: 'translate(74,0) scale(0.18,1) translate(-74,0)' }, duration: 0.35, ease: 'power2.out', immediateRender: false }, ${r2(tG + 0.05)});
    move('#s03-gr', ${r2(tG + 0.35)}, ${r2(dG - 0.35)}, { x: 0 }, { x: 560 }, 'power1.in'); gallop('#s03-gr', ${r2(tG + 0.35)}, ${r2(dG - 0.35)}, 0.17, 24); bob('#s03-gr', ${r2(tG + 0.35)}, ${r2(dG - 0.35)}, 6, 0.17);
    flick('#s03-G', ${tG}, ${dG}); wave('#s03-fGn-flag', ${tG}, ${dG}, 6); bob('.s03-gs0', ${tG}, ${dG}, 1.5, 0.9);`);
  whip(S, tG, E, G, 'x', 1);
  kw(S, 'kG', r2(w('मदद') - 0.1), r2(tH - w('मदद') + 0.05), 'मदद पहुँचने तक');
  sfx(S, 'whoosh', tG - 0.12, 0.3);
  sfx(S, 'gallop', tG + 0.4, 0.3, { len: 1.5, fout: 0.5 });

  // =====================================================================================================
  // H — close on the rampart: sentries at their posts under the flag, as if nothing had changed (tH - tI)
  // =====================================================================================================
  const FH = [540, 1640, 1.5], dH = r2(tI - tH);
  const sentriesH = wallMen('s03-hs', FH[0], FH[1], FH[2], [[-290, 'musket'], [-230, 'torch'], [-170, 'musket'], [-112, 'musket'], [112, 'musket'], [170, 'musket'], [230, 'torch'], [290, 'musket']], 0.75);
  const H = shot(S, 'H', tH, tI, { cam: [1.0, 540, 960], layers: [
    [0, `${sky('s03-skyH', ['#1e1a3e', '#5a2e5a', '#c8583a', '#f2a050'])}${glow(S, 540, 1000, 760, 'glowGold', [[tH, 0.5, 0.4, 1.2, 0.5]])}`],
    [0.3, `${peaks(361, 1150, { rock: '#5a3a5a', shade: '#46304a', snow: '#e8b8a0', snowS: '#c89088', hMin: 220, hMax: 420, n: 6 })}`],
    [0.8, `${field(362, 1600, '#9a7650', { amp: 10, hi: '#d8a070' })}`],
    [1, `${sentriesH}${fortOn('s03-fH', ...FH, 0.6)}`],
    [1.2, `${field(364, 1668, '#86644a', { amp: 8, hi: '#c89468' })}`],
  ] });
  cam(H, tH, dH, [1.08, 540, 760], 'none');
  truck(H, tH, dH, 30, 0, 'none');
  S.J(`flick('#s03-H', ${tH}, ${dH}); wave('#s03-fHn-flag', ${tH}, ${dH}, 6); bob('.s03-hs0', ${tH}, ${dH}, 1.5, 0.9);`);
  fog(S, tH, 540, 1200, '#e8c898');
  kw(S, 'kH', r2(tH + 0.05), r2(dH - 0.1), 'ख़बर छुपी रही');
  sfx(S, 'drumBed', tH, 0.14, { len: dH + 0.1, fout: 0.4 });
  sfx(S, 'deep', tH - 0.05, 0.25, { len: 1.8, fout: 0.6 });

  // =====================================================================================================
  // I — Jamrud whole in the first light: gate shut, flag flying, the Afghan columns far on the plain (tI - tJ)
  // =====================================================================================================
  const FI = [560, 1560, 0.95], dI = r2(tJ - tI);
  const sentriesI = wallMen('s03-is', FI[0], FI[1], FI[2], [[-330, 'musket'], [-255, 'sword'], [-175, 'musket'], [175, 'musket'], [255, 'sword'], [335, 'musket']], 0.5);
  const farI = ranks('s03-if', denseRanks({ y0: 1285, y1: 1335, k0: 0.1, k1: 0.13, rows: 3, xL: -60, xR: 1140, fit: 1.3 }), weapons);
  const I = shot(S, 'I', tI, tJ, { cam: [1.12, 540, 940], layers: [
    [0, `${khyber('s03-kI', ['#4a5a8a', '#e0928a', '#f8c078', '#fff0c0'], { sunY: 1120 })}${glow(S, 540, 1100, 800, 'glowGold', [[tI, 0.6, 0.3, 1.0, 0.5]])}`],
    [0.3, `${bird(300, 620, 0.8, tI, dI, 260, -30)}${bird(780, 700, 0.6, tI, dI, -200, -20)}`],
    [0.6, `${field(371, 1280, '#b89560', { amp: 12 })}${farI}${standards('s03-isb', [[60, 1296, 0.12], [330, 1300, 0.12], [610, 1296, 0.12], [850, 1300, 0.12], [1020, 1296, 0.12]])}`],
    [0.8, `${field(372, 1520, '#b8935e', { amp: 20, hi: '#e8c890' })}`],
    [1, `${sentriesI}${fortOn('s03-fI', ...FI, 0.65)}`],
    [1.25, `${field(373, 1740, '#a07c4c', { amp: 18 })}${rocks(374, [[160, 1790, 1.3], [940, 1800, 1.4]], '#7a6048', false)}`],
  ] });
  cam(I, tI, dI, [1.0, 540, 960], 'none');
  S.J(`wave('#s03-fIn-flag', ${tI}, ${dI}, 6); bob('.s03-is', ${tI}, ${dI}, 2, 0.9);`);
  S.J(`tl.fromTo('#s03-I-hz', { opacity: 0.55 }, { opacity: 0, duration: ${dI}, ease: 'none', immediateRender: false }, ${tI});`);
  whip(S, tI, H, I, 'x', -1);
  kw(S, 'kI', r2(tI + 0.05), r2(dI - 0.1), 'क़िला नहीं गिरा');
  sfx(S, 'impact', tI - 0.02, 0.35);
  sfx(S, 'swell', tI, 0.28, { len: 1.8, fout: 0.6 });

  // =====================================================================================================
  // J — the border cairn at the mouth of the Khyber, the fort behind, the garrison on guard (tJ - tK)
  // =====================================================================================================
  const dJ = r2(tK - tJ);
  const guardsJ = [[520, 1700], [620, 1706], [720, 1700], [820, 1706], [920, 1700]].map(([x, y], i) => jawan(`s03-jg${i}`, x, y, 0.74, false, 'khalsa', i % 2 ? 'sword' : 'musket', { phase: i % 2 === 1 })).join('');
  const J = shot(S, 'J', tJ, tK, { cam: [1.0, 540, 960], layers: [
    [0, `${khyber('s03-kJ', BRIGHT, { sunY: 1000 })}${rays('s03-rJ', 540, 1000, 22, 2000, '#fff6d0', 0.2)}`],
    [0.35, `${field(383, 1075, '#9a7650', { amp: 16 })}`],
    [0.5, `${field(381, 1400, '#b8935e', { amp: 14 })}${fortOn('s03-fJ', 760, 1510, 0.62, 0.42)}`],
    [1, `${field(382, 1650, '#a98558', { amp: 12 })}${borderCairn('s03-cj', 400, 1700, 1.6)}${guardsJ}`],
    [1.2, `${puff(S, 300, 1730, tJ + 0.2, 1.0, 1.8, 's03-dustW', 3)}${puff(S, 960, 1750, tJ + 0.9, 1.0, 1.8, 's03-dustW', 3)}`],
  ] });
  cam(J, tJ, dJ, [1.05, 600, 1010], 'none');
  truck(J, tJ, dJ, 60, 0, 'none');
  S.J(`rot('#s03-rJ', ${tJ}, 0, 10, ${dJ}, 'none'); wave('#s03-fJn-flag', ${tJ}, ${dJ}, 6); wave('#s03-cj-flag', ${tJ}, ${dJ}, 8);
    ${[0, 2, 4].map((i) => `bob('#s03-jg${i}', ${r2(tJ + 0.1 * i)}, ${dJ}, 3, 0.8);`).join(' ')}`);
  S.J(`${glints(S, [[470, 1110, 0.8], [880, 1190, 0.6], [640, 1240, 0.7]], tJ, tK)}`.startsWith('<') ? '' : '');
  fog(S, tJ, 540, 1100, '#fff0d0');
  kw(S, 'kJ', r2(tJ + 0.05), r2(dJ - 0.1), 'सरहद: ख़ैबर का मुहाना', { dark: true });
  sfx(S, 'swell', tJ - 0.1, 0.28, { len: 1.8, fout: 0.6 });
  sfx(S, 'bell', tJ + 0.5, 0.28, { len: 1.4, fout: 0.8 });

  // =====================================================================================================
  // K — the Nishan Sahib above Jamrud at sunrise; the soldiers raise their hands on the greeting (tK - end)
  // =====================================================================================================
  const FK = [540, 1500, 1.0], dK = r2(S.dur - tK);
  const sentriesK = wallMen('s03-ks', FK[0], FK[1], FK[2], [[-335, 'sword'], [-275, 'sword'], [-215, 'sword'], [-155, 'sword'], [-110, 'sword'], [-60, 'sword', 270], [60, 'sword', 270], [110, 'sword'], [155, 'sword'], [215, 'sword'], [275, 'sword'], [335, 'sword']], 0.5);
  // the garrison drawn up on the ground before the fort, in dense Khalsa ranks edge to edge, hands raised with the wall
  const lineK = denseRanks({ y0: 1590, y1: 1700, k0: 0.62, k1: 0.8, rows: 3, xL: -60, xR: 1140, fit: 1.25 }).map(([y, k, x0, n, dx], ri) =>
    [...Array(n)].map((_, i) => jawan(`s03-kl${ri}_${i}`, r1(x0 + i * dx), y, k, false, 'khalsa', 'sword', { phase: (i + ri) % 2 === 1 })).join('')).join('');
  const K = shot(S, 'K', tK, S.dur, { cam: [1.0, 540, 960], layers: [
    [0, `${khyber('s03-kK', ['#5a7ab8', '#f0a888', '#ffcf80', '#fff4cc'], { sunY: 1000, sun: false })}${rays('s03-rK', 540, 900, 26, 2200, '#fff2c8', 0.24)}${glow(S, 540, 900, 900, 'glowGold', [[tK, 0.7, 0.5, 2.4, 0.8]])}`],
    [0.8, `${field(391, 1480, '#b8935e', { amp: 16, hi: '#e8c890' })}`],
    [1, `<g class="s03-kM">${sentriesK}</g>${fortOn('s03-fK', ...FK, 0.75)}`],
    [1.1, `<g class="s03-kM">${lineK}</g>`],
    [1.25, `${field(392, 1720, '#a07c4c', { amp: 16 })}`],
  ] });
  cam(K, tK, dK, [1.1, 540, 900], 'none');
  truck(K, tK, dK, 0, -250, 'sine.inOut');
  S.J(`rot('#s03-rK', ${tK}, 0, 12, ${dK}, 'none'); wave('#s03-fKn-flag', ${tK}, ${dK}, 7); cheer('.s03-kM', ${r2(tK + 0.25)}, 0.9); cheer('.s03-kM', ${r2(tK + 2.15)}, 0.9);
    tl.fromTo('.s03-kM .wa', { y: 0 }, { y: -10, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: ${Math.floor((dK - 0.6) / 0.3)}, immediateRender: false, stagger: 0.03 }, ${r2(tK + 0.6)});`);
  fog(S, tK, 540, 1000, '#ffe8b0');
  title(S, 'tK1', r2(tK + 0.15), 1.9, 'वाहेगुरु जी का ख़ालसा', { top: 300, size: 84 });
  title(S, 'tK2', r2(tK + 2.15), r2(S.dur - tK - 2.2), 'वाहेगुरु जी की फ़तेह', { top: 300, size: 84, hold: true });
  sfx(S, 'swell', tK - 0.1, 0.3, { len: 2.4, fout: 0.8 });
  sfx(S, 'drum', tK + 0.2, 0.3, { len: 1.2, fout: 0.4 });
  sfx(S, 'impact', tK + 2.2, 0.3);
  sfx(S, 'yell', tK + 0.3, 0.2, { from: 2.6, len: 1.4, fout: 0.5 });
  sfx(S, 'yell', tK + 2.2, 0.28, { from: 2.6, len: 1.8, fout: 0.7 });

  scenes.push(S);
}

// a group slides sideways by dx over its time (a rank marching with the camera)
function move_(S, sel, t, d, dx) { S.J(`move('${sel}', ${t}, ${d}, { x: 0 }, { x: ${dx} });`); }
