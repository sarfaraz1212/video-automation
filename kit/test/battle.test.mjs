// The battle board (kit/battle.mjs): state, colours, the board's svg, its beats and the counter. Placeholder sides and units only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from '../engine.mjs';
import { LEGEND } from '../war.mjs';
import { UNIT_KINDS, gridPt, fieldSides, fieldAt, fieldFocus, boardStill, battleBoard, tally } from '../battle.mjs';

const unit = (key, side, kind, at, n) => ({ key, side, kind, hi: 'दल', at, ...(n ? { n, quote: 'q' } : {}) });
const battle = () => ({ id: 'bt', field: {
  terrain: [{ kind: 'river', pts: [[90, -10], [96, 50], [88, 110]], hi: 'नदी' }, { kind: 'hill', at: [15, 20], r: 10, hi: 'टीला' },
    { kind: 'road', pts: [[50, 120], [50, -30]] }, { kind: 'place', at: [50, -20], hi: 'शहर' }],
  sides: [{ key: 'a', hi: 'पहले', role: 'hero', total: { n: 12000, quote: 'q' } }, { key: 'b', hi: 'दूसरे', role: 'enemy', total: null }],
  units: [unit('a1', 'a', 'cavalry', [20, 80], 4000), unit('a2', 'a', 'infantry', [50, 80]), unit('b1', 'b', 'elephants', [50, 25]), unit('b2', 'b', 'archers', [70, 20])],
  phases: [{ key: 'p0', moves: [], contact: null, losses: null },
    { key: 'p1', moves: [{ unit: 'b1', to: [50, 62], via: [[45, 45]], left: 0.6 }, { unit: 'a1', to: [35, 64] }],
      contact: { atk: ['b1'], def: ['a2'] }, losses: { a: { lost: 3000, quote: 'q' }, b: { lost: 5, quote: 'q' } } },
    { key: 'p2', moves: [{ unit: 'b2', to: [70, 5], gone: true }, { unit: 'b1', to: [50, -40], flee: true }], contact: null, losses: null },
    { key: 'p3', moves: [], contact: null, losses: null }],
} });
const has = (svg, id) => svg.includes(`id="${id}"`);

test('the grid is the portrait action band', () => {
  assert.deepEqual(gridPt([0, 0]), [90, 500]);
  assert.deepEqual(gridPt([100, 100]), [990, 1330]);
  assert.deepEqual(UNIT_KINDS, ['infantry', 'cavalry', 'guns', 'elephants', 'archers', 'light', 'supplies']);
});

test('fieldSides adds only the battle\'s own keys', () => {
  const before = JSON.stringify([LEGEND.us, LEGEND.ladakh, LEGEND.balti, LEGEND.tibet]), keys = Object.keys(LEGEND).length;
  assert.deepEqual(fieldSides(battle()), { a: 'bt.a', b: 'bt.b' });
  assert.deepEqual(fieldSides(battle()), { a: 'bt.a', b: 'bt.b' });
  assert.equal(LEGEND['bt.a'].fill, LEGEND.us.fill);
  assert.equal(LEGEND['bt.b'].fill, '#4a6a9a');
  assert.ok(Object.keys(LEGEND).length <= keys + 2);
  assert.equal(JSON.stringify([LEGEND.us, LEGEND.ladakh, LEGEND.balti, LEGEND.tibet]), before);
});

test('fieldAt adds up the moves and losses of the phases', () => {
  const b = battle(), start = fieldAt(b, 'p0');
  for (const u of b.field.units) assert.deepEqual([start.units[u.key].x, start.units[u.key].y], u.at);
  assert.deepEqual(start.totals, { a: 12000, b: null });
  const end = fieldAt(b, 'p2', 'end');
  assert.deepEqual([end.units.a1.x, end.units.a1.y], [35, 64]);
  assert.deepEqual([end.units.b1.x, end.units.b1.y, end.units.b1.left, end.units.b1.flee], [50, -40, 0.6, true]);
  assert.equal(end.totals.a, 9000);
  assert.equal(fieldAt(b, 'p3', 'end').units.b2.gone, true);
  assert.throws(() => fieldAt(b, 'p9'), /no phase p9/);
});

test('fieldFocus is the centre of what moves', () => {
  assert.deepEqual(fieldFocus(battle(), 'p1'), gridPt([42.5, 63]));
  assert.deepEqual(fieldFocus(battle(), 'p0'), gridPt([47.5, 51.25]));
});

