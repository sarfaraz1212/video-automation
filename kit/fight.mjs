// Zorawar Singh v6 (notes 4 and 6): the ground fight that follows every battle board (WAR-SCENES-GUIDE.md §12).
// After the board holds the contact and the push-back for at least 1.0 s, a hard whip-pan cuts to this shot:
//   the attackers run in (about 0.4 s) and hit; the defenders are shoved back and lean away; swords flash and cross;
//   at least two men fall and drop their weapons (no blood); the losing leader's head snaps back, his body leans back about 10 deg
//   and he steps back; about 1 s in the camera punches in 1.0 -> 1.06 with a 0.1 s blur; a fort or camp that fell burns behind with
//   flames and black smoke. build.mjs checks all of this from S.fights (see "battle hold").
import { jawan, man, PAL, P, flames, r1, r2, OL } from './rig.mjs';
import { shot, cam, punch, puff, hit, shake } from './engine.mjs';
import { field } from './settings.mjs';
import { recoil } from './war.mjs';

// flames, a glow and black smoke columns over a fort or camp that fell; the caller gives positions in world coordinates
//   spec: { flames: [[x, y, k], ...], smoke: [[x, y], ...], glow: [x, y, r] }     t..t1: when it burns
export function burning(S, id, spec, t, t1) {
  const span = r2(Math.max(0.5, t1 - t));
  let s = '';
  if (spec.glow) {
    const [gx, gy, gr] = spec.glow;
    s += `<circle id="${id}-gl" cx="${gx}" cy="${gy}" r="${gr}" fill="url(#lampG)" opacity="0"/>`;
    S.J(`tl.fromTo('#${id}-gl', { opacity: 0 }, { opacity: 0.9, duration: 0.5, ease: 'power2.out', immediateRender: false }, ${r2(t)}); tl.fromTo('#${id}-gl', { opacity: 0.9 }, { opacity: 0.6, duration: 0.2, yoyo: true, repeat: ${Math.max(1, Math.floor(span / 0.2))}, ease: 'sine.inOut', immediateRender: false }, ${r2(t + 0.5)});`);
  }
  (spec.smoke || []).forEach(([x, y], i) => {
    for (let j = 0; j < 6; j++) {          // black columns: six overlapping puffs per column, already rising when the flames start
      s += `<circle id="${id}-s${i}${j}" cx="${x + (j % 2 ? 26 : -20)}" cy="${y}" r="56" fill="url(#smokeDk)" opacity="0"/>`;
      S.J(`tl.fromTo('#${id}-s${i}${j}', { attr: { cy: ${y - j * 70}, r: ${56 + j * 14} }, opacity: 0.95 }, { attr: { cy: ${y - 640}, r: 230 }, opacity: 0, duration: 2.2, ease: 'none', repeat: ${Math.ceil(span / 2.2) + 1}, immediateRender: false }, ${r2(t + 0.05 + j * 0.06 + i * 0.1)});`);
    }
  });
  (spec.flames || []).forEach(([x, y, k], i) => {
    s += `<g id="${id}-f${i}" opacity="0">${flames(`${id}-ff${i}`, x, y, k)}</g>`;
    S.J(`tl.fromTo('#${id}-f${i}', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', immediateRender: false }, ${r2(t + i * 0.1)}); flick('#${id}-f${i}', ${r2(t + 0.4 + i * 0.1)}, ${r2(Math.max(0.4, span - 0.4))});`);
  });
  return `<g id="${id}" data-k="fight" pointer-events="none">${s}</g>`;
}

// a dropped weapon lying on the ground (a sword or a spear), drawn along +x with its grip at the origin
const dropped = (kind) => kind === 'spear'
  ? `<path d="M0,0 L300,-4" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M0,0 L300,-4" stroke="#8a5a2a" stroke-width="5"/><path d="M296,-12 L350,-4 L296,6 Z" fill="#dfe4ee" class="ol" style="stroke-width:3"/>`
  : `<path d="M10,0 L150,-5 L164,0 L150,5 Z" fill="#e8edf4" class="ol" style="stroke-width:3"/><rect x="-6" y="-12" width="12" height="24" rx="3" fill="#e0b040" class="ol" style="stroke-width:2"/><rect x="-34" y="-5" width="30" height="10" rx="4" fill="#5a3a22" class="ol" style="stroke-width:2"/>`;

