// Tests for new/guru.mjs: every drawing stands on the ground line it is given and its size is a fraction of a man at the same depth.
// Run: node new/guru.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIG, HILL_PROFILE, toWorld, lowestGround } from '../kit.mjs';
import { MAN, diya, ledge, gaddi, takhtSeat, farman, arcade, cityline, townHouses } from './guru.mjs';

const attr = (svg, name) => Number((svg.match(new RegExp(`data-${name}="([\\d.]+)"`)) || [])[1]);
const men = (k) => MAN * FIG('jawan', k);

test('a man is 254 px at k = 1 and the sizes scale with FIG', () => {
  assert.equal(men(1), 254);
  assert.equal(men(0.5), 127);
});

test('lamps, seats and the farman stand on the ground line they are given', () => {
  for (const [name, svg, y] of [
    ['diya', diya('t-d', 100, 1500, 1), 1500], ['brass diya', diya('t-b', 100, 1500, 1, { big: true }), 1500],
    ['gaddi', gaddi('t-g', 540, 1700, 1.3), 1700], ['takht seat', takhtSeat('t-t', 540, 1700, 1.1), 1700], ['farman', farman('t-f', 540, 1500, 1.4), 1500],
  ]) assert.equal(attr(svg, 'base'), y, `${name} base`);
});

test('the ledge front face stands on yTop + h', () => {
  assert.equal(attr(ledge(0, 1000, 1500, 150), 'base'), 1650);
});

test('sizes against FIG: a lamp is under half a man, the gaddi under half a man, the dais under a man', () => {
  const k = 1.2;
  assert.ok(attr(diya('t-d', 0, 0, k), 'h') * k < men(k) * 0.55, 'diya');
  assert.ok(attr(diya('t-b', 0, 0, k, { big: true }), 'h') * k < men(k) * 0.85, 'brass diya');
  assert.ok(attr(gaddi('t-g', 0, 0, k), 'h') * k < men(k) * 0.5, 'gaddi');
  assert.ok(attr(takhtSeat('t-t', 0, 0, k), 'h') * k < men(k) * 1.0, 'takht seat');
  assert.ok(attr(farman('t-f', 0, 0, k), 'h') * k < men(k) * 0.3, 'farman');
});

test('the arcade and the skyline sit on their base lines', () => {
  assert.equal(attr(arcade('t-a', 1700), 'base'), 1700);
  assert.equal(attr(cityline(0, 400, 1400, 3), 'base'), 1400);
});

test('every town house stands on the lowest ground under its footprint', () => {
  const prof = toWorld(HILL_PROFILE, 540, 1230, 0.6);
  const { svg, placed } = townHouses(prof, 120, 340, 5);
  assert.ok(placed.length >= 2 && svg.includes('<rect'));
  for (const h of placed) assert.equal(h.base, lowestGround(prof, h.cx - h.w / 2, h.cx + h.w / 2, 6));
});
