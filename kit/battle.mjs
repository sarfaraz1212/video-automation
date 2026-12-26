// A battle told step by step on one top-down board. Everything comes from battle.field (the storyboard's order of battle):
// sides, units with their board places on a 0-100 grid, terrain, and phases of moves. Built from war.mjs and mapfight.mjs.
import { LEGEND, unit, place, pushBack, loss, label, labelIn, ground, water, ridge, place_ } from './war.mjs';
import { lionSun } from './lib/armies.mjs';
import { mapFight } from './mapfight.mjs';
import { r1, r2, OL, seedOf, khanda } from './rig.mjs';

// ---- the army card: one look for every unit of every battle: side colour, the mark of its kind, a torn front edge as it loses men ----
const W = 150, H = 100;
const C = { ink: '#1e120c', edge: '#2b1a14', steel: '#f4ecd6', gold: '#e0b040', grip: '#7a4a24' };
const bow = `<path d="M-14,-38 Q40,0 -14,38 Z" fill="none" stroke="${C.edge}" stroke-width="13" stroke-linejoin="round"/><path d="M-14,-38 Q40,0 -14,38" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><path d="M-14,-38 L-14,38" stroke="${C.edge}" stroke-width="3.5"/><path d="M-44,0 L46,0" stroke="${C.edge}" stroke-width="10" stroke-linecap="round"/><path d="M-44,0 L46,0" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/><path d="M40,-12 L62,0 L40,12 Z" fill="${C.steel}" stroke="${C.edge}" stroke-width="4" stroke-linejoin="round"/>`;
const MARKS = {
  light: bow, archers: bow,
  infantry: `<g transform="rotate(50) translate(-6,33)"><path d="M-8,0 C-11,-36 -3,-72 28,-100 C16,-70 9,-38 9,0 Z" fill="${C.steel}" stroke="${C.edge}" stroke-width="4" stroke-linejoin="round"/><path d="M0,-6 C-1,-36 4,-62 17,-82" fill="none" stroke="${C.edge}" stroke-width="2" opacity="0.45"/><rect x="-20" y="-2" width="40" height="10" rx="5" fill="${C.gold}" stroke="${C.edge}" stroke-width="4"/><rect x="-6" y="8" width="12" height="19" rx="3" fill="${C.grip}" stroke="${C.edge}" stroke-width="4"/><circle cy="30" r="6" fill="${C.gold}" stroke="${C.edge}" stroke-width="4"/></g>`,
  guns: `<g transform="translate(-4,-8)"><g transform="rotate(-14)"><path d="M-46,-12 L34,-20 L34,12 L-46,16 Z" fill="${C.steel}" stroke="${C.edge}" stroke-width="4" stroke-linejoin="round"/><rect x="30" y="-25" width="14" height="42" rx="4" fill="${C.steel}" stroke="${C.edge}" stroke-width="4"/><circle cx="-46" cy="2" r="9" fill="${C.steel}" stroke="${C.edge}" stroke-width="4"/></g><circle cx="-2" cy="24" r="26" fill="${C.grip}" stroke="${C.edge}" stroke-width="5"/><circle cx="-2" cy="24" r="5" fill="${C.gold}"/><path d="M-2,-2 L-2,50 M-28,24 L24,24 M-20,6 L16,42 M16,6 L-20,42" stroke="${C.edge}" stroke-width="3.5"/></g>`,
  cavalry: `<g fill="${C.steel}" stroke="${C.edge}" stroke-width="4" stroke-linejoin="round" transform="translate(-4,2)"><path d="M-36,-8 C-52,-6 -58,10 -50,28 C-48,18 -42,12 -34,10 Z"/><rect x="-32" y="8" width="10" height="34" rx="4"/><rect x="-12" y="10" width="10" height="32" rx="4"/><ellipse cx="-2" cy="0" rx="38" ry="19"/><rect x="14" y="10" width="10" height="32" rx="4"/><rect x="30" y="8" width="10" height="34" rx="4"/><path d="M22,-12 L32,-42 L58,-40 L66,-26 L52,-22 L42,-8 Z"/><path d="M36,-42 L40,-54 L46,-41 Z"/><path d="M24,-14 C18,-26 18,-36 28,-46" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><circle cx="55" cy="-31" r="3" fill="${C.ink}" stroke="none"/></g>`,
  elephants: `<g fill="${C.steel}" stroke="${C.edge}" stroke-width="4" stroke-linejoin="round" transform="translate(-6,2)"><rect x="-36" y="8" width="14" height="32" rx="4"/><rect x="-14" y="10" width="14" height="30" rx="4"/><rect x="6" y="10" width="14" height="30" rx="4"/><ellipse cx="-8" cy="-2" rx="36" ry="26"/><circle cx="28" cy="-14" r="20"/><path d="M42,-20 C60,-12 50,14 58,26 C62,32 68,28 66,22 L60,22 C58,10 70,-16 46,-30 Z"/><path d="M40,-2 L54,6" stroke="#fffdf4" stroke-width="7" stroke-linecap="round"/><path d="M14,-26 C2,-22 4,4 22,2 Z" fill="${C.gold}"/><circle cx="34" cy="-20" r="3" fill="${C.ink}" stroke="none"/></g>`,
  supplies: `<rect x="-40" y="-8" width="80" height="34" rx="6" fill="${C.grip}" stroke="${C.edge}" stroke-width="5"/>`,
};
// the torn edge: `front` is the side of the card that meets the enemy ('top' | 'bottom'); left 1 = whole, 0.3 = mostly gone
const TEETH = [0.6, 1.3, 0.75, 1.45, 0.5, 1.2, 0.85, 1.4, 0.65, 1.1];
function tear(left, front) {
  const depth = (1 - left) * H * 0.62, dir = front === 'top' ? 1 : -1, edge = -dir * (H / 2 + 14);
  const pts = TEETH.map((t) => (front === 'top' ? 2 - t : t)).map((j, i) => `${r1(-W / 2 + (i * W) / 9)},${r1(edge + dir * (depth ? 14 + depth * j : 0))}`);
  const far = dir * (H / 2 + 30), y0 = pts[0].split(',')[1], y9 = pts[9].split(',')[1];
  return { clip: `M-95,${y0} L${pts.join(' L')} L95,${y9} L95,${far} L-95,${far} Z`, line: `M${pts.join(' L')}` };
}
// what a fight breaks: cracks running in from the front edge (beside the mark) and chips off it, hidden until brawl()
function breaks(uid, colour, left, front) {
  const d = front === 'top' ? 1 : -1, y0 = -d * (H / 2 - eaten(left)), y = (dy) => r1(y0 + d * dy);
  const crack = [`M-50,${y(0)} L-38,${y(24)} L-52,${y(44)} L-40,${y(72)} M-38,${y(24)} L-22,${y(36)}`, `M46,${y(0)} L32,${y(20)} L48,${y(46)} L36,${y(66)} M48,${y(46)} L62,${y(58)}`, `M4,${y(0)} L-6,${y(18)} L6,${y(30)}`];
  const chips = [-46, 8, 50].map((x, n) => `<g transform="translate(${x},${y(0)})"><path id="${uid}-ch${n}" d="M-10,-7 L11,-3 L-2,11 Z" fill="${colour.fill}" stroke="${OL}" stroke-width="3" stroke-linejoin="round" opacity="0"/></g>`).join('');
  return `<g clip-path="url(#${uid}-cp)">${crack.map((c, n) => `<path id="${uid}-cr${n}" d="${c}" fill="none" stroke="${C.edge}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity="0"/>`).join('')}</g>${chips}`;
}
function cardFace(uid, kind, colour, left, front) {
  const t = tear(left, front);
  return `<g id="${uid}-fg"><clipPath id="${uid}-cp"><path id="${uid}-cpd" d="${t.clip}"/></clipPath><clipPath id="${uid}-bx"><rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}"/></clipPath>
    <g clip-path="url(#${uid}-cp)"><rect x="${-W / 2 + 8}" y="${-H / 2 + 10}" width="${W}" height="${H}" rx="5" fill="rgba(30,16,8,0.28)"/><rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" rx="5" fill="${colour.fill}" stroke="${C.edge}" stroke-width="6"/>
    ${colour.edge ? `<rect x="${-W / 2 + 8}" y="${-H / 2 + 8}" width="${W - 16}" height="${H - 16}" fill="none" stroke="${colour.edge}" stroke-width="6"/>` : ''}<g data-mark="${kind}">${MARKS[kind] || ''}</g></g>
    <g clip-path="url(#${uid}-bx)"><path id="${uid}-tl" d="${t.line}" fill="none" stroke="${C.edge}" stroke-width="7" stroke-linejoin="round" opacity="${left < 1 ? 1 : 0}"/></g>${breaks(uid, colour, left, front)}</g>`;
}
// two engaged cards go on fighting from t to t1: they lie over each other and push slowly back and forth together, upright (no tilt, no shudder: the user's notes); they crack and chips fly
const BLOW = 0.7, OVER = 18, SWAY = 10;   // card units: how far each card lies over the other, and how far the pair sways
function brawl(S, blocks, t, t1, eatAt = t) {
  const n = Math.max(1, Math.floor((t1 - t) / BLOW));
  blocks.forEach((b, i) => {
    const toward = b.front === 'top' ? -1 : 1, at = r2(t), o = `duration: ${BLOW / 2}, ease: 'sine.inOut', yoyo: true, repeat: ${n * 2 - 1}, immediateRender: false`;
    S.J(`tl.fromTo('#${b.uid}-fg', { y: 0 }, { y: ${toward * OVER}, duration: 0.16, ease: 'power3.in', immediateRender: false }, ${at});
      tl.fromTo('#${b.uid}-fg', { y: ${toward * OVER} }, { y: ${toward * OVER - SWAY}, ${o} }, ${r2(at + 0.16)});`);
    if (b.end < b.has && t1 - eatAt >= 0.4) {   // wears down from b.has to b.end and moves in by the same strip, so its front edge stays put
      const from = tear(b.has, b.front), to = tear(b.end, b.front), e = `duration: ${r2(t1 - eatAt)}, ease: 'none', immediateRender: false`;
      S.J(`tl.fromTo('#${b.uid}-cpd', { attr: { d: '${from.clip}' } }, { attr: { d: '${to.clip}' }, ${e} }, ${r2(eatAt)});
        tl.fromTo('#${b.uid}-tl', { attr: { d: '${from.line}' }, opacity: ${b.has < 1 ? 1 : 0} }, { attr: { d: '${to.line}' }, opacity: 1, ${e} }, ${r2(eatAt)});
        tl.fromTo('#${b.uid}-sh', { y: ${b.step} }, { y: ${r1(b.step + toward * (eaten(b.end) - eaten(b.has)))}, ${e} }, ${r2(eatAt)});`);
    }
    [0, 1, 2].forEach((c) => {   // one more crack with each of the first blows; a chip breaks off at every blow
      S.J(`tl.fromTo('#${b.uid}-cr${c}', { opacity: 0 }, { opacity: 1, duration: 0.08, immediateRender: false }, ${r2(at + BLOW / 2 + Math.min(c, n - 1) * BLOW)});
        tl.fromTo('#${b.uid}-ch${c}', { x: 0, y: 0, rotation: 0, opacity: 1 }, { x: ${(c - 1) * 46}, y: ${toward * (38 + c * 9)}, rotation: ${c % 2 ? 200 : -200}, opacity: 0, duration: ${BLOW}, ease: 'power2.out', repeat: ${Math.max(0, Math.floor((n - c - 0.5) / 3))}, repeatDelay: ${r2(BLOW * 2)}, immediateRender: false }, ${r2(at + BLOW / 2 + c * BLOW)});`);
    });
  });
}
// a side's emblem: 'khalsa' the Khanda on saffron, 'mughal' the lion and sun on green
function emblem(kind) {
  const [fill, art] = kind === 'khalsa' ? ['#f2a81c', khanda(0.85, '#14286a')] : ['#4a5d23', lionSun(1.15)];
  return `<rect x="-78" y="-62" width="156" height="124" rx="10" fill="rgba(30,16,8,0.3)" transform="translate(8,10)"/><rect x="-78" y="-62" width="156" height="124" rx="10" fill="${fill}" stroke="${OL}" stroke-width="6"/><rect x="-68" y="-52" width="136" height="104" rx="5" fill="none" stroke="#f6e2a8" stroke-width="4"/>${art}`;
}