// groundFight(S, name, t0, t1, o)  ->  the shot (call whip(S, t0, board, sh, 'x', dir, { strong: true }) yourself)
//   o.back     back layers [[depth, svg], ...] (sky, hills, a fort ...)            o.ground  { y, col, seed }
//   o.atk      { type, weapon }  attackers, on the left facing right                o.def  { type, weapon }  defenders, on the right facing left
//   o.hero     true: Zorawar fights in the attackers' front rank                    o.leader { pal, ex }  the losing leader (a toon) in the defenders' front rank
//   o.burn     { t, flames, smoke, glow }  the fort or camp that fell burns from t   o.burnNeeded  the build refuses the fight without a burn
//   o.falls    how many men fall (default 3: two defenders and one attacker)        o.cy  camera centre y (default 1250)
//   o.yell     sound for the shout (default the yell bed)                           o.title  nothing; titles belong to the scene
export function groundFight(S, name, t0, t1, o) {
  const pre = `${S.pre}-${name}`, T = r2(t1 - t0), cy = o.cy ?? 1130;
  if (T < 1.5) throw new Error(`groundFight ${pre} is ${T}s (needs 1.5s)`);
  const A = { type: 'dogra', weapon: (i) => (i % 2 ? 'spear' : 'sword'), ...(o.atk || {}) }, D = { type: 'ladakhi', weapon: (i) => (i % 2 ? 'sword' : 'spear'), ...(o.def || {}) };
  const wp = (W, i) => (typeof W === 'function' ? W(i) : W);
  const ROWS = [{ y: 1622, k: 0.94, n: 3, xa: 340, xd: 740, dx: 132 }, { y: 1716, k: 1.1, n: 3, xa: 384, xd: 696, dx: 152 }, { y: 1814, k: 1.3, n: 3, xa: 432, xd: 648, dx: 168 }];
  const aId = (r, i) => `${pre}-a${r}${i}`, dId = (r, i) => `${pre}-d${r}${i}`;
  const hitX = 546, hitY = 1640;
  const fallen = new Set();
  const nFall = o.falls ?? 3, plan = [[dId(2, 0), 0.74, 'd'], [dId(1, 0), 1.0, 'd'], [aId(2, 0), 1.22, 'a'], [dId(2, 2), 1.1, 'd']].slice(0, nFall);
  plan.forEach(([id, rel]) => { if (rel <= T - 0.25) fallen.add(id); });
  // ----- the two sides, back row to front row -----
  let men = '';
  ROWS.forEach((R, r) => {
    let a = '', d = '';
    for (let i = 0; i < R.n; i++) {
      const front = r === 2;
      if (front && i === 1 && o.hero) a += man(`${pre}-H`, PAL.zorawar, 'hero', R.k, { X: R.xa - i * R.dx, Y: R.y, arms: P.swordUp(), ex: { e: 'O', m: 'O' } });
      else a += (A.draw || jawan)(aId(r, i), R.xa - i * R.dx, R.y, R.k, false, A.type, wp(A.weapon, i + r), { phase: (i + r) % 2 === 1, angry: true, dead: fallen.has(aId(r, i)) && 'later' });
      if (front && i === 1 && o.leader) d += man(`${pre}-L`, o.leader.pal, 'man', R.k, { X: R.xd + i * R.dx, Y: R.y, flip: true, arms: P.swordUp(), ex: o.leader.ex || { e: 'W', m: 'O' } });
      else d += (D.draw || jawan)(dId(r, i), R.xd + i * R.dx, R.y, R.k, true, D.type, wp(D.weapon, i + r + 1), { phase: (i + r) % 2 === 0, angry: true, dead: fallen.has(dId(r, i)) && 'later' });
    }
    men += `<g class="${pre}-A">${a}</g><g class="${pre}-D">${d}</g>`;
  });
  // ----- the choreography -----
  const tc = r2(t0 + 0.4);                                              // contact
  const strike = (id, ts, big) => `arms('#${id}', ${r2(ts)}, 0, ${big ? -74 : -58}, 0.12, 'power2.out'); arms('#${id}', ${r2(ts + 0.12)}, ${big ? -74 : -58}, 36, 0.1, 'power3.in'); arms('#${id}', ${r2(ts + 0.24)}, 36, 0, 0.22);`;
  const men2 = [];   // [id, side] of every jawan that can strike (the hero and the leader are toons and have their own arms)
  ROWS.forEach((R, r) => { for (let i = 0; i < R.n; i++) { if (!(r === 2 && i === 1 && o.hero)) men2.push([aId(r, i), 'a']); if (!(r === 2 && i === 1 && o.leader)) men2.push([dId(r, i), 'd']); } });
  let js = `jog('.${pre}-A', ${t0}, 0.38, 0.19); move('.${pre}-A', ${t0}, 0.4, { x: -170 }, { x: 0 }, 'power2.out'); move('.${pre}-A', ${tc}, ${r2(T - 0.4)}, { x: 0 }, { x: ${o.plain ? 110 : 48} }, 'power1.out');`;   // a plain fight closes right up
  // a plain fight: every man on both sides holds his sword high and chops, again and again. A puppet (o.atk.draw / o.def.draw,
  // the Nihang) swings from its own shoulder and lunges from the waist; its .wa group pivots at the feet, so strike() would not do.
  if (o.plain) men2.forEach(([id, side], idx) => {
    const puppet = !!(side === 'a' ? A.draw : D.draw), live = !fallen.has(id);
    const s0 = r2(t0 + 0.3 + (idx * 0.137) % 0.5), n = Math.max(1, Math.floor((t0 + T - 0.1 - s0) / 0.5));
    if (puppet) {
      const beat = (sel, a, b) => `tl.fromTo('#${id} ${sel}', { attr: { transform: 'rotate(${a})' } }, { attr: { transform: 'rotate(${b})' }, duration: 0.2, ease: 'power2.in', yoyo: true, repeat: ${n * 2 - 1}, repeatDelay: 0.05, immediateRender: false }, ${s0});`;
      js += ` tl.set('#${id} .aB', { attr: { transform: 'rotate(-155)' } }, ${t0}); tl.set('#${id} .aBf', { attr: { transform: 'rotate(-10)' } }, ${t0});`;
      if (live) js += ` ${beat('.aB', -155, -50)} ${beat('.up', -5, 11)}`;
    } else {
      js += ` arms('#${id}', ${t0}, -135, -135, 0.01);`;
      if (live) for (let i = 0; i < n; i++) js += ` arms('#${id}', ${r2(s0 + i * 0.5)}, -135, -35, 0.2, 'power2.in'); arms('#${id}', ${r2(s0 + i * 0.5 + 0.25)}, -35, -135, 0.2);`;
    }
  });
  men2.forEach(([id, side], idx) => {
    if (fallen.has(id) || o.plain) return;                                     // a man who falls does not strike again
    const att = side === 'a', ts = t0 + (att ? 0.44 : 0.52) + (idx % 4) * 0.08;
    js += ` ${strike(id, ts, att)}`;
    if (ts + 0.62 < t0 + T - 0.35) js += ` ${strike(id, ts + 0.6, !att)}`;
  });
  if (o.hero) {
    js += ` swing('#${pre}-H', ${r2(t0 + 0.42)}, 0, 46, 0.14, 'power2.in'); swing('#${pre}-H', ${r2(t0 + 0.56)}, 46, -6, 0.26, 'power2.out'); cloak('#${pre}-H', ${t0}, ${T}, 5);`;
    if (o.raise) js += ` swing('#${pre}-H', ${r2(o.raise)}, -6, -138, 0.35, 'back.out(1.4)'); face('#${pre}-H', ${r2(o.raise)}, 'O', 'S');`;     // the sword goes up in victory
    else js += ` swing('#${pre}-H', ${r2(t0 + 1.02)}, -6, 52, 0.14, 'power2.in'); swing('#${pre}-H', ${r2(t0 + 1.16)}, 52, 0, 0.3, 'power2.out');`;
  }
  S.J(js);
  // the defenders are shoved back (jolt, then slide) and lean away
  recoil(S, `.${pre}-D`, tc, o.plain ? 40 : 96, { d: 1.1, dip: o.plain ? 3 : 10 });
  // falls: the man tips back over his heels (rotate about his feet), his shadow goes, his weapon drops beside him
  let drops = '';
  plan.forEach(([id, rel, side]) => {
    if (!fallen.has(id)) return;
    const tf = r2(t0 + rel), r = Number(id.match(/-[ad](\d)/)[1]), R = ROWS[r], i = Number(id.slice(-1));
    const x = side === 'a' ? R.xa - i * R.dx : R.xd + i * R.dx, dir = side === 'a' ? -1 : 1;     // the way he falls (away from the enemy)
    S.J(`tl.fromTo('#${id}', { attr: { transform: 'rotate(0)' } }, { attr: { transform: 'rotate(${-84})' }, duration: 0.3, ease: 'power2.in', immediateRender: false }, ${tf}); tl.to('#${id} > ellipse', { opacity: 0, duration: 0.12 }, ${r2(tf + 0.22)}); tl.set('#${id}-wa', { opacity: 0 }, ${r2(tf + 0.04)});`);
    if (!(side === 'a' ? A.draw : D.draw)) S.J(`tl.set('#${id}-xx', { opacity: 1 }, ${r2(tf + 0.18)});`);   // a puppet has no crosses
    if (!(side === 'a' ? A.draw : D.draw)) {                                   // a puppet keeps his sword in his hand: no second one
    const kind = (side === 'a' ? wp(A.weapon, i + r) : wp(D.weapon, i + r + 1)) === 'spear' ? 'spear' : 'sword', dk = r1(R.k * 0.9);
    drops += `<g transform="translate(${r1(x + dir * 70 * R.k)},${r1(R.y + 6)}) rotate(${dir * 7}) scale(${dk})"><g id="${id}-dw" opacity="0">${dropped(kind)}</g></g>`;
    S.J(`tl.fromTo('#${id}-dw', { y: -170, opacity: 0 }, { y: 0, opacity: 1, duration: 0.34, ease: 'power2.in', immediateRender: false }, ${r2(tf + 0.06)});`);
    }
    S.sfx('thud', tf + 0.22, 0.34);
    drops += puff(S, x + dir * 40 * R.k, R.y - 10, r2(tf + 0.24), 0.55 * R.k, 0.9, 'smokeG', 3);
  });
  // the losing leader (or, with no leader, the defenders' front man) takes the blow: head snaps back, the body leans back, a step back
  if (o.leader) {
    const L = `#${pre}-L`, tl_ = r2(t0 + 0.62);
    S.J(`nod('${L}', ${tl_}, 0, -15, 0.1); nod('${L}', ${r2(tl_ + 0.22)}, -15, 0, 0.4); rot('${L}-upper', ${tl_}, 0, -10, 0.16, 'power2.out', ' 0 -80'); rot('${L}-upper', ${r2(tl_ + 0.5)}, -10, 0, 0.5);
      tl.fromTo('${L}-fig', { x: 0 }, { x: -44, duration: 0.3, ease: 'power2.out', immediateRender: false }, ${tl_}); face('${L}', ${tl_}, 'W', 'O'); brow('${L}', ${tl_}, -10, 0.1); swing('${L}', ${r2(t0 + 0.46)}, 0, 40, 0.14, 'power2.in'); swing('${L}', ${r2(t0 + 0.6)}, 40, -10, 0.3, 'power2.out');`);
  }
  // sparks and sound
  let fx = puff(S, hitX - 10, 1750, tc, 1.2, 1.2, 'smokeG', 5);
  if (!o.plain) {
    fx += hit(S, hitX, hitY, tc, 1.0) + hit(S, hitX + 46, hitY - 36, r2(t0 + 0.86), 0.8);
    if (T > 1.5) fx += hit(S, hitX + 20, hitY - 10, r2(t0 + 1.3), 0.7);
    shake(S, tc, 16, 7);
  }
  S.sfx('clash', tc, 0.6); S.sfx('clang', t0 + 0.78, 0.4); S.sfx('slash', t0 + 0.55, 0.4); S.sfx('slash', t0 + 1.05, 0.34); if (!o.plain) S.sfx('yell', t0 + 0.05, 0.24, { from: 2.6, len: Math.min(2.2, r2(T - 0.1)), fout: 0.5 });
  // ----- the fort or camp that fell burns behind -----
  let burn = '';
  if (o.burn) burn = burning(S, `${pre}-bn`, o.burn, o.burn.t ?? t0, t1);
  const ground = o.ground || {};
  const layers = [...(o.back || []), [0.8, burn], [1, `${field(ground.seed || 531, ground.y ?? 1560, ground.col || '#b09676', { amp: 16 })}${men}${drops}${fx}`]];
  const sh = shot(S, name, t0, t1, { kind: 'fight', cam: [1.0, 540, cy], layers });
  // the punch-in about a second after the contact, then a slow push
  const tp = r2(t0 + (o.punchAt ?? 1.0));
  if (o.plain) cam(sh, r2(t0), r2(t1 - t0), [1.08, 540, cy], 'none');
  else {
    punch(S, sh, tp, 1.06, 0.1, 0.1);
    if (t1 - tp - 0.1 > 0.2) cam(sh, r2(tp + 0.1), r2(t1 - tp - 0.1), [1.09, 540, cy], 'none');
  }
  S.fights.push({ sid: sh.sid, falls: fallen.size, recoil: true, punch: !o.plain, blur: !o.plain, plain: !!o.plain, burn: !!o.burn, burnNeeded: !!o.burnNeeded });
  return sh;
}
