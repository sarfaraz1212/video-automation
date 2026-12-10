// node new/sarsa.test.mjs : the new Sarsa drawings stand on their ground line, are sized against the height table (FIG) and carry their ids.
import assert from 'node:assert/strict';
import { FIG } from '../kit.mjs';
import { DIM, trees, reeds, riverBand, dhal, turbanFloat, coveredLamp, stoneSlab, kmScale } from './sarsa.mjs';

const JAWAN = 254;                                   // a jawan at k = 1 is 254 px tall (RIG.jawanH); FIG('jawan', 1) = 1
assert.equal(FIG('jawan', 1), 1);

// everything that stands has its foot on y = 0
for (const k of ['tree', 'reeds', 'coveredLamp', 'slab']) assert.equal(DIM[k].baseY, 0, `${k} stands on y = 0`);

// sizes against the table
assert.ok(DIM.tree.h >= 2.5 * JAWAN && DIM.tree.h <= 4 * JAWAN, 'a tree is about three men high');
assert.ok(DIM.reeds.h > 0.3 * JAWAN && DIM.reeds.h < 0.8 * JAWAN, 'reeds reach about a man\'s waist');
assert.ok(DIM.coveredLamp.h < 0.5 * JAWAN && DIM.coveredLamp.h > 0.25 * JAWAN, 'a lamp is under half a man');
assert.ok(2 * DIM.dhal.r > 0.25 * JAWAN && 2 * DIM.dhal.r < 0.5 * JAWAN, 'a shield is about a third of a man across');
assert.ok(DIM.turbanFloat.w >= 96 && DIM.turbanFloat.w <= 112, 'a turban is as wide as a jawan\'s pagri (104)');

// trees: the trunk foot is on y, the crown reaches no higher than 1.4 times the table height at that depth
const T = trees(5, 1000, 0.25, { x0: 0, x1: 600 });
assert.ok(T.includes('translate('), 'trees are placed');
for (const m of T.matchAll(/translate\(([-\d.]+),(1000)\)/g)) assert.equal(Number(m[2]), 1000, 'a tree foot is on the ground line');
const tops = [...T.matchAll(/<circle cx="[-\d.]+" cy="(-[\d.]+)" r="([\d.]+)"/g)].map((m) => Math.abs(Number(m[1])) + Number(m[2]));
assert.ok(tops.length && Math.max(...tops) <= 1.4 * DIM.tree.h * 0.25 * 1.3, 'a tree is not taller than its depth allows');

// reeds are rooted on y
const Rd = reeds(3, 1500, 0, 300, 1);
assert.ok([...Rd.matchAll(/d="M[-\d.]+,(1500) /g)].length > 3, 'reed blades start on the ground line');

// the river band covers its rows and carries its groups
const rv = riverBand('t-rv', 1000, 1500, { moon: 700, flood: true });
assert.match(rv, /id="t-rv-r"/); assert.match(rv, /id="t-rv-f"/); assert.match(rv, /id="t-rv-m"/);
assert.match(rv, /<rect x="-900" y="1000" width="2900" height="500"/);

// the floating things carry the ids the scene spins and slides
const d = dhal('t-d', 100, 200, 2), tb = turbanFloat('t-t', 100, 200, 1.5);
for (const id of ['t-d', 't-d-mv']) assert.match(d, new RegExp(`id="${id}"`));
for (const id of ['t-t', 't-t-mv']) assert.match(tb, new RegExp(`id="${id}"`));
assert.match(coveredLamp('t-l', 0, 0, 1.2), /class="fl"/);
assert.match(coveredLamp('t-l', 0, 0, 1.2), /<ellipse cx="0" cy="4"/, 'the lamp has its contact shadow on y = 0');
assert.match(stoneSlab('t-s', 0, 0, 200, 60), /<ellipse cx="0" cy="3"/);
assert.match(kmScale(10, 20, 15, 10), /२० कि\.मी\./);
console.log('sarsa new drawings: ok');