export const UNIT_KINDS = ['infantry', 'cavalry', 'guns', 'elephants', 'archers', 'light', 'supplies'];   // scripts/battle_plan.py has the same list
const OTHERS = ['#4a6a9a', '#2f7f6f', '#7a7a3a', '#6a4a7a'];   // enemy and ally colours, in order

// grid [x across, y down] -> portrait board pixels (the action band y 500-1330)
export const gridPt = ([gx, gy]) => [r1(90 + gx * 9), r1(500 + gy * 8.3)];

// one LEGEND colour per side of this battle: {side key: LEGEND key}; a key that exists is never changed
export function fieldSides(battle) {
  const keys = {};
  let n = 0;
  for (const s of battle.field.sides) {
    const key = `${battle.id}.${s.key}`;
    const colour = s.role === 'hero' ? { fill: LEGEND.us.fill, edge: LEGEND.us.edge } : { fill: s.emblem === 'mughal' ? '#55702a' : OTHERS[n++ % OTHERS.length] };
    LEGEND[key] ??= { ...colour, name: s.hi };
    keys[s.key] = key;
  }
  return keys;
}

// what is left of a card after a whole fight, from `left`: visibly less, but never so little that the mark is cut away
const worn = (left) => r2(Math.max(Math.min(left, 0.45), left - 0.3));
// card units eaten from the front of a block that has `left` of its men
const eaten = (left) => (1 - left) * H * 0.62;
const engaged = (phase) => new Set([...(phase?.contact?.atk || []), ...(phase?.contact?.def || [])]);
const nearest = (keys, spot, p) => keys.map((k) => [k, Math.hypot(spot[k][0] - p[0], spot[k][1] - p[1])]).sort((a, b) => a[1] - b[1])[0][0];
// the step (card units, toward the enemy) an attacker takes so its edge stays on the defender's while both are torn
function reach(battle, contact, spot, left) {
  const heroes = battle.field.sides.filter((s) => s.role === 'hero').map((s) => s.key);
  return Object.fromEntries((contact?.atk || []).map((key) => {
    const foe = nearest(contact.def, spot, spot[key]);
    const dir = heroes.includes(battle.field.units.find((u) => u.key === key).side) ? -1 : 1;
    return [key, r1(dir * (eaten(left[key]) + eaten(left[foe]) + Math.abs(eaten(left[key]) - eaten(left[foe])) / 2))];
  }));
}
const stepped = (svg, uid, y) => (y ? svg.replace(`id="${uid}-sh"`, `id="${uid}-sh" transform="translate(0,${y})"`) : svg);

