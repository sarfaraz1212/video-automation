// cast.mjs: what Chamkaur needs and the kit lacks. One place, no people.
//
// kachiGarhi(x, y, k, o): the Kachi Garhi of Chamkaur (Ropar plain, Punjab): a two-storey mud-brick haveli on a
// small earthen mound. The Singhs held it in 1704; it is the film's one place, so every scene draws this one drawing.
//
// What it has, from what the place was (an artist's reading, not a survey; no reference image was downloaded):
//   - sun-dried mud brick and clay plaster, no stone and no dressed courses, ochre-brown, rain-streaked;
//   - walls that lean in (battered), flat roofs with a low mud parapet and small square merlons, no dome, no glass;
//   - log ends (beam ends) sticking out under the roofline, as in Punjab mud buildings;
//   - one low arched gate of studded wooden doors in a gatehouse, a square corner tower on each side, the right one
//     carrying a small open room (chaubara) on its roof; slit loopholes; two small shuttered windows on the haveli
//     behind the wall;
//   - a small mound it stands on (a "small hill"), with a worn track from the gate down to the plain.
//
// Scale: local units are drawn with a man = 100 px, then scaled by 2.54 * k, so k is the same k as FIG('jawan', k)
// (a jawan is RIG.jawanH = 254 px tall at k = 1). The gate is 1.6 men, the wall 2.5 men, the towers 3.5-4 men.
// (x, y) is the middle of the base of the mound on the plain; the drawing never goes below y, so it never floats:
// the mound is one drawing with the walls, and footing() puts a plinth, a ledge and a shadow under every wall block.
//
// Nothing here is drawn for the Guru, the Sahibzade or the Panj Pyare. The Nishan Sahib is the kit's own block:
// plant it at kachiGarhiMounts(x, y, k).roof (or .gatehouse), so the flag stands ON the roof, never beside it.
import { FIG, RIG, footing, groundAt, lowestGround, contactShadow, rng } from './kit.mjs';

const OL = '#2b1a14';
const r1 = (n) => Math.round(n * 10) / 10;
let uid = 0;

// local units: man = 100
export const GARHI = {
  man: 100,
  gate: { w: 96, h: 160 },          // 1.6 men
  wall: 250,                         // 2.5 men
  gatehouse: 300,
  towerL: 350,
  towerR: 400,
  span: [-370, 370],                 // the footprint of the walls on the mound top
  baseY: -130,                       // the walls' base line (the mound top), local
};
// the mound: a polyline, y grows down, 0 is the plain. Flat top at -130, wider than the walls (+-370).
export const GARHI_PROFILE = [[-780, 0], [-640, -26], [-520, -70], [-420, -118], [-390, -130], [390, -130], [420, -118], [520, -70], [640, -26], [780, 0]];

// px per local unit at this k (k is the jawan scale: a man is 254 * k px)
export const garhiScale = (k) => (RIG.jawanH / GARHI.man) * FIG('jawan', k);

// where things are in the world: the ground line, the walls' base, and the mounts for the Nishan Sahib
export function kachiGarhiMounts(x, y, k = 1) {
  const s = garhiScale(k), B = GARHI.baseY;
  const at = (lx, ly) => ({ x: r1(x + lx * s), y: r1(y + ly * s) });
  return {
    scale: s,
    ground: r1(y),                                   // the plain at the foot of the mound
    top: at(0, B),                                   // the mound top, in front of the gate
    gate: { ...at(0, B), w: r1(GARHI.gate.w * s), h: r1(GARHI.gate.h * s) },
    gatehouse: at(0, B - GARHI.gatehouse - 30),      // the flat roof of the gatehouse (a short staff goes here)
    roof: at(300, B - GARHI.towerR - 100),           // the roof of the tower room: the Nishan Sahib's foot
    parapet: { left: at(-300, B - GARHI.wall - 30), right: at(300, B - GARHI.wall - 30), y: r1(y + (B - GARHI.wall - 30) * s) },
    wallTop: r1(y + (B - GARHI.wall) * s),
    width: r1((GARHI.span[1] - GARHI.span[0]) * s),
    moundWidth: r1(1560 * s),
  };
}

export const PAL_garhi = { wall: '#b8946a', top: '#c9a97c', dark: '#8a6a46', door: '#6a4222', mound: '#9c8052', grass: '#7a8a4a' };

