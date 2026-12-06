// lib/forts.mjs: reusable fort, castle and building drawings that never float (see FORTS-GUIDE.md).
// Pure SVG strings, no film rig needed. Every drawing is in local coordinates (feet / base at the y the function
// documents) and is placed with <g transform="translate(x,y) scale(k)">; ids are only used when you pass them.
//
// Rule behind every function here (Razz, Zorawar v3 notes 2, 5, 6): a building's base must END ON the ground. Either
//   (a) the base is cut into the ground profile with footing(): a plinth fills any gap down to the ground line, and
//       a terrace ledge + contact shadow sits under it; or
//   (b) the rock and the fort are one drawing (hillFort draws the crag from the same profile it stands on).
// Never draw a crag separately and set the fort on top of it with a flat base.

export const OL = '#2b1a14';
const r1 = (n) => Math.round(n * 10) / 10;
let uid = 0;

// ---------------- ground profiles ----------------
// A profile is a polyline [[x, y], ...] sorted by x (the ground line seen from the side). y grows downward.
export function groundAt(profile, x) {
  if (typeof profile === 'function') return profile(x);
  if (x <= profile[0][0]) return profile[0][1];
  for (let i = 1; i < profile.length; i++) {
    const [x1, y1] = profile[i], [x0, y0] = profile[i - 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
  }
  return profile[profile.length - 1][1];
}
// the lowest point of the ground (largest y) under a footprint x0..x1
export function lowestGround(profile, x0, x1, step = 10) {
  let m = -Infinity;
  for (let x = x0; x <= x1 + 0.01; x += step) m = Math.max(m, groundAt(profile, x));
  return m;
}
// the same profile scaled and moved into another frame (world -> a fort's local frame: toLocal(profile, fx, fy, k))
export const toLocal = (profile, fx, fy, k) => profile.map(([x, y]) => [r1((x - fx) / k), r1((y - fy) / k)]);

// ---------------- footing ----------------
// footing(profile, x0, x1, yBase, o): SVG for the foundation of a wall whose base line is y = yBase between x0 and x1.
//   - plinth: stone from yBase down to the ground wherever the ground is lower than the base (no gap, ever);
//   - ledge: a terrace slab under the base, so a wall that stands in front of a slope still sits on a shelf;
//   - shadow: a soft dark band along the foot, the contact shadow.
// Draw it AFTER the rock and BEFORE the wall. o: { wall, dark, sink, ledge (px), id }
export function footing(profile, x0, x1, yBase, o = {}) {
  const wall = o.wall || '#a88e6a', dark = o.dark || '#7a664a', sink = o.sink ?? 8, ledge = o.ledge ?? 22;
  const id = o.id || `fp${uid++}`;
  const pts = [];
  for (let x = x1; x >= x0 - 0.01; x -= 20) pts.push([r1(x), r1(Math.max(groundAt(profile, x), yBase) + sink)]);
  pts.push([r1(x0), r1(Math.max(groundAt(profile, x0), yBase) + sink)]);
  const poly = `M${x0},${yBase - 2} L${x1},${yBase - 2} L${pts.map((p) => p.join(',')).join(' L')} Z`;
  const low = lowestGround(profile, x0, x1) + sink;
  // stone courses clipped to the plinth
  let courses = '';
  for (let yy = yBase + 26; yy < low + 40; yy += 26) courses += `<path d="M${x0 - 4},${yy} L${x1 + 4},${yy}" stroke="${dark}" stroke-width="4" opacity="0.55"/>`;
  const shadow = `<path d="M${x0 - 36},${r1(groundAt(profile, x0 - 36) + 10)} ${[...Array(Math.max(2, Math.round((x1 - x0 + 72) / 40)))].map((_, i, a) => { const x = x0 - 36 + ((x1 - x0 + 72) * (i + 1)) / a.length; return `L${r1(x)},${r1(groundAt(profile, x) + 10)}`; }).join(' ')}" fill="none" stroke="rgba(24,14,8,0.34)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`;
  const slab = ledge > 0 ? `<path d="M${x0 - 18},${yBase - 2} L${x1 + 18},${yBase - 2} L${x1 + 8},${yBase + ledge} L${x0 - 8},${yBase + ledge} Z" fill="${o.ledgeCol || dark}" class="ol" style="stroke-width:3"/><path d="M${x0 - 14},${yBase + 2} L${x1 + 14},${yBase + 2}" stroke="rgba(255,255,255,.28)" stroke-width="4"/>` : '';
  return `${shadow}<clipPath id="${id}"><path d="${poly}"/></clipPath><path d="${poly}" fill="${wall}" class="ol" style="stroke-width:3"/><g clip-path="url(#${id})">${courses}</g>${slab}`;
}

// ---------------- the Dogra hill fort (Reasi / Bhimgarh, Kishtwar, Bahu) ----------------
// Base of the walls is local y = -70; the gate is 1.6 men tall, the walls about 3-4 men (at k so that a man = 254 * k_men).
// o: { wall, top, dark, rock (a colour, or 'none' when you draw the ground yourself), profile (local ground polyline),
//      flag (id for a pennant on the keep), khalsa (id: a Khalsa Nishan Sahib on the keep instead), ledge }
export const HILL_PROFILE = [[-760, 340], [-600, 120], [-440, -30], [-360, -60], [-340, -68], [340, -68], [360, -60], [440, -30], [600, 120], [760, 340]];
export function hillFort(x, y, k, o = {}) {
  const wall = o.wall || '#a88e6a', top = o.top || '#bca27c', dark = o.dark || '#7a664a';
  const profile = o.profile || HILL_PROFILE;
  const merl = (x0, x1, yy) => { let s = ''; for (let xx = x0; xx < x1; xx += 40) s += `<rect x="${xx}" y="${yy - 22}" width="24" height="24" fill="${top}" class="ol" style="stroke-width:3"/>`; return s; };
  const rock = o.rock === 'none' ? '' : `<path d="M${profile.map((p) => p.join(',')).join(' L')} L${profile[profile.length - 1][0]},700 L${profile[0][0]},700 Z" fill="${o.rock || '#6a6a5a'}" class="ol"/>
      <path d="M${profile[Math.floor(profile.length / 2)][0]},${profile[Math.floor(profile.length / 2)][1]} L${profile[profile.length - 2][0]},${profile[profile.length - 2][1]} L${profile[profile.length - 1][0]},${profile[profile.length - 1][1]} L${profile[profile.length - 1][0] - 400},700 L0,700 Z" fill="rgba(0,0,0,.18)"/>`;
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="fort">
      ${rock}
      ${footing(profile, -340, 340, -70, { wall, dark, ledge: o.ledge ?? 14 })}
      <rect x="-260" y="-260" width="520" height="190" fill="${wall}" class="ol"/>${merl(-256, 260, -260)}
      ${[-1, 1].map((sd) => `<path d="M${sd * 260 - 70},-70 L${sd * 260 - 60},-330 Q${sd * 260},-350 ${sd * 260 + 60},-330 L${sd * 260 + 70},-70 Z" fill="${wall}" class="ol"/>${merl(sd * 260 - 60, sd * 260 + 64, -332)}`).join('')}
      <rect x="-90" y="-420" width="180" height="170" fill="${wall}" class="ol"/>${merl(-86, 90, -420)}
      <path d="M-50,-70 L-50,-160 Q0,-210 50,-160 L50,-70 Z" fill="${dark}" class="ol"/>
      ${[-180, -120, 120, 180].map((xx) => `<rect x="${xx - 8}" y="-200" width="16" height="30" rx="8" fill="#2a1e1a"/>`).join('')}
      ${o.flag ? `<path d="M0,-420 L0,-560" stroke="${OL}" stroke-width="7"/><g transform="translate(0,-556)"><g id="${o.flag}" data-k="flag"><path d="M0,0 L120,18 L90,40 L120,64 L0,72 Z" fill="#f0962a" class="ol" style="stroke-width:3"/><path d="M0,26 L80,36 L66,40 L80,46 L0,50 Z" fill="#b8243a"/></g></g>` : ''}
    </g>`;
}

// ---------------- the Dogra fort, as Bhimgarh (Reasi) really looks (added for Zorawar v6; hillFort above is untouched) ----------------
// Photos: Wikimedia Commons "Bhimgarh Fort, Reasi.jpg", "Bhimgarh fort reasi 1.jpg". A long plain curtain wall of small dressed
// sandstone stones that steps down with the hilltop; tall ROUND burj with a string course, loopholes and a rounded (kangura)
// crest; one square gate tower with an arched, studded gate, a jharokha window and a small chhatri; whitewashed crest; all on a
// wooded hilltop. No pointed roofs, no European keep. Every part carries data-part (and its size) so tools can count and measure it.
// Local units: a man standing at the gate is DOGRA.man = 100 px tall, so the gate is 1.6 men, the wall 3.3 men, a burj 4 men and the
// gate tower 5.2 men (FORTS-GUIDE.md section 2). The walls' base follows DOGRA_PROFILE; the span is x -765 .. 765.
// o: { wall, top (the whitewashed crest), dark, rock (a colour, or 'none' when the scene draws the hill itself), profile (local ground
//      polyline), flag (id of the cloth group on the chhatri), ledge }
export const DOGRA_PROFILE = [[-1080, 420], [-860, 150], [-820, -20], [-800, -50], [-760, -68], [290, -68], [310, -62], [370, -44], [430, -40], [800, -40], [830, -32], [900, 60], [1100, 420]];
export const DOGRA = { man: 100, gate: { x: 215, w: 96, h: 160 }, wall: 330, burj: 400, tower: 520, span: [-765, 765] };
// a profile given in local units, moved into the world (the inverse of toLocal)
export const toWorld = (profile, fx, fy, k) => profile.map(([x, y]) => [r1(fx + x * k), r1(fy + y * k)]);
let dgUid = 0;
// blend two #rrggbb colours (t = 0 gives a, 1 gives b)
const mix = (a, b, t) => { const p = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
export function dograFort(x, y, k, o = {}) {
  const n = dgUid++, P = `dg${n}`;
  const wall = o.wall || '#b8946a', top = o.top || '#ead9bc', dark = o.dark || '#7a5a3a', profile = o.profile || DOGRA_PROFILE;
  const slit = (cx, yy, h = 26) => `<rect data-part="loophole" x="${r1(cx - 4)}" y="${r1(yy)}" width="8" height="${h}" rx="4" fill="#2a1e1a"/>`;
  // rounded crest merlons (kangura) in a row: width w, height h, rounded top, every `step` px
  const crest = (x0, x1, yy, w = 26, h = 32, step = 40) => { let s = ''; for (let xx = x0; xx + w <= x1 + 0.01; xx += step) s += `<path data-part="kangura" d="M${r1(xx)},${r1(yy)} L${r1(xx)},${r1(yy - h * 0.55)} Q${r1(xx)},${r1(yy - h)} ${r1(xx + w / 2)},${r1(yy - h)} Q${r1(xx + w)},${r1(yy - h)} ${r1(xx + w)},${r1(yy - h * 0.55)} L${r1(xx + w)},${r1(yy)} Z" fill="${top}" class="ol" style="stroke-width:3"/>`; return s; };
  const foot = (x0, x1, base) => `<g data-part="footing" data-x0="${x0}" data-x1="${x1}">${footing(profile, x0, x1, base, { wall, dark, ledge: o.ledge ?? 10, ledgeCol: dark, id: `${P}f${foot.i++}` })}</g>`;
  foot.i = 0;
  const baseAt = (x0, x1) => r1(groundAt(profile, (x0 + x1) / 2));
  const stones = (d) => `<path d="${d}" fill="url(#${P}s)"/>`;
  // a stretch of curtain wall: body, stone courses, whitewashed parapet with loopholes, rounded merlons
  const wallPart = (x0, x1) => {
    const b = baseAt(x0, x1), t = b - DOGRA.wall, body = `M${x0},${b} L${x0},${t} L${x1},${t} L${x1},${b} Z`;
    let holes = '';
    for (let xx = x0 + 33; xx < x1 - 20; xx += 80) holes += slit(xx, t + 5, 20);
    for (let xx = x0 + 70; xx < x1 - 40; xx += 120) holes += slit(xx, t + 120, 34);
    return { b, svg: `${foot(x0, x1, b)}<g data-part="wall" data-x0="${x0}" data-x1="${x1}" data-base="${b}" data-h="${DOGRA.wall}"><path d="${body}" fill="${wall}" class="ol"/>${stones(body)}<path d="M${x0},${b - 64} L${x1},${b - 64} L${x1},${b} L${x0},${b} Z" fill="rgba(60,34,16,.13)"/><path d="M${x0},${t} L${x1},${t} L${x1},${t + 34} L${x0},${t + 34} Z" fill="${top}" class="ol" style="stroke-width:3"/><path d="M${x0},${t + 44} L${x1},${t + 44}" stroke="${dark}" stroke-width="5" opacity="0.6"/>${holes}${crest(x0 + 10, x1 - 8, t, 26, 32, 40)}</g>` };
  };
  // a round burj: a slightly battered cylinder lit from the left, a string course, two rows of loopholes, a corbelled crest of kangura
  const burj = (cx, r, h) => {
    const b = baseAt(cx - r, cx + r), t = b - h, mid = b - h * 0.5;
    const body = `M${cx - r - 6},${b} L${cx - r},${t + 26} L${cx + r},${t + 26} L${cx + r + 6},${b} Z`;
    let holes = '', rows = [0.42, 0.7];
    for (const f of rows) for (const sx of [-0.66, 0, 0.66]) holes += slit(cx + r * sx, t + h * f - 14, 28);
    let mer = '';
    for (let a = -72; a <= 72; a += 18) { const c = Math.cos((a * Math.PI) / 180), w = Math.max(10, 28 * c); mer += crest(cx + (r + 4) * Math.sin((a * Math.PI) / 180) - w / 2, cx + (r + 4) * Math.sin((a * Math.PI) / 180) + w / 2 + 0.5, t, w, 34, 100); }
    // a cylinder is lit from the left and falls into shade on the right (a gradient, not a hard strip); its string course and its
    // rim curve down at the middle, the way a band around a round tower looks seen from below
    const gid = `${P}g${burj.i++}`, curve = (yy, hh, ex) => `M${cx - r - ex},${r1(yy)} L${cx + r + ex},${r1(yy)} L${cx + r + ex},${r1(yy + hh)} Q${cx},${r1(yy + hh + 16)} ${cx - r - ex},${r1(yy + hh)} Z`;
    return { b, t, svg: `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(wall, '#fff0d0', 0.3)}"/><stop offset="0.42" stop-color="${wall}"/><stop offset="1" stop-color="${mix(wall, '#2a1206', 0.5)}"/></linearGradient></defs>${foot(cx - r - 6, cx + r + 6, b)}<g data-part="burj" data-x0="${cx - r}" data-x1="${cx + r}" data-cx="${cx}" data-r="${r}" data-base="${b}" data-h="${h}" data-holes="6"><path d="${body}" fill="url(#${gid})" class="ol"/>${stones(body)}<path d="${curve(t + h * 0.3, 14, 8)}" fill="${top}" class="ol" style="stroke-width:3"/>${holes}<path d="${curve(t, 28, 10)}" fill="${top}" class="ol" style="stroke-width:3"/>${mer}</g>` };
  };
  burj.i = 0;
  const [bA, bB, bC] = [burj(-645, 120, DOGRA.burj), burj(-125, 120, DOGRA.burj), burj(655, 110, 380)];
  const walls = [wallPart(-525, -245), wallPart(-5, 125), wallPart(305, 545)];
  // the gate tower: square, battered, with the gate at its foot, a jharokha above it, a chhatri on the roof
  const tx0 = 125, tx1 = 305, tc = DOGRA.gate.x, tb = baseAt(tx0, tx1), tt = tb - DOGRA.tower;
  const tbody = `M${tx0 - 4},${tb} L${tx0 + 4},${tt + 26} L${tx1 - 4},${tt + 26} L${tx1 + 4},${tb} Z`;
  const gh = DOGRA.gate.h, gw = DOGRA.gate.w / 2, gb = tb;
  const arch = (dx, dy, hw, h) => `M${tc - hw + dx},${gb + dy} L${tc - hw + dx},${gb + dy - h * 0.62} Q${tc - hw * 0.92 + dx},${gb + dy - h * 0.85} ${tc + dx},${gb + dy - h} Q${tc + hw * 0.92 + dx},${gb + dy - h * 0.85} ${tc + hw + dx},${gb + dy - h * 0.62} L${tc + hw + dx},${gb + dy} Z`;
  let studs = '';
  for (const [yy, xs] of [[-26, [-36, -16, 16, 36]], [-52, [-36, -16, 16, 36]], [-78, [-36, -16, 16, 36]], [-104, [-36, -16, 16, 36]], [-124, [-16, 16]], [-142, [-14, 14]]]) for (const sx of xs) studs += `<circle data-part="stud" cx="${tc + sx}" cy="${gb + yy}" r="3.6" fill="#c9b27a" stroke="#2a1e1a" stroke-width="1.2"/>`;
  const gate = `<g data-part="gate" data-x0="${tc - gw}" data-x1="${tc + gw}" data-cx="${tc}" data-base="${gb}" data-h="${gh}"><path d="M${tc - gw - 14},${gb} L${tc - gw - 14},${gb - gh * 0.62} Q${tc - gw - 8},${gb - gh * 0.9} ${tc},${gb - gh - 26} Q${tc + gw + 8},${gb - gh * 0.9} ${tc + gw + 14},${gb - gh * 0.62} L${tc + gw + 14},${gb} Z" fill="${top}" class="ol" style="stroke-width:3"/><path data-part="gate-arch" d="${arch(0, 0, gw, gh)}" fill="#5a3418" class="ol" style="stroke-width:3"/><path d="M${tc},${gb} L${tc},${gb - gh}" stroke="#2a1e1a" stroke-width="3"/><path d="M${tc - gw},${gb - 38} L${tc + gw},${gb - 38} M${tc - gw},${gb - 112} L${tc + gw},${gb - 112}" stroke="#2a2a30" stroke-width="7"/><path d="M${tc - 24},${gb} L${tc - 24},${gb - 120} M${tc + 24},${gb} L${tc + 24},${gb - 120}" stroke="#3a200e" stroke-width="2"/>${studs}<circle cx="${tc - 8}" cy="${gb - 70}" r="5" fill="none" stroke="#2a2a30" stroke-width="3"/><circle cx="${tc + 8}" cy="${gb - 70}" r="5" fill="none" stroke="#2a2a30" stroke-width="3"/><rect x="${tc - gw - 20}" y="${gb - 2}" width="${gw * 2 + 40}" height="12" fill="${dark}" class="ol" style="stroke-width:3"/></g>`;
  // jharokha: a stone balcony window that juts out of the tower face on three corbels, with a curved eave
  const jx = tc, jy = tb - 330;
  const jharokha = `<g data-part="jharokha">${[-26, 0, 26].map((d) => `<path d="M${jx + d - 9},${jy} L${jx + d + 9},${jy} L${jx + d},${jy + 22} Z" fill="${top}" class="ol" style="stroke-width:3"/>`).join('')}<rect x="${jx - 46}" y="${jy - 8}" width="92" height="12" fill="${top}" class="ol" style="stroke-width:3"/><rect x="${jx - 40}" y="${jy - 70}" width="80" height="62" fill="${wall}" class="ol" style="stroke-width:3"/><path d="M${jx - 22},${jy - 8} L${jx - 22},${jy - 46} Q${jx - 22},${jy - 62} ${jx},${jy - 64} Q${jx + 22},${jy - 62} ${jx + 22},${jy - 46} L${jx + 22},${jy - 8} Z" fill="#2a1e1a"/><path d="M${jx - 30},${jy - 8} L${jx - 30},${jy - 60} M${jx + 30},${jy - 8} L${jx + 30},${jy - 60}" stroke="${top}" stroke-width="8"/><path d="M${jx - 52},${jy - 70} Q${jx - 40},${jy - 82} ${jx},${jy - 100} Q${jx + 40},${jy - 82} ${jx + 52},${jy - 70} Z" fill="${top}" class="ol" style="stroke-width:3"/><circle cx="${jx}" cy="${jy - 104}" r="5" fill="#d8b040" class="ol" style="stroke-width:2"/></g>`;
  // chhatri: four slim pillars under a dome, on the roof of the gate tower; the flag stands on its finial
  const cy = tt;
  const chhatri = `<g data-part="chhatri"><rect x="${tc - 52}" y="${cy - 8}" width="104" height="12" fill="${top}" class="ol" style="stroke-width:3"/>${[-40, -14, 14, 40].map((d) => `<rect x="${tc + d - 4.5}" y="${cy - 74}" width="9" height="66" fill="${top}" class="ol" style="stroke-width:2.5"/>`).join('')}<path d="M${tc - 56},${cy - 74} L${tc + 56},${cy - 74} L${tc + 50},${cy - 90} L${tc - 50},${cy - 90} Z" fill="${top}" class="ol" style="stroke-width:3"/><path d="M${tc - 46},${cy - 90} C${tc - 50},${cy - 170} ${tc + 50},${cy - 170} ${tc + 46},${cy - 90} Z" fill="#f2e6cc" class="ol" style="stroke-width:3"/><path d="M${tc},${cy - 150} L${tc},${cy - 176}" stroke="#d8b040" stroke-width="6"/><circle cx="${tc}" cy="${cy - 180}" r="6" fill="#d8b040" class="ol" style="stroke-width:2"/></g>`;
  const flag = o.flag ? `<path d="M${tc},${cy - 186} L${tc},${cy - 330}" stroke="${OL}" stroke-width="7"/><g transform="translate(${tc},${cy - 326})"><g id="${o.flag}" data-k="flag"><path d="M0,0 L120,18 L90,40 L120,64 L0,72 Z" fill="#f0962a" class="ol" style="stroke-width:3"/><path d="M0,26 L80,36 L66,40 L80,46 L0,50 Z" fill="#b8243a"/></g></g>` : '';
  const tower = `${foot(tx0 - 4, tx1 + 4, tb)}<g data-part="tower" data-x0="${tx0}" data-x1="${tx1}" data-cx="${tc}" data-base="${tb}" data-h="${DOGRA.tower}">${chhatri}<path d="${tbody}" fill="${wall}" class="ol"/>${stones(tbody)}<path d="M${tx1 - 56},${tt + 26} L${tx1 - 4},${tt + 26} L${tx1 + 4},${tb} L${tx1 - 56},${tb} Z" fill="rgba(40,20,8,.2)"/><path d="M${tx0 - 6},${r1(tb - 250)} L${tx1 + 6},${r1(tb - 250)} L${tx1 + 6},${r1(tb - 236)} L${tx0 - 6},${r1(tb - 236)} Z" fill="${top}" class="ol" style="stroke-width:3"/>${slit(tc - 60, tb - 480, 30)}${slit(tc + 60, tb - 480, 30)}${slit(tc - 60, tb - 200, 26)}${slit(tc + 60, tb - 200, 26)}<path d="M${tx0 - 10},${tt} L${tx1 + 10},${tt} L${tx1 + 10},${tt + 30} L${tx0 - 10},${tt + 30} Z" fill="${top}" class="ol" style="stroke-width:3"/>${crest(tx0, tx1 + 4, tt, 26, 32, 44)}${jharokha}${gate}</g>`;
  // the hill under it, when the scene does not draw its own
  const rock = o.rock === 'none' ? '' : `<path d="M${profile.map((p) => p.join(',')).join(' L')} L${profile[profile.length - 1][0]},760 L${profile[0][0]},760 Z" fill="${o.rock || '#587a44'}" class="ol"/><path d="M${profile[6][0]},${profile[6][1]} L${profile[profile.length - 2][0]},${profile[profile.length - 2][1]} L${profile[profile.length - 1][0]},${profile[profile.length - 1][1]} L${profile[profile.length - 1][0] - 400},760 L0,760 Z" fill="rgba(0,0,0,.18)"/>`;
  const defs = `<defs><pattern id="${P}s" width="44" height="32" patternUnits="userSpaceOnUse"><path d="M0,16 L44,16 M0,32 L44,32" stroke="rgba(52,30,14,.34)" stroke-width="1.8"/><path d="M22,0 L22,16 M0,16 L0,32 M44,16 L44,32" stroke="rgba(52,30,14,.3)" stroke-width="1.6"/></pattern></defs>`;
  return `<g data-fort="dogra" data-k="fort" transform="translate(${x},${y}) scale(${k})">${defs}${rock}${walls[0].svg}${bA.svg}${walls[1].svg}${bB.svg}${walls[2].svg}${bC.svg}${tower}${flag}</g>`;
}

