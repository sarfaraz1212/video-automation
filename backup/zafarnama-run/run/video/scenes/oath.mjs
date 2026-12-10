// oath: Anandpur Sahib besieged (1704); the supplies run out; the besiegers swear on the Quran and the cow; the fort is left; the oath breaks.
// The Guru is never drawn: the Nishan Sahib stands for him (shots A and I). No figure of the Guru, the Sahibzade or the Panj Pyare anywhere.
import {
  sky, peaks, field, man, PAL, P, shot, cam, truck, whip, gust, fog, title, r1, r2, r3,
  sun, moon, stars, cloudBank, deodar, rocks, jawan, sawar, banner, nishanSahib, denseRanks, tent, sack, lamp, campfire,
  puff, glow, glints, shake, sparks, ik, SH, rng, akaliHillFort, akaliThrong, akaliSeed, rays,
} from '../kit.mjs';
import { monthWheel, archer, emptySack, shakeSack, barrel, oathTable, splitSeal, SEAL_AT } from '../new/oath.mjs';

// ------------------------------------------------------------------ people: one palette per side, for the soldiers and the toons
// jawan('dogra') is the neutral muted-coat soldier with a pagri; each side gets its own colours (Sikhs blue and saffron, the Mughal
// side green with white turbans, the hill rajas maroon with saffron pagris).
const SIDE = {
  sikh: { coat: ['#2a4a9a', '#1f3a7a', '#3a5aaa'], cap: ['#2a4a9a', '#f0902a', '#1f3a7a'] },
  mughal: { coat: ['#2e5a3a', '#3a6a4a', '#27503a'], cap: ['#ece6d8', '#d8d0bc', '#f2ece0'] },
  hill: { coat: ['#8a3a2a', '#6a3a2a', '#9a4a22'], cap: ['#f0962a', '#c8501a', '#e8c040'] },
};
const soldier = (id, x, y, k, flip, side, weapon, i = 0, o = {}) => jawan(id, x, y, k, flip, 'dogra', weapon, { coat: SIDE[side].coat[i % 3], capCol: SIDE[side].cap[(i * 5 + 2) % 3], ...o });
// rows from denseRanks: [y, k, x0, n, dx]; mk(id, x, y, k, rowIndex, i) draws one man; back rows first
const ranks = (pre, rows, mk) => rows.map(([y, k, x0, n, dx], ri) => { let s = ''; for (let i = 0; i < n; i++) s += mk(`${pre}${ri}-${i}`, r1(x0 + i * dx), y, k, ri, i); return s; }).join('');

const SIKH = { ...PAL.envoy, cloth: '#2a4a8a', clothSh: '#1f3a6a', border: '#e0b040', torso: '#2a4a8a', sleeve: '#2a4a8a', legs: '#efe6d0', belt: '#f0902a',
  crown: '#2a4a9a', crownSh: '#1f3478', hw: 'pagriPlain', beard: '#1d1410', beardHi: '#3a3030', beardType: 'full', stache: 'plain', stacheCol: '#1d1410' };
const SIKH2 = { ...SIKH, cloth: '#e8e0cc', clothSh: '#cfc4a8', torso: '#e8e0cc', sleeve: '#e8e0cc', crown: '#f0902a', crownSh: '#c8701a', belt: '#2a4a8a', border: '#2a4a8a' };
const HILLCH = { ...PAL.envoy };
const MUGH = { ...PAL.ghazi, robe: '#2e4a3a', cloth: '#2e4a3a', clothSh: '#1f3428', sleeve: '#2e4a3a', crown: '#ece6d8', crownSh: '#c8c0b0', kulla: '#7a2a2a', beard: '#2a1e18', beardType: 'trim' };

// ------------------------------------------------------------------ small drawings
// a flame group that carries class "fl" itself (campfire's <id>-f): flicker it for d seconds
const flameFlick = (sel, t, d) => `tl.fromTo('${sel}', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1.08,0.86)' }, duration: 0.13, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(d / 0.13))}, immediateRender: false }, ${r2(t)});`;
const bird = (id, x, y, s = 1, col = '#2a2430') => `<g transform="translate(${x},${y}) scale(${s})"><g id="${id}"><path d="M-24,3 Q-12,-15 0,0 Q12,-15 24,3" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/></g></g>`;
// soft flat clouds (a few overlapping ellipses, no outline): n clouds scattered over x0..x1, y0..y1
const softClouds = (seed, x0, x1, y0, y1, n, col, hi, op = 0.6) => {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) {
    const cx = r1(x0 + R() * (x1 - x0)), cy = r1(y0 + R() * (y1 - y0)), rx = r1(140 + R() * 240), ry = r1(16 + R() * 20);
    s += `<g opacity="${op}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${col}"/><ellipse cx="${r1(cx - rx * 0.28)}" cy="${r1(cy - ry * 0.55)}" rx="${r1(rx * 0.55)}" ry="${r1(ry * 0.9)}" fill="${hi}"/><ellipse cx="${r1(cx + rx * 0.4)}" cy="${r1(cy + ry * 0.15)}" rx="${r1(rx * 0.6)}" ry="${r1(ry * 0.8)}" fill="${col}"/></g>`;
  }
  return s;
};
// rolling hills (smooth, never pointed): the crest wanders about `base - h`; a lighter rim along the top and a shaded foot
const hills = (seed, base, h, fill, rim, o = {}) => {
  const R = rng(seed), step = o.step || 170, x0 = -900, x1 = 2000, ph = R() * 6, pts = [];
  for (let x = x0; x <= x1; x += step) pts.push([x, r1(base - h * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(ph + x * 0.0039 + R() * 1.1))))]);
  let top = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [px, py] = pts[i - 1], [qx, qy] = pts[i]; top += ` C${r1(px + step / 2)},${py} ${r1(qx - step / 2)},${qy} ${qx},${qy}`; }
  const body = `${top} L${x1},${base + 2600} L${x0},${base + 2600} Z`;
  return `<path d="${body}" fill="${fill}"/><path d="${body}" fill="${o.shade || 'rgba(20,16,40,0.18)'}" transform="translate(0,${o.drop || 70})"/><path d="${top}" fill="none" stroke="${rim}" stroke-width="7" opacity="0.55"/>`;
};
const mist = (id, x, y, w, op = 0.4) => `<ellipse id="${id}" cx="${x}" cy="${y}" rx="${w}" ry="${r1(w * 0.14)}" fill="url(#smokeG)" opacity="${op}"/>`;
// a winding road: the centre line pts [[x, y], ...] (top to bottom) with a half-width that grows from w0 to w1
const road = (pts, w0, w1, fill, edge) => {
  const L = [], Rr = [];
  pts.forEach(([x, y], i) => { const w = w0 + (w1 - w0) * (i / (pts.length - 1)); L.push([r1(x - w), y]); Rr.push([r1(x + w), y]); });
  const d = `M${L.map((p) => p.join(',')).join(' L')} L${Rr.reverse().map((p) => p.join(',')).join(' L')} Z`;
  return `<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="6" stroke-linejoin="round"/>`;
};
// grass tufts and bushes scattered on a ground band (x0..x1, y0..y1), deterministic
const scrub = (seed, n, x0, x1, y0, y1, cols = ['#4a5a30', '#5a6a38', '#3e4a2a'], k = 1) => {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const x = r1(x0 + R() * (x1 - x0)), y = r1(y0 + R() * (y1 - y0)), r = r1((14 + R() * 22) * k * (0.6 + 0.8 * (y - y0) / (y1 - y0 + 1)));
    s += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r1(r * 0.62)}" fill="${cols[i % cols.length]}" stroke="rgba(24,14,8,.4)" stroke-width="3"/>`; }
  return s;
};
// grass tufts: a few curved blades on a small ground shadow, scattered over x0..x1, y0..y1 (bigger lower down)
const tufts = (seed, n, x0, x1, y0, y1, cols = ['#4a5e2a', '#6a7e3a', '#3a4c22'], k = 1) => {
  const R = rng(seed); let s = '';
  const blades = 'M-20,0 Q-26,-22 -34,-38 M-9,0 Q-12,-26 -14,-46 M2,0 Q4,-30 12,-50 M13,0 Q20,-24 30,-40 M22,0 Q28,-14 38,-24';
  for (let i = 0; i < n; i++) {
    const x = r1(x0 + R() * (x1 - x0)), y = r1(y0 + R() * (y1 - y0)), z = (0.6 + 0.9 * (y - y0) / (y1 - y0 + 1)) * k, c = cols[i % cols.length];
    s += `<g transform="translate(${x},${y}) scale(${r2(z)})"><ellipse cx="0" cy="3" rx="30" ry="7" fill="rgba(20,14,6,.35)"/><path d="${blades}" fill="none" stroke="#1c1a0c" stroke-width="10" stroke-linecap="round"/><path d="${blades}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/></g>`;
  }
  return s;
};
// a small goat (id on the outer group so it can be bobbed): x, y on the ground, scale k, body colour
const goat = (id, x, y, k, col) => `<g id="${id}"><g transform="translate(${x},${y}) scale(${k})"><ellipse cx="0" cy="4" rx="28" ry="7" fill="rgba(20,14,6,.4)"/><path d="M-16,-6 l0,10 M-4,-6 l0,10 M12,-6 l0,10 M24,-6 l0,10" stroke="#2b1a14" stroke-width="5" stroke-linecap="round"/><ellipse cx="0" cy="-22" rx="30" ry="18" fill="${col}" stroke="#2b1a14" stroke-width="4"/><circle cx="-30" cy="-34" r="11" fill="${col}" stroke="#2b1a14" stroke-width="4"/><path d="M-36,-44 l-4,-14 M-28,-44 l2,-14" stroke="#2b1a14" stroke-width="4" stroke-linecap="round"/></g></g>`;
// stone blocks of a wall face (x0, y0, w, h), with a mortar course pattern
const stoneFace = (x0, y0, w, h, base, mortar, seed = 3, bw = 96, bh = 52) => {
  const R = rng(seed); let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${base}"/>`;
  for (let r = 0, yy = y0; yy < y0 + h; r++, yy += bh) {
    for (let xx = x0 - (r % 2) * bw / 2; xx < x0 + w; xx += bw) { const a = r1(0.05 + R() * 0.12); s += `<rect x="${r1(xx + 2)}" y="${r1(yy + 2)}" width="${bw - 4}" height="${bh - 4}" rx="5" fill="${R() < 0.5 ? 'rgba(255,240,210,' + a + ')' : 'rgba(10,6,2,' + a + ')'}"/>`; }
    s += `<path d="M${x0},${yy} L${x0 + w},${yy}" stroke="${mortar}" stroke-width="4" opacity="0.7"/>`;
  }
  return s;
};
const merlons = (x0, x1, y, w, h, gap, col, edge = '#2b1a14') => { let s = ''; for (let x = x0; x + w <= x1; x += w + gap) s += `<path d="M${x},${y} L${x},${y - h + 14} Q${x + w / 2},${y - h - 6} ${x + w},${y - h + 14} L${x + w},${y} Z" fill="${col}" stroke="${edge}" stroke-width="4" stroke-linejoin="round"/>`; return s; };