export function kachiGarhi(x, y, k = 1, o = {}) {
  const n = uid++, P = `kg${n}`;
  const c = { ...PAL_garhi, ...o };
  const wall = c.wall, top = c.top, dark = c.dark;
  const B = GARHI.baseY, profile = GARHI_PROFILE, s = garhiScale(k);
  const R = rng(1704 + n * 0 + (o.seed ?? 0));
  const slit = (cx, yy, h = 26) => `<rect data-part="loophole" x="${r1(cx - 4)}" y="${r1(yy)}" width="8" height="${h}" rx="3.5" fill="#2a1e1a"/>`;
  // square mud merlons (low, blunt), width w, every `step`
  const merlons = (x0, x1, yy, w = 26, h = 26, step = 44) => { let m = ''; for (let xx = x0; xx + w <= x1 + 0.01; xx += step) m += `<rect data-part="merlon" x="${r1(xx)}" y="${r1(yy - h)}" width="${w}" height="${h + 1}" fill="${top}" class="ol" style="stroke-width:3"/>`; return m; };
  // log ends under a roofline: short round beam ends sticking out of the plaster
  const beams = (x0, x1, yy, step = 56) => { let m = ''; for (let xx = x0; xx <= x1; xx += step) m += `<ellipse data-part="beam-end" cx="${r1(xx)}" cy="${r1(yy)}" rx="7" ry="6" fill="#5a3a20" stroke="${OL}" stroke-width="2"/>`; return m; };
  // clay-plaster bands: uneven horizontal courses of lep, a few cracks and patches of bare brick
  const plaster = (x0, x1, y0, y1) => {
    let m = '';
    for (let yy = y0 + 46; yy < y1 - 20; yy += 46) m += `<path d="M${x0},${yy} Q${r1((x0 + x1) / 2)},${r1(yy + (R() - 0.5) * 10)} ${x1},${r1(yy + (R() - 0.5) * 8)}" stroke="rgba(70,44,20,.30)" stroke-width="2.6" fill="none"/>`;
    for (let i = 0; i < Math.max(2, Math.round((x1 - x0) / 90)); i++) {
      const cx = x0 + 24 + R() * (x1 - x0 - 48), cy = y0 + 40 + R() * (y1 - y0 - 90);
      m += `<path d="M${r1(cx)},${r1(cy)} l${r1(6 + R() * 8)},${r1(14 + R() * 10)} l${r1(-8 + R() * 6)},${r1(10 + R() * 8)}" stroke="rgba(50,30,12,.45)" stroke-width="2" fill="none"/>`;
    }
    if (x1 - x0 > 160) { const px = x0 + 30 + R() * (x1 - x0 - 120), py = y0 + 60 + R() * (y1 - y0 - 130); m += `<rect x="${r1(px)}" y="${r1(py)}" width="54" height="34" rx="4" fill="#a8683c" opacity="0.55"/><path d="M${r1(px)},${r1(py + 17)} L${r1(px + 54)},${r1(py + 17)} M${r1(px + 27)},${r1(py)} L${r1(px + 27)},${r1(py + 17)}" stroke="rgba(60,30,10,.5)" stroke-width="2"/>`; }
    return m;
  };
  // rain streaks that run down from the roofline
  const streaks = (x0, x1, y0, h) => { let m = ''; for (let xx = x0 + 18; xx < x1 - 10; xx += 38 + R() * 24) m += `<path d="M${r1(xx)},${r1(y0)} l${r1(R() * 4 - 2)},${r1(h * (0.4 + R() * 0.5))}" stroke="rgba(60,36,16,.22)" stroke-width="5" stroke-linecap="round"/>`; return m; };
  const foot = (x0, x1) => footing(profile, x0, x1, B, { wall, dark, ledge: 10, ledgeCol: dark, id: `${P}f${uid++}` });

  // ---- the mound: one drawing with the walls; lowest point is y = 0 (the plain), nothing below it ----
  const moundPath = `M${profile.map((p) => p.join(',')).join(' L')} Z`;
  let tufts = '';
  for (let i = 0; i < 16; i++) {
    const tx = -700 + R() * 1400, gy = groundAt(profile, tx);
    if (Math.abs(tx) < 130 && gy > B) continue;           // the track
    tufts += `<path d="M${r1(tx)},${r1(gy + 4)} l-5,-14 M${r1(tx)},${r1(gy + 4)} l1,-17 M${r1(tx)},${r1(gy + 4)} l7,-12" stroke="${c.grass}" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  }
  const mound = `<g data-part="mound" data-base="0" data-top="${B}">
      <path d="${moundPath}" fill="${c.mound}" class="ol"/>
      <path d="M-250,${B} L390,${B} L420,-118 L520,-70 L640,-26 L780,0 L260,0 Z" fill="rgba(40,24,8,.16)"/>
      <path d="M-520,-70 Q-440,-96 -390,-124 M-640,-26 Q-590,-44 -560,-52" stroke="rgba(255,240,200,.22)" stroke-width="4" fill="none"/>
      <path d="M-70,${B} L70,${B} L150,0 L-110,0 Z" fill="#c4a874" opacity="0.8"/>
      <path d="M-40,${B + 20} L-70,-60 M30,${B + 24} L52,-50" stroke="rgba(90,60,30,.35)" stroke-width="3" fill="none"/>
      ${tufts}
    </g>`;

  // ---- the haveli behind the wall: a second storey with two small shuttered windows, a flat roof with a parapet ----
  const hx0 = -200, hx1 = 200, ht = B - 395;
  const shutterWin = (cx, wy) => `<g data-part="window"><path d="M${cx - 18},${wy} L${cx - 18},${wy - 34} Q${cx},${wy - 52} ${cx + 18},${wy - 34} L${cx + 18},${wy} Z" fill="#2a1e1a" class="ol" style="stroke-width:3"/><path d="M${cx},${wy} L${cx},${wy - 46}" stroke="#6a4222" stroke-width="3"/><path d="M${cx - 24},${wy + 2} L${cx + 24},${wy + 2}" stroke="${dark}" stroke-width="6" stroke-linecap="round"/></g>`;
  const haveli = `<g data-part="haveli">
      <path d="M${hx0},${B - 200} L${hx0 + 6},${ht} L${hx1 - 6},${ht} L${hx1},${B - 200} Z" fill="${wall}" class="ol"/>
      ${plaster(hx0, hx1, ht, B - 200)}
      <path d="M${hx0 + 150},${ht} L${hx1 - 6},${ht} L${hx1},${B - 200} L${hx0 + 160},${B - 200} Z" fill="rgba(50,28,10,.16)"/>
      <rect x="${hx0 - 6}" y="${ht - 4}" width="${hx1 - hx0 + 12}" height="30" fill="${top}" class="ol" style="stroke-width:3"/>
      ${beams(hx0 + 20, hx1 - 10, ht + 40, 48)}
      ${merlons(hx0 + 4, hx1 - 4, ht - 4, 24, 22, 40)}
      ${shutterWin(-110, B - 258)}${shutterWin(110, B - 258)}
    </g>`;

  // ---- the curtain wall between the towers: leaning in, a plaster band, beam ends, a low parapet ----
  const wt = B - GARHI.wall;                      // top of the wall body
  const wallBody = `M-336,${B} L-322,${wt} L322,${wt} L336,${B} Z`;
  const curtain = `<g data-part="wall" data-x0="-336" data-x1="336" data-base="${B}" data-h="${GARHI.wall}">
      <path d="${wallBody}" fill="${wall}" class="ol"/>
      ${plaster(-322, 322, wt, B)}${streaks(-322, 322, wt + 30, GARHI.wall - 40)}
      <path d="M-336,${B - 54} L336,${B - 54} L336,${B} L-336,${B} Z" fill="rgba(60,34,14,.16)"/>
      <rect x="-326" y="${wt - 30}" width="652" height="34" fill="${top}" class="ol" style="stroke-width:3"/>
      ${beams(-300, 300, wt + 26, 60)}
      ${merlons(-318, 322, wt - 30, 26, 24, 44)}
      ${[-200, -130, 130, 200].map((cx) => slit(cx, wt + 58, 26)).join('')}${[-250, 250].map((cx) => slit(cx, wt + 120, 30)).join('')}
    </g>`;

  // ---- a square corner tower, leaning in, a roof parapet and loopholes ----
  const tower = (cx, w, h, part) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, t = B - h;
    return `<g data-part="${part}" data-x0="${x0}" data-x1="${x1}" data-cx="${cx}" data-base="${B}" data-h="${h}">
      <path d="M${x0 - 8},${B} L${x0 + 3},${t} L${x1 - 3},${t} L${x1 + 8},${B} Z" fill="${wall}" class="ol"/>
      ${plaster(x0, x1, t, B)}${streaks(x0, x1, t + 30, h - 60)}
      <path d="M${cx + w * 0.12},${t} L${x1 - 3},${t} L${x1 + 8},${B} L${cx + w * 0.12},${B} Z" fill="rgba(50,28,10,.2)"/>
      <rect x="${x0 - 8}" y="${t - 4}" width="${w + 16}" height="32" fill="${top}" class="ol" style="stroke-width:3"/>
      ${beams(x0 + 12, x1 - 8, t + 42, 46)}
      ${merlons(x0 - 2, x1 + 2, t - 4, 22, 24, 38)}
      ${slit(cx - 18, t + 80, 30)}${slit(cx + 18, t + 80, 30)}${slit(cx, t + 170, 32)}
    </g>`;
  };
  const tL = tower(-300, 130, GARHI.towerL, 'tower');
  let tR = tower(300, 130, GARHI.towerR, 'tower');
  // the chaubara: a small open room on the right tower's roof, a flat roof that overhangs on beam ends
  const rt = B - GARHI.towerR - 28, rcx = 300;
  const chaubara = `<g data-part="chaubara" data-cx="${rcx}" data-base="${rt}">
      <rect x="${rcx - 46}" y="${rt - 74}" width="92" height="76" fill="${wall}" class="ol"/>
      <path d="M${rcx - 22},${rt} L${rcx - 22},${rt - 46} Q${rcx},${rt - 66} ${rcx + 22},${rt - 46} L${rcx + 22},${rt} Z" fill="#2a1e1a" class="ol" style="stroke-width:3"/>
      <rect x="${rcx - 60}" y="${rt - 94}" width="120" height="24" fill="${top}" class="ol" style="stroke-width:3"/>
      ${beams(rcx - 48, rcx + 48, rt - 82, 32)}
      <rect x="${rcx - 60}" y="${rt - 104}" width="120" height="12" fill="${dark}" class="ol" style="stroke-width:3"/>
    </g>`;

  // ---- the gatehouse: a squat block, a low arched gate of studded wooden doors, a wicket window above ----
  const gx0 = -82, gx1 = 82, gt = B - GARHI.gatehouse, gh = GARHI.gate.h, gw = GARHI.gate.w / 2;
  let studs = '';
  for (const [yy, xs] of [[-24, [-34, -14, 14, 34]], [-52, [-34, -14, 14, 34]], [-80, [-34, -14, 14, 34]], [-108, [-34, -14, 14, 34]], [-132, [-14, 14]]]) for (const sx of xs) studs += `<circle data-part="stud" cx="${sx}" cy="${B + yy}" r="3.4" fill="#c9b27a" stroke="#2a1e1a" stroke-width="1.2"/>`;
  const gatehouse = `<g data-part="gatehouse" data-x0="${gx0}" data-x1="${gx1}" data-base="${B}" data-h="${GARHI.gatehouse}">
      <path d="M${gx0 - 6},${B} L${gx0 + 2},${gt} L${gx1 - 2},${gt} L${gx1 + 6},${B} Z" fill="${wall}" class="ol"/>
      ${plaster(gx0, gx1, gt, B)}
      <path d="M${gx0 + 90},${gt} L${gx1 - 2},${gt} L${gx1 + 6},${B} L${gx0 + 100},${B} Z" fill="rgba(50,28,10,.16)"/>
      <rect x="${gx0 - 10}" y="${gt - 4}" width="${gx1 - gx0 + 20}" height="30" fill="${top}" class="ol" style="stroke-width:3"/>
      ${beams(gx0 + 8, gx1 - 6, gt + 40, 40)}
      ${merlons(gx0 - 6, gx1 + 6, gt - 4, 22, 24, 38)}
      <path d="M-14,${gt + 90} L-14,${gt + 62} Q0,${gt + 46} 14,${gt + 62} L14,${gt + 90} Z" fill="#2a1e1a"/>
      <g data-part="gate" data-x0="${-gw}" data-x1="${gw}" data-cx="0" data-base="${B}" data-h="${gh}">
        <path d="M${-gw - 12},${B} L${-gw - 12},${B - gh * 0.62} Q${-gw - 6},${B - gh * 0.92} 0,${B - gh - 22} Q${gw + 6},${B - gh * 0.92} ${gw + 12},${B - gh * 0.62} L${gw + 12},${B} Z" fill="${top}" class="ol" style="stroke-width:3"/>
        <path d="M${-gw},${B} L${-gw},${B - gh * 0.62} Q${-gw * 0.92},${B - gh * 0.86} 0,${B - gh} Q${gw * 0.92},${B - gh * 0.86} ${gw},${B - gh * 0.62} L${gw},${B} Z" fill="${c.door}" class="ol" style="stroke-width:3"/>
        <path d="M0,${B} L0,${B - gh}" stroke="#2a1e1a" stroke-width="3"/>
        <path d="M${-gw},${B - 40} L${gw},${B - 40} M${-gw},${B - 108} L${gw},${B - 108}" stroke="#2a2a30" stroke-width="7"/>
        <path d="M-24,${B} L-24,${B - 120} M24,${B} L24,${B - 120}" stroke="#3a200e" stroke-width="2"/>
        ${studs}<circle cx="-8" cy="${B - 70}" r="5" fill="none" stroke="#2a2a30" stroke-width="3"/><circle cx="8" cy="${B - 70}" r="5" fill="none" stroke="#2a2a30" stroke-width="3"/>
      </g>
    </g>`;

  const defs = '';
  return `<g data-fort="kachi-garhi" data-k="fort" data-base="${r1(y)}" data-gate-h="${r1(gh * s)}" data-scale="${r1(s * 1000) / 1000}" transform="translate(${r1(x)},${r1(y)}) scale(${r1(s * 1000) / 1000})">${defs}
    ${contactShadow(0, 0, 1500, { a: 0.28 })}
    ${mound}
    ${foot(-372, 372)}
    ${haveli}${curtain}${tL}${tR}${chaubara}${gatehouse}
  </g>`;
}

// the garhi's own inside, for the night shots that sit in the courtyard or the room: a mud wall with a slit window
// and the floor line. (x, y) is the middle of the floor line; w is the wall width. Same mud, same plaster, same beam ends.
export function kachiGarhiWall(x, y, w = 900, k = 1, o = {}) {
  const c = { ...PAL_garhi, ...o }, s = garhiScale(k), h = 340;
  const R = rng(1705 + (o.seed ?? 0));
  const x0 = -w / 2, x1 = w / 2;
  let bands = '', cracks = '';
  for (let yy = -h + 46; yy < -20; yy += 46) bands += `<path d="M${x0},${yy} Q0,${r1(yy + (R() - 0.5) * 10)} ${x1},${r1(yy + (R() - 0.5) * 8)}" stroke="rgba(70,44,20,.30)" stroke-width="2.6" fill="none"/>`;
  for (let i = 0; i < Math.round(w / 140); i++) { const cx = x0 + 30 + R() * (w - 60), cy = -h + 40 + R() * (h - 120); cracks += `<path d="M${r1(cx)},${r1(cy)} l${r1(6 + R() * 8)},${r1(14 + R() * 10)} l${r1(-8 + R() * 6)},${r1(10 + R() * 8)}" stroke="rgba(50,30,12,.45)" stroke-width="2" fill="none"/>`; }
  let beams = '';
  for (let xx = x0 + 30; xx < x1; xx += 60) beams += `<ellipse data-part="beam-end" cx="${xx}" cy="${-h + 22}" rx="7" ry="6" fill="#5a3a20" stroke="${OL}" stroke-width="2"/>`;
  return `<g data-fort="kachi-garhi-wall" data-base="${r1(y)}" transform="translate(${r1(x)},${r1(y)}) scale(${r1(s * 1000) / 1000})">
    ${contactShadow(0, 0, w, { a: 0.3 })}
    <rect x="${x0}" y="${-h}" width="${w}" height="${h}" fill="${c.wall}" class="ol"/>${bands}${cracks}
    <rect x="${x0 - 6}" y="${-h - 6}" width="${w + 12}" height="30" fill="${c.top}" class="ol" style="stroke-width:3"/>${beams}
    <path d="M${-w * 0.2 - 16},${-130} L${-w * 0.2 - 16},${-190} Q${-w * 0.2},${-212} ${-w * 0.2 + 16},${-190} L${-w * 0.2 + 16},${-130} Z" fill="#1a1620" class="ol" style="stroke-width:3"/>
    <rect x="${x0}" y="-10" width="${w}" height="10" fill="rgba(50,28,10,.3)"/>
  </g>`;
}
