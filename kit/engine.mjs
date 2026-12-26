// Zorawar Singh v3: scene engine (copied from gen-v2/engine.mjs; times are real seconds, keywords sit in the 262-470 zone,
// one jog() for every walker, overlapping titles are reported).
// v2 notes: scene engine. SVG stage per scene (like the Nalua v5 generator), but with this film's own camera and
// effects language:
//  - shots are stacks of parallax layers (depth 0 = sky ... 1 = action plane ... >1 = foreground) moved by truck/crane
//    camera moves, plus attr-transform zooms (camC); whip pans with directional motion blur;
//  - in-scene transitions: snow-gust wipe, prayer-flag wipe, breath-fog dissolve, whip pan, cross-fade;
//  - between scenes: a colour haze (snow white, night blue, gold) instead of the Nalua bloom dissolve;
//  - effects: tiled multi-depth snowfall and blizzard streaks, prayer-flag scraps, breath vapour, avalanche clouds, frost
//    creeping over the lens, ice glints, sun/moon time-lapse; titles are revealed by a light-sweep and blown away by wind.
import { rng, r1, r2, r3, seedOf, OL, FLAGC } from './rig.mjs';
import { PORTRAIT, frameOf, viewWindow, viewTransform, DEFAULT_FOCUS } from './frame.mjs';

// The frame the next scenes are built for, and (landscape) where each shot looks. build.mjs sets it once before the scenes are made;
// the scene code never mentions it. Portrait is the default and every string it emits is the same as before frames existed.
let CURRENT = { frame: PORTRAIT, framing: null };
export function configure({ frame = 'portrait', framing = null } = {}) { CURRENT = { frame: frameOf(frame), framing }; }

export const camC = (k, cx, cy) => `translate(${r2(540 - k * cx)},${r2(960 - k * cy)}) scale(${k})`;

// short id prefix per scene: shot groups are <pre>-<name> (the scenes address them as '#h-B', '#w-C', ...)
const SHORT = { hook: 'h', wazir: 'w', ladakh: 'l', baltistan: 'b', tibet: 't', winter: 's', toyo: 'x', chorten: 'c', legacy: 'g', ending: 'e' };
export class Scene {
  constructor(id, dur) { Object.assign(this, { id, dur, frame: CURRENT.frame, W: CURRENT.frame.w, H: CURRENT.frame.h, framing: CURRENT.framing, views: {}, pre: SHORT[id] || id, shots: '', over: '', top: '', html: '', defs: '', js: [], n: 0, fx: 0, R: rng(seedOf(id)), hazeIn: null, hazeOut: null, texts: [], shotList: [], beats: [], fights: [], mapFights: [], transitions: [] }); }
  J(s) { this.js.push(s); }
  get landscape() { return this.frame.name !== 'portrait'; }
  // screen-space numbers the scene authors wrote for the portrait frame: x keeps its distance from the middle, y keeps its share of the height
  sx(x) { return this.landscape ? r1(x + (this.W - PORTRAIT.w) / 2) : x; }
  sy(y) { return this.landscape ? r1((y * this.H) / PORTRAIT.h) : y; }
  // where a landscape shot looks: the window of the portrait screen from the framing, or the default
  view(name) {
    const f = this.framing && this.framing[`${this.id}:${name}`];
    return (this.views[name] = f ? { ...viewWindow(this.frame, f), why: f.why } : { ...viewWindow(this.frame, DEFAULT_FOCUS), why: 'default' });
  }
}

// ---------------- shots and camera ----------------
// o.layers: [[depth, svg], ...]; o.cam: [k, cx, cy] start zoom; o.fade: cross-fade in (s)
export function shot(S, name, t0, t1, o) {
  const sid = `${S.pre}-${name}`;
  const layers = o.layers.map(([, svg], i) => `<g id="${sid}-L${i}">${svg}</g>`).join('\n');
  const c = o.cam || [1, 540, 960];
  // v6: the build checks the shot order and the battle holds from this list (html lets it find which shot a unit lives in)
  S.shotList.push({ name, sid, t0, t1, kind: o.kind || 'shot', html: o.layers.map((l) => l[1]).join(''), layers: o.layers.length, depth: o.layers.map((l) => l[0]), fade: o.fade || 0, cam: c, moves: 0 });
  // landscape: the whole shot (camera moves included) sits inside one window onto the portrait picture
  const vf = S.landscape ? S.view(name) : null;
  S.shots += `      <g id="${sid}" opacity="${t0 === 0 && !o.fade ? 1 : 0}"><g id="${sid}-tr">${vf ? `<g id="${sid}-vf" transform="${viewTransform(S.frame, vf)}">` : ''}<g id="${sid}-cam" transform="${camC(...c)}">\n${layers}\n      </g>${vf ? '</g>' : ''}</g></g>\n`;
  if (t0 > 0) S.J(o.fade ? `tl.fromTo('#${sid}', { opacity: 0 }, { opacity: 1, duration: ${o.fade}, ease: 'power1.inOut', immediateRender: false }, ${r2(t0)});` : `show('#${sid}', ${r2(t0)});`);
  if (t1 < S.dur) S.J(`hide('#${sid}', ${r2(t1)});`);
  return { S, sid, sel: `#${sid}`, depth: o.layers.map((l) => l[0]), c, off: [0, 0], t0, t1 };
}
// zoom/re-centre the camera
export function cam(sh, t, d, c, ease = 'power1.inOut') {
  const rec = sh.S.shotList.find((x) => x.sid === sh.sid); if (rec) rec.moves++;   // phase 6: build-data says which shots have a camera move
  sh.S.J(`tl.fromTo('#${sh.sid}-cam', { attr: { transform: '${camC(...sh.c)}' } }, { attr: { transform: '${camC(...c)}' }, duration: ${d}, ease: '${ease}', immediateRender: false }, ${r2(t)});`);
  sh.c = c;
}
// truck / crane: the camera moves by (dx, dy) on the action plane; each layer moves by its depth (parallax)
export function truck(sh, t, d, dx, dy, ease = 'sine.inOut') {
  const rec = sh.S.shotList.find((x) => x.sid === sh.sid); if (rec) rec.moves++;
  const [ox, oy] = sh.off, nx = ox + dx, ny = oy + dy;
  sh.depth.forEach((dp, i) => {
    if (dp === 0) return;
    sh.S.J(`tl.fromTo('#${sh.sid}-L${i}', { x: ${r1(-ox * dp)}, y: ${r1(-oy * dp)} }, { x: ${r1(-nx * dp)}, y: ${r1(-ny * dp)}, duration: ${d}, ease: '${ease}', immediateRender: ${t <= sh.t0 + 0.001 && ox === 0 && oy === 0} }, ${r2(t)});`);
  });
  sh.off = [nx, ny];
}
// set the starting truck offset (no motion)
export function truckSet(sh, dx, dy) {
  sh.off = [dx, dy];
  sh.depth.forEach((dp, i) => { if (dp) sh.S.J(`tl.set('#${sh.sid}-L${i}', { x: ${r1(-dx * dp)}, y: ${r1(-dy * dp)} }, 0);`); });
}

