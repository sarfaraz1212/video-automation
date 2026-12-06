// Zorawar Singh v6 (Razz's second notes, 1:21-1:27 Gartok and 2:31-2:35 Chushul): "all fights on the map, nothing outside of it".
// A fight that stays ON the map board: two lines of little soldiers (Dogra and the enemy, in the film's side colours) run into each other under
// the map's own camera, a melee of swinging swords, dust and sparks, men fall and lie where they fell, the enemy breaks and runs along the
// push direction; a camp that fell can burn on the map. No cut-away: the caller puts the returned markup into the map shot's layer and the
// map shot simply stays up until t1.  build.mjs counts it (S.mapFights) in place of the ground fight that follows a board (see "battle hold").
//   mapFight(S, id, o)  ->  svg string (the fight group, and the burning camp when o.burn is given)
//   o.x, o.y   the centre of the melee in the map layer's own coordinates       o.dir  [dx, dy] the way the Dogra push the enemy
//   o.t0, o.t1 start and end (scene seconds); the group fades out in the last 0.25 s        o.atk / o.def  sides in war.mjs LEGEND ('us' / 'tibet')
//   o.n  soldiers per side (14)    o.r  soldier size (23)    o.rout  seconds after t0 when the enemy breaks (default T - 0.7)
//   o.burn  [[x, y, k], ...] flames on the map from o.burnAt (scene seconds), staying to the end of the shot
import { r1, r2, rng, seedOf, OL, flames } from './rig.mjs';
import { LEGEND } from './war.mjs';
import { hit, shake } from './engine.mjs';

const tf = ([x, y, s = 1]) => `translate(${r1(x)},${r1(y)}) scale(${r2(s)})`;