const phaseIndex = (battle, phaseKey) => {
  const i = battle.field.phases.findIndex((p) => p.key === phaseKey);
  if (i < 0) throw new Error(`battle ${battle.id}: no phase ${phaseKey}`);
  return i;
};
const known = (battle, units, key) => {
  if (!units[key]) throw new Error(`battle ${battle.id}: unknown unit ${key}`);
  return units[key];
};

// where every unit stands (grid) and what each side still counts, before ('start') or after ('end') a phase
export function fieldAt(battle, phaseKey, when = 'start') {
  const i = phaseIndex(battle, phaseKey);
  const units = Object.fromEntries(battle.field.units.map((u) => [u.key, { x: u.at[0], y: u.at[1], left: 1, gone: false, flee: false }]));
  const totals = Object.fromEntries(battle.field.sides.map((s) => [s.key, s.total?.n ?? null]));
  for (const p of battle.field.phases.slice(0, when === 'end' ? i + 1 : i)) {
    for (const m of p.moves || []) {
      const u = known(battle, units, m.unit);
      Object.assign(u, { x: m.to[0], y: m.to[1], left: m.left ?? u.left, gone: u.gone || !!m.gone, flee: !!m.flee });
    }
    for (const [side, l] of Object.entries(p.losses || {})) if (totals[side] != null) totals[side] -= l.lost;
  }
  return { units, totals };
}

