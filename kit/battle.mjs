// A battle told step by step on one top-down board. Everything comes from battle.field (the storyboard's order of battle):
// sides, units with their board places on a 0-100 grid, terrain, and phases of moves. Built from war.mjs and mapfight.mjs.
import { LEGEND, unit, place, arrow, drawArrow, clash, pushBack, loss, label, labelIn, ground, water, ridge, place_ } from './war.mjs';
import { mapFight } from './mapfight.mjs';
import { r1, r2, OL, seedOf } from './rig.mjs';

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
    const colour = s.role === 'hero' ? { fill: LEGEND.us.fill, edge: LEGEND.us.edge } : { fill: OTHERS[n++ % OTHERS.length] };
    LEGEND[key] ??= { ...colour, name: s.hi };
    keys[s.key] = key;
  }
  return keys;
}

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
    if (t.kind === 'road') return `<path d="M${pts.map((p) => p.join(',')).join(' L')}" fill="none" stroke="#f0e2bc" stroke-width="16" stroke-dasharray="28 18" stroke-linecap="round" opacity="0.8"/>${name}`;
    return shown(place_(`${id}-pl${i}`, x, y, t.hi || '', { size: 38 }));
  }).join('');
  return ground(seed, kind || battle.field.ground || 'plateau') + terrain;
}

// each side's bracket along its outer edge at the lineup, its name, and where its total goes
function brackets(id, battle, keys, hidden) {
  const text = (suffix, x, y, t, size, fill) => { const s = label(`${id}-${suffix}`, x, y, t, size, { fill, sw: 8 }); return hidden ? s : shown(s); };
  return battle.field.sides.map((side) => {
    const at = battle.field.units.filter((u) => u.side === side.key).map((u) => gridPt(u.at));
    if (!at.length) return { side: side.key, svg: '' };
    const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), hero = side.role === 'hero';
    const x0 = r1(Math.min(...xs) - 70), x1 = r1(Math.max(...xs) + 70), cx = r1((x0 + x1) / 2);
    const y = r1(hero ? Math.max(...ys) + 110 : Math.min(...ys) - 80), tick = hero ? -18 : 18;
    const line = `<g id="${id}-br-${side.key}"${hidden ? ' opacity="0"' : ''}><path d="M${x0},${r1(y + tick)} L${x0},${y} L${x1},${y} L${x1},${r1(y + tick)}" fill="none" stroke="${OL}" stroke-width="7" stroke-linejoin="round" opacity="0.75"/></g>`;
    const name = text(`nm-${side.key}`, cx, r1(hero ? y + 50 : y - 68), side.hi, 42, '#fff8ec');
    return { side: side.key, svg: line + name, total: [cx, r1(hero ? y + 100 : y - 18)], fill: LEGEND[keys[side.key]].fill, text };
  });
}

// one block with its tag riding on it
function block(id, battle, keys, u, state, hidden) {
  const uid = `${id}-${u.key}`, k = r2((battle.field.unitScale || 0.75) * state.left), [x, y] = gridPt([state.x, state.y]);
  const tag = label(`${uid}-tag`, 0, r1(48 * k + 34), u.n != null ? `${u.hi} ${num(u.n)}` : u.hi, 30, { sw: 7 });
  const svg = unit(uid, keys[u.side], u.kind, x, y, 0, k).replace(/<\/g>$/, `${hidden ? tag : shown(tag)}</g>`);
  return { uid, k, x, y, svg };
}

// the whole board at one state, no animation (also the block's reference picture)
export function boardStill(id, battle, phaseKey, when = 'end') {
  const keys = fieldSides(battle), { units, totals } = fieldAt(battle, phaseKey, when);
  const marks = brackets(id, battle, keys, false).map((b) => b.svg + (b.total && totals[b.side] != null ? b.text(`tt-${b.side}`, ...b.total, num(totals[b.side]), 46, b.fill) : ''));
  const blocks = battle.field.units.filter((u) => !units[u.key].gone).map((u) => block(id, battle, keys, u, units[u.key], false).svg);
  return land(id, battle) + marks.join('') + blocks.join('');
}

// place() along a path: one tween a segment, the time shared by length
function along(S, uid, pts, t, d) {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), all = len.reduce((a, b) => a + b, 0);
  let at = t;
  len.forEach((l, i) => { const part = d * (l / all); place(S, uid, r2(at), part, pts[i + 1], len.length > 1 ? 'none' : 'power1.inOut'); at += part; });
}