export function mapFight(S, id, o) {
  const { x: X, y: Y, t0, t1 } = o, T = r2(t1 - t0), n = o.n || 14, r = o.r || 23, R = rng(seedOf(id));
  if (T < 2.0) throw new Error(`mapFight ${id} is ${T}s (needs 2.0s)`);
  const L = Math.hypot(o.dir[0], o.dir[1]) || 1, ux = o.dir[0] / L, uy = o.dir[1] / L, px = -uy, py = ux;   // u: the push direction, p: across it
  const face = Math.atan2(uy, ux) * 180 / Math.PI;
  const rout = o.rout ?? r2(T - 0.7), tc = 0.5, tEnd = r2(T - 0.25);                  // contact, end of the melee, fade
  const sides = { atk: LEGEND[o.atk || 'us'], def: LEGEND[o.def || 'tibet'] };
  const at = (t) => r2(t0 + t);
  const step = (eid, t, d, from, to, ease = 'none') => S.J(`tl.fromTo('#${eid}', { attr: { transform: '${tf(from)}' } }, { attr: { transform: '${tf(to)}' }, duration: ${r2(d)}, ease: '${ease}', immediateRender: false }, ${at(t)});`);
  const soldier = (sid, swid, role, [x, y], dir, falls) => {
    const c = sides[role], ang = dir > 0 ? face : face + 180;
    return `<g id="${sid}" data-k="mapfight" data-mf="${role}"${falls ? ' data-fall="1"' : ''} transform="${tf([x, y])}">
      <ellipse cx="0" cy="${r1(r * 1.15)}" rx="${r1(r * 0.9)}" ry="${r1(r * 0.3)}" fill="rgba(30,16,8,0.25)"/>
      <ellipse cx="0" cy="${r1(r * 0.55)}" rx="${r1(r * 0.9)}" ry="${r1(r * 0.62)}" fill="${c.fill}" stroke="${OL}" stroke-width="4"/>
      <circle cx="0" cy="${r1(-r * 0.2)}" r="${r1(r * 0.62)}" fill="#e8b88a" stroke="${OL}" stroke-width="4"/>
      <path d="M${r1(-r * 0.62)},${r1(-r * 0.3)} A${r1(r * 0.62)},${r1(r * 0.62)} 0 0 1 ${r1(r * 0.62)},${r1(-r * 0.3)} Z" fill="${c.edge || c.fill}" stroke="${OL}" stroke-width="3"/>
      <g transform="rotate(${r1(ang)}) translate(${r1(r * 0.7)},0)"><g id="${swid}"><path d="M0,0 L${r1(r * 2.1)},0" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M0,0 L${r1(r * 2.1)},0" stroke="#e8edf4" stroke-width="4" stroke-linecap="round"/><path d="M0,${r1(-r * 0.3)} L0,${r1(r * 0.3)}" stroke="#e0b040" stroke-width="5" stroke-linecap="round"/></g></g></g>`;
  };
  // ----- who stands where: two ranks per side, 7 across -----
  const per = Math.ceil(n / 2), men = [];
  for (const [role, sgn] of [['atk', -1], ['def', 1]]) {
    for (let i = 0; i < n; i++) {
      const j = i % per, row = Math.floor(i / per), lat = (j - (per - 1) / 2) * (r * 1.7) + (R() - 0.5) * 8;
      const slot = sgn * (r * 1.1 + row * r * 1.8 + (R() - 0.5) * 8);                         // distance from the contact line along u
      const start = sgn < 0 ? -(260 + row * 40) : slot + 70;                                  // the Dogra run in from far; the enemy waits close
      men.push({ role, sgn, row, lat, slot, start, k: men.length, id: `${id}-${role[0]}${i}`, sw: `${id}-sw${men.length}`, fall: null });
    }
  }
  const P = (m, along, jx = 0, jy = 0, s = 1) => [X + ux * along + px * m.lat + jx, Y + uy * along + py * m.lat + jy, s];
  // falls: seven enemy men from 0.8 s on, two Dogra at 1.0 and 1.35 s
  const defs = men.filter((m) => m.role === 'def').sort(() => R() - 0.5), atks = men.filter((m) => m.role === 'atk').sort(() => R() - 0.5);
  defs.slice(0, 7).forEach((m, q) => { m.fall = r2(0.8 + q * 0.13); });
  atks.slice(0, 2).forEach((m, q) => { m.fall = r2(1.0 + q * 0.35); });
  const flee = (m) => m.role === 'def' && m.fall === null;
  // ----- markup -----
  const dust = [...Array(4)].map((_, k) => `<circle id="${id}-dust${k}" r="46" fill="url(#smokeG)" opacity="0"/>`).join('');
  const body = men.map((m) => soldier(m.id, m.sw, m.role, P(m, m.start), m.sgn, m.fall !== null)).join('');
  let fx = '';
  [[0.5, 0], [0.95, 40], [1.35, -30], [1.75, 20]].forEach(([tt, jx]) => { fx += hit(S, X + ux * 20 + px * jx, Y + uy * 20 + py * jx, at(tt), 0.32); });
  // ----- the choreography, one soldier at a time -----
  for (const m of men) {
    const posAt = (tt) => {                                                                 // where he is in the melee at time tt (seconds after t0)
      const prog = Math.min(1, Math.max(0, (tt - tc) / Math.max(0.5, rout - tc)));
      const drift = m.sgn < 0 ? 70 * prog : 120 * prog;
      return m.sgn * (r * 1.1 + m.row * r * 1.8) * 0.55 + drift;
    };
    const run = tc, last = m.fall ?? (flee(m) ? rout : tEnd);
    step(m.id, 0, run, P(m, m.start), P(m, posAt(tc)), 'power2.in');                       // the run-in (the enemy shuffles forward to meet it)
    let cur = P(m, posAt(tc)), tt = tc;
    while (tt + 0.2 <= last + 0.001) {                                                      // the melee: every 0.2 s a new place within a hand's breadth
      const nx = P(m, posAt(tt + 0.2), (R() - 0.5) * 30, (R() - 0.5) * 24);
      step(m.id, tt, 0.2, cur, nx, 'sine.inOut'); cur = nx; tt = r2(tt + 0.2);
    }
    // swords swing while he fights
    const swing = 0.15 + R() * 0.07, reps = Math.max(1, Math.floor((last - tc) / swing));
    S.J(`tl.fromTo('#${m.sw}', { attr: { transform: 'rotate(-60)' } }, { attr: { transform: 'rotate(45)' }, duration: ${r2(swing)}, ease: 'sine.inOut', yoyo: true, repeat: ${reps}, immediateRender: false }, ${at(tc + R() * 0.12)});`);
    if (m.fall !== null) {                                                                  // he goes down and lies there, pale
      m.fall = Math.max(m.fall, tt);
      const lie = [cur[0] + ux * (m.sgn > 0 ? 24 : -10), cur[1] + uy * (m.sgn > 0 ? 24 : -10), 0.72];
      step(m.id, m.fall, 0.22, cur, lie, 'power2.out');
      S.J(`tl.fromTo('#${m.id}', { opacity: 1 }, { opacity: 0.45, duration: 0.3, immediateRender: false }, ${at(m.fall)}); tl.set('#${m.sw}', { opacity: 0 }, ${at(m.fall)});`);
      if (S.sfx) S.sfx('thud', at(m.fall), 0.18);
    } else if (flee(m)) {                                                                   // the enemy breaks and runs along the push
      const gone = [cur[0] + ux * 300, cur[1] + uy * 300, 0.6];
      step(m.id, rout, 0.7, cur, gone, 'power1.in');
      S.J(`tl.fromTo('#${m.id}', { opacity: 1 }, { opacity: 0, duration: 0.45, ease: 'power1.in', immediateRender: false }, ${at(rout + 0.25)}); tl.set('#${m.sw}', { opacity: 0 }, ${at(rout)});`);
    } else {                                                                                // the Dogra stand their ground at the end
      step(m.id, tt, Math.max(0.1, r2(tEnd - tt)), cur, [cur[0] + ux * 30, cur[1] + uy * 30, 1], 'sine.out');
    }
  }
  // ----- dust, group in and out, shake, sound -----
  [[-30, -10], [20, 26], [-6, 40], [34, -24]].forEach(([a, b], k) => {
    const cx = X + ux * a + px * b, cy = Y + uy * a + py * b, d = 0.8, reps = Math.max(1, Math.floor((tEnd - tc - k * 0.2) / d) - 1);
    S.J(`tl.fromTo('#${id}-dust${k}', { attr: { transform: 'translate(${r1(cx)},${r1(cy)}) scale(0.3)' }, opacity: 0.9 }, { attr: { transform: 'translate(${r1(cx + ux * 30)},${r1(cy - 44)}) scale(1.5)' }, opacity: 0, duration: ${d}, ease: 'power2.out', repeat: ${reps}, immediateRender: false }, ${at(tc + k * 0.2)});`);
  });
  S.J(`tl.fromTo('#${id}', { opacity: 0 }, { opacity: 1, duration: 0.15, immediateRender: false }, ${at(0)}); tl.to('#${id}', { opacity: 0, duration: 0.25 }, ${at(tEnd)});`);
  shake(S, at(tc), 9, 6);
  if (S.sfx) {
    S.sfx('clash', at(tc), 0.5); S.sfx('slash', at(0.8), 0.34); S.sfx('clang', at(1.05), 0.34); S.sfx('slash', at(1.35), 0.3); S.sfx('slash', at(1.7), 0.28);
    S.sfx('yell', at(0.05), 0.22, { from: 2.6, len: Math.min(2.2, r2(T - 0.1)), fout: 0.5 });
  }
  S.mapFights.push({ id, t0, t1, falls: men.filter((m) => m.fall !== null).length, atk: n, def: n, burn: !!o.burn });
  let out = `<g id="${id}" opacity="0" data-t0="${t0}" data-t1="${t1}" pointer-events="none">${dust}${body}${fx}</g>`;
  // ----- a camp that fell burns on the map (flames and a little smoke, to the end of the shot) -----
  if (o.burn) {
    const tb = o.burnAt ?? r2(t0 + rout);
    let b = `<circle id="${id}-gl" cx="${r1(o.burn[0][0])}" cy="${r1(o.burn[0][1] - 20)}" r="110" fill="url(#lampG)" opacity="0"/>`;
    S.J(`tl.fromTo('#${id}-gl', { opacity: 0 }, { opacity: 0.85, duration: 0.5, immediateRender: false }, ${r2(tb)});`);
    o.burn.forEach(([bx, by, bk], i) => {
      b += `<g id="${id}-fl${i}" opacity="0">${flames(`${id}-ff${i}`, r1(bx), r1(by), bk)}</g>`;
      S.J(`tl.fromTo('#${id}-fl${i}', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', immediateRender: false }, ${r2(tb + i * 0.1)}); flick('#${id}-fl${i}', ${r2(tb + 0.4 + i * 0.1)}, ${r2(Math.max(0.5, S.dur - tb - 0.4))});`);
      for (let j = 0; j < 3; j++) {
        b += `<circle id="${id}-sm${i}${j}" cx="${r1(bx + (j - 1) * 10)}" cy="${r1(by - 40)}" r="26" fill="url(#smokeDk)" opacity="0"/>`;
        S.J(`tl.fromTo('#${id}-sm${i}${j}', { attr: { cy: ${r1(by - 40 - j * 30)}, r: 24 }, opacity: 0.9 }, { attr: { cy: ${r1(by - 230)}, r: 70 }, opacity: 0, duration: 1.8, ease: 'none', repeat: ${Math.ceil(Math.max(2, S.dur - tb) / 1.8)}, immediateRender: false }, ${r2(tb + 0.2 + j * 0.55)});`);
      }
    });
    out += `<g id="${id}-bn" pointer-events="none">${b}</g>`;
  }
  return out;
}