// the camera target of a phase: the centre of the units that move in it (all standing units when none move), in board pixels
export function fieldFocus(battle, phaseKey, when = 'end') {
  const { units } = fieldAt(battle, phaseKey, when);
  const moved = (battle.field.phases[phaseIndex(battle, phaseKey)].moves || []).map((m) => units[m.unit]);
  const list = moved.length ? moved : Object.values(units).filter((u) => !u.gone);
  const mean = (f) => list.reduce((a, u) => a + u[f], 0) / list.length;
  return gridPt([mean('x'), mean('y')]);
}

const num = (n) => `~${n.toLocaleString('en-IN')}`;
const shown = (svg) => svg.replace(' transform="scale(0)" opacity="0"', '');   // a label() or place_() name that is there from the start

function land(id, battle, kind) {
  const seed = seedOf(battle.id);                             // the same ground in every shot of the battle
  const terrain = (battle.field.terrain || []).map((t, i) => {
    const pts = (t.pts || []).map(gridPt), [x, y] = gridPt(t.at || t.pts[Math.floor(t.pts.length / 2)]);
    const name = t.hi && t.kind !== 'place' ? shown(label(`${id}-tn${i}`, x, y - 40, t.hi, 34, { sw: 7 })) : '';
    if (t.kind === 'river') return water(pts, 40, `${id}-tr${i}`) + name;
    if (t.kind === 'hill') { const w = (t.r || 8) * 9; return ridge(seed + i, [[x - w, y], [x + w, y]], 1, { cap: '#b89c74' }) + name; }
    if (t.kind === 'road') return '';   // no path on the board: only the cards move
    return shown(place_(`${id}-pl${i}`, x, y, t.hi || '', { size: 38 }));
  }).join('');
  return ground(seed, kind || battle.field.ground || 'plateau') + terrain;
}

