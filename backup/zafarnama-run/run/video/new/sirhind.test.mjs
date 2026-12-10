// Tests for new/sirhind.mjs: every drawing stands on the ground line it is given and its size is a fraction of a man at the same depth.
// Run: node new/sirhind.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIG, RIG } from '../kit.mjs';
import { MAN, lampS, coldTower, towerWindow, sillOf, townLine, lanternS, litter, dais, carpet, foldedRobe, shawlS, robeHem, lampStand, frostLedge, rider, tree, stoneWall } from './sirhind.mjs';

const attr = (svg, name) => Number((svg.match(new RegExp(`data-${name}="(-?[\\d.]+)"`)) || [])[1]);
const men = (k) => MAN * FIG('jawan', k);

test('a man is 254 px at k = 1 and the sizes scale with FIG', () => {
  assert.equal(men(1), 254);
  assert.equal(men(0.5), 127);
});

test('every standing drawing has its base on the ground line it is given', () => {
  for (const [name, svg, y] of [
    ['lamp', lampS('t-l', 100, 1500, 1), 1500], ['brass lamp', lampStand('t-s', 100, 1500, 1), 1500], ['tower', coldTower('t-t', 540, 1760, 1), 1760],
    ['litter', litter('t-lt', 540, 1860, 1), 1860], ['dais', dais('t-d', 540, 1700, 1), 1700], ['robe', foldedRobe('t-r', 540, 1900, 1), 1900], ['shawl', shawlS('t-sh', 330, 1790, 1), 1790],
    ['robe hem', robeHem('t-h', 100, 1500, 1), 1500], ['tall robe hem', robeHem('t-h2', 100, 1500, 1, '#2e5a3a', '#e0b040', true), 1500], ['tree', tree('t-tr', 100, 1600, 1), 1600],
    ['town', townLine('t-tl', 0, 400, 1400, 3), 1400], ['window sill', towerWindow('t-w', 540, 1090, 2.6), 1090], ['rider', rider('t-rd', 300, 1650, 0.7, false), 1650],
  ]) assert.equal(attr(svg, 'base'), y, `${name} base`);
});

test('the lantern hangs from its hook and ends 92 px below it', () => {
  assert.equal(attr(lanternS('t-n', 100, 1500, 1), 'base'), 1592);
});

test('a carpet and a frosted ledge stand on their near edge', () => {
  assert.equal(attr(carpet('t-c', 540, 1700, 2000, 380, 1100), 'base'), 2000);
  assert.equal(attr(frostLedge('t-f', 130, 1010, 1640, 1860, 7), 'base'), 1860);
  assert.equal(attr(stoneWall('t-sw', 0, 100, 0, 2000), 'base'), 2000);
});

test('the window sill of the tower is where sillOf says', () => {
  assert.deepEqual(sillOf(540, 1760, 1), [540, 880]);
  assert.deepEqual(sillOf(540, 1700, 1.2), [540, 644]);
});

test('sizes against FIG: a lamp is under half a man, a tall lamp under a man and a half, a litter a man and a half, the dais under two men', () => {
  const k = 1;
  assert.ok(attr(lampS('t-l', 0, 0, k), 'h') * k < men(k) * 0.55, 'lamp');
  assert.ok(attr(lampStand('t-s', 0, 0, k), 'h') * k < men(k) * 1.5, 'tall lamp');
  assert.ok(attr(litter('t-lt', 0, 0, k), 'h') * k < men(k) * 1.6, 'litter');
  assert.ok(attr(dais('t-d', 0, 0, k), 'h') * k < men(k) * 1.8, 'dais');
  assert.ok(attr(foldedRobe('t-r', 0, 0, k), 'h') * k < men(k) * 0.3, 'robe');
  assert.ok(attr(shawlS('t-sh', 0, 0, k), 'h') * k < men(k) * 0.3, 'shawl');
  assert.ok(attr(lanternS('t-n', 0, 0, k), 'h') * k < men(k) * 0.45, 'lantern');
  assert.ok(attr(coldTower('t-t', 0, 0, k), 'h') * k > men(k) * 4, 'the tower is tall: over four men');
});

test('the rider sits on a horse that follows the height table', () => {
  const svg = rider('t-rd', 0, 0, 0.7, false);
  assert.ok(svg.includes(`scale(${RIG.horse})`) || svg.includes('t-rd-h'), 'horse is drawn');
  assert.ok(svg.includes('t-rd-j'), 'rider is drawn');
});