// ---------------- transitions inside a scene (the cut happens at t) ----------------
// snow-gust wipe: a wall of wind-blown snow sweeps across, the shots change behind it
export function gust(S, t, dir = 1) {
  S.transitions.push({ kind: 'gust', t: r2(t) });
  if (!S._gust) {
    const R = rng(seedOf(S.id) + 9);
    let edge = '';
    for (let i = 0; i < 14; i++) edge += `<circle cx="${r1(200 + (R() - 0.5) * 80)}" cy="${r1(-100 + i * 160)}" r="${r1(140 + R() * 120)}"/><circle cx="${r1(2600 + (R() - 0.5) * 80)}" cy="${r1(-60 + i * 160)}" r="${r1(140 + R() * 120)}"/>`;
    let streak = '';
    for (let i = 0; i < 40; i++) { const x = r1(300 + R() * 2200), y = r1(R() * 1920); streak += `<path d="M${x},${y} l${r1(160 + R() * 260)},${r1(-30 - R() * 40)}" stroke="${R() < 0.5 ? '#ffffff' : '#c8d8ea'}" stroke-width="${r1(4 + R() * 10)}" stroke-linecap="round" opacity="${r2(0.5 + R() * 0.5)}"/>`; }
    S.top += `      <g id="${S.id}-gust" transform="translate(-3200,0)" pointer-events="none"><g fill="#eef4fb">${edge}<rect x="200" y="-200" width="2400" height="2320"/></g>
        <rect x="400" y="-200" width="600" height="2320" fill="#ffffff" opacity="0.6"/><rect x="1500" y="-200" width="500" height="2320" fill="#dfe9f5" opacity="0.7"/>${streak}</g>\n`;
    S._gust = true;
  }
  const a = dir > 0 ? -3200 : S.W + 220, b = dir > 0 ? S.W + 220 : -3200, lead = dir > 0 ? 0.448 : 0.452;
  S.J(`tl.fromTo('#${S.id}-gust', { x: ${a} }, { x: ${b}, duration: 0.9, ease: 'none', immediateRender: false }, ${r2(t - lead)});`);
}
// prayer-flag wipe: a long string of prayer flags whips diagonally across the lens while the shots cross-fade
export function flagWipe(S, t, from, to) {
  S.transitions.push({ kind: 'flagWipe', t: r2(t) });
  if (!S._flag) {
    let f = '';
    for (let i = -14; i <= 14; i++) {
      const x = i * 150, y = -i * 150;
      f += `<g transform="translate(${x},${y + 8})"><g class="pfw"><rect x="-90" y="0" width="180" height="230" fill="${FLAGC[(i + 15) % 5]}" stroke="#3a2a22" stroke-width="4"/><path d="M-60,70 L60,70 M-60,110 L60,110 M-60,150 L60,150" stroke="rgba(0,0,0,.18)" stroke-width="6"/><circle cx="0" cy="40" r="22" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="5"/></g></g>`;
    }
    S.top += `      <g id="${S.id}-flagw" transform="translate(-400,-400)" pointer-events="none"><path d="M-2400,2400 L2400,-2400" stroke="#4a3a2a" stroke-width="8"/>${f}</g>\n`;
    S._flag = true;
  }
  S.J(`tl.fromTo('#${S.id}-flagw', { x: -400, y: -400 }, { x: 1700, y: 1700, duration: 0.8, ease: 'power1.inOut', immediateRender: false }, ${r2(t - 0.4)});
      tl.fromTo('#${S.id}-flagw .pfw', { attr: { transform: 'skewY(10)' } }, { attr: { transform: 'skewY(-10)' }, duration: 0.12, ease: 'sine.inOut', yoyo: true, repeat: 6, immediateRender: false }, ${r2(t - 0.4)});`);
  if (from) S.J(`tl.fromTo('${from.sel}', { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'power1.inOut', immediateRender: false }, ${r2(t - 0.15)});`);
  if (to) S.J(`tl.fromTo('${to.sel}', { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.inOut', immediateRender: false }, ${r2(t - 0.15)});`);
}
// breath-fog dissolve: cold vapour blooms from a point to fill the frame, the shot changes inside it, the fog thins out
export function fog(S, t, x = 540, y = 960, col = '#eef4fb') {
  x = S.sx(x); y = S.sy(y);
  S.transitions.push({ kind: 'fog', t: r2(t) });
  const id = `${S.id}-fog${S.fx++}`;
  S.defs += `<radialGradient id="${id}-g"><stop offset="0" stop-color="${col}"/><stop offset="0.62" stop-color="${col}" stop-opacity="0.97"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
  S.top += `      <circle id="${id}" cx="${x}" cy="${y}" r="0" fill="url(#${id}-g)" pointer-events="none"/>\n`;
  S.J(`tl.fromTo('#${id}', { attr: { r: 0 }, opacity: 1 }, { attr: { r: 2700 }, duration: 0.42, ease: 'power2.in', immediateRender: false }, ${r2(t - 0.42)});
      tl.fromTo('#${id}', { opacity: 1 }, { opacity: 0, duration: 0.55, ease: 'power1.out', immediateRender: false }, ${r2(t + 0.02)});`);
}
// whip pan: the old shot whips out (x or y), the new one whips in, with directional motion blur on the shots
export function whip(S, t, from, to, axis = 'x', dir = 1, o = {}) {
  S.transitions.push({ kind: 'whip', t: r2(t), from: from.sid, to: to.sid, axis, strong: !!o.strong });
  if (!S._mb) { S.defs += `<filter id="${S.id}-mbx" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="46 0"/></filter><filter id="${S.id}-mby" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="0 46"/></filter>`; S._mb = true; }
  // v6 (battle hit): o.strong = a heavier blur (std 96) and a longer, harder run-out, for the cut from a board to the ground fight
  if (o.strong && !S._mbs) { S.defs += `<filter id="${S.id}-mbsx" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="96 0"/></filter><filter id="${S.id}-mbsy" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="0 96"/></filter>`; S._mbs = true; }
  const D = axis === 'x' ? S.W + 20 : S.H - 20, fl = o.strong ? `mbs${axis}` : `mb${axis}`;
  S.J(`tl.set('#${S.id}-shots', { attr: { filter: 'url(#${S.id}-${fl})' } }, ${r2(t - 0.16)}); tl.set('#${S.id}-shots', { attr: { filter: 'none' } }, ${r2(t + (o.strong ? 0.26 : 0.2))});
      tl.fromTo('#${from.sid}-tr', { ${axis}: 0 }, { ${axis}: ${-dir * D}, duration: 0.17, ease: 'power2.in', immediateRender: false }, ${r2(t - 0.17)});
      tl.fromTo('#${to.sid}-tr', { ${axis}: ${dir * D} }, { ${axis}: 0, duration: 0.22, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
}

// v6 (battle beat): a camera punch-in on the hit: the shot zooms k -> k1 in d seconds about its own centre, with a short blur over the picture
export function punch(S, sh, t, k1 = 1.06, d = 0.1, blur = 0.1) {
  if (!S._pb) { S.defs += `<filter id="${S.id}-pb" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>`; S._pb = true; }
  cam(sh, t, d, [k1, sh.c[1], sh.c[2]], 'power3.out');
  S.J(`tl.set('#${S.id}-shots', { attr: { filter: 'url(#${S.id}-pb)' } }, ${r2(t)}); tl.set('#${S.id}-shots', { attr: { filter: 'none' } }, ${r2(t + blur)});`);
}

// ---------------- screen effects ----------------
// tiled snowfall: one tile of flakes repeated 2x2 (use), the tile group loops down (and sideways for wind) seamlessly
export function snow(S, o = {}) {
  const g = `${S.id}-sn${S.fx++}`, R = rng(seedOf(g));
  const n = o.n || 50, [rmin, rmax] = o.r || [2, 5], sp = o.speed || 160, wind = o.wind || 0, [omin, omax] = o.op || [0.5, 0.95];
  const t0 = o.t0 || 0, t1 = o.t1 === undefined ? S.dur : o.t1;
  let tile = '';
  for (let i = 0; i < n; i++) {
    const x = r1(R() * S.W), y = r1(R() * S.H), r = r1(rmin + R() * (rmax - rmin)), op = r2(omin + R() * (omax - omin));
    tile += o.streak
      ? `<path d="M${x},${y} l${r1(o.streak * wind / Math.hypot(wind, sp))},${r1(o.streak * sp / Math.hypot(wind, sp))}" stroke="${o.col || '#ffffff'}" stroke-width="${r}" stroke-linecap="round" opacity="${op}"/>`
      : o.flags ? `<rect x="${x}" y="${y}" width="${r1(r * 2.2)}" height="${r1(r * 2.6)}" fill="${FLAGC[i % 5]}" opacity="${op}" transform="rotate(${r1(R() * 360)} ${x} ${y})"/>`
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.col || '#ffffff'}" opacity="${op}"/>`;
  }
  const up = sp < 0, Y = up ? S.H : -S.H;
  const tiles = `<g id="${g}-t">${tile}</g><use href="#${g}-t" x="${S.W}" y="0"/><use href="#${g}-t" x="0" y="${Y}"/><use href="#${g}-t" x="${S.W}" y="${Y}"/>`;
  const layer = `      <g id="${g}" opacity="${t0 > 0 ? 0 : o.alpha || 1}" pointer-events="none"><g id="${g}-y"><g id="${g}-x">${tiles}</g></g></g>\n`;
  if (o.behind) S.mid = (S.mid || '') + layer; else S.over += layer;
  const per = r2(S.H / Math.abs(sp));
  S.J(`tl.fromTo('#${g}-y', { y: 0 }, { y: ${up ? -S.H : S.H}, duration: ${per}, ease: 'none', repeat: ${Math.ceil(S.dur / per) + 1}, immediateRender: true }, 0);`);
  if (wind) { const pw = r2(S.W / Math.abs(wind)); S.J(`tl.fromTo('#${g}-x', { x: ${wind > 0 ? -S.W : 0} }, { x: ${wind > 0 ? 0 : -S.W}, duration: ${pw}, ease: 'none', repeat: ${Math.ceil(S.dur / pw) + 1}, immediateRender: true }, 0);`); }
  if (t0 > 0) S.J(`tl.fromTo('#${g}', { opacity: 0 }, { opacity: ${o.alpha || 1}, duration: ${o.fin || 0.6}, immediateRender: false }, ${r2(t0)});`);
  if (t1 < S.dur) S.J(`tl.fromTo('#${g}', { opacity: ${o.alpha || 1} }, { opacity: 0, duration: ${o.fout || 0.5}, immediateRender: false }, ${r2(t1 - (o.fout || 0.5))});`);
  return g;
}
// the usual Himalayan weather presets
export const weather = {
  light: (S, o = {}) => { snow(S, { n: 40, r: [1.5, 3.5], speed: 90, wind: 30, op: [0.4, 0.8], ...o }); snow(S, { n: 18, r: [4, 7], speed: 160, wind: 50, op: [0.5, 0.9], ...o }); },
  heavy: (S, o = {}) => { snow(S, { n: 70, r: [1.5, 3.5], speed: 220, wind: 160, op: [0.4, 0.85], ...o }); snow(S, { n: 34, r: [4, 8], speed: 380, wind: 300, op: [0.55, 0.95], ...o }); },
  blizzard: (S, o = {}) => { snow(S, { n: 90, r: [1.5, 4], speed: 420, wind: 700, op: [0.4, 0.85], ...o }); snow(S, { n: 40, r: [2, 5], speed: 700, wind: 1400, op: [0.25, 0.55], streak: 90, ...o }); snow(S, { n: 22, r: [6, 11], speed: 600, wind: 1000, op: [0.5, 0.9], ...o }); },
  gold: (S, o = {}) => { snow(S, { n: 26, r: [2, 5], speed: -70, wind: 20, op: [0.4, 0.85], col: '#ffd98a', ...o }); },
  flags: (S, o = {}) => { snow(S, { n: 16, r: [5, 9], speed: 120, wind: 260, op: [0.7, 0.95], flags: true, ...o }); },
  embers: (S, o = {}) => { snow(S, { n: 22, r: [2, 4], speed: -160, wind: 40, op: [0.5, 0.95], col: '#ffb054', ...o }); },
};
// drifting low ground mist / blowing spindrift (svg layer content + js), screen space
export function drift(S, y0 = 1500, col = 'rgba(236,244,255,0.5)', n = 4) {
  y0 = S.sy(y0);
  for (let i = 0; i < n; i++) {
    const id = `${S.id}-dr${S.fx++}`, w = r1(800 + S.R() * 600);
    S.defs += `<radialGradient id="${id}-g"><stop offset="0" stop-color="${col.replace(/,[\d.]+\)$/, ',1)')}" stop-opacity="${col.match(/,([\d.]+)\)$/)[1]}"/><stop offset="1" stop-color="${col.replace(/,[\d.]+\)$/, ',1)')}" stop-opacity="0"/></radialGradient>`;
    S.over += `      <ellipse id="${id}" cx="${r1(S.R() * S.W)}" cy="${r1(y0 + i * 110 + S.R() * 80)}" rx="${w}" ry="${r1(110 + S.R() * 60)}" fill="url(#${id}-g)" pointer-events="none"/>\n`;
    S.J(`tl.fromTo('#${id}', { x: ${r1(-200 - S.R() * 150)} }, { x: ${r1(220 + S.R() * 200)}, duration: ${S.dur}, ease: 'none', immediateRender: true }, 0);`);
  }
}
// frost creeping in over the lens edges (three rings of ice needles, outer first)
export function frost(S, t, d = 2.5, peak = 0.85) {
  const id = `${S.id}-frost`, R = rng(seedOf(id));
  const rings = [0, 1, 2].map((ring) => {
    let s = '';
    for (let i = 0; i < 70; i++) {
      const side = Math.floor(R() * 4), u = R(), inset = 20 + ring * 70 + R() * 50;
      const [x, y, ang] = side === 0 ? [u * S.W, inset, 90] : side === 1 ? [u * S.W, S.H - inset, -90] : side === 2 ? [inset, u * S.H, 0] : [S.W - inset, u * S.H, 180];
      const a = ((ang + (R() - 0.5) * 80) * Math.PI) / 180, L = 60 + R() * 110;
      const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
      s += `<path d="M${r1(x)},${r1(y)} L${r1(ex)},${r1(ey)} M${r1((x + ex) / 2)},${r1((y + ey) / 2)} l${r1(Math.cos(a + 0.7) * L * 0.35)},${r1(Math.sin(a + 0.7) * L * 0.35)} M${r1((x + ex) / 2)},${r1((y + ey) / 2)} l${r1(Math.cos(a - 0.7) * L * 0.35)},${r1(Math.sin(a - 0.7) * L * 0.35)}" stroke="#f4faff" stroke-width="${r1(2 + R() * 2.5)}" stroke-linecap="round" opacity="${r2(0.5 + R() * 0.5)}"/>`;
    }
    return `<g id="${id}${ring}" opacity="0">${s}</g>`;
  }).join('');
  S.defs += `<radialGradient id="${id}-v" cx="0.5" cy="0.5" r="0.72"><stop offset="0.55" stop-color="#dff0ff" stop-opacity="0"/><stop offset="1" stop-color="#e8f4ff" stop-opacity="0.85"/></radialGradient>`;
  S.over += `      <g pointer-events="none"><rect id="${id}-vg" width="${S.W}" height="${S.H}" fill="url(#${id}-v)" opacity="0"/>${rings}</g>\n`;
  S.J(`tl.fromTo('#${id}-vg', { opacity: 0 }, { opacity: ${peak}, duration: ${d}, ease: 'power1.inOut', immediateRender: false }, ${r2(t)});`
    + [0, 1, 2].map((ring) => ` tl.fromTo('#${id}${ring}', { opacity: 0 }, { opacity: ${peak}, duration: ${r2(d / 2)}, ease: 'power1.out', immediateRender: false }, ${r2(t + ring * d / 4)});`).join(''));
  return id;
}
export function frostOff(S, t, d = 0.4) { S.J(`tl.to(['#${S.id}-frost-vg', '#${S.id}-frost0', '#${S.id}-frost1', '#${S.id}-frost2'], { opacity: 0, duration: ${d} }, ${r2(t)});`); }
// a full-frame colour pop (white impact, gold light)
export function flashRect(S, name, col) { if (!S['_fl' + name]) { S.top += `      <rect id="${S.id}-${name}" width="${S.W}" height="${S.H}" fill="${col}" opacity="0" pointer-events="none"/>\n`; S['_fl' + name] = true; } return `#${S.id}-${name}`; }
export function pop(S, t, peak = 0.7, out = 0.45, name = 'white', col = '#f4f9ff') {
  const sel = flashRect(S, name, col);
  S.J(`tl.fromTo('${sel}', { opacity: ${peak} }, { opacity: 0, duration: ${out}, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
}
export function goldIn(S, t, peak = 0.95, a = 0.25, out = 0.8) {
  const sel = flashRect(S, 'gold', '#ffd77a');
  S.J(`tl.fromTo('${sel}', { opacity: 0 }, { opacity: ${peak}, duration: ${a}, ease: 'power2.in', immediateRender: false }, ${r2(t - a)}); tl.fromTo('${sel}', { opacity: ${peak} }, { opacity: 0, duration: ${out}, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
}
export function shake(S, t, amp = 18, n = 8) {
  const R = rng(seedOf(S.id) + Math.round(t * 100)), k = [];
  for (let i = 0; i < n; i++) { const f = 1 - i / n; k.push(`{ x: ${r1((R() - 0.5) * 2 * amp * f)}, y: ${r1((R() - 0.5) * 2 * amp * f)}, duration: 0.045 }`); }
  k.push('{ x: 0, y: 0, duration: 0.05 }');
  S.J(`tl.to('#${S.id}-shake', { keyframes: [${k.join(', ')}] }, ${r2(t)});`);
}

// ---------------- in-shot effect markup (svg string; animated by the js they register) ----------------
export function sparks(S, x, y, t, n = 16, dist = 200, cols = ['#ffe2a6', '#fff4d6', '#ffffff']) {
  const id = `${S.id}-k${S.fx++}`;
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (S.R() - 0.5) * 0.5, d = dist * (0.5 + S.R() * 0.6);
    s += `<circle id="${id}-${i}" cx="${x}" cy="${y}" r="${r1(3 + S.R() * 4)}" fill="${cols[i % cols.length]}" opacity="0"/>`;
    S.J(`tl.fromTo('#${id}-${i}', { x: 0, y: 0, opacity: 1 }, { x: ${r1(Math.cos(a) * d)}, y: ${r1(Math.sin(a) * d)}, opacity: 0, duration: ${r2(0.45 + S.R() * 0.4)}, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
  }
  return s;
}
export function ring(S, x, y, t, r = 120, d = 0.8, col = '#f4faff') {
  const id = `${S.id}-r${S.fx++}`;
  S.J(`tl.fromTo('#${id}', { attr: { r: ${r1(r * 0.15)} }, opacity: 1 }, { attr: { r: ${r1(r * 2.4)} }, opacity: 0, duration: ${d}, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
  return `<circle id="${id}" cx="${x}" cy="${y}" r="${r1(r * 0.15)}" fill="none" stroke="${col}" stroke-width="8" opacity="0"/>`;
}
export function burst(S, x, y, t, r = 160, grad = 'glowW', d = 0.5) {
  const id = `${S.id}-b${S.fx++}`;
  S.J(`tl.fromTo('#${id}', { attr: { r: ${r1(r * 0.2)} }, opacity: 1 }, { attr: { r: ${r} }, opacity: 0, duration: ${d}, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
  return `<circle id="${id}" cx="${x}" cy="${y}" r="1" fill="url(#${grad})" opacity="0"/>`;
}
export const hit = (S, x, y, t, k = 1) => burst(S, x, y, t, 240 * k) + ring(S, x, y, t, 110 * k) + sparks(S, x, y, t, 18, 230 * k);
// a puff of gun smoke or snow dust: soft discs that grow and fade
export function puff(S, x, y, t, k = 1, d = 1.6, grad = 'smokeG', n = 5) {
  const id = `${S.id}-p${S.fx++}`, R = rng(seedOf(id));
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle cx="${r1((R() - 0.5) * 110 * k)}" cy="${r1((R() - 0.5) * 50 * k)}" r="${r1((40 + R() * 40) * k)}" fill="url(#${grad})"/>`;
  S.J(`tl.fromTo('#${id}', { attr: { transform: 'translate(${x},${y}) scale(0.3)' }, opacity: 0.95 }, { attr: { transform: 'translate(${r1(x + 40 * k)},${r1(y - 50 * k)}) scale(1.6)' }, opacity: 0, duration: ${d}, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
  return `<g id="${id}" opacity="0" transform="translate(${x},${y}) scale(0.3)">${s}</g>`;
}
// breath vapour from a mouth at (x, y), puffing toward dx
export function breath(S, x, y, t, k = 1, dx = 1) {
  const id = `${S.id}-v${S.fx++}`;
  S.J(`tl.fromTo('#${id}', { attr: { transform: 'translate(${x},${y}) scale(0.2)' }, opacity: 0.85 }, { attr: { transform: 'translate(${r1(x + dx * 90 * k)},${r1(y - 40 * k)}) scale(1.4)' }, opacity: 0, duration: 1.3, ease: 'power1.out', immediateRender: false }, ${r2(t)});`);
  return `<g id="${id}" opacity="0" transform="translate(${x},${y}) scale(0.2)"><ellipse cx="0" cy="0" rx="${r1(60 * k)}" ry="${r1(34 * k)}" fill="url(#breathG)"/><ellipse cx="${r1(40 * k * dx)}" cy="${r1(-14 * k)}" rx="${r1(44 * k)}" ry="${r1(26 * k)}" fill="url(#breathG)"/></g>`;
}
// a glow that pulses: [[t, peak, in, hold, out], ...]
export function glow(S, x, y, r, grad, pulses) {
  const id = `${S.id}-g${S.fx++}`;
  for (const [t, peak, a, h, b] of pulses) S.J(`tl.fromTo('#${id}', { opacity: 0 }, { opacity: ${peak}, duration: ${a}, ease: 'power2.out', immediateRender: false }, ${r2(t)}); tl.fromTo('#${id}', { opacity: ${peak} }, { opacity: 0, duration: ${b}, ease: 'power2.in', immediateRender: false }, ${r2(t + a + h)});`);
  return `<circle id="${id}" cx="${x}" cy="${y}" r="${r}" fill="url(#${grad})" opacity="0"/>`;
}
// sun-glints on ice: four-point stars that twinkle
export function glints(S, pts, t0 = 0, t1) {
  const id = `${S.id}-gl${S.fx++}`;
  const s = pts.map(([x, y, k = 1], i) => `<g transform="translate(${x},${y}) scale(${k})"><path id="${id}-${i}" d="M0,-34 L5,-5 L34,0 L5,5 L0,34 L-5,5 L-34,0 L-5,-5 Z" fill="#ffffff" opacity="0"/></g>`).join('');
  pts.forEach((_, i) => S.J(`tl.fromTo('#${id}-${i}', { opacity: 0 }, { opacity: 0.95, duration: 0.35, ease: 'sine.inOut', yoyo: true, repeat: ${Math.max(1, Math.floor(((t1 || S.dur) - t0) / 0.7) * 2 - 1)}, immediateRender: false }, ${r2(t0 + ((i * 0.37) % 1.1))});`));
  return s;
}
export function rays(id, cx, cy, n, len, col, op, w = 0.05) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = a + w * Math.PI;
    s += `<path d="M0,0 L${r1(Math.cos(a) * len)},${r1(Math.sin(a) * len)} L${r1(Math.cos(b) * len)},${r1(Math.sin(b) * len)} Z" fill="${col}" opacity="${op}"/>`;
  }
  return `<g transform="translate(${cx},${cy})"><g id="${id}">${s}</g></g>`;
}

// ---------------- text ----------------
// keywords in the Nalua v5 treatment: Mukta, one short word per beat, top centre, white (or dark on bright skies), blur-in
export function kw(S, id, t, d, text, o = {}) {
  const top = S.sy(o.top || 300);
  S.texts.push({ t, e: t + d, top, h: Math.round((o.size || 64) * 1.3), text });
  const st = [o.top ? `top:${top}px` : '', o.size ? `font-size:${o.size}px` : ''].filter(Boolean).join(';');
  S.html += `    <div id="${S.id}-${id}" class="kw clip${o.dark ? ' dark' : ''}" data-k="text" data-start="${r2(t)}" data-duration="${r2(d)}"${st ? ` style="${st}"` : ''}><span class="ln">${text}</span></div>\n`;
  S.J(`kwIn('#${S.id}-${id}', ${r2(t)}${o.inD ? `, ${o.inD}` : ''});${o.hold ? '' : ` kwOut('#${S.id}-${id}', ${r2(t + d - 0.3)});`}`);
}
// titles: big gold letters revealed by a sweeping light edge with ice glints; o.blow = the wind blows them away at that time
export function title(S, id, t, d, text, o = {}) {
  const size = o.size || 104, top = S.sy(o.top || 300);
  S.texts.push({ t, e: o.blow !== undefined ? o.blow : t + d, top, h: Math.round(size * 1.25) + 48, text });
  S.html += `    <div id="${S.id}-${id}" class="ttl clip" data-k="text" data-start="${r2(t)}" data-duration="${r2(d)}" style="top:${top}px;font-size:${size}px"><span class="ln">${text}</span><span class="bar"></span><span class="gl g1"></span><span class="gl g2"></span><span class="gl g3"></span></div>\n`;
  const sw = o.sweep || 0.55;
  S.J(`tl.fromTo('#${S.id}-${id} .ln', { clipPath: 'inset(0% 100% 0% 0%)', opacity: 1 }, { clipPath: 'inset(0% 0% 0% 0%)', duration: ${sw}, ease: 'power2.out', immediateRender: true }, ${r2(t)});
      tl.fromTo('#${S.id}-${id} .bar', { left: '-8%', opacity: 1 }, { left: '104%', duration: ${sw}, ease: 'power2.out', immediateRender: true }, ${r2(t)}); tl.to('#${S.id}-${id} .bar', { opacity: 0, duration: 0.2 }, ${r2(t + sw)});
      tl.fromTo('#${S.id}-${id} .gl', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2)', stagger: 0.12, immediateRender: true }, ${r2(t + sw * 0.6)}); tl.to('#${S.id}-${id} .gl', { scale: 0, opacity: 0, duration: 0.3, stagger: 0.1 }, ${r2(t + sw + 0.5)});`);
  if (o.blow !== undefined) S.J(`tl.fromTo('#${S.id}-${id} .ln', { x: 0, opacity: 1, filter: 'blur(0px)', letterSpacing: '0px' }, { x: 260, opacity: 0, filter: 'blur(16px)', letterSpacing: '34px', duration: 0.55, ease: 'power2.in', immediateRender: false }, ${r2(o.blow - 0.3)});`);
  else if (!o.hold) S.J(`tl.fromTo('#${S.id}-${id} .ln', { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'power2.in', immediateRender: false }, ${r2(t + d - 0.3)});`);
}
// a counter (each value shows for `step`; the last holds to `end`), in the title style
export function counter(S, id, vals, t0, step, end, o = {}) {
  const top = S.sy(o.top || 1080);
  S.texts.push({ t: t0, e: end, top, h: Math.round((o.size || 130) * 1.25), text: vals[vals.length - 1] });
  vals.forEach((v, i) => {
    const t = r2(t0 + i * step), d = i < vals.length - 1 ? step : r2(end - t);
    S.html += `    <div id="${S.id}-${id}${i}" class="ttl clip" data-k="text" data-start="${t}" data-duration="${d}" style="top:${top}px;font-size:${o.size || 130}px"><span class="ln">${v}</span></div>\n`;
    S.J(`tl.fromTo('#${S.id}-${id}${i} .ln', { opacity: 1, scale: 1.3 }, { opacity: 1, scale: 1, duration: ${Math.min(0.2, step)}, ease: 'power2.out', immediateRender: false }, ${t});${i === vals.length - 1 ? ` tl.to('#${S.id}-${id}${i} .ln', { opacity: 0, duration: 0.3 }, ${r2(end - 0.3)});` : ''}`);
  });
}

// ---------------- composition ----------------
export const FONTS = `@font-face{font-family:'Mukta';src:url('assets/fonts/Mukta-Deva.woff2') format('woff2');font-weight:600;font-style:normal;unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF;}@font-face{font-family:'Inter';src:url('assets/fonts/Inter-700.woff2') format('woff2');font-weight:600 800;font-style:normal;unicode-range:U+0020-007F,U+00B7,U+2013-2014,U+2018-2019,U+2192,U+223C;}`;
const CSS = (fr) => `
    #root{position:absolute;inset:0;overflow:hidden;background:#0a1424;}
    svg.stage{position:absolute;left:0;top:0;width:${fr.w}px;height:${fr.h}px;}
    .ol{stroke:${OL};stroke-width:5;stroke-linejoin:round;stroke-linecap:round;}
    .kw{position:absolute;left:${(fr.w - 860) / 2}px;width:860px;top:${fr.name === 'portrait' ? 300 : Math.round((300 * fr.h) / PORTRAIT.h)}px;text-align:center;font-family:'Mukta','Inter',sans-serif;font-weight:600;font-size:64px;line-height:1.3;color:#fff8ec;text-shadow:0 2px 3px rgba(0,0,0,.55),0 0 22px rgba(0,0,0,.45);}
    .kw .ln{display:block;}
    .kw.dark{color:#3a1406;text-shadow:0 0 16px rgba(255,244,214,.95),0 0 4px rgba(255,244,214,.9);}
    .kw.dark .ln{display:inline-block;padding:0 30px 6px;border-radius:20px;background:rgba(250,238,208,.84);box-shadow:0 0 22px 8px rgba(250,238,208,.5);}
    .ttl{position:absolute;left:${(fr.w - 1040) / 2}px;width:1040px;text-align:center;font-family:'Mukta','Inter',sans-serif;font-weight:600;line-height:1.25;color:#fff3c8;}
    .ttl .ln{display:inline-block;padding:24px 40px;text-shadow:0 0 30px rgba(255,150,30,.95),0 4px 8px rgba(60,10,0,.75),0 0 4px rgba(60,10,0,.6);}
    .ttl .bar{position:absolute;top:8%;left:-8%;width:70px;height:84%;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.95),rgba(255,255,255,0));mix-blend-mode:screen;opacity:0;filter:blur(2px);}
    .ttl .gl{position:absolute;width:44px;height:44px;opacity:0;background:radial-gradient(circle,#ffffff 0,#ffffff 12%,rgba(220,240,255,0) 60%);clip-path:polygon(50% 0,58% 42%,100% 50%,58% 58%,50% 100%,42% 58%,0 50%,42% 42%);}
    .ttl .g1{left:22%;top:12%;}.ttl .g2{left:70%;top:62%;}.ttl .g3{left:48%;top:4%;}`;
export const PRELUDE = `
      const __root = gsap.timeline({ paused: true });
      const tl = gsap.timeline();
      const show = (s, t) => tl.set(s, { opacity: 1 }, t);
      const hide = (s, t) => tl.set(s, { opacity: 0 }, t);
      const kwIn = (s, t, d) => tl.fromTo(s + ' .ln', { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: d || 0.45, ease: 'power2.out' }, t);
      const kwOut = (s, t) => tl.fromTo(s + ' .ln', { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'power2.in', immediateRender: false }, t);
      const EYES = ['O', 'C', 'G', 'W'], MOUTHS = ['N', 'S', 'O', 'C'];
      const face = (p, t, e, m) => {
        if (e) EYES.forEach((k) => tl.set(p + '-e' + k, { opacity: k === e ? 1 : 0 }, t));
        if (m) MOUTHS.forEach((k) => tl.set(p + '-m' + k, { opacity: k === m ? 1 : 0 }, t));
      };
      const brow = (p, t, a, d) => { tl.to(p + '-bL', { rotation: a, transformOrigin: '50% 50%', duration: d || 0.18, ease: 'power2.out' }, t); tl.to(p + '-bR', { rotation: -a, transformOrigin: '50% 50%', duration: d || 0.18, ease: 'power2.out' }, t); };
      const blink = (p, t, back) => { face(p, t, 'C'); face(p, t + 0.1, back || 'O'); };
      const rot = (s, t, a, b, d, ease, o) => tl.fromTo(s, { attr: { transform: 'rotate(' + a + (o || '') + ')' } }, { attr: { transform: 'rotate(' + b + (o || '') + ')' }, duration: d, ease: ease || 'power2.inOut', immediateRender: false }, t);
      // toon arms: rotate the whole arm about the shoulder by a delta (degrees) from its drawn pose
      const swing = (p, t, a, b, d, ease) => rot(p + '-RA', t, a, b, d, ease || 'power3.in');
      const swingL = (p, t, a, b, d, ease) => rot(p + '-LA', t, a, b, d, ease || 'power2.out');
      const elbow = (p, t, a, b, d, ease) => rot(p + '-RF', t, a, b, d, ease || 'power2.out');
      const nod = (p, t, a, b, d, ease) => rot(p + '-nod', t, a, b, d, ease, ' 0 -450');
      // one natural walk for everyone (LESSONS-FROM-AKALI §4): legs +-13 deg, a 7 px bob at half the step period, a 7 deg
      // lean toward the way they face, the free arm swinging against the legs
      const jog = (sc, t, d, per, a) => { per = per || 0.34; a = a || 13; const n = Math.max(1, Math.round(d / per)), end = Math.round((t + n * per) * 1000) / 1000;
        const leg = (sel, from) => tl.fromTo(sc + sel, { attr: { transform: 'rotate(' + from + ')' } }, { attr: { transform: 'rotate(' + -from + ')' }, duration: per, ease: 'sine.inOut', yoyo: true, repeat: n - 1, immediateRender: false }, t);
        leg(' .la', -a); leg(' .lb', a); leg(' .sa', 22); leg(' .wa', -5);
        tl.fromTo(sc + ' .ln', { attr: { transform: 'rotate(7 0 -40)' } }, { attr: { transform: 'rotate(6 0 -40)' }, duration: per, ease: 'sine.inOut', yoyo: true, repeat: n - 1, immediateRender: false }, t);
        tl.fromTo(sc + ' .bb', { y: 0 }, { y: -7, duration: per / 2, ease: 'sine.inOut', yoyo: true, repeat: n * 2 - 1, immediateRender: false }, t);
        // v4 (Razz, image 1): a figure that stops walking stands UPRIGHT; the lean and the leg swing belong only to the walk
        tl.set(sc + ' .ln', { attr: { transform: 'rotate(0 0 -40)' } }, end);
        tl.set([sc + ' .la', sc + ' .lb', sc + ' .sa', sc + ' .wa'], { attr: { transform: 'rotate(0)' } }, end);
        tl.set(sc + ' .bb', { y: 0 }, end); };
      const jogT = (p, t, d, per, a) => { per = per || 0.4; a = a || 13; const n = Math.max(1, Math.round(d / per)), end = Math.round((t + n * per) * 1000) / 1000;
        const turn = (sel, from, to, extra) => tl.fromTo(p + sel, { attr: { transform: 'rotate(' + from + (extra || '') + ')' } }, { attr: { transform: 'rotate(' + to + (extra || '') + ')' }, duration: per, ease: 'sine.inOut', yoyo: true, repeat: n - 1, immediateRender: false }, t);
        turn('-lgL', -a, a); turn('-lgR', a, -a); turn('-LA', 16, -16); turn('-RA', -7, 7);
        turn('-upper', 6.5, 6, ' 0 -80'); turn('-back', 6.5, 6, ' 0 -80');
        tl.fromTo(p + '-fig', { y: 0 }, { y: -7, duration: per / 2, ease: 'sine.inOut', yoyo: true, repeat: n * 2 - 1, immediateRender: false }, t);
        tl.set([p + '-lgL', p + '-lgR', p + '-LA', p + '-RA'], { attr: { transform: 'rotate(0)' } }, end);
        tl.set([p + '-upper', p + '-back'], { attr: { transform: 'rotate(0 0 -80)' } }, end);
        tl.set(p + '-fig', { y: 0 }, end); };
      const arms = (sc, t, a, b, d, ease) => rot(sc + ' .wa', t, a, b, d, ease || 'power2.inOut');
      const cheer = (sc, t, d) => { // blades and empty hands go up; spears and muskets are thrust up and stay pointing up
        if (document.querySelector(sc + ' .wa:not(.long)')) tl.fromTo(sc + ' .wa:not(.long)', { attr: { transform: 'translate(0,0) rotate(0)' } }, { attr: { transform: 'translate(0,0) rotate(-150)' }, duration: 0.3, ease: 'back.out(2)', stagger: 0.04, immediateRender: false }, t);
        if (document.querySelector(sc + ' .wa.long')) tl.fromTo(sc + ' .wa.long', { attr: { transform: 'translate(0,0) rotate(0)' } }, { attr: { transform: 'translate(0,-22) rotate(-26)' }, duration: 0.3, ease: 'back.out(2)', stagger: 0.05, immediateRender: false }, t); };
      // horses and yaks: legs .hf / .hb
      const gallop = (sc, t, d, per, a) => { per = per || 0.16; a = a || 26; const n = Math.max(1, Math.floor(d / per));
        tl.fromTo(sc + ' .hf, ' + sc + ' .hlf', { attr: { transform: 'rotate(' + -a + ')' } }, { attr: { transform: 'rotate(' + a + ')' }, duration: per, ease: 'sine.inOut', yoyo: true, repeat: n, immediateRender: true }, t);
        tl.fromTo(sc + ' .hb, ' + sc + ' .hlb', { attr: { transform: 'rotate(' + a + ')' } }, { attr: { transform: 'rotate(' + -a + ')' }, duration: per, ease: 'sine.inOut', yoyo: true, repeat: n, immediateRender: true }, t); };
      const bob = (sel, t, d, a, per) => tl.fromTo(sel, { y: 0 }, { y: -(a || 10), duration: per || 0.17, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / (per || 0.17))), immediateRender: false }, t);
      const wave = (sel, t, d, a, per) => tl.fromTo(sel, { attr: { transform: 'skewY(' + (a || 6) + ') scale(1,1)' } }, { attr: { transform: 'skewY(' + -(a || 6) + ') scale(0.93,1.03)' }, duration: per || 0.45, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / (per || 0.45))), immediateRender: true }, t);
      const flutter = (sc, t, d, a) => tl.fromTo(sc + ' .pf', { attr: { transform: 'skewY(' + (a || 12) + ')' } }, { attr: { transform: 'skewY(' + -(a || 12) + ')' }, duration: 0.22, ease: 'sine.inOut', yoyo: true, stagger: { each: 0.03, repeat: Math.max(1, Math.floor(d / 0.22)), yoyo: true }, immediateRender: true }, t);
      const flick = (sc, t, d) => tl.fromTo(sc + ' .fl', { attr: { transform: 'scale(1,1)' } }, { attr: { transform: 'scale(1.08,0.86)' }, duration: 0.13, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / 0.13)), immediateRender: true }, t);
      const cloak = (p, t, d, a) => tl.fromTo(p + '-cloak', { attr: { transform: 'skewX(' + -(a || 4) + ')' } }, { attr: { transform: 'skewX(' + (a || 4) + ')' }, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(d / 0.5)), immediateRender: true }, t);
      const fire = (id, t) => { tl.fromTo(id + '-mz', { opacity: 1 }, { opacity: 0, duration: 0.18, ease: 'power2.in', immediateRender: false }, t); tl.fromTo(id + '-wa', { x: 0 }, { x: -10, duration: 0.05, yoyo: true, repeat: 1, immediateRender: false }, t); };
      const move = (sel, t, d, a, b, ease) => tl.fromTo(sel, a, { ...b, duration: d, ease: ease || 'none', immediateRender: false }, t);`;

export function build(S, last) {
  const st = `#${S.id}-stage`;
  let tr = '';
  if (S.hazeIn) tr += `tl.fromTo('#${S.id}-haze', { opacity: 1 }, { opacity: 0, duration: 0.6, ease: 'power2.out', immediateRender: true }, 0);`;
  if (S.hazeOut) tr += ` tl.fromTo('#${S.id}-haze2', { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.in', immediateRender: false }, ${r2(S.dur - 0.5)});`;
  if (last) tr += ` tl.fromTo('${st}', { opacity: 1 }, { opacity: 0, duration: 1.0, ease: 'power1.in', immediateRender: false }, ${r2(S.dur - 1.0)});`;
  return `<template>
  <style>
    ${FONTS}
    ${CSS(S.frame)}
  </style>
  <div id="root" data-composition-id="${S.id}" data-start="0" data-duration="${S.dur}" data-width="${S.W}" data-height="${S.H}">
    <svg id="${S.id}-stage" class="stage" viewBox="0 0 ${S.W} ${S.H}" width="${S.W}" height="${S.H}" xmlns="http://www.w3.org/2000/svg">
${DEFS}
    <defs>${S.defs}</defs>
    <g id="${S.id}-shake">
    <g id="${S.id}-shots" filter="none">
${S.shots}    </g>
${S.mid || ''}    </g>
${S.over}      <rect width="${S.W}" height="${S.H}" fill="url(#vig)" pointer-events="none"/>
${S.top}${S.hazeIn ? `      <rect id="${S.id}-haze" width="${S.W}" height="${S.H}" fill="${S.hazeIn}" pointer-events="none"/>\n` : ''}${S.hazeOut ? `      <rect id="${S.id}-haze2" width="${S.W}" height="${S.H}" fill="${S.hazeOut}" opacity="0" pointer-events="none"/>\n` : ''}    </svg>
${S.html}  </div>
  <script>
    (function () {${PRELUDE}
      ${S.js.join('\n      ')}
      ${tr}
      __root.add(tl, 0); 
      window.__timelines["${S.id}"] = __root;
    })();
  </script>
</template>
`;
}

const DEFS = `    <defs>
      <radialGradient id="eg-lak"><stop offset="0" stop-color="#fff6c8" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ffc64a" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient>
      <radialGradient id="eg-amb"><stop offset="0" stop-color="#fff0d0" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ff9a3a" stop-opacity="0.65"/><stop offset="1" stop-color="#e05a1a" stop-opacity="0"/></radialGradient>
      <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#020a18" stop-opacity="0"/><stop offset="1" stop-color="#020a18" stop-opacity="0.55"/></radialGradient>
      <radialGradient id="glowW"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#f2f8ff"/><stop offset="0.7" stop-color="#b8d8ff" stop-opacity="0.45"/><stop offset="1" stop-color="#9ac8ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="glowL"><stop offset="0" stop-color="#fffaf0"/><stop offset="0.3" stop-color="#ffe2a6"/><stop offset="0.65" stop-color="#ffb547" stop-opacity="0.5"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient>
      <radialGradient id="glowGold"><stop offset="0" stop-color="#fff6d8" stop-opacity="0.95"/><stop offset="0.4" stop-color="#ffd27a" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb040" stop-opacity="0"/></radialGradient>
      <radialGradient id="glowIce"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.4" stop-color="#d8ecff" stop-opacity="0.5"/><stop offset="1" stop-color="#a8d0ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="sunG"><stop offset="0" stop-color="#fffbe6"/><stop offset="0.5" stop-color="#fff0b0"/><stop offset="0.8" stop-color="#ffd36a" stop-opacity="0.7"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
      <radialGradient id="moonG"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.35" stop-color="#dfe6ff" stop-opacity="0.35"/><stop offset="1" stop-color="#b8c4ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="flashG"><stop offset="0" stop-color="#ffffff"/><stop offset="0.25" stop-color="#fff2b0"/><stop offset="0.6" stop-color="#ff9a2a" stop-opacity="0.7"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>
      <radialGradient id="lampG"><stop offset="0" stop-color="#fff2c0" stop-opacity="0.95"/><stop offset="0.4" stop-color="#ffb84a" stop-opacity="0.45"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
      <radialGradient id="smokeG"><stop offset="0" stop-color="#e8e4dc" stop-opacity="0.9"/><stop offset="0.6" stop-color="#c8c4bc" stop-opacity="0.55"/><stop offset="1" stop-color="#a8a49c" stop-opacity="0"/></radialGradient>
      <radialGradient id="smokeDk"><stop offset="0" stop-color="#2a2624" stop-opacity="0.92"/><stop offset="0.55" stop-color="#3a3532" stop-opacity="0.62"/><stop offset="1" stop-color="#4a4542" stop-opacity="0"/></radialGradient>
      <radialGradient id="snowDustG"><stop offset="0" stop-color="#ffffff" stop-opacity="0.98"/><stop offset="0.6" stop-color="#eaf2fc" stop-opacity="0.8"/><stop offset="1" stop-color="#d8e6f6" stop-opacity="0"/></radialGradient>
      <radialGradient id="breathG"><stop offset="0" stop-color="#ffffff" stop-opacity="0.75"/><stop offset="1" stop-color="#e8f2ff" stop-opacity="0"/></radialGradient>
      <linearGradient id="flameG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff5a1a"/><stop offset="0.6" stop-color="#ff9a2a"/><stop offset="1" stop-color="#ffd36a"/></linearGradient>
      <linearGradient id="iceG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe2f4"/></linearGradient>
      <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
      <filter id="ghostGold" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
        <feFlood flood-color="#ffd36a"/><feComposite in2="SourceAlpha" operator="in" result="gold"/>
        <feGaussianBlur in="gold" stdDeviation="10" result="halo"/><feMerge><feMergeNode in="halo"/><feMergeNode in="gold"/></feMerge>
      </filter>
    </defs>`;