// each side's bracket along its outer edge at the lineup, its name, and where its total goes
function brackets(id, battle, keys, hidden) {
  const text = (suffix, x, y, t, size, fill) => { const s = label(`${id}-${suffix}`, x, y, t, size, { fill, sw: 8 }); return hidden ? s : shown(s); };
  const half = Math.max(...battle.field.units.map((u) => Math.abs(gridPt(u.at)[0] - 540))) + 70;   // every side's bracket is the same width
  return battle.field.sides.map((side) => {
    const at = battle.field.units.filter((u) => u.side === side.key).map((u) => gridPt(u.at));
    if (!at.length) return { side: side.key, svg: '' };
    const ys = at.map((p) => p[1]), hero = side.role === 'hero';
    const x0 = r1(540 - half), x1 = r1(540 + half), cx = 540;
    const y = r1(hero ? Math.max(...ys) + 110 : Math.min(...ys) - 80), tick = hero ? -18 : 18;
    const line = `<g id="${id}-br-${side.key}"${hidden ? ' opacity="0"' : ''}><path d="M${x0},${r1(y + tick)} L${x0},${y} L${x1},${y} L${x1},${r1(y + tick)}" fill="none" stroke="${OL}" stroke-width="7" stroke-linejoin="round" opacity="0.75"/></g>`;
    let name = text(`nm-${side.key}`, cx, r1(hero ? y + 50 : y - 68), side.hi, 42, '#fff8ec');
    if (side.emblem) name = `<g transform="translate(${r1(hero ? x0 + 52 : x1 - 52)},${r1(hero ? y + 56 : y - 56)}) scale(0.65)"><g id="${id}-nm-${side.key}"${hidden ? ' transform="scale(0)" opacity="0"' : ''}>${emblem(side.emblem)}</g></g>`;
    return { side: side.key, svg: line + name, total: [cx, r1(hero ? y + 100 : y - 18)], fill: LEGEND[keys[side.key]].fill, text };
  });
}

// one block with its tag riding on it
function block(id, battle, keys, u, state, hidden, named = false) {
  const uid = `${id}-${u.key}`, k = r2(battle.field.unitScale || 0.75), [x, y] = gridPt([state.x, state.y]);
  const front = battle.field.sides.find((s) => s.key === u.side).role === 'hero' ? 'top' : 'bottom';
  // no name under a card unless a shot asks for it (labels)
  const text = [named ? u.hi : '', u.n != null ? num(u.n) : ''].filter(Boolean).join(' ');   // a sourced strength always shows
  const tag = text ? label(`${uid}-tag`, 0, r1(48 * k + 34), text, 30, { sw: 7 }) : '';
  const svg = unit(uid, keys[u.side], u.kind, x, y, 0, k, cardFace(uid, u.kind, LEGEND[keys[u.side]], state.left, front)).replace(/<\/g>$/, `${hidden && named ? tag : shown(tag)}</g>`);
  return { uid, k, x, y, front, svg };
}

// the whole board at one state, no animation (also the block's reference picture)
export function boardStill(id, battle, phaseKey, when = 'end', live = null) {
  const keys = fieldSides(battle), { units, totals } = fieldAt(battle, phaseKey, when);
  const marks = brackets(id, battle, keys, false).map((b) => b.svg + (b.total && totals[b.side] != null ? b.text(`tt-${b.side}`, ...b.total, num(totals[b.side]), 46, b.fill) : ''));
  const phase = battle.field.phases[phaseIndex(battle, phaseKey)];
  const hot = when === 'end' ? engaged(phase) : new Set();
  const left = Object.fromEntries(battle.field.units.map((u) => [u.key, hot.has(u.key) ? units[u.key].left : 1]));
  const spot = Object.fromEntries(battle.field.units.map((u) => [u.key, gridPt([units[u.key].x, units[u.key].y])]));
  const step = hot.size ? reach(battle, phase.contact, spot, left) : {};
  const fighting = [];
  const blocks = battle.field.units.filter((u) => !units[u.key].gone).map((u) => { const b = block(id, battle, keys, u, { ...units[u.key], left: left[u.key] }, false); if (hot.has(u.key)) fighting.push(Object.assign(b, { has: left[u.key], end: worn(left[u.key]), step: step[u.key] || 0 })); return stepped(b.svg, b.uid, step[u.key]); });
  if (live && phase.contact) brawl(live.S, fighting, live.t0, live.t1);
  return land(id, battle) + marks.join('') + blocks.join('');
}

