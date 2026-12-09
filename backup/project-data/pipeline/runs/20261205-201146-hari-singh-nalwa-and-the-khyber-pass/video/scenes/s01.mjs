// s01: the hook. A dark figure at the mouth of the Khyber, riders pouring out of it, the frontier map, the face, the name.
import {
  sky, peaks, field, rocks, PAL, P, FIG, shot, cam, truck, whip, gust, fog, kw, title, r1, r2,
  hariSinghNalwa, nalwaKhyberBg, nalwaMap, nishanSahib, pennant, sawar, banner, afghanBanner,
  puff, rays, glow, glints, ring, shake, unit, arrow, drawArrow, place,
} from '../kit.mjs';

export default function ({ open, sfx, scenes }) {
  const [S, w] = open('s01');
  const tB = r2(w('हमलावर') - 0.1);      // A -> B: the invaders
  const tC = r2(w('उसके') - 0.1);        // B -> C: the map
  const tD = r2(w('ये') - 0.1);          // C -> D: his face
  const tE = r2(w('हरि') - 0.1);         // D -> E: the name

  // ---------------- shared defs: dust, haze, the dark-figure filter ----------------
  S.defs += `<radialGradient id="s01-dustG"><stop offset="0" stop-color="#ebbd80" stop-opacity="0.85"/><stop offset="0.6" stop-color="#cc8e5a" stop-opacity="0.5"/><stop offset="1" stop-color="#a86a40" stop-opacity="0"/></radialGradient>
    <radialGradient id="s01-hazeG"><stop offset="0" stop-color="#f8c890" stop-opacity="0.75"/><stop offset="1" stop-color="#f8c890" stop-opacity="0"/></radialGradient>
    <radialGradient id="s01-moteG"><stop offset="0" stop-color="#fff2c0" stop-opacity="1"/><stop offset="1" stop-color="#ffc860" stop-opacity="0"/></radialGradient>
    <filter id="s01-sil" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.13 0 0 0 0.05  0 0.12 0 0 0.03  0 0 0.18 0 0.09  0 0 0 1 0"/></filter>`;

  // ---------------- small helpers (ambient life) ----------------
  let bn = 0, dn = 0, mn = 0;
  // a kite: wings flap, the bird drifts and circles back (finite repeats, never infinite)
  const bird = (x, y, k, t0, t1, dx, dy = -22, per = 2.6, col = '#2a1a26') => {
    const id = `s01-bd${bn++}`;
    S.J(`tl.fromTo('#${id}', { x: 0, y: 0 }, { x: ${dx}, y: ${dy}, duration: ${per}, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.ceil((t1 - t0) / per))}, immediateRender: true }, ${t0});
      tl.fromTo('#${id}-w', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1,0.45)' }, duration: 0.32, ease: 'sine.inOut', yoyo: true, repeat: ${Math.ceil((t1 - t0) / 0.32)}, immediateRender: true }, ${t0});`);
    return `<g transform="translate(${x},${y}) scale(${k})"><g id="${id}"><g id="${id}-w"><path d="M-34,8 Q-16,-14 0,2 Q16,-14 34,8 Q16,-4 0,12 Q-16,-4 -34,8 Z" fill="${col}"/></g></g></g>`;
  };
  // a soft wisp of dust that drifts sideways
  const wisp = (x, y, rx, ry, op, dx, t0, t1, grad = 's01-dustG') => {
    const id = `s01-ws${dn++}`;
    S.J(`tl.fromTo('#${id}', { x: 0 }, { x: ${dx}, duration: ${r2(t1 - t0)}, ease: 'none', immediateRender: true }, ${t0});`);
    return `<ellipse id="${id}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${grad})" opacity="${op}"/>`;
  };
  // gold motes that rise through a shot
  const motes = (n, x0, x1, y0, t0, t1, seed = 3) => {
    let s = '', a = seed * 9301;
    const R = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
    for (let i = 0; i < n; i++) {
      const id = `s01-mt${mn++}`, x = r1(x0 + R() * (x1 - x0)), y = r1(y0 - R() * 500), per = r2(1.6 + R() * 1.4), st = r2(t0 + R() * 0.8);
      s += `<circle id="${id}" cx="${x}" cy="${y}" r="${r1(5 + R() * 7)}" fill="url(#s01-moteG)" opacity="0"/>`;
      S.J(`tl.fromTo('#${id}', { y: 0, x: 0, opacity: 0 }, { y: ${-r1(160 + R() * 200)}, x: ${r1((R() - 0.5) * 120)}, opacity: 0.9, duration: ${per}, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.ceil((t1 - st) / per) - 1)}, immediateRender: true }, ${st});`);
    }
    return s;
  };

  // stones and dry-grass tufts scattered over a ground band (nearer = lower = bigger); keeps clear of a standing figure's feet
  const scrub = (seed, x0, x1, y0, y1, n, avoid = [0, 0], col = '#4a2a20', tuft = '#a8803f') => {
    let a = seed * 7919, s = '';
    const R = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
    for (let i = 0; i < n; i++) {
      const x = r1(x0 + R() * (x1 - x0)), y = r1(y0 + R() * (y1 - y0)), k = 0.5 + ((y - y0) / (y1 - y0)) * 1.1, pick = R(), sz = R(), sz2 = R();
      if (x > avoid[0] && x < avoid[1] && y < y0 + 90) continue;
      if (pick < 0.5) {
        const ww = r1(34 * k * (0.7 + sz * 0.8)), hh = r1(ww * (0.5 + sz2 * 0.3));
        s += `<g transform="translate(${x},${y})"><ellipse cx="4" cy="3" rx="${r1(ww * 1.1)}" ry="${r1(ww * 0.22)}" fill="rgba(24,12,10,0.3)"/><path d="M${-ww},0 Q${r1(-ww * 0.8)},${-hh} ${r1(-ww * 0.1)},${r1(-hh * 1.15)} Q${r1(ww * 0.8)},${-hh} ${ww},0 Z" fill="${col}" class="ol" style="stroke-width:3"/><path d="M${r1(-ww * 0.1)},${r1(-hh * 1.15)} Q${r1(ww * 0.8)},${-hh} ${ww},0 L${r1(ww * 0.2)},0 Z" fill="rgba(255,190,120,0.18)"/></g>`;
      } else {
        const hh = r1(46 * k * (0.7 + sz * 0.7));
        s += `<path d="M${x},${y} Q${r1(x - 8 * k)},${r1(y - hh * 0.6)} ${r1(x - 18 * k)},${r1(y - hh)} M${x},${y} Q${x},${r1(y - hh * 0.7)} ${r1(x + 3 * k)},${r1(y - hh * 1.1)} M${x},${y} Q${r1(x + 9 * k)},${r1(y - hh * 0.6)} ${r1(x + 20 * k)},${r1(y - hh * 0.9)}" fill="none" stroke="${tuft}" stroke-width="${r1(4 * k)}" stroke-linecap="round"/>`;
      }
    }
    return s;
  };

  // ======================= A: the dark figure at the mouth of the Khyber =======================
  const A = shot(S, 'A', 0, tB, { cam: [1.2, 540, 1540], layers: [
    [0, nalwaKhyberBg('s01-kA', { sunY: 1190, mid: `${rays('s01-rayA', 540, 1190, 18, 2600, '#ffe2a0', 0.17, 0.045)}<circle cx="540" cy="1190" r="420" fill="url(#glowGold)" opacity="0.55"/>` })],
    [0.35, `${bird(250, 760, 1.5, 0, tB, 90, -26, 2.2)}${bird(780, 880, 1.2, 0, tB, -70, -18, 2.0)}${bird(430, 1000, 0.9, 0, tB, 60, -14, 1.8)}
      ${wisp(540, 1330, 360, 70, 0.55, 120, 0, tB, 's01-hazeG')}`],
    [0.8, `${field(31, 1650, '#7a4430', { amp: 60, hi: '#d89a60' })}${wisp(560, 1700, 330, 52, 0.55, -140, 0, tB)}${wisp(420, 1620, 260, 40, 0.45, 160, 0, tB)}
      ${puff(S, 520, 1670, 0.05, 1.5, 1.6, 's01-dustG', 6)}${puff(S, 600, 1700, 0.55, 1.3, 1.6, 's01-dustG', 5)}`],
    [1, `<path d="M180,1940 L240,1822 Q320,1796 400,1808 Q540,1788 680,1808 Q770,1796 840,1822 L900,1940 Z" fill="#3a2020" class="ol"/>
      <path d="M250,1818 Q400,1800 540,1796 Q690,1800 830,1818" fill="none" stroke="#a8683c" stroke-width="7" opacity="0.7"/>
      <g filter="url(#s01-sil)">${hariSinghNalwa('s01-zA', 540, 1802, FIG('hero', 1.55), { arms: P.swordDown(), ex: { e: 'O', m: 'N' } })}</g>`],
    [1.15, `${scrub(71, -200, 1300, 1860, 2260, 30, [330, 760])}`],
    [1.3, `${rocks(94, [[40, 1990, 2.0], [1030, 1960, 2.2]], '#2a1620', false)}${rocks(95, [[190, 1930, 0.9]], '#3a2028', false)}`],
  ] });
  cam(A, 0, tB, [1.34, 540, 1530], 'power1.inOut');
  S.J(`rot('#s01-rayA', 0, 0, 7, ${tB}, 'none');
    tl.fromTo('#s01-zA-nod', { attr: { transform: 'rotate(-1.4 0 -450)' } }, { attr: { transform: 'rotate(1.4 0 -450)' }, duration: 0.55, ease: 'sine.inOut', yoyo: true, repeat: 3, immediateRender: true }, 0);
    blink('#s01-zA', 1.0);`);
  title(S, 'tA', r2(w('ख़ैबर') - 0.3), 1.1, 'ख़ैबर दर्रा', { top: 300, size: 100, sweep: 0.45 });
  sfx(S, 'deep', 0.05, 0.4); sfx(S, 'whoosh', 0.02, 0.28); sfx(S, 'swell', r2(tB - 0.05), 0.3);

  // ======================= B: riders pour out of the pass =======================
  const bd = (id, x, y, k, col, edge, big) => banner(id, x, y, k, false, col, edge, big || 400);   // cloth streams forward of the pole, off the rider's face
  const mk = (id, x, y, k, type, weapon, coat, flag) => `<g id="${id}w">${sawar(id, x, y, k, false, type, weapon, coat)}${flag || ''}</g>`;
  const far = [[430, 1448], [492, 1440], [552, 1452], [612, 1442], [674, 1450]];
  const mid = [[70, 1530], [320, 1522], [560, 1536], [800, 1524], [1010, 1532]];
  const near = [[-70, 1612], [190, 1604], [470, 1620], [690, 1608]];
  const coats = ['#f2eee6', '#6a4a2a', '#3a2418', '#8a5a3a'];
  const farR = far.map(([x, y], i) => mk(`s01-rf${i}`, x, y, 0.3, i % 2 ? 'balti' : 'ladakhi', i % 2 ? 'spear' : 'sword', coats[i % 4])).join('');
  const midR = mid.map(([x, y], i) => mk(`s01-rm${i}`, x, y, 0.46, i % 3 === 1 ? 'ladakhi' : 'balti', i % 2 ? 'sword' : 'spear', coats[(i + 1) % 4],
    i === 2 ? afghanBanner('s01-bm', x + 40, y - 150 * 0.46, 0.3, false) : '')).join('');
  const nearR = near.map(([x, y], i) => mk(`s01-rn${i}`, x, y, 0.66, i % 2 ? 'ladakhi' : 'balti', i === 1 || i === 3 ? 'none' : 'sword', coats[(i + 2) % 4],
    i === 1 ? bd('s01-bn1', x + 56, y - 160 * 0.66, 0.5, '#2f5a38', '#e8e0d0', 420) : i === 3 ? bd('s01-bn3', x + 56, y - 160 * 0.66, 0.5, '#3a2a2a', '#d8c8a0', 420) : '')).join('');
  const B = shot(S, 'B', tB, tC, { cam: [1.25, 540, 1330], layers: [
    [0, nalwaKhyberBg('s01-kB', { sunY: 1180, mid: `${rays('s01-rayB', 540, 1180, 18, 2600, '#ffe2a0', 0.15, 0.045)}` })],
    [0.5, `${wisp(540, 1330, 520, 150, 0.9, 140, tB, tC)}${wisp(480, 1230, 300, 110, 0.8, 90, tB, tC)}${bird(300, 840, 1.2, tB, tC, 80, -20, 1.4)}${bird(820, 960, 1.0, tB, tC, -60, -16, 1.3)}`],
    [0.8, `${field(33, 1430, '#a8744a', { amp: 24, hi: '#e8b878' })}${farR}${wisp(540, 1470, 380, 60, 0.85, 160, tB, tC)}`],
    [0.95, `${midR}${wisp(500, 1560, 420, 70, 0.8, 200, tB, tC)}`],
    [1.1, `${nearR}${wisp(300, 1640, 400, 74, 0.85, 220, tB, tC)}${scrub(74, -200, 1300, 1700, 2100, 26)}`],
    [1.35, `${wisp(200, 1800, 520, 120, 0.75, 360, tB, tC)}${wisp(900, 1760, 460, 100, 0.7, -260, tB, tC)}`],
  ] });
  cam(B, tB, r2(tC - tB), [1.32, 560, 1330], 'none');
  truck(B, tB, r2(tC - tB), 110, 0, 'none');
  const ridersB = [['rf', far, 110, 0.16], ['rm', mid, 170, 0.17], ['rn', near, 130, 0.18]];
  ridersB.forEach(([p, arr, dx, per]) => arr.forEach((_, i) => {
    const id = `#s01-${p}${i}`;
    S.J(`gallop('${id}', ${r2(tB + 0.02 * i)}, ${r2(tC - tB)}, ${r2(per + 0.004 * i)}, 24); bob('${id}', ${r2(tB + 0.03 * i)}, ${r2(tC - tB)}, ${p === 'rn' ? 9 : 6}, ${r2(per + 0.006 * i)});
      move('${id}w', ${tB}, ${r2(tC - tB)}, { x: 0 }, { x: ${dx} });`);
  }));
  S.J(`wave('#s01-bn1-flag', ${tB}, ${r2(tC - tB)}, 7, 0.3); wave('#s01-bn3-flag', ${tB}, ${r2(tC - tB)}, 7, 0.34); wave('#s01-bm-flag', ${tB}, ${r2(tC - tB)}, 7, 0.28);`);
  whip(S, tB, A, B, 'x', 1);
  shake(S, r2(tB + 0.12), 10, 8);
  kw(S, 'kB', w('हमलावर'), 1.4, 'हमलावर आते रहे', { top: 300, size: 80 });
  sfx(S, 'gallopBed', tB, 0.5, { len: r2(tC - tB + 0.3), fout: 0.4 }); sfx(S, 'drumBed', tB, 0.35, { len: r2(tC - tB + 0.2), fout: 0.3 }); sfx(S, 'whoosh', r2(tB - 0.1), 0.3);

  // ======================= C: the map, the frontier reaches the mouth of the Khyber =======================
  const MAPP = (lon, lat) => [r1(50 + (lon - 68.5) * 130), r1(360 + (35.5 - lat) * 175)];
  const LAH = MAPP(74.34, 31.55), JAM = MAPP(71.38, 34.0), PES = MAPP(71.58, 34.01);
  // the Khalsa realm of Lahore's side: a polygon that swells out of Lahore west across the Indus up to the mouth of the Khyber
  const realm = [[75.3, 32.6], [75.0, 33.6], [74.2, 34.15], [73.2, 34.25], [72.3, 34.3], [71.75, 34.2], [71.36, 34.12], [71.3, 33.8], [71.45, 33.2], [72.0, 32.5], [72.6, 31.6], [73.4, 30.9], [74.4, 30.7], [75.4, 31.2]]
    .map(([lo, la]) => MAPP(lo, la));
  const rd = `M${realm.map(([x, y]) => `${r1(x - LAH[0])},${r1(y - LAH[1])}`).join(' L')} Z`;
  // the route (Lahore -> Attock -> the mouth) and the eight map units that march along it
  const route = [LAH, [760, 975], [700, 885], [630, 790], [552, 690], [500, 655], [466, 640]];
  const seg = []; let tot = 0;
  for (let i = 1; i < route.length; i++) { const l = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); seg.push(l); tot += l; }
  const at = (f) => { let d = f * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = Math.min(1, d / seg[i]); return [route[i][0] + (route[i + 1][0] - route[i][0]) * u, route[i][1] + (route[i + 1][1] - route[i][1]) * u]; } d -= seg[i]; } };
  const kinds = ['infantry', 'infantry', 'cavalry', 'infantry', 'guns', 'infantry', 'cavalry', 'infantry'];
  const fr = [0.2, 0.31, 0.42, 0.53, 0.64, 0.75, 0.86, 0.96];
  const unitSvg = kinds.map((k, i) => `<g id="s01-ug${i}" opacity="0">${unit(`s01-u${i}`, 'us', k, LAH[0], LAH[1], -52, 0.42)}</g>`).join('');
  const lineA = [JAM[0] - 20, JAM[1] - 112], lineB = [JAM[0] - 36, JAM[1] + 96], lineLen = Math.ceil(Math.hypot(lineB[0] - lineA[0], lineB[1] - lineA[1])) + 2;
  const NSX = lineA[0], NSY = lineA[1] + 4;   // the Nishan Sahib goes up at the north end of the border line, clear of the town names
  // the base map's Peshawar and Jamrud names sit where the border line and the flag go up: move them clear (Peshawar below-right of its dot, Jamrud west of the line)
  const mapSvg = nalwaMap('s01-mp')
    .replace(/(id="s01-mp-c-peshawar">[\s\S]*?<text )x="[^"]*" y="[^"]*" text-anchor="end"/, `$1x="${r1(PES[0] - 40)}" y="${r1(PES[1] - 30)}" text-anchor="start"`)
    .replace(/(id="s01-mp-c-jamrud">[\s\S]*?<text )x="[^"]*" y="[^"]*" text-anchor="end"/, `$1x="${r1(JAM[0] - 54)}" y="${r1(JAM[1] + 42)}" text-anchor="end"`);
  // map furniture: graticule every 2 degrees with ticks and Devanagari degree labels, river names, compass rose, km scale bar, year ribbon
  const DV = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);
  const MX = (lon) => r1(50 + (lon - 68.5) * 130), MY = (lat) => r1(360 + (35.5 - lat) * 175);
  const FT = (t, x, y, size, anc = 'middle', fill = '#5a3a1a', extra = '') => `<text x="${x}" y="${y}" text-anchor="${anc}" font-family="Mukta" font-weight="600" font-size="${size}" fill="${fill}" ${extra}>${t}</text>`;
  const halo = 'stroke="#f4e8cc" stroke-width="7" stroke-linejoin="round" paint-order="stroke"';
  let grat = '';
  for (const lon of [70, 72, 74, 76]) grat += `<path d="M${MX(lon)},250 L${MX(lon)},1550" stroke="#6a4a2a" stroke-width="2.5" stroke-dasharray="10 14" opacity="0.38"/><path d="M${MX(lon)},250 l0,22 M${MX(lon)},1550 l0,-22" stroke="#6a4a2a" stroke-width="5"/>${FT(`${DV(lon)}°पू`, MX(lon), 1532, 26, 'middle', '#5a3a1a', halo)}`;
  for (const lat of [30, 31, 32, 33, 34, 35]) grat += `<path d="M30,${MY(lat)} L1050,${MY(lat)}" stroke="#6a4a2a" stroke-width="2.5" stroke-dasharray="10 14" opacity="0.38"/><path d="M30,${MY(lat)} l22,0 M1050,${MY(lat)} l-22,0" stroke="#6a4a2a" stroke-width="5"/>${FT(`${DV(lat)}°उ`, 962, r1(MY(lat) + 36), 26, 'end', '#5a3a1a', halo)}`;
  const riverNames = `${FT('सिंधु नदी', 398, 978, 30, 'end', '#1f4f78', halo)}${FT('झेलम', 750, 702, 30, 'start', '#1f4f78', halo)}${FT('चिनाब', 568, 1186, 30, 'end', '#1f4f78', halo)}${FT('रावी', 676, 1190, 30, 'start', '#1f4f78', halo)}${FT('काबुल नदी', 215, 502, 28, 'middle', '#1f4f78', halo)}`;
  const compass = `<g transform="translate(884,434) scale(0.66)"><circle r="84" fill="#f2e2bc" fill-opacity="0.9" stroke="#5a3a1a" stroke-width="5"/><circle r="70" fill="none" stroke="#8a5a2a" stroke-width="2"/>
      <path d="M0,-78 L13,0 L0,78 L-13,0 Z M-78,0 L0,-13 L78,0 L0,13 Z" fill="#8a5a2a" stroke="#4a2a10" stroke-width="3" stroke-linejoin="round"/>
      <path d="M0,-78 L13,0 L-13,0 Z" fill="#b8243a" stroke="#4a2a10" stroke-width="3" stroke-linejoin="round"/><path d="M-50,-50 L-6,-6 L6,6 L50,50 M50,-50 L6,-6 L-6,6 L-50,50" stroke="#8a5a2a" stroke-width="4"/>
      <circle r="10" fill="#f2e2bc" stroke="#4a2a10" stroke-width="3"/>${FT('उ', 0, -96, 40, 'middle', '#4a2a10')}</g>`;
  const kmN = 150;   // 100 km = 150 px at this projection
  const scaleBar = `<g transform="translate(190,1396)"><rect x="0" y="0" width="${kmN}" height="14" fill="#f2e2bc" stroke="#4a2a10" stroke-width="3"/><rect x="${kmN}" y="0" width="${kmN}" height="14" fill="#5a3a1a" stroke="#4a2a10" stroke-width="3"/>
      ${FT('०', 0, -10, 28, 'middle', '#4a2a10')}${FT('१००', kmN, -10, 28, 'middle', '#4a2a10')}${FT('२०० कि.मी.', 2 * kmN + 14, -10, 28, 'start', '#4a2a10')}</g>`;
  const ribbon = `<g transform="translate(400,1450)"><path d="M0,6 L24,6 L24,50 L0,50 L16,28 Z M424,6 L400,6 L400,50 L424,50 L408,28 Z" fill="#6a1220" stroke="#3a0e16" stroke-width="3" stroke-linejoin="round"/><path d="M24,0 L400,0 L400,56 L24,56 Z" fill="#8a1e30" stroke="#3a0e16" stroke-width="4" stroke-linejoin="round"/>${FT('सिख साम्राज्य · १८३६ ई.', 212, 40, 34, 'middle', '#fbe9c0')}</g>`;
  const C = shot(S, 'C', tC, tD, { cam: [1.12, 640, 870], kind: 'map', layers: [
    [0, mapSvg],
    [1, `${grat}<defs><pattern id="s01-ht" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0 L0,18" stroke="#a8560a" stroke-width="4" opacity="0.5"/></pattern></defs>
      <g id="s01-terr" transform="translate(${LAH[0]},${LAH[1]}) scale(0)"><path d="${rd}" fill="#f0902a" fill-opacity="0.42"/><path d="${rd}" fill="url(#s01-ht)"/><path d="${rd}" fill="none" stroke="#b8243a" stroke-width="6" stroke-dasharray="22 12"/></g>
      ${riverNames}
      ${arrow('s01-ar', route, 'us', 22)}
      ${unitSvg}
      <path id="s01-bline" d="M${lineA[0]},${lineA[1]} L${lineB[0]},${lineB[1]}" stroke="#7a1420" stroke-width="12" stroke-linecap="round" stroke-dasharray="${lineLen} ${lineLen}" stroke-dashoffset="${lineLen}" fill="none"/>
      ${compass}${scaleBar}${ribbon}
      <g transform="translate(${NSX},${NSY})"><g id="s01-nsg" opacity="0" transform="scale(1,0)">${nishanSahib('s01-ns', 0, 0, 0.34)}</g></g>
      ${ring(S, JAM[0], JAM[1], r2(w('पहुँचाई?') - 0.02), 120, 0.9, '#b8243a')}`],
  ] });
  cam(C, tC, r2(tD - tC), [1.28, 560, 800], 'none');
  S.J(`tl.fromTo('#s01-terr', { attr: { transform: 'translate(${LAH[0]},${LAH[1]}) scale(0)' } }, { attr: { transform: 'translate(${LAH[0]},${LAH[1]}) scale(1)' }, duration: 1.35, ease: 'power2.out', immediateRender: false }, ${r2(tC + 0.1)});`);
  drawArrow(S, 's01-ar', r2(tC + 0.2), 1.5, { silent: true });
  kinds.forEach((_, i) => {
    const t0 = r2(tC + 0.25 + 0.13 * i), d = r2(0.9 + fr[i] * 1.2), [tx, ty] = at(fr[i]);
    S.J(`show('#s01-ug${i}', ${t0});`);
    place(S, `s01-u${i}`, t0, d, [r1(tx), r1(ty), -52 + (i % 2) * 6]);
  });
  const tLine = r2(w('सरहद') - 0.1), tFlag = r2(w('पहुँचाई?') - 0.1);
  S.J(`tl.fromTo('#s01-bline', { attr: { 'stroke-dashoffset': ${lineLen} } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.6, ease: 'power2.out', immediateRender: false }, ${tLine});
    tl.fromTo('#s01-nsg', { attr: { transform: 'scale(1,0)' }, opacity: 0 }, { attr: { transform: 'scale(1,1)' }, opacity: 1, duration: 0.4, ease: 'back.out(1.5)', immediateRender: false }, ${tFlag});
    wave('#s01-ns-flag', ${r2(tFlag + 0.3)}, ${r2(tD - tFlag - 0.3)}, 5, 0.4);`);
  gust(S, tC);
  kw(S, 'kC', r2(w('सरहद') - 0.15), r2(tD - w('सरहद') - 0.4), 'सरहद किसने पहुँचाई?', { top: 300, size: 78, dark: true });
  sfx(S, 'whoosh', r2(tC - 0.35), 0.3); sfx(S, 'drum', tC, 0.45, { len: 1.0 }); sfx(S, 'thud', tLine, 0.35); sfx(S, 'thud', tFlag, 0.5); sfx(S, 'whoosh', r2(tC + 0.2), 0.22);

  // ======================= D: his face, close, lit by the last gold light =======================
  const D = shot(S, 'D', tD, tE, { cam: [1.1, 540, 1300], layers: [
    [0, `${sky('s01-skyD', ['#2a1a4a', '#8a4a62', '#f6a850', '#ffd890'])}${rays('s01-rayD', 540, 1060, 20, 2600, '#fff0c0', 0.2, 0.045)}
      ${glow(S, 540, 1050, 640, 'glowGold', [[r2(tD + 0.05), 0.9, 0.35, 0.5, 0.45], [r2(tD + 0.95), 0.85, 0.3, 0.3, 0.4]])}`],
    [0.25, `${bird(180, 520, 1.5, tD, tE, 520, -30, 1.7)}${bird(800, 640, 1.1, tD, tE, -380, -24, 1.5)}${bird(420, 420, 0.8, tD, tE, 300, -14, 1.4)}`],
    [0.35, peaks(51, 1480, { rock: '#8a5a72', shade: '#6a4260', hMin: 260, hMax: 520, n: 6, line: 0 })],
    [0.6, `${peaks(52, 1680, { rock: '#a8643c', shade: '#7e4228', hMin: 200, hMax: 420, n: 5, line: 0 })}${wisp(540, 1560, 500, 60, 0.7, 160, tD, tE, 's01-hazeG')}`],
    [1, `${field(53, 1832, '#7a4430', { amp: 6, hi: '#d89a60' })}${hariSinghNalwa('s01-zD', 540, 1832, FIG('hero', 3.0), { arms: P.swordDown(), ex: { e: 'O', m: 'N' } })}`],
    [1.1, `${scrub(72, -300, 1400, 1850, 2200, 26, [300, 780])}`],
    [1.2, `${glints(S, [[470, 960, 0.9], [610, 1010, 0.8], [540, 1230, 1.1], [420, 1160, 0.7]], tD, tE)}${motes(7, 200, 880, 1500, tD, tE, 5)}`],
  ] });
  cam(D, tD, r2(tE - tD), [1.3, 540, 1260], 'power1.in');
  S.J(`brow('#s01-zD', ${r2(tD + 0.05)}, 9, 0.5); blink('#s01-zD', ${r2(tD + 0.6)});
    tl.fromTo('#s01-zD-nod', { attr: { transform: 'rotate(-1.2 0 -450)' } }, { attr: { transform: 'rotate(1.2 0 -450)' }, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 3, immediateRender: true }, ${tD});
    rot('#s01-rayD', ${tD}, 0, 5, ${r2(tE - tD)}, 'none');`);
  whip(S, tD, C, D, 'y', 1);
  // "ये थे…" sits in the free sky left of his face (not over the shield, the sword or the face)
  title(S, 'tD', w('ये'), r2(tE - w('ये') - 0.15), 'ये थे…', { top: 760, size: 92, sweep: 0.4 });
  S.html = S.html.replace('style="top:760px;font-size:92px"', 'style="top:760px;left:10px;width:380px;font-size:92px"');
  sfx(S, 'riser', tD, 0.2, { from: 1.6, len: 1.9, fin: 0.3 }); sfx(S, 'swell', r2(tD + 0.35), 0.25); sfx(S, 'whoosh', r2(tD - 0.1), 0.3);

  // ======================= E: the name, sword raised, the Nishan Sahib behind him =======================
  const E = shot(S, 'E', tE, S.dur, { cam: [1.12, 540, 1560], layers: [
    [0, `${sky('s01-skyE', ['#2e1c52', '#a0506a', '#f8ae58', '#ffe0a0'])}${rays('s01-rayE', 540, 1260, 22, 2800, '#fff2c8', 0.22, 0.045)}
      ${glow(S, 540, 1250, 700, 'glowGold', [[r2(tE + 0.1), 0.85, 0.4, 1.2, 0.8]])}<circle cx="540" cy="1260" r="150" fill="#fff4cc" opacity="0.9"/>`],
    [0.3, `${peaks(61, 1400, { rock: '#946078', shade: '#744868', hMin: 240, hMax: 480, n: 6, line: 0 })}${bird(200, 560, 1.3, tE, S.dur, 420, -26, 1.8)}${bird(860, 700, 1.0, tE, S.dur, -320, -20, 1.6)}`],
    [0.55, `${peaks(62, 1620, { rock: '#b0663c', shade: '#82452a', hMin: 200, hMax: 400, n: 5, line: 0 })}${wisp(540, 1560, 520, 70, 0.7, 140, tE, S.dur, 's01-hazeG')}`],
    [0.85, `${field(63, 1802, '#7a4430', { amp: 6, hi: '#d89a60' })}${nishanSahib('s01-nE', 300, 1800, 1.0)}${pennant('s01-pE', 800, 1800, 0.95, true, '#f2a81c', '#1f3a8a', 560)}`],
    [1, `${hariSinghNalwa('s01-zE', 540, 1800, FIG('hero', 1.7), { arms: P.swordDown(), ex: { e: 'O', m: 'N' } })}`],
    [1.1, `${scrub(73, -300, 1400, 1812, 2200, 28, [380, 700])}`],
    [1.25, `${motes(12, 120, 960, 1760, tE, S.dur, 8)}${rocks(97, [[-30, 1990, 1.7], [1110, 1970, 1.9]], '#3a2028', false)}`],
  ] });
  truck(E, tE, r2(S.dur - tE), 0, -110, 'power1.inOut');
  cam(E, tE, r2(S.dur - tE), [1.2, 540, 1560], 'power1.inOut');
  S.J(`swing('#s01-zE', ${r2(tE + 0.1)}, 0, -138, 0.35, 'back.out(1.4)'); face('#s01-zE', ${r2(tE + 0.3)}, 'O', 'O'); brow('#s01-zE', ${r2(tE + 0.3)}, 10, 0.3);
    wave('#s01-nE-flag', ${tE}, ${r2(S.dur - tE)}, 6, 0.42); wave('#s01-pE-flag', ${tE}, ${r2(S.dur - tE)}, 7, 0.36); rot('#s01-rayE', ${tE}, 0, 8, ${r2(S.dur - tE)}, 'none');
    tl.fromTo('#s01-zE-nod', { attr: { transform: 'rotate(-1.2 0 -450)' } }, { attr: { transform: 'rotate(1.2 0 -450)' }, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 4, immediateRender: true }, ${tE});`);
  fog(S, tE, 540, 1000, '#f8d9a0');
  title(S, 'tE', w('हरि'), r2(S.dur - w('हरि') - 0.06), 'सरदार हरि सिंह नलवा', { top: 290, size: 90, sweep: 0.55, hold: true });
  sfx(S, 'unsheath', r2(tE + 0.05), 0.5); sfx(S, 'impact', w('हरि'), 0.5); sfx(S, 'drum', w('नलवा'), 0.45, { len: 1.2 });

  scenes.push(S);
}