test('boardStill needs no scene and draws every unit that is not gone', () => {
  const svg = boardStill('s', battle(), 'p2', 'end');
  for (const k of ['a1', 'a2', 'b1']) assert.ok(has(svg, `s-${k}`), k);
  assert.ok(!has(svg, 's-b2'));
  assert.ok(svg.includes('~9,000') && svg.includes('~4,000') && svg.includes('नदी') && svg.includes('शहर'));
  assert.doesNotMatch(svg, /scale\(0\)|undefined|NaN/);
});

test('a contact phase: every standing unit, one beat at the contact, a counter for the sourced side only', () => {
  const S = new Scene('bt', 20);
  const svg = battleBoard(S, 'x', battle(), 'p1', { t0: 2, tArrow: 2.4, tContact: 4 });
  for (const k of ['a1', 'a2', 'b1', 'b2']) assert.ok(has(svg, `x-${k}`), k);
  assert.equal(S.beats.length, 1);
  assert.equal(S.beats[0].t, 4);
  assert.equal(S.beats[0].kind, 'pushBack');
  assert.ok(!svg.includes('x-ar-') && !svg.includes('दल'));   // only the cards move: no arrows, no names (a sourced strength stays)
  assert.ok(svg.includes('data-mark="cavalry"') && svg.includes('data-mark="elephants"') && has(svg, 'x-sp0'));
  assert.match(S.js.join('\n'), /#x-b1-cpd/);                 // left 0.6: the card is torn
  assert.ok(has(svg, 'x-ta-n10') && !has(svg, 'x-tb-n0'));
  assert.doesNotMatch(svg + S.js.join('\n'), /undefined|NaN/);
});

test('the lineup pops in, a return to the board is a still, a fleeing and a gone unit leave', () => {
  const S = new Scene('bt', 20);
  const svg = battleBoard(S, 'l', battle(), 'p0', { t0: 1, labels: { a1: 2.5 } });
  assert.match(S.js.join('\n'), /#l-a1-tag/);
  assert.match(svg, /id="l-a1-k" opacity="0"/);
  assert.equal(S.beats.length, 0);
  assert.equal(battleBoard(S, 'e', battle(), 'p1', { at: 'end' }), boardStill('e', battle(), 'p1', 'end'));
  const R = new Scene('bt', 20), gone = battleBoard(R, 'g', battle(), 'p2', { t0: 1, tArrow: 1.2 });
  assert.ok(has(gone, 'g-b2') && R.js.join('\n').includes('#g-b2-k') && R.js.join('\n').includes('power2.in'));
});

test('a fight on the board', () => {
  const S = new Scene('bt', 20);
  battleBoard(S, 'm', battle(), 'p1', { t0: 1, tArrow: 1.2, tContact: 3, t1: 6, onBoard: true });
  assert.equal(S.mapFights.length, 1);
  assert.equal(S.mapFights[0].t1, 6);
  assert.equal(S.beats.length, 1);
});

test('plain errors for the writer', () => {
  const S = new Scene('bt', 20), b = battle();
  assert.throws(() => battleBoard(S, 'q', b, 'p9', {}), /no phase p9/);
  assert.throws(() => battleBoard(S, 'q', b, 'p1', { t0: 1 }), /tContact/);
  assert.throws(() => battleBoard(S, 'q', b, 'p1', { t0: 1, tContact: 3, onBoard: true }), /t1/);
  b.field.phases[1].contact.def = ['z9'];
  assert.throws(() => battleBoard(S, 'q', b, 'p1', { t0: 1, tContact: 3 }), /z9/);
});

test('tally steps from one number to the other with no onUpdate', () => {
  const S = new Scene('bt', 20), svg = tally(S, 'c', 100, 200, 12000, 9000, 3, 1.4);
  const texts = [...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  assert.equal(texts.length, 11);
  assert.deepEqual([texts[0], texts[10]], ['~12,000', '~9,000']);
  assert.doesNotMatch(S.js.join(''), /onUpdate/);
  assert.match(S.js.join(''), /#c-n10', \{ opacity: 1 \}, 4.4/);
});

test('engaged cards keep wearing down for the whole fight, on both sides', () => {
  const S = new Scene('bt', 20);
  battleBoard(S, 'w', battle(), 'p1', { t0: 1, tArrow: 1.2, tContact: 3, t1: 6 });
  const js = S.js.join('\n');
  const eating = [...js.matchAll(/fromTo\('#(w-[a-z0-9]+)-cpd'[^;]*duration: 2\.85, ease: 'none'/g)].map((m) => m[1]);
  assert.ok(eating.length >= 2, eating.join());
});