// place() along a path: one tween a segment, the time shared by length
function along(S, uid, pts, t, d) {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), all = len.reduce((a, b) => a + b, 0);
  let at = t;
  len.forEach((l, i) => { const part = d * (l / all); place(S, uid, r2(at), part, pts[i + 1], len.length > 1 ? 'none' : 'power1.inOut'); at += part; });
}

// a board shot's layer for one phase, with its timeline: the lineup pops in, or arrows draw, blocks follow, contact, losses.
// o: flee (seconds a broken card takes to run off, default 1.1), at 'start'|'end', t0, t1, tArrow, tContact, labels {unit: t}, onBoard, ground. Use a new id for every call.
export function battleBoard(S, id, battle, phaseKey, o = {}) {
  if (o.at === 'end') return boardStill(id, battle, phaseKey, 'end', o.t1 == null ? null : { S, t0: o.t0 ?? 0, t1: o.t1 });
  const i = phaseIndex(battle, phaseKey), phase = battle.field.phases[i], lineup = i === 0;
  const { t0 = 0, tContact, t1 } = o, contact = phase.contact;
  if (contact && tContact == null) throw new Error(`battleBoard ${id}: phase ${phaseKey} has a contact: give tContact`);
  if (contact && o.onBoard && t1 == null) throw new Error(`battleBoard ${id}: onBoard needs t1, the end of the shot`);
  const keys = fieldSides(battle), before = fieldAt(battle, phaseKey), after = fieldAt(battle, phaseKey, 'end');
  const tArrow = o.tArrow ?? r2(t0 + 0.2), dur = Math.max(0.5, contact ? tContact - tArrow - 0.2 : 1.4), moved = r2(tArrow + 0.2 + dur);
  const tag = (uid, t, hold) => { if (!(o.labels || {})[uid.slice(id.length + 1)]) return; labelIn(S, `${uid}-tag`, t); S.J(`tl.to('#${uid}-tag', { opacity: 0, duration: 0.25 }, ${r2(t + hold)});`); };

  const wearing = contact && !o.onBoard && t1 != null && t1 - tContact >= 0.6;   // the engaged cards wear down until t1
  const blocks = {};
  const now = engaged(phase);   // cracks only while two cards are engaged: every board opens with whole cards
  for (const u of battle.field.units) if (!before.units[u.key].gone) blocks[u.key] = block(id, battle, keys, u, { ...before.units[u.key], left: 1 }, true, !!(o.labels || {})[u.key]);
  const marks = brackets(id, battle, keys, lineup);
  let counters = '';
  for (const b of marks) {
    const from = before.totals[b.side], to = after.totals[b.side];
    if (!b.total || from == null) continue;
    if (to !== from) counters += tally(S, `${id}-t${b.side}`, ...b.total, from, to, r2((contact ? tContact : tArrow) + 0.3), 1.4, { fill: b.fill });
    else b.svg += b.text(`tt-${b.side}`, ...b.total, num(from), 46, b.fill);
  }

  if (lineup) {
    Object.values(blocks).forEach((b, n) => {
      b.svg = b.svg.replace(`id="${b.uid}-k"`, `id="${b.uid}-k" opacity="0"`);
      S.J(`tl.fromTo('#${b.uid}-k', { attr: { transform: 'scale(0)' }, opacity: 0 }, { attr: { transform: 'scale(${b.k})' }, opacity: 1, duration: 0.3, ease: 'back.out(1.8)', immediateRender: false }, ${r2(t0 + 0.2 + n * 0.05)});`);
    });
    for (const b of marks) {
      if (!b.total) continue;
      S.J(`tl.fromTo('#${id}-br-${b.side}', { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, ${r2(t0 + 0.6)});`);
      labelIn(S, `${id}-nm-${b.side}`, t0 + 0.6);
      if (before.totals[b.side] != null) labelIn(S, `${id}-tt-${b.side}`, t0 + 0.6);
    }
    for (const [key, t] of Object.entries(o.labels || {})) tag(known(battle, blocks, key).uid, t, 1.8);
  }

  // only the cards move: no arrows, no trails
  const moves = (lineup ? [] : phase.moves || []).filter((m) => !known(battle, before.units, m.unit).gone);
  const spot = Object.fromEntries(Object.entries(blocks).map(([key, b]) => [key, [b.x, b.y]]));   // where each block is at the contact
  for (const m of moves) {
    const b = blocks[m.unit];
    let to = gridPt(m.to);
    if (contact && !o.onBoard && contact.atk.includes(m.unit)) {   // a card that attacks goes right up to its foe: edges touch, brawl() lays one over the other
      const at = (key) => { const own = moves.find((n) => n.unit === key && !n.flee); const card = known(battle, blocks, key); return own ? gridPt(own.to) : [card.x, card.y]; };
      const foe = nearest(contact.def, Object.fromEntries(contact.def.map((key) => [key, at(key)])), to), d = at(foe);
      to = [r1(d[0] + (contact.atk.indexOf(m.unit) - (contact.atk.length - 1) / 2) * 60), r1(d[1] + (blocks[foe].front === 'top' ? -1 : 1) * H * b.k)];
    }
    const path = [[b.x, b.y], ...(m.via || []).map(gridPt), to], end = path[path.length - 1];
    if (end[0] === b.x && end[1] === b.y && path.length === 2) continue;   // it stays: only its losses show
    tag(b.uid, tArrow, 1.5);
    if (!m.flee) { along(S, b.uid, path, tArrow + 0.2, dur); spot[m.unit] = end; }
  }

  let fx = '';
  if (contact) {
    const ids = (list) => list.map((key) => known(battle, blocks, key).uid);
    const atk = ids(contact.atk), def = ids(contact.def);
    const centre = (list) => [0, 1].map((c) => list.reduce((a, key) => a + spot[key][c], 0) / list.length);
    const a = centre(contact.atk), d = centre(contact.def), x = r1((a[0] + d[0]) / 2), y = r1((a[1] + d[1]) / 2);
    const front = blocks[contact.def[0]].front, push = front === 'top' ? 24 : -24;
    pushBack(S, def, atk, tContact, { dist: 24, follow: 1, twist: 0, even: true, dir: [0, front === 'top' ? 1 : -1] });    // registers the battle beat; the lines give ground together and stay face to face
    const left = Object.fromEntries(Object.keys(blocks).map((key) => [key, now.has(key) && moves.some((m) => m.unit === key) ? after.units[key].left : 1]));   // as drawn
    const step = reach(battle, contact, spot, left);
    for (const key of contact.atk) {
      const b = blocks[key];
      if (step[key] && !wearing) S.J(`tl.fromTo('#${b.uid}-sh', { y: 0 }, { y: ${step[key]}, duration: 0.9, ease: 'power1.in', immediateRender: false }, ${r2(tContact + 0.15)});`);
    }
    if (o.onBoard) {
      const sideOf = (key) => keys[battle.field.units.find((u) => u.key === key).side];
      fx = mapFight(S, `${id}-mf`, { x, y, dir: [d[0] - a[0], d[1] - a[1]], t0: r2(tContact - 0.45), t1, atk: sideOf(contact.atk[0]), def: sideOf(contact.def[0]) });
    } else {   // where each defender meets its nearest attacker: sparks and dust, and both cards shudder
      contact.def.forEach((key, n) => {
        const dp = spot[key], near = spot[nearest(contact.atk, spot, dp)], b = blocks[key];
        const edge = dp[1] + push + (b.front === 'top' ? -1 : 1) * (H / 2 - eaten(left[key])) * b.k;   // on the torn edge itself
        fx += spark(S, `${id}-sp${n}`, r1((near[0] + dp[0]) / 2), r1(edge), r2(tContact + n * 0.08));
      });
      contact.def.forEach((key, n) => { const dp = spot[key], b = blocks[key]; fx += crackAt(S, `${id}-ck${n}`, dp[0], r1(dp[1] + push + (b.front === 'top' ? -1 : 1) * (H / 2 - eaten(left[key])) * b.k), r2(tContact + 0.16)); });
      if (S.sfx) { S.sfx('slash', tContact, 0.45); S.sfx('volley', tContact, 0.14, { len: 1.0, fout: 0.4 }); }
      if (t1 != null) brawl(S, [...contact.atk, ...contact.def].map((key) => Object.assign(blocks[key], { has: 1, end: worn(left[key]), step: 0 })), r2(tContact + 0.1), t1, r2(tContact + 0.15));
    }
  }

  // the price: losers are torn, the broken run, the lost are gone
  let shards = '';
  for (const m of moves) {
    const uid = blocks[m.unit].uid, has = now.has(m.unit) ? after.units[m.unit].left : 1;
    if (m.gone) loss(S, uid, r2(contact ? tContact + 0.6 : moved), 0);
    else if (has < 1) {   // the card is eaten from the front, and pieces of it fly off
      const at = r2(tContact + 0.15), t = tear(has, blocks[m.unit].front);
      if (!(wearing && now.has(m.unit))) S.J(`tl.to('#${uid}-cpd', { attr: { d: '${t.clip}' }, duration: 0.9, ease: 'power1.in' }, ${at}); tl.to('#${uid}-tl', { attr: { d: '${t.line}' }, opacity: 1, duration: 0.9, ease: 'power1.in' }, ${at});`);
      const dir = blocks[m.unit].front === 'top' ? -1 : 1, fill = LEGEND[keys[battle.field.units.find((u) => u.key === m.unit).side]].fill, [sx, sy] = spot[m.unit];
      for (let n = 0; n < 5; n++) {
        const pid = `${uid}-pc${n}`;
        shards += `<g transform="translate(${r1(sx - 56 + n * 28)},${r1(sy + dir * 46 * blocks[m.unit].k)})"><g id="${pid}" opacity="0"><path d="M-10,-7 L11,-3 L-2,11 Z" fill="${fill}" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/></g></g>`;
        S.J(`tl.fromTo('#${pid}', { x: 0, y: 0, rotation: 0, opacity: 1 }, { x: ${(n - 2) * 34}, y: ${r1(dir * (34 + (n % 3) * 22))}, rotation: ${(n % 2 ? 1 : -1) * 220}, opacity: 0, duration: 0.8, ease: 'power2.out', immediateRender: false }, ${r2(at + n * 0.07)});`);
      }
    }
    if (m.flee) {
      const b = blocks[m.unit], path = [spot[m.unit], ...(m.via || []).map(gridPt), gridPt(m.to)];
      let at = contact ? tContact + 0.75 : tArrow + 0.2;                   // after the push-back has finished
      path.slice(1).forEach((p, n) => { const part = (o.flee ?? 1.1) / (path.length - 1); place(S, b.uid, r2(at), part, p, n || o.flee ? 'none' : 'power2.in'); at += part; });
    }
  }
  return land(id, battle, o.ground) + marks.map((b) => b.svg).join('') + counters + Object.values(blocks).map((b) => b.svg).join('') + shards + fx;
}