export default function ({ open, sfx, scenes, RIVERS }) {
  const [S, w] = open('oath');
  akaliSeed(7);
  let A, B, C, D, E, F, G, H, I, J;                    // the shots, so each transition can name both of its shots
  // ---- shot times: always from the words of the line
  const tB = r2(w('महीनों') - 0.2), tC = r2(w('उसे') - 0.2), tD = r2(w('रसद') - 0.1), tE = r2(w('ख़त्म') - 0.15), tF = r2(w('तब') - 0.1);
  const tG = r2(w('क़ुरान') - 0.1), tH = r2(w('सुरक्षित') - 0.1), tI = r2(w('गुरु', 2) - 0.2), tJ = r2(w('और', 4) - 0.2);
  // the night look (shot I): the fort and the hills darkened and cooled
  S.defs += `<filter id="oath-night" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.34 0 0 0 0.02  0 0.4 0 0 0.03  0 0 0.64 0 0.1  0 0 0 1 0"/></filter>`;
  S.defs += `<filter id="oath-dim" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.8 0 0 0 0  0 0.78 0 0 0  0 0 0.74 0 0  0 0 0 1 0"/></filter>`;

  // ================================================================== A: the fort on its hill at dawn (crane up)
  {
    const FX = 540, FY = 1296, FS = 0.78;
    // the hill: the crest hides the foot of the fort's mound; the slope falls to both sides and runs on below the frame
    const hillPath = 'M-900,1900 L-900,1780 Q-420,1700 -230,1620 Q-150,1540 -60,1440 Q-10,1340 70,1320 L1010,1320 Q1090,1340 1140,1440 Q1230,1540 1310,1620 Q1500,1700 1980,1780 L1980,2700 L-900,2700 Z';
    const hill = `<defs><linearGradient id="oath-hgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0.3"/><stop offset="0.35" stop-color="#6a7a3a" stop-opacity="0"/><stop offset="1" stop-color="#10180c" stop-opacity="0.55"/></linearGradient></defs>
      <path d="${hillPath}" fill="#74704a" stroke="#2b1a14" stroke-width="5"/><path d="${hillPath}" fill="url(#oath-hgA)"/>
      <path d="M70,1320 L1010,1320 Q1090,1340 1140,1440 L1100,1450 Q1050,1380 990,1352 L90,1352 Q30,1380 -20,1450 L-60,1440 Q-10,1340 70,1320 Z" fill="#a49c68" opacity="0.65"/>
      ${rocks(17, [[70, 1470, 0.7], [1010, 1470, 0.7], [-30, 1580, 0.9], [1110, 1590, 0.95], [-190, 1670, 1.0], [1270, 1670, 1.0]], '#6a5e4c', false)}
      ${road([[540, 1318], [505, 1388], [600, 1480], [455, 1600], [640, 1770], [470, 1980], [580, 2300]], 34, 150, '#b8a272', '#6a5a3a')}
      ${scrub(5, 26, -500, 1560, 1420, 2200, ['#566a34', '#6a7a3e', '#445a2a'], 1.1)}
      ${tufts(33, 46, -300, 1380, 1440, 2250)}
      ${rocks(29, [[250, 1560, 0.55], [820, 1600, 0.6], [150, 1760, 0.8], [900, 1830, 0.85], [330, 1980, 1.0], [800, 2060, 1.1], [60, 2120, 1.2]], '#6a5e4c', false)}
      ${[[130, 1500], [990, 1520], [210, 1860], [880, 1930], [420, 2120], [700, 2200]].map(([x, y], i) => [0, 1, 2, 3].map((j) => `<circle cx="${x + j * 26 - 30}" cy="${y + (j % 2) * 10}" r="${6 + (i % 2) * 2}" fill="${['#f0d070', '#f4f0e0', '#e0a0a0'][(i + j) % 3]}" stroke="rgba(24,14,8,.5)" stroke-width="2"/>`).join('')).join('')}
      ${goat('oath-gtA0', 150, 1700, 1, '#e8e0cc')}${goat('oath-gtA1', 920, 1980, 1.25, '#6a5040')}
      <g id="oath-wkA0">${soldier('oath-wkA0-j', 700, 1720, 0.3, false, 'sikh', 'spear', 1)}</g><g id="oath-wkA1">${soldier('oath-wkA1-j', 380, 1900, 0.38, true, 'sikh', 'sword', 2)}</g>`;
    const sent = [-285, -215, -150, -90, 90, 150, 215, 285].map((lx, i) => {
      const id = `oath-sA${i}`, x = r1(FX + lx * FS), y = r1(FY - 223 * FS);
      return `<g id="${id}">${soldier(`${id}-j`, x, y, 0.19, i % 2 === 0, 'sikh', i % 3 === 0 ? 'spear' : 'sword', i)}</g>`;
    }).join('');
    const birds = [[430, 700, 1.1], [610, 640, 0.9], [700, 760, 1.0], [360, 800, 0.8], [780, 690, 0.8]].map(([x, y, s], i) => bird(`oath-bdA${i}`, x, y, s)).join('');
    A = shot(S, 'A', 0, tB, { cam: [1.0, 540, 1300], layers: [
      [0, `${sky('oath-skyA', ['#26386a', '#8a7aa0', '#f2b888', '#f8dca8'])}${sun(770, 1160, 96, 'oath-sunA')}
        ${softClouds(5, -200, 1300, 820, 1000, 6, '#f0b8a4', '#f8d4bc', 0.6)}${softClouds(9, -200, 1300, 560, 780, 6, '#c8a0b8', '#e0bcc4', 0.5)}${softClouds(19, -200, 1300, 360, 520, 4, '#9a8ab4', '#b8a4c4', 0.4)}${birds}`],
      [0.25, `${hills(11, 1250, 190, '#8c86a8', '#c8b4c4', { drop: 60 })}${mist('oath-mistA0', 400, 1250, 700, 0.5)}${mist('oath-mistA1', 900, 1290, 600, 0.45)}`],
      [0.45, `${hills(23, 1370, 150, '#78779a', '#b4a8bc', { drop: 50 })}${deodar(-60, 1390, 0.75)}${deodar(1130, 1380, 0.7)}${deodar(150, 1400, 0.5)}${deodar(960, 1395, 0.5)}${mist('oath-mistA2', 540, 1380, 800, 0.4)}`],
      [0.8, `${hill}${akaliHillFort('oath-fortA', FX, FY, FS)}${sent}${nishanSahib('oath-nsA', FX, 826, 0.62)}`],
      [1.25, `${rocks(41, [[70, 2020, 1.3], [1010, 2060, 1.5], [330, 2140, 0.9]], '#5a4e40', false)}${scrub(9, 14, -100, 1200, 1900, 2200, ['#3a4a24', '#4a5a2c'], 1.6)}
        ${deodar(-30, 2300, 1.9)}${deodar(1120, 2300, 1.7)}${mist('oath-mistA3', 300, 1760, 600, 0.3)}`],
    ] });
    cam(A, 0, tB, [1.3, 540, 1175], 'sine.inOut');
    truck(A, 0, tB, 0, -60, 'sine.inOut');
    S.J(`wave('#oath-nsA-flag', 0, ${tB}, 5, 0.42);
      jog('#oath-wkA0', 0, ${tB}, 0.5, 8); move('#oath-wkA0', 0, ${tB}, { x: 0, y: 0 }, { x: -30, y: -50 }, 'sine.inOut'); jog('#oath-wkA1', 0, ${tB}, 0.5, 8); move('#oath-wkA1', 0, ${tB}, { x: 0, y: 0 }, { x: 40, y: -80 }, 'sine.inOut');
      move('#oath-gtA0', 0, ${tB}, { x: 0 }, { x: 40 }, 'sine.inOut'); move('#oath-gtA1', 0, ${tB}, { x: 0 }, { x: -50 }, 'sine.inOut');`);
    for (let i = 0; i < 8; i++) { const dir = i % 2 === 0 ? 1 : -1; S.J(`jog('#oath-sA${i}', 0, ${tB}, 0.5, 10); move('#oath-sA${i}', 0, ${tB}, { x: 0 }, { x: ${34 * dir} }, 'sine.inOut');`); }
    [[0, 3.6, 70, -24], [0.3, 3.4, -60, -30], [0.1, 3.5, -90, 14], [0.5, 3.3, 80, 10], [0.2, 3.5, -40, -40]].forEach(([t0, d, dx, dy], i) => {
      S.J(`tl.fromTo('#oath-bdA${i}', { scaleY: 1 }, { scaleY: 0.25, duration: 0.2, yoyo: true, repeat: 17, ease: 'sine.inOut', immediateRender: false }, ${t0}); move('#oath-bdA${i}', ${t0}, ${d}, { x: 0, y: 0 }, { x: ${dx}, y: ${dy} }, 'sine.inOut');`);
    });
    [0, 1, 2, 3].forEach((i) => S.J(`move('#oath-mistA${i}', 0, ${tB}, { x: 0 }, { x: ${i % 2 ? -90 : 90} }, 'none');`));
    title(S, 'tA', 0.5, r2(tB - 0.6), 'आनंदपुर साहिब', { top: 300, size: 100 });
    sfx(S, 'horn', 1.8, 0.45, { len: 3.6, fout: 0.9 });
    sfx(S, 'swell', 2.5, 0.35);

    // ================================================================== B: the camps ring the hill; the months pass (truck round)
    const rowsB = denseRanks({ y0: 1500, y1: 1790, k0: 0.44, k1: 0.68, rows: 3, xL: -170, xR: 1250, fit: 1.0 });
    const armyB = ranks('oath-rb', rowsB, (id, x, y, k, ri, i) => { const side = Math.floor((i + ri * 2) / 7) % 2 ? 'hill' : 'mughal'; return soldier(id, x, y, k, false, side, ri === 1 ? 'musket' : 'spear', i); });
    const smallTents = [[140, 1310, 0.36, '#e8dcc0', '#2e6a44'], [420, 1340, 0.3, '#e8c890', '#c8501a'], [690, 1330, 0.32, '#e8dcc0', '#2e6a44'], [960, 1305, 0.38, '#e8c890', '#c8501a'], [250, 1250, 0.24, '#e8dcc0', '#2e6a44'], [840, 1240, 0.26, '#e8c890', '#c8501a'], [30, 1250, 0.26, '#e8c890', '#c8501a'], [1050, 1240, 0.24, '#e8dcc0', '#2e6a44']];
    const campTents = smallTents.map(([x, y, k, c1, c2], i) => tent(x, y, k, c1, c2, i % 2 === 1, '')).join('');
    const smallBanners = [[330, 1330, 0.34, '#2e6a44', '#ece6d8'], [580, 1360, 0.3, '#e8902a', '#f0e6c8'], [820, 1350, 0.34, '#2e6a44', '#ece6d8'], [190, 1340, 0.34, '#8a2a2a', '#f0e6c8']].map(([x, y, k, c1, c2], i) => banner(`oath-bnB${i}`, x, y, k, false, c1, c2)).join('');
    B = shot(S, 'B', tB, tC, { cam: [1.06, 540, 1020], layers: [
      [0, `${sky('oath-skyB', ['#5e6a86', '#9aa0b2', '#d4cec0', '#e6dcc8'])}${softClouds(14, -200, 1300, 700, 900, 6, '#aab0c0', '#c8ccd6', 0.7)}${softClouds(3, -200, 1300, 480, 660, 6, '#9aa2b6', '#bcc2d0', 0.6)}${softClouds(8, -200, 1300, 330, 440, 4, '#8a92a8', '#a8aec0', 0.5)}
        ${monthWheel(S, 'oath-mwB', 880, 700, 6, r2(tB + 0.2), r2(tC - tB - 0.7))}`],
      [0.25, `${hills(31, 1160, 190, '#8a90a8', '#c0c4d4', { drop: 60 })}`],
      [0.55, `<path d="M-700,1700 L-700,1230 Q100,1190 250,1170 Q350,1130 410,1106 L670,1106 Q730,1130 830,1170 Q980,1190 1780,1230 L1780,2700 Z" fill="#8a7a56" stroke="#2b1a14" stroke-width="5"/>
        ${akaliHillFort('oath-fortB', 540, 1098, 0.3)}
        <path d="M-700,1700 L-700,1240 Q100,1200 250,1180 Q350,1140 410,1114 L670,1114 Q730,1140 830,1180 Q980,1200 1780,1240 L1780,2700 Z" fill="#8a7a56"/>
        <path d="M-700,1330 Q200,1290 540,1300 Q900,1290 1780,1330 L1780,2700 L-700,2700 Z" fill="#7e6e4c"/>
        ${nishanSahib('oath-nsB', 540, 1004, 0.2)}
        <g transform="translate(0,1262) scale(0.6) translate(0,-1262)">${akaliThrong(-300, 1900, 1280, 3, 38, '#40302a')}</g>
        ${campTents}${smallBanners}${campfire('oath-cfB0', 300, 1400, 0.26)}${campfire('oath-cfB1', 790, 1385, 0.24)}
        ${[0, 1, 2].map((i) => puff(S, 300, 1360, r2(tB + 0.1 + i * 0.9), 0.7, 1.8, 'smokeG', 4)).join('')}${[0, 1, 2].map((i) => puff(S, 790, 1345, r2(tB + 0.5 + i * 0.9), 0.65, 1.8, 'smokeG', 4)).join('')}
        ${mist('oath-mistB0', 500, 1190, 600, 0.35)}`],
      [1, `${armyB}${tent(40, 1900, 1.1, '#e8dcc0', '#2e6a44', false, '')}${tent(1050, 1930, 1.2, '#e8c890', '#c8501a', true, '')}
        ${banner('oath-bnB4', 190, 1800, 0.74, false, '#2e6a44', '#ece6d8')}${banner('oath-bnB5', 890, 1800, 0.74, true, '#e8902a', '#f0e6c8')}`],
    ] });
    cam(B, tB, r2(tC - tB), [1.16, 540, 1020], 'sine.inOut');
    truck(B, tB, r2(tC - tB), 80, 0, 'sine.inOut');
    S.J(`wave('#oath-bnB0-flag', ${tB}, ${tC - tB}, 5, 0.5); wave('#oath-bnB1-flag', ${tB}, ${tC - tB}, 5, 0.46); wave('#oath-bnB2-flag', ${tB}, ${tC - tB}, 5, 0.52); wave('#oath-bnB3-flag', ${tB}, ${tC - tB}, 5, 0.44); wave('#oath-bnB4-flag', ${tB}, ${tC - tB}, 6, 0.5); wave('#oath-bnB5-flag', ${tB}, ${tC - tB}, 6, 0.47); wave('#oath-nsB-flag', ${tB}, ${tC - tB}, 5, 0.4);
      ${flameFlick('#oath-cfB0-f', tB, tC - tB)} ${flameFlick('#oath-cfB1-f', tB, tC - tB)} move('#oath-mistB0', ${tB}, ${tC - tB}, { x: 0 }, { x: 120 }, 'none');`);
    whip(S, tB, A, B, 'x', 1);
    title(S, 'tB', r2(w('महीनों') + 0.05), r2(tC - w('महीनों') - 0.15), 'महीनों तक घेराबंदी', { top: 300, size: 88 });
    sfx(S, 'whoosh', r2(tB - 0.12), 0.3);
    sfx(S, 'drumBed', tB, 0.3, { len: 3.0, fin: 0.3, fout: 0.6 });
    sfx(S, 'horn', r2(tB + 1.0), 0.3, { len: 2.4, fout: 0.8 });
  }

  // ================================================================== C: from the wall the Sikhs watch the lines close (slow pull back)
  {
    const WALL_TOP = 1440, WALL_BASE = 1700;
    const farHost = (id, y0, dir) => `<g id="${id}"><g transform="translate(0,${y0}) scale(0.5) translate(0,${-y0})">${akaliThrong(-300, 1900, y0, 3, 40, '#3a2c28')}</g></g>`;
    const archerAt = (id, x, y, k, i, flip) => archer(id, x, y, k, flip, 'dogra', { coat: SIDE.sikh.coat[i % 3], capCol: SIDE.sikh.cap[(i * 5 + 2) % 3] });
    const men = [
      // back row (y 1690, k .76), mid row (y 1810, k .88), front row (y 1935, k 1.0): the front row runs past both edges
      ...[[150, 'spear'], [380, 'bow'], [610, 'musket'], [850, 'bow'], [1020, 'spear']].map(([x, wp], i) => [`oath-cB${i}`, x, 1690, 0.76, wp, i + 1, i % 2 === 0]),
      ...[[250, 'musket'], [500, 'bow'], [700, 'point'], [940, 'spear']].map(([x, wp], i) => [`oath-cM${i}`, x, 1810, 0.88, wp, i + 6, i % 2 === 1]),
      ...[[48, 'bow'], [330, 'spear'], [790, 'bow'], [1038, 'spear']].map(([x, wp], i) => [`oath-cF${i}`, x, 1935, 1.0, wp, i + 10, i % 2 === 0]),
    ].map(([id, x, y, k, wp, i, fl]) => `<g id="${id}">${wp === 'bow' ? archerAt(`${id}-j`, x, y, k, i, fl) : soldier(`${id}-j`, x, y, k, fl, 'sikh', wp === 'point' ? 'none' : wp, i, wp === 'point' ? { pose: -96 } : {})}</g>`).join('');
    C = shot(S, 'C', tC, tD, { cam: [1.26, 540, 1250], layers: [
      [0, `${sky('oath-skyC', ['#6a7490', '#a0a6b8', '#d4ccbe', '#e0d6c0'])}${softClouds(22, -200, 1300, 640, 900, 7, '#a4aabc', '#c8ccd6', 0.7)}${softClouds(8, -200, 1300, 400, 600, 6, '#98a0b4', '#bcc2d0', 0.6)}`],
      [0.3, `${hills(52, 1110, 170, '#8a90a8', '#c0c4d4', { drop: 55 })}`],
      [0.55, `<path d="M-700,1090 Q200,1050 540,1062 Q900,1050 1780,1090 L1780,2700 L-700,2700 Z" fill="#8e7e58"/>
        <path d="M-700,1160 Q300,1120 560,1136 Q900,1120 1780,1160 L1780,2700 L-700,2700 Z" fill="#847450"/>
        ${scrub(61, 16, -300, 1400, 1180, 1400, ['#6a7a40', '#5a6a34'], 0.9)}
        <g id="oath-hostL">${farHost('oath-hl', 1190)}</g><g id="oath-hostR">${farHost('oath-hr', 1262)}</g>
        ${[[200, 1200, 0.38, '#2e6a44'], [330, 1250, 0.4, '#e8902a'], [570, 1215, 0.36, '#2e6a44'], [700, 1255, 0.4, '#8a2a2a'], [830, 1205, 0.36, '#e8902a']].map(([x, y, k, c], i) => banner(`oath-bnC${i}`, x, y, k, false, c, '#f0e6c8')).join('')}
        ${tent(210, 1330, 0.45, '#e8dcc0', '#2e6a44', false, '')}${tent(530, 1350, 0.42, '#e8c890', '#c8501a', true, '')}${tent(800, 1335, 0.46, '#e8dcc0', '#2e6a44', false, '')}
        ${campfire('oath-cfC0', 440, 1360, 0.22)}${campfire('oath-cfC1', 880, 1345, 0.22)}
        ${[0, 1].map((i) => puff(S, 440, 1320, r2(tC + 0.1 + i * 1.0), 0.6, 1.8, 'smokeG', 4)).join('')}${[0, 1].map((i) => puff(S, 880, 1305, r2(tC + 0.5 + i * 1.0), 0.6, 1.8, 'smokeG', 4)).join('')}`],
      [1, `${stoneFace(-700, WALL_TOP, 2480, WALL_BASE - WALL_TOP, '#a08c6c', '#5a4a34', 4)}
        <rect x="-700" y="${WALL_TOP - 10}" width="2480" height="26" fill="#c4a880" stroke="#2b1a14" stroke-width="5"/>
        ${merlons(-690, 1760, WALL_TOP - 10, 70, 70, 52, '#b49a74')}
        ${[-40, 330, 700, 1070].map((x) => `<path d="M${x},${WALL_TOP + 60} l0,70 q12,16 24,0 l0,-70 q-12,-16 -24,0Z" fill="#2a1a10"/>`).join('')}
        <path d="M-700,${WALL_BASE} L1780,${WALL_BASE} L1780,2700 L-700,2700 Z" fill="#8e7e68" stroke="#2b1a14" stroke-width="5"/>
        ${[0, 1, 2, 3, 4].map((i) => `<path d="M-700,${1760 + i * 90 + i * i * 8} L1780,${1760 + i * 90 + i * i * 8}" stroke="#6a5a46" stroke-width="5" opacity="0.7"/>`).join('')}
        ${men}`],
    ] });
    cam(C, tC, r2(tD - tC), [1.04, 540, 1120], 'sine.inOut');
    S.J(`move('#oath-hostL', ${tC}, ${tD - tC}, { x: -20 }, { x: 40 }, 'sine.inOut'); move('#oath-hostR', ${tC}, ${tD - tC}, { x: 30 }, { x: -40 }, 'sine.inOut');
      ${[0, 1, 2, 3, 4].map((i) => `wave('#oath-bnC${i}-flag', ${tC}, ${tD - tC}, 5, ${0.42 + i * 0.03});`).join(' ')} ${flameFlick('#oath-cfC0-f', tC, tD - tC)} ${flameFlick('#oath-cfC1-f', tC, tD - tC)}
      bob('#oath-cM1', ${r2(tC + 0.7)}, 0.8, 5, 0.3);`);
    gust(S, tC, 1);
    title(S, 'tC', r2(w('उसे') + 0.05), r2(tD - w('उसे') - 0.15), 'चारों ओर घेरा', { top: 300, size: 96 });
    sfx(S, 'whoosh', r2(tC - 0.3), 0.3);
    sfx(S, 'horn', r2(tC + 0.2), 0.3, { len: 2.0, fout: 0.7 });
    sfx(S, 'deep', r2(tC + 0.7), 0.3, { len: 1.5, fout: 0.5 });
  }

  // ================================================================== D: the empty grain store
  {
    const X = 540, Y = 1760, s = 0.8;
    const arms = { R: ik(SH.R, [34, -392], (a, b) => a[0] > b[0]), L: ik(SH.L, [-34, -392], (a, b) => a[0] < b[0]) };
    const flat = (x, y, k, bad, id) => `<g transform="translate(0,${y}) scale(1,0.5) translate(0,${-y})">${sack(x, y, k, bad, id)}</g>`;
    D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 1220], layers: [
      [0, `<rect x="-900" y="-1400" width="2900" height="4200" fill="#2a2018"/>${stoneFace(-700, 300, 2480, 1280, '#4a3c30', '#1e140c', 8, 110, 60)}
        ${[150, 540, 930].map((x) => `<path d="M${x - 150},1580 L${x - 150},1010 Q${x - 150},760 ${x},740 Q${x + 150},760 ${x + 150},1010 L${x + 150},1580 Z" fill="#150e0a" stroke="#6a5642" stroke-width="12"/><path d="M${x - 118},1580 L${x - 118},1020 Q${x - 118},800 ${x},780 Q${x + 118},800 ${x + 118},1020 L${x + 118},1580 Z" fill="#0c0806"/>`).join('')}
        <path d="M-700,1580 L1780,1580 L1780,2700 L-700,2700 Z" fill="#33261c"/>
        ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M-700,${1600 + i * i * 12 + i * 40} L1780,${1600 + i * i * 12 + i * 40}" stroke="#1e140c" stroke-width="5" opacity="0.8"/>`).join('')}
        <ellipse cx="170" cy="1500" rx="460" ry="560" fill="url(#lampG)" opacity="0.5"/><ellipse cx="930" cy="1500" rx="460" ry="560" fill="url(#lampG)" opacity="0.5"/>`],
      [0.9, `${flat(80, 1640, 1.0, true, '')}${flat(250, 1650, 0.9, false, '')}${flat(900, 1640, 1.0, true, '')}${flat(1040, 1660, 0.95, false, '')}${flat(420, 1660, 0.7, true, '')}${flat(690, 1655, 0.75, false, '')}
        <ellipse cx="150" cy="1800" rx="330" ry="70" fill="url(#lampG)" opacity="0.55"/><ellipse cx="930" cy="1810" rx="330" ry="70" fill="url(#lampG)" opacity="0.55"/>
        ${scrub(77, 26, -100, 1200, 1700, 2150, ['#b89a52', '#8a7440', '#a68a4a'], 0.28)}
        <g transform="translate(300,1990)"><ellipse cx="0" cy="8" rx="120" ry="16" fill="rgba(10,6,2,0.4)"/><path d="M-110,-30 Q-100,26 0,30 Q100,26 110,-30 Z" fill="#b87a3a" stroke="#2b1a14" stroke-width="5"/><ellipse cx="0" cy="-30" rx="110" ry="22" fill="#3a2410" stroke="#2b1a14" stroke-width="5"/><ellipse cx="-20" cy="-26" rx="52" ry="9" fill="#8a6a3a" opacity="0.7"/></g>
        ${lamp(150, 1780, 1.6)}${lamp(930, 1790, 1.6)}`],
      [1.1, `${man('oath-pD', SIKH, 'man', 1.86, { X, Y, arms, ex: { e: 'O', m: 'N' } })}
        <g transform="translate(${X},${Y}) scale(${s})">${emptySack(S, 'oath-esD', r2(tD + 0.3), r2(tE - 0.1))}</g>
        ${puff(S, 540, 1750, r2(tD + 0.7), 0.5, 1.0, 'smokeG', 4)}${puff(S, 530, 1755, r2(tD + 1.0), 0.55, 1.0, 'smokeG', 4)}${puff(S, 552, 1750, r2(tD + 1.25), 0.5, 1.0, 'smokeG', 4)}`],
    ] });
    cam(D, tD, r2(tE - tD), [1.6, 540, 1640], 'power2.inOut');
    shakeSack(S, 'oath-esD', 'oath-pD', r2(tD + 0.25), r2(tE - 0.15));
    S.J(`face('#oath-pD', ${r2(tD + 0.9)}, 'C', 'N'); face('#oath-pD', ${r2(tD + 1.05)}, 'O', 'N'); nod('#oath-pD', ${r2(tD + 0.6)}, 0, 7, 0.4, 'sine.inOut');
      tl.fromTo('#oath-D-L1 .lmp', { opacity: 0.8 }, { opacity: 1, duration: 0.14, yoyo: true, repeat: 12, ease: 'sine.inOut', immediateRender: false }, ${tD});`);
    fog(S, tD, 540, 1100, '#d8c8a8');
    title(S, 'tD', r2(w('रसद') + 0.05), r2(tE - w('रसद') - 0.15), 'रसद ख़त्म', { top: 300, size: 104 });
    sfx(S, 'whoosh', r2(tD - 0.2), 0.3);
    sfx(S, 'deep', r2(tD + 0.1), 0.35, { len: 1.5, fout: 0.5 });
  }

  // ================================================================== E: the empty powder store
  {
    const GX = 470, GY = 1830, gs = 0.9;
    const armsG = { R: ik(SH.R, [182, -228], (a, b) => a[1] > b[1]), L: [10, -6] };
    const armsH = { R: ik(SH.R, [175, -400], (a, b) => a[0] > b[0]), L: ik(SH.L, [-175, -400], (a, b) => a[0] < b[0]) };   // both palms open and out: nothing in them
    E = shot(S, 'E', tE, tF, { cam: [1.0, 560, 1200], layers: [
      [0, `<rect x="-900" y="-1400" width="2900" height="4200" fill="#1c1812"/>${stoneFace(-700, 200, 2480, 1400, '#3e3830', '#14100a', 12, 120, 64)}
        ${[-60, 360, 780, 1200].map((x) => `<path d="M${x - 100},1600 L${x - 100},1000 Q${x - 100},760 ${x + 100},700 Q${x + 300},760 ${x + 300},1000 L${x + 300},1600 Z" fill="#100c08" stroke="#5a4a3a" stroke-width="12"/>`).join('')}
        <path d="M-700,300 Q540,-100 1780,300" fill="none" stroke="#5a4a3a" stroke-width="22"/><path d="M-700,520 Q540,120 1780,520" fill="none" stroke="#4a3c2e" stroke-width="16"/>
        <path d="M-700,1600 L1780,1600 L1780,2700 L-700,2700 Z" fill="#2a2018"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M-700,${1620 + i * i * 14 + i * 36} L1780,${1620 + i * i * 14 + i * 36}" stroke="#14100a" stroke-width="5" opacity="0.8"/>`).join('')}
        <ellipse cx="120" cy="1500" rx="480" ry="560" fill="url(#lampG)" opacity="0.55"/>`],
      [0.85, `${[100, 330, 560, 790, 1020].map((x, i) => barrel(`oath-brE${i}`, x, 1650, 1.1, { wood: i % 2 ? '#7a4e28' : '#8a5a2e' })).join('')}${lamp(1010, 1800, 1.5)}`],
      [1.1, `${barrel('oath-brE5', 700, 1830, 2.0)}${barrel('oath-brE6', 1000, 1850, 2.1, { wood: '#7a4e28' })}${lamp(80, 1840, 1.7)}
        ${man('oath-pE', SIKH2, 'man', 2.1, { X: 250, Y: 1700, arms: armsH, ex: { e: 'O', m: 'S' } })}
        ${man('oath-pG', SIKH, 'man', 2.1, { X: GX, Y: GY, arms: armsG, ex: { e: 'O', m: 'N' } })}
        ${puff(S, 660, 1600, r2(tE + 0.4), 0.5, 1.0, 'smokeG', 4)}${puff(S, 650, 1600, r2(tE + 0.8), 0.55, 1.0, 'smokeG', 4)}`],
    ] });
    cam(E, tE, r2(tF - tE), [1.5, 600, 1620], 'power2.in');
    S.J(`tl.fromTo('#oath-pG-RA', { attr: { transform: 'rotate(-7)' } }, { attr: { transform: 'rotate(7)' }, duration: 0.15, yoyo: true, repeat: 5, ease: 'sine.inOut', immediateRender: false }, ${r2(tE + 0.1)});
      swingL('#oath-pG', ${r2(tE + 0.95)}, 0, 135, 0.4, 'back.out(1.6)'); face('#oath-pG', ${r2(tE + 0.95)}, 'O', 'S'); face('#oath-pE', ${r2(tE + 0.5)}, 'C', 'S'); face('#oath-pE', ${r2(tE + 0.62)}, 'O', 'S');
      tl.fromTo('#oath-E-L1 .lmp', { opacity: 0.8 }, { opacity: 1, duration: 0.14, yoyo: true, repeat: 12, ease: 'sine.inOut', immediateRender: false }, ${tE});`);
    whip(S, tE, D, E, 'y', 1);
    title(S, 'tE', r2(w('ख़त्म') + 0.05), r2(tF - w('ख़त्म') - 0.15), 'गोला-बारूद ख़त्म', { top: 300, size: 92 });
    sfx(S, 'whoosh', r2(tE - 0.12), 0.35);
    sfx(S, 'thud', r2(tE + 0.2), 0.3);
    sfx(S, 'thud', r2(tE + 0.5), 0.25);
  }

  // ================================================================== F: the envoys ride up the hill road toward the gate (truck with the riders)
  {
    const road = (pts, w0, w1, fill, edge) => {
      const L = [], Rr = [];
      pts.forEach(([x, y], i) => { const wd = w0 + (w1 - w0) * (i / (pts.length - 1)); L.push([r1(x - wd * 0.7), r1(y + wd * 0.5)]); Rr.push([r1(x + wd * 0.7), r1(y - wd * 0.5)]); });
      return `<path d="M${L.map((p) => p.join(',')).join(' L')} L${Rr.reverse().map((p) => p.join(',')).join(' L')} Z" fill="${fill}" stroke="${edge}" stroke-width="6" stroke-linejoin="round"/>`;
    };
    // the six riders on one diagonal up the road: near and left, far and right
    const riders = [
      ['oath-rF0', 130, 1810, 0.62, 'balti', 'spear', '#f2eee6', true], ['oath-rF1', 390, 1735, 0.57, 'dogra', 'none', '#6a4a2a', true],
      ['oath-rF2', 620, 1660, 0.52, 'balti', 'sword', '#3a2418', false], ['oath-rF3', 810, 1590, 0.47, 'dogra', 'spear', '#f2eee6', true],
      ['oath-rF4', 960, 1535, 0.43, 'balti', 'none', '#6a4a2a', false], ['oath-rF5', 1040, 1490, 0.4, 'dogra', 'sword', '#3a2418', true],
    ];
    const banners = [['oath-bnF0', 0, '#2e6a44', '#ece6d8'], ['oath-bnF1', 1, '#e8902a', '#f0e6c8'], ['oath-bnF4', 4, '#2e6a44', '#ece6d8']];
    const riderSvg = riders.map(([id, x, y, k, type, wp, coat, fl]) => `<g id="${id}">${sawar(`${id}-s`, x, y, k, false, type, wp, coat)}</g>`).join('');
    const bannerSvg = banners.map(([id, ri, c1, c2]) => { const [, x, y, k] = riders[ri]; return `<g id="${id}-w">${banner(id, r1(x + 26 * k), r1(y - 232 * k), r1(k * 0.9), false, c1, c2)}</g>`; }).join('');
    const dust = riders.map(([id, x, y, k], i) => [0, 1].map((j) => puff(S, r1(x - 150 * k), r1(y - 8), r2(tF + 0.05 + j * 0.55 + (i % 3) * 0.12), r1(k * 1.4), 1.0, 'smokeG', 4)).join('')).join('');
    F = shot(S, 'F', tF, tG, { cam: [1.0, 540, 960], layers: [
      [0, `${sky('oath-skyF', ['#a8b2c8', '#d8d4d0', '#f0e2c8', '#f4e8d0'])}${softClouds(31, -200, 1300, 620, 900, 7, '#dcd8d8', '#f4f0ec', 0.7)}${softClouds(32, -200, 1300, 380, 560, 5, '#cdcad4', '#e8e6ee', 0.6)}`],
      [0.25, `${hills(71, 1090, 170, '#9a9eb0', '#d4d4e0', { drop: 55 })}`],
      [0.45, `<path d="M-700,1180 Q200,1130 500,1150 Q800,1120 1780,1170 L1780,2700 L-700,2700 Z" fill="#8c8458"/>
        <g transform="translate(0,1190) scale(0.5) translate(0,-1190)">${akaliThrong(-300, 2400, 1200, 3, 40, '#40302a')}</g>
        ${[[120, 1230, 0.3, '#e8dcc0', '#2e6a44'], [360, 1250, 0.26, '#e8c890', '#c8501a'], [620, 1215, 0.24, '#e8dcc0', '#2e6a44'], [980, 1240, 0.3, '#e8c890', '#c8501a']].map(([x, y, k, c1, c2], i) => tent(x, y, k, c1, c2, i % 2 === 1, '')).join('')}
        ${[[250, 1260], [840, 1250]].map(([x, y], i) => banner(`oath-bnF${5 + i}`, x, y, 0.3, false, i ? '#e8902a' : '#2e6a44', '#ece6d8')).join('')}`],
      [0.7, `<path d="M-700,1500 Q100,1330 600,1170 Q760,1110 880,1100 Q1000,1180 1780,1330 L1780,2700 L-700,2700 Z" fill="#7c7a4c" stroke="#2b1a14" stroke-width="5"/>
        <path d="M-700,1560 Q100,1390 600,1230 Q800,1170 900,1160 Q1100,1230 1780,1400 L1780,2700 L-700,2700 Z" fill="#8a8658"/>
        ${akaliHillFort('oath-fortF', 900, 1106, 0.26)}${nishanSahib('oath-nsF', 900, 1000, 0.16)}
        ${road([[-120, 1960], [200, 1800], [520, 1660], [740, 1480], [880, 1330], [905, 1190]], 330, 30, '#bca878', '#6a5a3a')}
        ${scrub(81, 22, -400, 1500, 1500, 2300, ['#566a34', '#6a7a3e', '#445a2a'], 1.2)}${deodar(60, 1620, 0.9)}${deodar(1080, 1560, 0.8)}`],
      [1, `<g id="oath-ridersF">${riderSvg}${bannerSvg}${dust}</g>`],
    ] });
    cam(F, tF, r2(tG - tF), [1.08, 560, 960], 'sine.inOut');
    truck(F, tF, r2(tG - tF), 130, -30, 'sine.inOut');
    S.J(`move('#oath-ridersF', ${tF}, ${tG - tF}, { x: 0, y: 0 }, { x: 130, y: -30 }, 'sine.inOut');
      ${riders.map(([id], i) => `gallop('#${id}', ${tF}, ${tG - tF}, 0.15, 24); bob('#${id}', ${r2(tF + 0.03 * i)}, ${tG - tF}, 5, 0.15);`).join(' ')}
      ${banners.map(([id]) => `wave('#${id}-flag', ${tF}, ${tG - tF}, 6, 0.3);`).join(' ')} ${[5, 6].map((i) => `wave('#oath-bnF${i}-flag', ${tF}, ${tG - tF}, 5, 0.45);`).join(' ')} wave('#oath-nsF-flag', ${tF}, ${tG - tF}, 5, 0.4);
      ${riders.map(([id], i) => `nod('#${id}-s-h', ${r2(tF + 0.2 + i * 0.1)}, 0, 4, 0.2);`).join(' ')}`);
    gust(S, tF, -1);
    title(S, 'tF', r2(w('तब') + 0.05), r2(tG - w('तब') - 0.15), 'घेरने वालों का वादा', { top: 300, size: 80 });
    sfx(S, 'whoosh', r2(tF - 0.3), 0.3);
    sfx(S, 'gallop', r2(tF - 0.05), 0.45, { len: 1.6, fout: 0.3 });
  }

  // ================================================================== G: the oath in the tent (push in on the seal)
  {
    const TX = 560, TY = 1760, TK = 1.5;
    const sealX = r1(TX + SEAL_AT[0] * TK), sealY = r1(TY + SEAL_AT[1] * TK);
    const armsMain = { R: ik(SH.R, [170, -335], (a, b) => a[1] > b[1]), L: [10, -6] };
    const armsMughal = { R: P.bless().R, L: [10, -6] };
    const carpet = `<path d="M-700,1480 L1780,1480 L1780,2700 L-700,2700 Z" fill="#6a2430"/>
      ${[0, 1, 2, 3].map((i) => `<path d="M${-300 + i * 520},1480 L${-700 + i * 760},2700" stroke="#c8a040" stroke-width="5" opacity="0.5"/>`).join('')}
      <path d="M60,1620 L1020,1620 L1100,2400 L-20,2400 Z" fill="#2a3a6a" stroke="#d8b048" stroke-width="10"/><path d="M130,1680 L950,1680 L1010,2300 L70,2300 Z" fill="none" stroke="#d8b048" stroke-width="5" stroke-dasharray="26 14"/>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M${540 + (i - 2) * 200},1700 l${(i - 2) * 30},0 l-40,60 l40,60 l-40,60 l40,60" fill="none" stroke="#d8b048" stroke-width="5" opacity="0.7"/>`).join('')}`;
    const wall = `<rect x="-900" y="-1400" width="2900" height="4200" fill="#5a1c28"/>
      ${[...Array(14)].map((_, i) => `<path d="M${-700 + i * 190},300 L${-700 + i * 190},1480" stroke="#7a2a38" stroke-width="64"/><path d="M${-700 + i * 190 + 32},300 L${-700 + i * 190 + 32},1480" stroke="#c8a040" stroke-width="5" opacity="0.55"/>`).join('')}
      <path d="M-700,340 Q-160,480 540,380 Q1160,480 1780,340 L1780,260 L-700,260 Z" fill="#c8a040" stroke="#2b1a14" stroke-width="5"/>
      ${[...Array(18)].map((_, i) => `<path d="M${-640 + i * 140},340 q40,90 80,0" fill="#d8b048" stroke="#2b1a14" stroke-width="4"/>`).join('')}
      <path d="M-700,1480 L1780,1480" stroke="#2b1a14" stroke-width="8"/>
      <path d="M180,300 L180,1480 M900,300 L900,1480" stroke="#4a2a14" stroke-width="26"/><ellipse cx="180" cy="300" rx="22" ry="16" fill="#d8b048" stroke="#2b1a14" stroke-width="4"/><ellipse cx="900" cy="300" rx="22" ry="16" fill="#d8b048" stroke="#2b1a14" stroke-width="4"/>`;
    G = shot(S, 'G', tG, tH, { cam: [1.0, 540, 1180], layers: [
      [0, `${wall}<ellipse cx="620" cy="1380" rx="640" ry="520" fill="url(#lampG)" opacity="0.55"/>`],
      [0.8, `${carpet}${lamp(110, 1900, 2.0)}${lamp(1010, 1880, 1.9)}`],
      [1, `${man('oath-pH', HILLCH, 'man', 1.3, { X: 560, Y: 1530, arms: P.rest(), ex: { e: 'O', m: 'N' } })}
        ${oathTable('oath-tbG', TX, TY, TK)}
        ${man('oath-pM', { ...MUGH, robe: null }, 'man', 2.0, { X: 250, Y: 1800, pose: 'seated', arms: armsMughal, ex: { e: 'O', m: 'N' } })}
        ${man('oath-pK', HILLCH, 'man', 2.0, { X: 850, Y: 1790, flip: true, pose: 'kneel', arms: armsMain, ex: { e: 'O', m: 'N' } })}
        ${glow(S, sealX, sealY, 110, 'glowGold', [[r2(tG + 0.4), 0.9, 0.3, 0.4, 0.5], [r2(tG + 1.3), 0.9, 0.3, 0.3, 0.5]])}`],
    ] });
    cam(G, tG, r2(tH - tG), [1.22, 620, 1520], 'power2.inOut');
    S.J(`face('#oath-pK', ${r2(tG + 0.5)}, 'O', 'O'); face('#oath-pK', ${r2(tG + 0.9)}, 'O', 'N'); face('#oath-pM', ${r2(tG + 0.7)}, 'O', 'O'); face('#oath-pM', ${r2(tG + 1.2)}, 'O', 'N'); face('#oath-pH', ${r2(tG + 0.6)}, 'C', 'N'); face('#oath-pH', ${r2(tG + 0.72)}, 'O', 'N');
      tl.fromTo('#oath-pM-RA', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(-8)' }, duration: 0.5, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, ${r2(tG + 0.4)});
      tl.fromTo('#oath-pK-RA', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(-3)' }, duration: 0.6, yoyo: true, repeat: 3, ease: 'sine.inOut', immediateRender: false }, ${r2(tG + 0.4)});
      tl.fromTo('#oath-G-L1 .lmp', { opacity: 0.75 }, { opacity: 1, duration: 0.15, yoyo: true, repeat: 14, ease: 'sine.inOut', immediateRender: false }, ${tG});
      tl.fromTo('#oath-tbG-seal', { scale: 1 }, { scale: 1.12, duration: 0.5, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 50%', immediateRender: false }, ${r2(tG + 0.5)});`);
    fog(S, tG, 540, 1000, '#e8d0a0');
    title(S, 'tG', r2(w('क़ुरान') + 0.05), r2(tH - w('क़ुरान') - 0.15), 'क़ुरान और गाय की क़सम', { top: 300, size: 76 });
    sfx(S, 'whoosh', r2(tG - 0.2), 0.3);
    sfx(S, 'thud', r2(tG + 0.45), 0.4);
    sfx(S, 'swell', r2(tG + 1.2), 0.3);
  }

  // ================================================================== H: the safe road in the morning light (truck down the road)
  {
    const VX = 600, VY = 1170;
    const bowers = [[170, 1780, 0.8, false, 'hill', 0], [310, 1560, 0.56, false, 'mughal', 1], [420, 1425, 0.4, false, 'hill', 2], [990, 1780, 0.8, true, 'mughal', 3], [890, 1560, 0.56, true, 'hill', 4], [780, 1425, 0.4, true, 'mughal', 5]];
    const env = bowers.map(([x, y, k, fl, side, i]) => `<g id="oath-hE${i}">${soldier(`oath-hE${i}-j`, x, y, k, fl, side, i % 2 ? 'sword' : 'spear', i)}</g>`).join('');
    H = shot(S, 'H', tH, tI, { cam: [1.0, 590, 1100], layers: [
      [0, `${sky('oath-skyH', ['#5e98d6', '#b8d4e6', '#f6dca8', '#fae6b8'])}${sun(780, 840, 110, 'oath-sunH')}${rays('oath-rayH', 780, 840, 12, 1400, '#fff2c0', 0.14, 0.05)}
        ${softClouds(41, -200, 1300, 620, 880, 6, '#f8e4cc', '#fff6e8', 0.7)}${softClouds(6, -200, 1300, 380, 560, 5, '#f0dccc', '#fff0e0', 0.6)}
        ${[0, 1, 2].map((i) => bird(`oath-bdH${i}`, 200 + i * 260, 640 + i * 70, 1 - i * 0.1, '#3a3038')).join('')}`],
      [0.25, `${hills(91, 1170, 210, '#8aa0b8', '#d4dce8', { drop: 60 })}${mist('oath-mistH0', 540, 1170, 700, 0.5)}`],
      [0.5, `${hills(97, 1280, 150, '#6a8a5e', '#a8c490', { drop: 50, shade: 'rgba(10,30,10,0.2)' })}${deodar(80, 1300, 0.8)}${deodar(1000, 1290, 0.75)}${deodar(230, 1320, 0.6)}`],
      [0.8, `<path d="M-700,1230 Q200,1180 450,1150 L750,1150 Q1000,1180 1780,1230 L1780,2700 L-700,2700 Z" fill="#7a8a4c" stroke="#2b1a14" stroke-width="5"/>
        ${akaliHillFort('oath-fortH', VX, 1160, 0.22)}${nishanSahib('oath-nsH', VX, 1046, 0.14)}
        <path d="M-700,1250 Q200,1200 450,1170 L750,1170 Q1000,1200 1780,1250 L1780,2700 L-700,2700 Z" fill="#7a8a4c"/>
        ${road([[600, 1170], [600, 1300], [596, 1450], [598, 1620], [600, 1960], [600, 2500]], 12, 560, '#dcc690', '#7a6a42')}
        <path d="M600,1180 L596,1450 L600,1960" stroke="#c4ae78" stroke-width="10" stroke-dasharray="40 50" opacity="0.7"/>
        ${scrub(101, 28, -500, 1700, 1250, 2300, ['#5a7a34', '#6a8a3e', '#4a6a2c'], 1.2)}`],
      [1, `${env}${glints(S, [[300, 1560, 1.1], [700, 1430, 0.9], [520, 1700, 1.3], [860, 1630, 1], [400, 1340, 0.8], [660, 1250, 0.8]], r2(tH + 0.1), r2(tI - 0.1))}`],
      [1.3, `${deodar(-50, 2280, 2.0)}${deodar(1140, 2260, 1.9)}${scrub(103, 8, -100, 1200, 2000, 2200, ['#4a6a2c', '#5a7a34'], 1.8)}`],
    ] });
    cam(H, tH, r2(tI - tH), [1.22, 600, 1060], 'sine.inOut');
    truck(H, tH, r2(tI - tH), 0, 70, 'sine.inOut');
    bowers.forEach(([, , , , , i]) => S.J(`rot('#oath-hE${i}-j .ln', ${r2(tH + 0.5 + i * 0.12)}, 0, 15, 0.7, 'sine.inOut', ' 0 -40');`));
    S.J(`wave('#oath-nsH-flag', ${tH}, ${tI - tH}, 5, 0.45); ${[0, 1, 2].map((i) => `tl.fromTo('#oath-bdH${i}', { scaleY: 1 }, { scaleY: 0.25, duration: 0.2, yoyo: true, repeat: 15, ease: 'sine.inOut', immediateRender: false }, ${tH}); move('#oath-bdH${i}', ${tH}, ${tI - tH}, { x: 0, y: 0 }, { x: ${260 + i * 40}, y: ${-30 - i * 10} }, 'none');`).join(' ')} move('#oath-mistH0', ${tH}, ${tI - tH}, { x: 0 }, { x: 100 }, 'none');`);
    whip(S, tH, G, H, 'x', -1);
    title(S, 'tH', r2(w('सुरक्षित') + 0.05), r2(tI - w('सुरक्षित') - 0.15), 'सुरक्षित रास्ता', { top: 300, size: 104 });
    sfx(S, 'whoosh', r2(tH - 0.12), 0.35);
    sfx(S, 'horn', r2(tH + 0.15), 0.35, { len: 2.6, fout: 0.8 });
    sfx(S, 'swell', r2(tH + 1.2), 0.3);
  }

  // ================================================================== I: the gate opens at night; the Sikhs file out behind the Nishan Sahib, torches in hand
  {
    const FX = 330, FY = 1350, FS = 0.8;
    // the column: a path from the gate down to the right; men placed along it, bigger as they come toward us
    const path = [[330, 1362], [450, 1420], [590, 1485], [740, 1555], [900, 1630]];
    const at = (u) => { const f = u * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), t = f - i; return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t]; };
    let col = '', n = 0;
    for (let i = 0; i < 30; i++) {
      const u = 0.04 + (i / 29) * 0.86, [px, py] = at(u), lane = i % 2 ? 1 : -1, k = r3(0.4 + (py - 1362) / (1630 - 1362) * 0.32);
      const x = r1(px + lane * 34 * k * 2), y = r1(py + lane * 12 * k * 2), wp = i % 4 === 3 ? 'sword' : 'torch';
      col += `<g id="oath-cI${n}">${soldier(`oath-cI${n}-j`, x, y, k, false, 'sikh', wp, i, wp === 'torch' ? {} : {})}</g>`; n++;
    }
    // torch-bearers who line the way at both edges of the picture
    const guards = [[28, 1400, 0.5, false], [92, 1450, 0.56, false], [1046, 1845, 0.85, true], [1000, 1730, 0.7, true]].map(([x, y, k, fl], i) => `<g id="oath-gI${i}">${soldier(`oath-gI${i}-j`, x, y, k, fl, 'sikh', 'torch', i + 3)}</g>`).join('');
    // the gate (fort-local coordinates: gate arch about x 0, base y 0): dark opening and the two leaves, hinged at x -62 and +62
    const gateOpen = `<g transform="translate(${FX},${FY}) scale(${FS})">
      <g id="oath-gateI" opacity="0"><path d="M-62,0 L-62,-122 Q-50,-168 0,-180 Q50,-168 62,-122 L62,0 Z" fill="#120a10"/><ellipse cx="0" cy="-70" rx="56" ry="96" fill="url(#lampG)" opacity="0.9"/>
        <path d="M-130,6 L130,6 L330,160 L-330,160 Z" fill="url(#lampG)" opacity="0.4"/></g>
      <g transform="translate(-62,0)"><g id="oath-gLf"><path d="M0,0 L0,-122 Q12,-168 62,-180 L62,0 Z" fill="#5a3416" stroke="#2b1a14" stroke-width="5"/><path d="M0,-48 L62,-48 M0,-104 L62,-104" stroke="#2c2c36" stroke-width="12"/><path d="M31,0 L31,-170" stroke="#2a1608" stroke-width="4"/></g></g>
      <g transform="translate(62,0)"><g id="oath-gRt"><path d="M0,0 L0,-122 Q-12,-168 -62,-180 L-62,0 Z" fill="#5a3416" stroke="#2b1a14" stroke-width="5"/><path d="M0,-48 L-62,-48 M0,-104 L-62,-104" stroke="#2c2c36" stroke-width="12"/><path d="M-31,0 L-31,-170" stroke="#2a1608" stroke-width="4"/></g></g></g>`;
    const hillI = `<path d="M-700,1700 L-700,1480 Q-300,1440 -20,1400 Q150,1370 250,1366 L430,1366 Q560,1380 700,1440 Q1000,1580 1780,1700 L1780,2700 L-700,2700 Z" fill="#3a3c38" stroke="#0e0c14" stroke-width="5"/>`;
    I = shot(S, 'I', tI, tJ, { cam: [1.0, 560, 1180], layers: [
      [0, `${sky('oath-skyI', ['#060a22', '#142048', '#2c3a6c', '#4a4a78'])}<g>${stars(70, 5, 1100, -300)}</g>${moon(800, 560, 74, 'oath-moonI')}
        ${[0, 1, 2, 3].map((i) => `<g id="oath-stI${i}"><path d="M${160 + i * 230},${380 + (i * 97) % 260} m0,-14 l4,10 l10,2 l-8,6 l2,10 l-8,-6 l-8,6 l2,-10 l-8,-6 l10,-2Z" fill="#fff6d8"/></g>`).join('')}`],
      [0.25, `<g filter="url(#oath-night)">${hills(131, 1280, 220, '#6a6e90', '#a8aed0', { drop: 60 })}</g>`],
      [0.45, `<g filter="url(#oath-night)">${hills(137, 1400, 160, '#5a6a58', '#98b090', { drop: 50, shade: 'rgba(10,20,10,0.25)' })}</g>`],
      [0.8, `<g filter="url(#oath-night)">${akaliHillFort('oath-fortI', FX, FY, FS)}</g>${hillI.replace('fill="#3a3c38"', 'fill="#2a2c2e"')}${gateOpen}
        ${road([[330, 1366], [450, 1424], [590, 1490], [740, 1560], [900, 1636], [1120, 1760], [1300, 1900]], 60, 230, '#5a5648', '#1a1618')}`],
      [1, `<g id="oath-colI">${col}${nishanSahib('oath-nsI', 930, 1650, 0.62)}</g>${guards}
        ${[0, 1, 2].map((i) => `<ellipse id="oath-glI${i}" cx="${[480, 760, 980][i]}" cy="${[1500, 1580, 1680][i]}" rx="300" ry="190" fill="url(#lampG)" opacity="0.2"/>`).join('')}`],
      [1.25, `<g filter="url(#oath-night)">${scrub(151, 16, -300, 1400, 1760, 2260, ['#3a4a24', '#4a5a2c', '#2e3a1e'], 1.7)}${rocks(153, [[120, 1960, 1.5], [620, 2080, 1.2], [1000, 2020, 1.4], [330, 1840, 0.9]], '#5a5a66', false)}</g>
        ${mist('oath-mistI0', 400, 1850, 800, 0.22)}${mist('oath-mistI1', 900, 1990, 800, 0.2)}
        ${puff(S, 140, 1330, r2(tI + 0.2), 1.0, 2.0, 'smokeDk', 4)}${puff(S, 90, 1380, r2(tI + 0.8), 0.9, 2.0, 'smokeDk', 4)}`],
    ] });
    cam(I, tI, r2(tJ - tI), [1.1, 640, 1200], 'sine.inOut');
    truck(I, tI, r2(tJ - tI), 100, 0, 'sine.inOut');
    S.J(`tl.fromTo('#oath-gateI', { opacity: 0 }, { opacity: 1, duration: 0.15, immediateRender: false }, ${r2(tI + 0.25)});
      tl.fromTo('#oath-gLf', { scaleX: 1 }, { scaleX: 0.16, duration: 0.7, ease: 'power2.inOut', immediateRender: false }, ${r2(tI + 0.25)});
      tl.fromTo('#oath-gRt', { scaleX: 1 }, { scaleX: 0.16, duration: 0.7, ease: 'power2.inOut', immediateRender: false }, ${r2(tI + 0.25)});
      jog('#oath-colI', ${tI}, ${tJ - tI}, 0.4, 11); move('#oath-colI', ${tI}, ${tJ - tI}, { x: 0, y: 0 }, { x: 60, y: 24 }, 'none');
      wave('#oath-nsI-flag', ${tI}, ${tJ - tI}, 6, 0.4); flick('#oath-colI', ${tI}, ${tJ - tI}); ${[0, 1, 2, 3].map((i) => `flick('#oath-gI${i}', ${tI}, ${tJ - tI});`).join(' ')}
      ${[0, 1, 2, 3].map((i) => `tl.fromTo('#oath-stI${i}', { opacity: 0.4 }, { opacity: 1, duration: ${r2(0.4 + i * 0.13)}, yoyo: true, repeat: 6, ease: 'sine.inOut', immediateRender: false }, ${tI});`).join(' ')}
      ${[0, 1, 2].map((i) => `tl.fromTo('#oath-glI${i}', { opacity: 0.12 }, { opacity: 0.34, duration: 0.17, yoyo: true, repeat: 14, ease: 'sine.inOut', immediateRender: false }, ${tI});`).join(' ')}`);
    fog(S, tI, 540, 1000, '#5a6a96');
    title(S, 'tI', r2(w('गुरु', 2) + 0.05), r2(tJ - w('गुरु', 2) - 0.15), 'गढ़ छोड़ा', { top: 300, size: 104 });
    sfx(S, 'whoosh', r2(tI - 0.2), 0.3);
    sfx(S, 'drum', r2(tI + 0.1), 0.5, { len: 1.8, fout: 0.6 });
    sfx(S, 'drum', r2(tI + 1.3), 0.4, { len: 1.2, fout: 0.5 });
  }

  // ================================================================== J: the seal splits as the riders charge the column (shake and push in)
  {
    const tCrack = r2(w('टूट') - 0.05);
    const rowsJ = [[1500, 0.36, 6, -30, 190], [1650, 0.47, 7, -100, 190], [1800, 0.6, 7, -120, 195]];
    const sides = ['mughal', 'hill'];
    let ri = 0, riders = '', dust = '';
    rowsJ.forEach(([y, k, n, x0, dx], r) => {
      for (let i = 0; i < n; i++) {
        const id = `oath-rJ${ri}`, x = r1(x0 + i * dx + (r % 2) * 60), type = (i + r) % 2 ? 'dogra' : 'balti';
        riders += `<g id="${id}">${sawar(`${id}-s`, x, y, k, true, type, i % 3 === 1 ? 'spear' : 'sword', ['#f2eee6', '#6a4a2a', '#3a2418'][(i + r) % 3])}</g>`;
        if (i % 2 === 0) dust += puff(S, r1(x + 140 * k), r1(y - 6), r2(tJ + 0.1 + (i % 3) * 0.3), r1(k * 2.8), 1.3, 'smokeG', 5);
        ri++;
      }
    });
    const col = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<g id="oath-cJ${i}">${soldier(`oath-cJ${i}-j`, r1(70 + i * 56), r1(1330 + (i % 2) * 14), 0.2, false, 'sikh', i % 3 === 2 ? 'sword' : 'torch', i)}</g>`).join('');
    J = shot(S, 'J', tJ, S.dur, { cam: [1.0, 540, 960], layers: [
      [0, `${sky('oath-skyJ', ['#3e4460', '#7a7a8e', '#c4aa94', '#d8c0a0'])}${softClouds(51, -200, 1300, 700, 960, 7, '#8a8a9c', '#b0aebc', 0.7)}${softClouds(12, -200, 1300, 440, 640, 6, '#7a7a90', '#9e9eb0', 0.6)}`],
      [0.3, `${hills(171, 1270, 170, '#7a7a94', '#a8a4b8', { drop: 55 })}<path d="M-700,1290 Q200,1260 540,1270 Q900,1260 1780,1290 L1780,2700 L-700,2700 Z" fill="#7a6c52"/>
        <g id="oath-colJ">${col}</g>${[0, 1, 2].map((i) => puff(S, r1(120 + i * 140), 1230, r2(tJ + 0.1 + i * 0.5), 0.9, 2.0, 'smokeDk', 4)).join('')}`],
      [0.6, `<path d="M-700,1380 Q300,1340 800,1350 Q1200,1340 1780,1380 L1780,2700 L-700,2700 Z" fill="#7e6e52"/>${mist('oath-mistJ0', 300, 1420, 800, 0.55)}${mist('oath-mistJ1', 900, 1480, 800, 0.55)}`],
      [1, `<g id="oath-ridersJ">${riders}</g>${dust}`],
      [1.2, `${mist('oath-mistJ2', 500, 1700, 900, 0.5)}${mist('oath-mistJ3', 900, 1850, 900, 0.5)}`],
      [1.4, `${splitSeal(S, 'oath-sealJ', 540, 780, 190, tCrack)}${sparks(S, 540, 780, tCrack, 18, 240, ['#ffe2a6', '#fff4d6', '#ff9a6a'])}`],
    ] });
    cam(J, tJ, r2(S.dur - tJ), [1.16, 540, 960], 'power2.in');
    S.J(`move('#oath-ridersJ', ${tJ}, ${S.dur - tJ}, { x: 0 }, { x: -230 }, 'power1.in');
      ${[...Array(ri).keys()].map((i) => `gallop('#oath-rJ${i}', ${tJ}, ${S.dur - tJ}, 0.14, 26);`).join(' ')}
      jog('#oath-colJ', ${tJ}, ${S.dur - tJ}, 0.4, 9); move('#oath-colJ', ${tJ}, ${S.dur - tJ}, { x: 0 }, { x: -50 }, 'none'); flick('#oath-colJ', ${tJ}, ${S.dur - tJ});
      move('#oath-mistJ0', ${tJ}, ${S.dur - tJ}, { x: 0 }, { x: -200 }, 'none'); move('#oath-mistJ1', ${tJ}, ${S.dur - tJ}, { x: 0 }, { x: -240 }, 'none'); move('#oath-mistJ2', ${tJ}, ${S.dur - tJ}, { x: 0 }, { x: -300 }, 'none'); move('#oath-mistJ3', ${tJ}, ${S.dur - tJ}, { x: 0 }, { x: -340 }, 'none');`);
    shake(S, tCrack, 20, 9);
    whip(S, tJ, I, J, 'x', 1);
    title(S, 'tJ', r2(w('क़सम', 2) + 0.05), r2(S.dur - w('क़सम', 2) - 0.25), 'क़सम टूट गई', { top: 300, size: 104 });
    sfx(S, 'whoosh', r2(tJ - 0.12), 0.35);
    sfx(S, 'gallop', r2(tJ + 0.05), 0.5, { len: 2.4, fout: 0.5 });
    sfx(S, 'snap', tCrack, 0.8);
    sfx(S, 'impact', r2(tCrack + 0.02), 0.45);
  }

  scenes.push(S);
}