// a board shot's layer for one phase, with its timeline: the lineup pops in, or arrows draw, blocks follow, contact, losses.
// o: at 'start'|'end', t0, t1, tArrow, tContact, labels {unit: t}, onBoard, ground. Use a new id for every call.
export function battleBoard(S, id, battle, phaseKey, o = {}) {
  if (o.at === 'end') return boardStill(id, battle, phaseKey, 'end');
  const i = phaseIndex(battle, phaseKey), phase = battle.field.phases[i], lineup = i === 0;
  const { t0 = 0, tContact, t1 } = o, contact = phase.contact;
  if (contact && tContact == null) throw new Error(`battleBoard ${id}: phase ${phaseKey} has a contact: give tContact`);
  if (contact && o.onBoard && t1 == null) throw new Error(`battleBoard ${id}: onBoard needs t1, the end of the shot`);
  const keys = fieldSides(battle), before = fieldAt(battle, phaseKey), after = fieldAt(battle, phaseKey, 'end');
  const tArrow = o.tArrow ?? r2(t0 + 0.2), dur = Math.max(0.5, contact ? tContact - tArrow - 0.2 : 1.4), moved = r2(tArrow + 0.2 + dur);
  const tag = (uid, t, hold) => { labelIn(S, `${uid}-tag`, t); S.J(`tl.to('#${uid}-tag', { opacity: 0, duration: 0.25 }, ${r2(t + hold)});`); };

  const blocks = {};
  for (const u of battle.field.units) if (!before.units[u.key].gone) blocks[u.key] = block(id, battle, keys, u, before.units[u.key], true);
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

  // the arrows draw, then the blocks follow
  let arrows = '';
  const moves = (lineup ? [] : phase.moves || []).filter((m) => !known(battle, before.units, m.unit).gone);
  const spot = Object.fromEntries(Object.entries(blocks).map(([key, b]) => [key, [b.x, b.y]]));   // where each block is at the contact
  for (const m of moves) {
    const b = blocks[m.unit], side = keys[battle.field.units.find((u) => u.key === m.unit).side];
    const path = [[b.x, b.y], ...(m.via || []).map(gridPt), gridPt(m.to)], end = path[path.length - 1];
    if (end[0] === b.x && end[1] === b.y && path.length === 2) continue;   // it stays: only its losses show
    let head = path;
    if (m.flee) {                                                          // a short arrow: it is running, not attacking
      const [nx, ny] = path[1], L = Math.hypot(nx - b.x, ny - b.y) || 1, f = Math.min(1, 180 / L);
      head = [path[0], [r1(b.x + (nx - b.x) * f), r1(b.y + (ny - b.y) * f)]];
    }
    arrows += arrow(`${id}-ar-${m.unit}`, head, side, 20);
    drawArrow(S, `${id}-ar-${m.unit}`, tArrow, 0.5, { silent: true });
    tag(b.uid, tArrow, 1.5);
    if (!m.flee) { along(S, b.uid, path, tArrow + 0.2, dur); spot[m.unit] = end; }
  }

  let fx = '';
  if (contact) {
    const ids = (list) => list.map((key) => known(battle, blocks, key).uid);
    const atk = ids(contact.atk), def = ids(contact.def);
    const centre = (list) => [0, 1].map((c) => list.reduce((a, key) => a + spot[key][c], 0) / list.length);
    const a = centre(contact.atk), d = centre(contact.def), x = r1((a[0] + d[0]) / 2), y = r1((a[1] + d[1]) / 2);
    pushBack(S, def, atk, tContact, { dist: 50, follow: 0.4 });            // registers the battle beat; small, so the blocks keep their places
    if (o.onBoard) {
      const sideOf = (key) => keys[battle.field.units.find((u) => u.key === key).side];
      fx = mapFight(S, `${id}-mf`, { x, y, dir: [d[0] - a[0], d[1] - a[1]], t0: r2(tContact - 0.45), t1, atk: sideOf(contact.atk[0]), def: sideOf(contact.def[0]) });
    } else fx = clash(S, x, y, tContact, 1.0, [...atk, ...def], { beat: false, silent: true, k: 0.8 });
  }

  // the price: losers shrink, the broken run, the lost are gone
  for (const m of moves) {
    const uid = blocks[m.unit].uid, was = before.units[m.unit].left, now = after.units[m.unit].left;
    if (m.gone) loss(S, uid, r2(contact ? tContact + 0.6 : moved), 0);
    else if (now < was) loss(S, uid, r2(contact ? tContact + 0.2 : moved), Math.min(0.95, Math.max(0.45, now / was)));
    if (m.flee) {
      const b = blocks[m.unit], path = [spot[m.unit], ...(m.via || []).map(gridPt), gridPt(m.to)];
      let at = contact ? tContact + 0.75 : tArrow + 0.2;                   // after the push-back has finished
      path.slice(1).forEach((p, n) => { const part = 1.2 / (path.length - 1); place(S, b.uid, r2(at), part, p, n ? 'none' : 'power2.in'); at += part; });
    }
  }
  return land(id, battle, o.ground) + marks.map((b) => b.svg).join('') + counters + arrows + Object.values(blocks).map((b) => b.svg).join('') + fx;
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
