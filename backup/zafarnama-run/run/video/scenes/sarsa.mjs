// sarsa: the night attack at the Sarsa, the flooded river, the Sikhs swept off, the small party at its lamps, the parting.
// A night bank and the column  B the night attack on the map  C the flood in the rain  D men and shields in the current
// E the party round its lamps  F the two paths.
// The Guru, Mata Gujri and the Sahibzade are never drawn: the Nishan Sahib held up stands for the Guru, the covered lamp for the Mata,
// the two small lamps for the Sahibzade.
import { readFileSync } from 'node:fs';
import { sky, stars, moon, peaks, field, rocks, jawan, nishanSahib, lamp, glints, drift, snow, shot, cam, truck, truckSet, whip, gust, fog, kw, title, r1, r2, denseRanks, campaignMap, mapFrame, ridge, labelIn, place_, arrow, drawArrow, unit, place, loss, pushBack, clash, mapFight, water, northArrow, card, OL } from '../kit.mjs';
import { trees, reeds, riverBand, cloudBand, heldCloth, dhal, turbanFloat, coveredLamp, stoneSlab, kmScale } from '../new/sarsa.mjs';

const STORM = ['#05080f', '#0f1626', '#27334c'];
const NIGHT = ['#0a1226', '#16254a', '#33497a'];
// the Sikhs of 1704: no uniform, blue and white and saffron (the film's one look for them), a pagri each
const SIKH = { coat: ['#2a4a8a', '#1f3a6a', '#e8dcc4', '#3a5a9a', '#f0902a'], cap: ['#2a4a8a', '#f0902a', '#efe6d0', '#1f3a6a', '#d8a030'] };
const sikh = (id, x, y, k, weapon, i, flip = false, o = {}) => jawan(id, x, y, k, flip, 'dogra', weapon, { coat: SIKH.coat[(i * 7 + 3) % 5], capCol: SIKH.cap[(i * 5 + 1) % 5], phase: i % 2 === 1, ...o });
// ranks from denseRanks(): back to front, each rank smaller and higher, to both frame edges
function crowd(pre, rows, o = {}) {
  let s = '', n = 0;
  rows.forEach(([y, k, x0, cnt, dx], ri) => {
    for (let i = 0; i < cnt; i++) {
      const x = r1(x0 + i * dx);
      if (o.skip && o.skip(x, y, k)) continue;
      const wp = o.weapon ? o.weapon(n, ri) : 'spear';
      s += sikh(`${pre}${ri}-${i}`, x, y, k, wp, n, false, { phase: (i + ri) % 2 === 1, pose: wp === 'spear' ? 0 : undefined });
      n++;
    }
  });
  return s;
}
const seedOfHills = 4170;
const haze = (id, y0, y1, col, op) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset="0.55" stop-color="${col}" stop-opacity="${op}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient><rect x="-900" y="${y0}" width="2900" height="${y1 - y0}" fill="url(#${id})"/>`;
// the arm that points from a shoulder to a target (jawan arm hangs along +y, rotate(theta) turns it)
const armTo = (sx, sy, tx, ty) => r1((Math.atan2(-(tx - sx), ty - sy) * 180) / Math.PI);

export default function ({ open, sfx, scenes, RIVERS }) {
  const [S, w] = open('sarsa');
  const tB = r2(w('रात') - 0.1), tC = r2(w('उफनती') + 0.05), tD = r2(w('कई') - 0.1), tE = r2(w('और') - 0.1), tF = r2(w('बिछड़') - 0.15);
  const tHit = w('हमला');                                   // the Mughal blocks strike the flank on this word
  const tK = r2(tB + 0.15);                                 // the blocks are already in contact when the shot opens
  const dA = tB, dB = r2(tC - tB), dC = r2(tD - tC), dD = r2(tE - tD), dE = r2(tF - tE), dF = r2(S.dur - tF);

  // rain over the whole flood and the lamp-lit hour, lighter when the party shelters its lamps
  snow(S, { n: 110, r: [1.4, 2.6], speed: 1700, wind: -420, streak: 80, col: '#c4d4ec', op: [0.35, 0.7], t0: r2(tC - 0.25), t1: r2(tE + 0.3), fin: 0.3, fout: 0.5 });
  snow(S, { n: 46, r: [3, 5], speed: 2100, wind: -520, streak: 130, col: '#dbe6f6', op: [0.25, 0.5], t0: r2(tC - 0.25), t1: r2(tE + 0.3), fin: 0.3, fout: 0.5 });
  snow(S, { n: 54, r: [1.3, 2.2], speed: 1400, wind: -260, streak: 60, col: '#b8c8e4', op: [0.2, 0.42], t0: r2(tE + 0.1), t1: r2(tF - 0.15), fin: 0.6, fout: 0.8 });
  drift(S, 1330, 'rgba(120,140,180,0.12)', 3);

  // ====================================================== A: the night bank, a column halts with torches
  const polex = 760, flagK = 1.05;
  const rowsA = denseRanks({ y0: 1600, y1: 1840, k0: 0.6, k1: 0.9, rows: 4, xL: -280, xR: 1360, fit: 0.95 });
  const colA = crowd('sarsa-A', rowsA, { weapon: (j) => ['torch', 'spear', 'sword'][j % 3], skip: (x, y) => y > 1830 && Math.abs(x - polex) < 62 });
  const bearerA = sikh('sarsa-A-bear', polex - 30 * 0.9, 1840, 0.9, 'none', 2);
  const A = shot(S, 'A', 0, tB, { cam: [1.12, 540, 1130], layers: [
    [0, `${sky('sarsa-skyA', NIGHT, -800, 1050)}${stars(170, 41, 900)}${moon(790, 520, 54)}${cloudBand(5, 590, 9, { rx: 230, h: 50 })}${cloudBand(8, 260, 8, { rx: 200, h: 80, col: '#131d36', hi: '#22325a' })}${cloudBand(9, 800, 7, { rx: 260, h: 40, col: '#101a30', hi: '#1e2c4e' })}`],
    [0.12, peaks(11, 1040, { hMin: 70, hMax: 170, n: 13, rock: '#111b34', shade: '#0b1326', line: 0, valley: 30 })],
    [0.3, `${field(21, 1040, '#0e1830', { amp: 16 })}${trees(23, 1072, 0.24)}${haze('sarsa-hzA', 960, 1100, '#6a82b4', 0.35)}`],
    [0.55, `${riverBand('sarsa-rvA', 1070, 1500, { moon: 790, seed: 3 })}${glints(S, [[420, 1180, 0.9], [700, 1250, 1.1], [240, 1330, 1.2], [880, 1370, 1.3], [560, 1440, 1.4], [980, 1230, 1]], 0, tB)}`],
    [0.85, `${field(31, 1500, '#16221f', { amp: 14 })}${reeds(33, 1525, -700, 1800, 0.7)}`],
    [1, `${field(35, 1590, '#1c2a24', { amp: 10 })}${colA}${nishanSahib('sarsa-nsA', polex, 1840, flagK)}${bearerA}`],
    [1.3, reeds(37, 1935, -700, 1800, 1.3, '#0a1412')],
  ] });
  cam(A, 0, dA, [1.02, 560, 1040], 'none');
  truck(A, 0, dA, 60, 0, 'none');
  S.J(`flick('#sarsa-A', 0, ${dA}); wave('#sarsa-nsA-flag', 0, ${dA}, 6); move('#sarsa-rvA-r', 0, ${dA}, { x: 0 }, { x: -90 }, 'none');`);
  title(S, 't1', w('सरसा'), r2(tB - w('सरसा') - 0.05), 'सरसा नदी', { top: 300, size: 100 });
  S.J(`tl.set(['#sarsa-t1 .bar', '#sarsa-t2 .bar', '#sarsa-t3 .bar'], { opacity: 0 }, 0);`);   // the light bar of a title waits off-screen until its sweep
  sfx(S, 'stormBed', 0, 0.28, { len: r2(dA + 0.3), fout: 0.5 });
  sfx(S, 'drum', 0.15, 0.3, { len: 1.8, fout: 0.5 });

  // ====================================================== B: the night attack, on the map
  const BOX = [76.05, 76.95, 30.78, 31.42];
  const M = campaignMap('sarsa-map', BOX, [40, 470, 1000], RIVERS, { kind: 'plateau', rivers: { Sutlej: 26, Beas: 14 } });   // warm parchment ground
  const hills = [[[31.4, 76.56], [31.32, 76.64], [31.24, 76.74], [31.16, 76.84], [31.08, 76.93]], [[31.41, 76.3], [31.35, 76.4], [31.3, 76.47]]].map((p, i) => ridge(seedOfHills + i, p.map(([la, lo]) => M.pt(la, lo)), 1.1, { rock: '#8a7a5a', shade: '#6a5a40', cap: '#a89470' })).join('');
  const at = (la, lo) => M.pt(la, lo);
  const [ax, ay] = at(31.234, 76.5025);                     // Anandpur Sahib
  const [sx, sy] = at(31.04, 76.51);                        // the crossing of the Sarsa (approximate)
  const [ex, ey] = at(31.1, 76.86);                         // where the Mughal blocks come from, east
  const FR = mapFrame(M, 'sarsa-fr', { title: 'सन् १७०४' });
  const bar = FR.over.replace(/<g transform="translate\([^)]*\)"><rect x="0" y="0" width="[\d.]+" height="14"[\s\S]*?<\/g>/, '');
  if (bar === FR.over) throw new Error('sarsa: the kit map scale was not found in the frame');
  const [mx, my, mw, mh] = M.rect;
  // territories, tinted on the parchment: the Guru's Anandpur (saffron), the hill chiefs to the north (green), the Mughal province of Sirhind to the south-east (blue)
  const poly = (id, pts, col, op) => `<path id="${id}" d="M${pts.map(([la, lo]) => at(la, lo).join(',')).join(' L')} Z" fill="${col}" fill-opacity="${op}" stroke="${col}" stroke-opacity="0.55" stroke-width="4" stroke-dasharray="14 10" stroke-linejoin="round"/>`;
  const terr = `${poly('sarsa-tr-hill', [[31.42, 76.05], [31.42, 76.95], [31.2, 76.95], [31.26, 76.74], [31.3, 76.55], [31.34, 76.32], [31.38, 76.12]], '#5f8a3c', 0.26)}`
    + `${poly('sarsa-tr-sirhind', [[31.0, 76.95], [31.06, 76.78], [31.0, 76.6], [30.9, 76.52], [30.78, 76.5], [30.78, 76.95]], '#3f64a8', 0.24)}`
    + `${poly('sarsa-tr-guru', [[31.31, 76.44], [31.3, 76.58], [31.2, 76.6], [31.15, 76.47], [31.22, 76.39]], '#f0902a', 0.3)}`;
  const tname = (x, y, text, size = 34, col = '#4a2a10', rot = 0) => `<text transform="translate(${r1(x)},${r1(y)}) rotate(${r1(rot)})" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="${size}" fill="${col}" stroke="#f3e6c4" stroke-width="8" stroke-linejoin="round" paint-order="stroke">${text}</text>`;
  const [thx, thy] = at(31.37, 76.63), [tsx, tsy] = at(30.9, 76.64), [tgx, tgy] = at(31.18, 76.36);
  const terrNames = tname(thx, thy, 'पहाड़ी रियासतें', 32, '#2f4a1c') + tname(tsx, tsy, 'सरहिंद (मुग़ल)', 32, '#1f3a70') + tname(tgx, tgy, 'गुरु की भूमि', 28, '#7a3a08');
  // the degree grid: a ruled line every 0.2 degree with ticks and degree labels on the frame
  const DEV = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);
  let grid = '';
  for (let lon = 76.2; lon < BOX[1]; lon = r2(lon + 0.2)) { const [gx] = at(BOX[3], lon); grid += `<path d="M${gx},${my} L${gx},${my + mh}" stroke="#6a4a2a" stroke-width="2.5" opacity="0.5"/><path d="M${gx},${my} v18 M${gx},${my + mh} v-18" stroke="#4a2a10" stroke-width="5"/><text x="${gx}" y="${my - 24}" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="26" fill="#e8d4a8">${DEV(lon.toFixed(1))}°</text>`; }
  for (let lat = 30.8; lat < BOX[3]; lat = r2(lat + 0.2)) { const [, gy] = at(lat, BOX[0]); grid += `<path d="M${mx},${gy} L${mx + mw},${gy}" stroke="#6a4a2a" stroke-width="2.5" opacity="0.5"/><path d="M${mx},${gy} h18 M${mx + mw},${gy} h-18" stroke="#4a2a10" stroke-width="5"/>${tname(mx + 62, gy - 10, DEV(lat.toFixed(1)) + '°', 24, '#4a2a10')}`; }
  // the river names: the Sutlej from the river data, the Sarsa along the line drawn for it
  const gj = JSON.parse(readFileSync(RIVERS, 'utf8'));
  let sut = [];
  for (const f of gj.features) {
    if (f.properties.name !== 'Sutlej' || !f.geometry) continue;
    for (const ln of (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates)) {
      const keep = ln.filter(([lo, la]) => lo > BOX[0] && lo < BOX[1] && la > BOX[2] && la < BOX[3]);
      if (keep.length > sut.length) sut = keep;
    }
  }
  if (sut.length < 3) throw new Error('sarsa: the Sutlej was not found in the river data');
  const sp = (f) => at(sut[Math.floor((sut.length - 1) * f)][1], sut[Math.floor((sut.length - 1) * f)][0]);
  const upright =(a) => (a > 90 ? a - 180 : a < -90 ? a + 180 : a);
  const [s1x, s1y] = sp(0.8), [s2x, s2y] = sp(0.95), sAng = upright((Math.atan2(s2y - s1y, s2x - s1x) * 180) / Math.PI);
  const rvNames = tname((s1x + s2x) / 2, (s1y + s2y) / 2 - 30, 'सतलुज', 34, '#16406a', sAng);
  const [r1x, r1y] = at(31.34, 76.72), [r2x, r2y] = at(31.26, 76.65), aAng = upright((Math.atan2(r2y - r1y, r2x - r1x) * 180) / Math.PI);
  const rvNames2 = tname((r1x + r2x) / 2 + 36, (r1y + r2y) / 2 - 8, 'सरसा नदी', 30, '#16406a', aAng);
  const sikhCard = (id, x, y) => `<g id="${id}" transform="translate(${x},${y})"><circle r="86" fill="#f6e2b8"/>${nishanSahib(`${id}-ns`, 0, 64, 0.2)}<circle r="86" fill="none" stroke="#e0b040" stroke-width="10"/><circle r="92" fill="none" stroke="${OL}" stroke-width="4"/>
    <text x="0" y="146" text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="40" fill="#fff8ec" stroke="#22140c" stroke-width="9" stroke-linejoin="round" paint-order="stroke">सिख</text></g>`;
  // the blocks stand in contact from the first frame: the Mughal blocks on the column's flank, the soldiers fighting between them
  const fcx = sx - 8, fcy = sy - 34, fux = -0.862, fuy = 0.507, fpx = -0.507, fpy = -0.862;
  const flank = (along, lat) => [r1(fcx + fux * along + fpx * lat), r1(fcy + fuy * along + fpy * lat)];
  const sk0 = [flank(105, -78), flank(118, 0), flank(105, 78)];
  const mg0 = [flank(-105, -78), flank(-118, 0), flank(-105, 78)];
  const B = shot(S, 'B', tB, tC, { cam: [1.0, 540, 890], layers: [
    [1, `${M.svg}${terr}${grid}${hills}${water([at(31.42, 76.86), at(31.31, 76.7), at(31.18, 76.6), [sx, sy], at(30.93, 76.4)], 20, 'sarsa-sr')}${bar}${kmScale(mx + 40, my + mh - 66, M.s / 111.2, 10)}${terrNames}${rvNames}${rvNames2}
      ${place_('sarsa-pa', ax, ay, 'आनंदपुर', { size: 56, dx: 0, dy: -40 })}${place_('sarsa-ps', sx, sy, 'सरसा', { size: 62, dx: 190, dy: 78 })}
      ${arrow('sarsa-a1', [[ax, ay + 30], [ax - 6, (ay + sy) / 2], [sx - 40, sy - 52]], 'us', 28)}${arrow('sarsa-a2', [[ex, ey - 10], [(ex + sx) / 2 + 20, (ey + sy) / 2 - 20], [sx + 70, sy - 30]], 'tibet', 26)}
      ${sk0.map(([x, y], i) => unit(`sarsa-sk${i + 1}`, 'us', 'infantry', x, y, 0, 0.55)).join('')}${mg0.map(([x, y], i) => unit(`sarsa-mg${i + 1}`, 'tibet', i === 1 ? 'cavalry' : 'infantry', x, y, 0, 0.55)).join('')}
      ${clash(S, fcx + 6, fcy - 6, tK, 1.4, ['sarsa-sk1', 'sarsa-sk2', 'sarsa-sk3', 'sarsa-mg1', 'sarsa-mg2', 'sarsa-mg3'], { silent: true, k: 0.9 })}
      ${arrow('sarsa-a3', [[sx - 70, sy - 20], [sx - 140, sy + 6], [sx - 230, sy + 22]], 'us', 22)}${arrow('sarsa-a4', [[sx - 56, sy + 20], [sx - 90, sy + 100], [sx - 150, sy + 190]], 'us', 22)}
      ${mapFight(S, 'sarsa-mf', { x: sx - 8, y: sy - 34, dir: [-0.85, 0.5], t0: r2(tB - 0.4), t1: tC, atk: 'tibet', def: 'us', n: 14, r: 19 })}
      ${sikhCard('sarsa-cdU', 170, 590)}${card('sarsa-cdM', 905, 1130, 'tibet', 'मुग़ल फ़ौज')}${northArrow(130, 800)}`],
  ] });
  cam(B, tB, dB, [1.04, 540, 900], 'power1.inOut');           // a slow push that keeps the frame, compass and both flags inside 1080x1920
  labelIn(S, 'sarsa-pa-t', r2(tB + 0.3)); labelIn(S, 'sarsa-ps-t', r2(tB + 0.45));
  drawArrow(S, 'sarsa-a1', r2(tB + 0.25), 0.8, { silent: true });
  drawArrow(S, 'sarsa-a2', r2(tB + 0.7), 0.7, { silent: true });
  pushBack(S, ['sarsa-sk1', 'sarsa-sk2', 'sarsa-sk3'], ['sarsa-mg1', 'sarsa-mg2', 'sarsa-mg3'], tK, { dir: [-0.85, 0.5], dist: 80, d: 1.0, twist: 8, loss: 0.8, follow: 0.5, silent: true });
  // the column breaks into parts: one runs west, one south-west
  drawArrow(S, 'sarsa-a3', r2(tHit + 1.0), 0.55, { silent: true }); drawArrow(S, 'sarsa-a4', r2(tHit + 1.15), 0.55, { silent: true });
  place(S, 'sarsa-sk2', r2(tHit + 1.1), 0.9, [sx - 215, sy + 14, -10]); place(S, 'sarsa-sk3', r2(tHit + 1.2), 0.9, [sx - 140, sy + 175, -30]);
  loss(S, 'sarsa-sk2', r2(tHit + 1.2), 0.7, 0.5); loss(S, 'sarsa-sk3', r2(tHit + 1.3), 0.7, 0.5);
  whip(S, tB, A, B, 'x', 1);
  kw(S, 'k1', w('रात'), r2(tC - w('रात') - 0.55), 'रात का हमला', { dark: true });
  sfx(S, 'whoosh', r2(tB - 0.1), 0.3);
  sfx(S, 'drum', tB, 0.3, { len: 1.6, fout: 0.5 });

  // ====================================================== C: the flood in the rain, the column on the bank
  const rowsC = denseRanks({ y0: 1650, y1: 1840, k0: 0.55, k1: 0.82, rows: 3, xL: -300, xR: 1380, fit: 0.95 });
  const colC = crowd('sarsa-C', rowsC, { weapon: (j) => (j % 4 === 0 ? 'torch' : 'spear') });
  const C = shot(S, 'C', tC, tD, { cam: [1.0, 540, 1150], layers: [
    [0, `${sky('sarsa-skyC', STORM, -800, 1100)}${cloudBand(12, 300, 9, { rx: 260, h: 120, col: '#0b111f', hi: '#1d2a48' })}${cloudBand(14, 560, 9, { rx: 270, h: 110, col: '#10182a', hi: '#22304e' })}${cloudBand(15, 800, 8, { rx: 280, h: 70, col: '#161f35', hi: '#2a3a5c' })}`],
    [0.15, `${field(41, 1000, '#111a2c', { amp: 16 })}${trees(43, 1030, 0.24, { col: '#131d32', col2: '#1a2740' })}${haze('sarsa-hzC', 900, 1090, '#7a8cae', 0.5)}`],
    [0.55, riverBand('sarsa-rvC', 1020, 1590, { flood: true, foam: 170, pads: 8, n: 60, seed: 11, top: '#3a4660', mid: '#1b212d', deep: '#0b0f17', hi: '#9fb0c8' })],
    [0.85, `${field(51, 1585, '#18211f', { amp: 12 })}${reeds(53, 1610, -700, 1800, 0.8)}`],
    [1, `${field(55, 1640, '#1b2724', { amp: 8 })}${colC}`],
    [1.35, `${rocks(61, [[90, 1940, 1.9], [980, 1960, 2.1]], '#262a36', false)}${reeds(63, 1930, -700, 1800, 1.4, '#09110f')}`],
  ] });
  cam(C, tC, dC, [1.1, 540, 1210], 'none');
  truck(C, tC, dC, -90, 0, 'none');
  S.J(`flick('#sarsa-C', ${tC}, ${dC}); move('#sarsa-rvC-f', ${tC}, ${dC}, { x: 0 }, { x: -420 }, 'none'); move('#sarsa-rvC-r', ${tC}, ${dC}, { x: 0 }, { x: -240 }, 'none');`);
  gust(S, tC);
  title(S, 't2', r2(tC + 0.05), r2(dC - 0.12), 'उफनती नदी', { top: 300, size: 100 });
  sfx(S, 'whoosh', r2(tC - 0.4), 0.3);
  sfx(S, 'stormBed', r2(tC - 0.1), 0.34, { len: 3.2, fin: 0.3, fout: 0.8 });

  // ====================================================== D: men and shields in the current
  const kD = [0.8, 0.74, 0.68, 0.62, 0.56, 0.5], xD = [140, 339, 522, 690, 842, 979], yD = [1500, 1438, 1376, 1314, 1252, 1190];
  const shoulderF = (i) => [xD[i] + 44 * kD[i], yD[i] - 170 * kD[i]], shoulderR = (i) => [xD[i] - 44 * kD[i], yD[i] - 170 * kD[i]];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const poseR = kD.map((_, i) => (i < kD.length - 1 ? armTo(...shoulderF(i), ...mid(shoulderF(i), shoulderR(i + 1))) : -90));
  const poseL = kD.map((_, i) => (i > 0 ? armTo(...shoulderR(i), ...mid(shoulderR(i), shoulderF(i - 1))) : 12));
  const wake = (id, x, y, k) => {
    const top = `M${r1(x - 98 * k)},${r1(y - 92 * k)} q${r1(25 * k)},${r1(-12 * k)} ${r1(49 * k)},0 t${r1(49 * k)},0 t${r1(49 * k)},0 t${r1(49 * k)},0`;
    return `<g id="${id}"><linearGradient id="${id}-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232c3c" stop-opacity="0.97"/><stop offset="0.6" stop-color="#1e2736" stop-opacity="0.9"/><stop offset="1" stop-color="#1a2230" stop-opacity="0.35"/></linearGradient><path d="${top} L${r1(x + 98 * k)},${r1(y + 12)} L${r1(x - 98 * k)},${r1(y + 12)} Z" fill="url(#${id}-g)"/><path d="${top}" fill="none" stroke="#eef4fb" stroke-width="${r1(6 * k)}" stroke-linecap="round" opacity="0.85"/>
      <ellipse cx="${r1(x - 70 * k)}" cy="${r1(y - 84 * k)}" rx="${r1(46 * k)}" ry="${r1(9 * k)}" fill="#f2f6fb" opacity="0.7"/><ellipse cx="${r1(x + 64 * k)}" cy="${r1(y - 76 * k)}" rx="${r1(38 * k)}" ry="${r1(8 * k)}" fill="#f2f6fb" opacity="0.6"/></g>`;
  };
  let chain = '';
  for (let i = kD.length - 1; i >= 0; i--) chain += `<g id="sarsa-D-g${i}">${sikh(`sarsa-D-m${i}`, xD[i], yD[i], kD[i], 'none', i + 1, false, { pose: poseR[i], poseL: poseL[i], noShadow: true })}</g>${wake(`sarsa-D-w${i}`, xD[i], yD[i], kD[i])}`;
  const D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 1250], layers: [
    [0, `${sky('sarsa-skyD', STORM, -800, 1100)}${cloudBand(22, 320, 9, { rx: 260, h: 120, col: '#0b111f', hi: '#1d2a48' })}${cloudBand(24, 600, 9, { rx: 270, h: 100, col: '#10182a', hi: '#22304e' })}${cloudBand(25, 800, 8, { rx: 280, h: 60, col: '#161f35', hi: '#2a3a5c' })}`],
    [0.3, `${field(71, 880, '#111a2c', { amp: 14 })}${trees(73, 905, 0.2, { col: '#131d32', col2: '#1a2740' })}${haze('sarsa-hzD', 800, 960, '#7a8cae', 0.5)}`],
    [0.6, riverBand('sarsa-rvD', 900, 1900, { flood: true, foam: 280, pads: 14, n: 70, seed: 17, top: '#46526a', mid: '#222b3a', deep: '#0d121c', hi: '#b0bfd6' })],
    [1, `${chain}`],
    [1.3, `${dhal('sarsa-D-sh', 300, 1660, 2.2)}${turbanFloat('sarsa-D-tb', 820, 1610, 1.8, '#2a4a8a')}${glints(S, [[180, 1560, 1.3], [560, 1700, 1.5], [900, 1740, 1.4], [420, 1480, 1.1]], tD, tE)}`],
  ] });
  cam(D, tD, dD, [1.28, 520, 1370], 'power2.inOut');
  const tSw = w('बह');                                        // 7.75: the far ones are carried off
  S.J(`move('#sarsa-rvD-f', ${tD}, ${dD}, { x: 0 }, { x: -520 }, 'none'); move('#sarsa-rvD-r', ${tD}, ${dD}, { x: 0 }, { x: -300 }, 'none');
    arms('#sarsa-D-m3', ${r2(tSw + 0.1)}, 0, ${r1(8 - poseR[3])}, 0.3); arms('#sarsa-D-m2', ${r2(tSw + 0.2)}, 0, ${r1(8 - poseR[2])}, 0.3);
    move('#sarsa-D-g4', ${r2(tSw - 0.05)}, 0.55, { x: 0, y: 0, opacity: 1 }, { x: -240, y: 70, opacity: 0 }, 'power1.in'); move('#sarsa-D-g5', ${r2(tSw + 0.1)}, 0.55, { x: 0, y: 0, opacity: 1 }, { x: -300, y: 60, opacity: 0 }, 'power1.in');
    move('#sarsa-D-w4', ${r2(tSw + 0.3)}, 0.3, { opacity: 1 }, { opacity: 0 }); move('#sarsa-D-w5', ${r2(tSw + 0.4)}, 0.3, { opacity: 1 }, { opacity: 0 });
    rot('#sarsa-D-sh', ${tD}, 0, 210, ${dD}, 'sine.inOut'); move('#sarsa-D-sh-mv', ${tD}, ${dD}, { x: 280, y: 0 }, { x: -140, y: 40 }, 'sine.inOut');
    tl.set('#sarsa-D-tb-mv', { opacity: 0 }, 0); tl.set('#sarsa-D-tb-mv', { opacity: 1 }, ${r2(tSw + 0.3)});
    rot('#sarsa-D-tb', ${r2(tSw + 0.3)}, -30, 160, ${r2(tE - tSw - 0.3)}, 'sine.inOut'); move('#sarsa-D-tb-mv', ${r2(tSw + 0.3)}, ${r2(tE - tSw - 0.3)}, { x: 120, y: -40 }, { x: -260, y: 20 }, 'power1.out');
    bob('#sarsa-D-g0', ${tD}, ${dD}, 5, 0.37); bob('#sarsa-D-g1', ${tD}, ${dD}, 5, 0.41);`);
  whip(S, tD, C, D, 'x', -1);
  kw(S, 'k2', w('कई'), r2(tE - w('कई') - 0.1), 'कई सिख बह गए', { top: 300, size: 68 });
  sfx(S, 'whoosh', r2(tD - 0.1), 0.3);
  sfx(S, 'deep', r2(tSw - 0.1), 0.35);

  // ====================================================== E: the party round its lamps; the Nishan Sahib held up beside them
  const slabY = 1650, topY = slabY - 44;
  // the two behind the lamps hold a cloak up over them with both raised hands (pose -150: the hand ends at (84, -239) of the rig), the rain stays off the flames
  const party = [
    sikh('sarsa-E-b0', 410, 1580, 0.92, 'none', 1, false, { pose: -150, poseL: 20 }), sikh('sarsa-E-b1', 590, 1580, 0.92, 'none', 3, true, { pose: -150, poseL: 20 }),
  ].join('');
  const cloth = heldCloth('sarsa-E-cloth', 500, 1360, 190, 66);
  const sides = [
    sikh('sarsa-E-s0', 190, 1612, 0.95, 'none', 4, false, { pose: -80, poseL: 18 }), sikh('sarsa-E-s1', 285, 1660, 1.0, 'none', 0, false, { pose: -85, poseL: 16 }),
    sikh('sarsa-E-s2', 738, 1660, 1.0, 'none', 2, true, { pose: -85, poseL: 16 }),
  ].join('');
  const bearerE = sikh('sarsa-E-s3', 855, 1632, 1.05, 'none', 3, true, { pose: 8 });
  const E = shot(S, 'E', tE, tF, { cam: [1.0, 540, 1300], layers: [
    [0, `${sky('sarsa-skyE', ['#08101f', '#142040', '#27375e'], -800, 1050)}${stars(120, 43, 900)}${cloudBand(31, 360, 8, { rx: 230, h: 90 })}${cloudBand(33, 700, 8, { rx: 260, h: 60, col: '#101a30', hi: '#1e2c4e' })}`],
    [0.2, peaks(81, 1030, { hMin: 70, hMax: 170, n: 13, rock: '#101a32', shade: '#0b1326', line: 0, valley: 30 })],
    [0.35, `${field(83, 1030, '#0e1830', { amp: 16 })}${trees(85, 1062, 0.24)}${haze('sarsa-hzE', 950, 1090, '#6a82b4', 0.33)}`],
    [0.55, `${riverBand('sarsa-rvE', 1060, 1400, { seed: 21, flood: true, foam: 50, pads: 4, n: 70, top: '#2a4068', mid: '#142339', deep: '#0a1426', hi: '#7fa0cc' })}${glints(S, [[300, 1180, 1], [640, 1260, 1.2], [880, 1190, 1], [470, 1340, 1.3]], tE, tF)}`],
    [0.85, `${field(87, 1395, '#16221f', { amp: 14 })}${reeds(89, 1420, -700, 1800, 0.7)}`],
    [1, `${field(91, 1500, '#1c2a24', { amp: 8 })}<circle cx="500" cy="1560" r="340" fill="url(#lampG)" opacity="0.5"/>${cloth}${party}${stoneSlab('sarsa-E-slab', 500, slabY, 240, 44)}${coveredLamp('sarsa-E-cl', 500, topY - 4, 1.5)}${lamp(412, topY - 4, 1.35)}${lamp(588, topY - 4, 1.35)}${sides}${nishanSahib('sarsa-nsE', 855 - 33 * 1.05, 1632, 0.95)}${bearerE}`],
    [1.3, `${reeds(95, 1945, -700, 1800, 1.4, '#09110f')}${rocks(97, [[60, 1960, 1.6]], '#262a36', false)}`],
  ] });
  cam(E, tE, dE, [1.15, 560, 1400], 'power1.inOut');
  S.J(`flick('#sarsa-E', ${tE}, ${dE}); wave('#sarsa-nsE-flag', ${tE}, ${dE}, 6); tl.fromTo('#sarsa-E .lmp', { opacity: 0.78 }, { opacity: 1, duration: 0.3, yoyo: true, repeat: ${Math.floor(dE / 0.3)}, ease: 'sine.inOut', immediateRender: false }, ${tE});
    move('#sarsa-rvE-r', ${tE}, ${dE}, { x: 0 }, { x: -120 }, 'none'); move('#sarsa-rvE-f', ${tE}, ${dE}, { x: 0 }, { x: -160 }, 'none');`);
  fog(S, tE, 560, 1180, '#7f93b8');
  kw(S, 'k3', r2(w('माता') - 0.25), r2(tF - w('माता') - 0.15), 'माता और दो छोटे साहिबज़ादे', { top: 300, size: 58 });
  sfx(S, 'bell', r2(tE + 0.2), 0.3, { len: 3.0, fout: 1.0 });
  sfx(S, 'swell', w('माता'), 0.3);

  // ====================================================== F: the fork, the lamps one way and the torches the other
  const hand = (x, y, k) => [r1(x - 121 * k), r1(y - 149 * k)];     // a forward arm (pose -75), facing left
  const px = [470, 556, 642, 728, 814, 900], py = [1706, 1730, 1704, 1732, 1706, 1730], pk = [0.84, 0.88, 0.84, 0.88, 0.84, 0.88];
  const bearers = px.map((x, i) => sikh(`sarsa-F-p${i}`, x, py[i], pk[i], 'none', i + 2, true, { pose: -75, poseL: 14 })).join('');
  const lamps = [[0, 'c'], [2, 's'], [4, 's']].map(([i, kind]) => { const [hx, hy] = hand(px[i], py[i], pk[i]); return kind === 'c' ? coveredLamp(`sarsa-F-cl`, hx, hy + 8, 0.9) : lamp(hx, hy + 8, 0.95); }).join('');
  const colx = [690, 722, 754, 786, 818];
  const farCol = colx.map((x, i) => `<circle cx="${x + 8}" cy="${1012 - 0.3 * 150}" r="48" fill="url(#lampG)" opacity="0.85"/>${sikh(`sarsa-F-c${i}`, x, 1012, 0.3, 'torch', i, false)}`).join('');
  const F = shot(S, 'F', tF, S.dur, { cam: [1.0, 540, 960], layers: [
    [0, `${sky('sarsa-skyF', ['#050a18', '#101c3a', '#2a3c64'], -800, 1050)}${stars(280, 47, 1000)}${glints(S, [[140, 380, 0.5], [820, 300, 0.4], [960, 560, 0.5], [430, 220, 0.4], [640, 700, 0.35], [260, 760, 0.4]], tF)}`],
    [0.2, peaks(101, 1000, { hMin: 70, hMax: 170, n: 13, rock: '#101a32', shade: '#0b1326', line: 0, valley: 30 })],
    [0.3, `${field(103, 1002, '#0e1830', { amp: 10 })}${trees(105, 1008, 0.24, { x0: -700, x1: 640 })}${trees(107, 1008, 0.24, { x0: 980, x1: 1800 })}${haze('sarsa-hzF', 920, 1060, '#6a82b4', 0.33)}<g id="sarsa-F-col">${farCol}</g>`],
    [0.55, `${riverBand('sarsa-rvF', 1010, 1400, { seed: 25, flood: true, foam: 40, pads: 3, n: 60, top: '#2a4068', mid: '#142339', deep: '#0a1426', hi: '#7fa0cc' })}${glints(S, [[300, 1170, 1], [560, 1230, 1.2], [880, 1190, 1]], tF)}`],
    [0.85, `${field(109, 1395, '#16221f', { amp: 12 })}${reeds(111, 1420, -700, 1800, 0.7)}`],
    [1, `${field(113, 1470, '#1b2823', { amp: 8 })}<path d="M680,1980 C690,1880 700,1800 700,1740" fill="none" stroke="#2d3f37" stroke-width="86" stroke-linecap="round" opacity="0.8"/><path d="M700,1740 C500,1735 250,1722 -120,1700" fill="none" stroke="#2d3f37" stroke-width="70" stroke-linecap="round" opacity="0.8"/><path d="M700,1740 C790,1650 850,1520 885,1420" fill="none" stroke="#2d3f37" stroke-width="56" stroke-linecap="round" opacity="0.8"/><g id="sarsa-F-pty">${bearers}${lamps}</g>`],
    [1.3, reeds(115, 1950, -700, 1800, 1.4, '#09110f')],
  ] });
  truckSet(F, 0, 260);
  truck(F, tF, dF, 0, -260, 'power1.inOut');
  S.J(`flick('#sarsa-F', ${tF}, ${dF}); move('#sarsa-rvF-r', ${tF}, ${dF}, { x: 0 }, { x: -100 }, 'none');
    ${px.map((_, i) => `jog('#sarsa-F-p${i}', ${r2(tF + 0.25 + i * 0.03)}, ${r2(dF - 0.5)}, 0.42);`).join(' ')}
    move('#sarsa-F-pty', ${r2(tF + 0.25)}, ${r2(dF - 0.5)}, { x: 0 }, { x: -330 }, 'none');
    ${colx.map((_, i) => `jog('#sarsa-F-c${i}', ${r2(tF + 0.25 + i * 0.04)}, ${r2(dF - 0.5)}, 0.3);`).join(' ')}
    move('#sarsa-F-col', ${r2(tF + 0.25)}, ${r2(dF - 0.5)}, { x: 0 }, { x: 170 }, 'none');`);
  whip(S, tF, E, F, 'y', 1);
  title(S, 't3', r2(w('बिछड़') - 0.05), r2(S.dur - w('बिछड़') - 0.25), 'बिछड़ गए', { top: 300, size: 110 });
  sfx(S, 'whoosh', r2(tF - 0.1), 0.3);
  sfx(S, 'deep', tF, 0.3);

  scenes.push(S);
}