// the crack that opens where two cards meet, and stays
function crackAt(S, id, x, y, t) {
  S.J(`tl.fromTo('#${id}', { opacity: 0, attr: { transform: 'scale(0.3)' } }, { opacity: 1, attr: { transform: 'scale(1)' }, duration: 0.18, ease: 'power3.out', immediateRender: false }, ${t});`);
  const d = 'M-62,4 L-40,-10 L-22,6 L-4,-14 L14,8 L34,-8 L60,6 M-22,6 L-30,24 M-4,-14 L2,-32 M14,8 L22,28 M34,-8 L46,-24';
  return `<g transform="translate(${x},${y})"><g id="${id}" opacity="0"><path d="${d}" fill="none" stroke="#fff4d8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${OL}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
}

// the spark where two lines meet: a jagged burst shown for an instant (no dust cloud: the user's note on Sirhind edit 006)
function spark(S, id, x, y, t) {
  const star = [...Array(16)].map((_, i) => { const a = (i * Math.PI) / 8, r = i % 2 ? 18 : 44 + (i % 4) * 9; return `${r1(Math.cos(a) * r)},${r1(Math.sin(a) * r * 0.6)}`; }).join(' ');
  S.J(`tl.set('#${id}', { opacity: 1, attr: { transform: 'scale(1.1)' } }, ${t}); tl.set('#${id}', { opacity: 0 }, ${r2(t + 0.05)});`);   // a blink: 0.05 s
  return `<g transform="translate(${x},${y})"><g id="${id}" opacity="0" transform="scale(0)"><polygon points="${star}" fill="#ffd23c" stroke="#c8321e" stroke-width="6" stroke-linejoin="round"/><circle r="12" fill="#fffdf0"/></g></g>`;
}

// an army-size counter on the board that steps from `from` to `to` over d seconds from t (stacked numbers: the renderer seeks)
export function tally(S, id, x, y, from, to, t, d, o = {}) {
  const steps = o.steps || 10;
  let out = '';
  for (let i = 0; i <= steps; i++) {
    out += `<text id="${id}-n${i}"${i === steps ? '' : ' data-layout-ignore'} text-anchor="middle" font-family="'Mukta','Inter',sans-serif" font-weight="600" font-size="${o.size || 46}" fill="${o.fill || '#ffffff'}" stroke="#22140c" stroke-width="8" stroke-linejoin="round" paint-order="stroke" opacity="${i ? 0 : 1}">${num(Math.round(from + ((to - from) * i) / steps))}</text>`;
    if (i) { const at = r2(t + (d * i) / steps); S.J(`tl.set('#${id}-n${i}', { opacity: 1 }, ${at}); tl.set('#${id}-n${i - 1}', { opacity: 0 }, ${at});`); }
  }
  return `<g id="${id}" transform="translate(${x},${y})">${out}</g>`;
}