// ---------------- the Tibetan dzong (Rudok): white battered walls, a dark red band, on a cliff ----------------
// Base of the walls is local y = -40.
export const DZONG_PROFILE = [[-780, 440], [-540, 90], [-380, -14], [-340, -38], [340, -38], [380, -14], [580, 120], [780, 440]];
export function dzong(x, y, k, o = {}) {
  const profile = o.profile || DZONG_PROFILE;
  const win = (xx, yy) => `<path d="M${xx - 12},${yy} L${xx + 12},${yy} L${xx + 10},${yy - 26} L${xx - 10},${yy - 26} Z" fill="#2a1e1a"/><path d="M${xx - 16},${yy - 26} L${xx + 16},${yy - 26}" stroke="#2a1e1a" stroke-width="5"/>`;
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="fort">
      <path d="M${profile.map((p) => p.join(',')).join(' L')} L${profile[profile.length - 1][0]},440 L${profile[0][0]},440 Z" fill="${o.rock || '#8a7a66'}" class="ol"/>
      <path d="M-340,-20 L-260,-38 L-180,440 L-520,440 Z" fill="rgba(0,0,0,.15)"/>
      ${footing(profile, -310, 310, -40, { wall: '#d8d2c4', dark: '#a8a090', ledge: 12 })}
      <path d="M-300,-40 L-270,-300 L270,-300 L300,-40 Z" fill="#f2eee4" class="ol"/>
      <path d="M-276,-300 L276,-300 L272,-264 L-272,-264 Z" fill="#9a2a2a" class="ol" style="stroke-width:3"/>
      <path d="M-150,-300 L-130,-470 L130,-470 L150,-300 Z" fill="#f2eee4" class="ol"/><path d="M-134,-470 L134,-470 L132,-440 L-132,-440 Z" fill="#9a2a2a" class="ol" style="stroke-width:3"/>
      ${[-210, -130, -50, 50, 130, 210].map((xx) => win(xx, -120)).join('')}${[-60, 0, 60].map((xx) => win(xx, -360)).join('')}
      <path d="M-40,-470 L-40,-500 L40,-500 L40,-470" fill="#d8b040" class="ol" style="stroke-width:3"/>
      ${o.flag ? `<path d="M0,-500 L0,-640" stroke="${OL}" stroke-width="7"/><g transform="translate(0,-636)"><g id="${o.flag}" data-k="flag"><path d="M0,0 L120,18 L90,40 L120,64 L0,72 Z" fill="#f0962a" class="ol" style="stroke-width:3"/><path d="M0,26 L80,36 L66,40 L80,46 L0,50 Z" fill="#b8243a"/></g></g>` : ''}
    </g>`;
}

// ---------------- a terraced fort: stepped blocks cut into a slope (Taklakot) ----------------
// Each block has its own base y; footing() puts a shelf and a plinth under every block so none hangs on the slope.
export const TAKLA_PROFILE = [[-760, 540], [-540, 180], [-440, 44], [-300, 10], [-120, -60], [130, -60], [330, -6], [470, 60], [580, 210], [780, 540]];
export function taklakot(x, y, k, o = {}) {
  const wall = o.wall || '#c9ad82', top = '#d9c096', dark = '#8a6f4c';
  const profile = o.profile || TAKLA_PROFILE;
  const merl = (x0, x1, yy) => { let s = ''; for (let xx = x0; xx < x1 - 20; xx += 38) s += `<rect x="${xx}" y="${yy - 20}" width="22" height="22" fill="${top}" class="ol" style="stroke-width:3"/>`; return s; };
  const block = (x0, y0, w, h) => `${footing(profile, x0, x0 + w, y0, { wall, dark, ledge: 18, ledgeCol: '#9a7e58' })}<path d="M${x0},${y0} L${x0 + 12},${y0 - h} L${x0 + w - 12},${y0 - h} L${x0 + w},${y0} Z" fill="${wall}" class="ol"/>${merl(x0 + 16, x0 + w - 8, y0 - h)}`;
  const slit = (xx, yy) => `<rect x="${xx}" y="${yy}" width="12" height="30" fill="#2a1e1a"/>`;
  const tower = (xx, yy, h) => `${footing(profile, xx - 62, xx + 62, yy, { wall, dark, ledge: 16, ledgeCol: '#9a7e58' })}<path d="M${xx - 62},${yy} L${xx - 48},${yy - h} L${xx + 48},${yy - h} L${xx + 62},${yy} Z" fill="${wall}" class="ol"/><ellipse cx="${xx}" cy="${yy - h}" rx="52" ry="14" fill="${top}" class="ol" style="stroke-width:3"/>${merl(xx - 46, xx + 50, yy - h - 4)}${slit(xx - 6, yy - h + 50)}`;
  return `<g transform="translate(${x},${y}) scale(${k})" data-k="fort">
      <path d="M${profile.map((p) => p.join(',')).join(' L')} L${profile[profile.length - 1][0]},540 L${profile[0][0]},540 Z" fill="${o.rock || '#a8845e'}" class="ol"/>
      <path d="M130,-60 L330,-6 L470,60 L580,210 L780,540 L240,540 Z" fill="rgba(0,0,0,.18)"/>
      <path d="M-480,150 L-300,160 M-250,130 L-40,144 M60,160 L330,142 M-380,270 L-120,282 M160,260 L430,276" stroke="#8a6a48" stroke-width="7" stroke-linecap="round"/>
      ${[[-380, 210], [-292, 224], [-188, 200], [-70, 230], [130, 206], [236, 230], [350, 210]].map(([cx, cy]) => `<path d="M${cx - 18},${cy} L${cx - 18},${cy - 26} Q${cx},${cy - 48} ${cx + 18},${cy - 26} L${cx + 18},${cy} Z" fill="#33231a"/>`).join('')}
      ${block(-410, 34, 190, 120)}${block(-232, 6, 200, 170)}${block(-44, -56, 230, 160)}${block(176, -4, 230, 128)}
      ${tower(-418, 40, 190)}${tower(404, 66, 200)}
      <path d="M-150,-216 L-132,-384 L132,-384 L150,-216 Z" fill="${wall}" class="ol"/><path d="M-135,-356 L135,-356 L132,-384 L-132,-384 Z" fill="#7a2a22" class="ol" style="stroke-width:3"/>
      ${[-92, -36, 24, 80].map((xx) => slit(xx, -318)).join('')}${[-340, -300, -180, -120, 100, 220, 300].map((xx, i) => slit(xx, i > 1 && i < 5 ? -150 : -72)).join('')}
      <path d="M-40,34 L-40,-34 Q0,-74 40,-34 L40,34 Z" fill="#4a2e1c" class="ol"/>
      ${o.flag ? `<path d="M0,-384 L0,-540" stroke="#2b1a14" stroke-width="8"/><g transform="translate(0,-536)"><g id="${o.flag}" data-k="flag"><path d="M0,0 L130,20 L96,44 L130,70 L0,80 Z" fill="${o.flagCol || '#4a6a9a'}" class="ol" style="stroke-width:3"/></g></g>` : ''}
    </g>`;
}

// ---------------- a spur with a fort on its flat top (Skardu / Kharpocho) ----------------
// spur(profileWorld): the rock polygon and its highlight in world coordinates; fort(): the hill fort standing on its plateau.
// Returns { rock, fort(o), profile }. The plateau must be at least 480 * k wide.
export function spurFort(fx, k, profile, o = {}) {
  const baseWorld = groundAt(profile, fx);                        // the plateau height under the fort's centre
  const y = baseWorld + 68 * k;                                    // so the walls' base line (-70 local) sits on it
  const rock = `<path d="M${profile.map((p) => p.join(',')).join(' L')} L${profile[profile.length - 1][0]},1900 L${profile[0][0]},1900 Z" fill="${o.rock || '#6a5e56'}" class="ol"/>
      <path d="M${fx + 60},${r1(baseWorld)} L${profile[profile.length - 2][0]},${profile[profile.length - 2][1]} L${profile[profile.length - 1][0]},${profile[profile.length - 1][1]} L${fx + 300},1900 Z" fill="rgba(0,0,0,.2)"/>`;
  return { rock, y, fort: hillFort(fx, y, k, { ...o, rock: 'none', profile: toLocal(profile, fx, y, k) }), profile };
}

// ---------------- a plain building (house, shrine) sitting on level ground ----------------
// contactShadow(x, y, w): the dark ellipse under anything that stands on the ground (a house, a stone, a tent)
export function contactShadow(x, y, w, o = {}) {
  return `<ellipse cx="${r1(x)}" cy="${r1(y + 2)}" rx="${r1(w * 0.62)}" ry="${r1(Math.max(6, w * 0.08))}" fill="rgba(24,14,8,${o.a ?? 0.3})"/>`;
}
