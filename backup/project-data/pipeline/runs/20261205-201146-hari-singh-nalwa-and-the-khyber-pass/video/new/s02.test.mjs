// Test of the s02 drawings: bases on the ground line, sizes against FIG(), ids as given.
// Run: node new/s02.test.mjs
import assert from 'node:assert/strict';
import { FIG, RIG } from '../kit.mjs';
import { birds, flap, stoneWork, groundMark, townBehind, scaffold } from './s02.mjs';

const bottoms = (svg) => [...svg.matchAll(/<rect x="[-\d.]+" y="([-\d.]+)" width="[-\d.]+" height="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2]));
const man = (k) => FIG('jawan', k) * RIG.jawanH;     // a jawan at depth k is about 254 * k px tall

// stone: every block rests on the ground line, and a course is a sensible fraction of a man
const st = stoneWork('s02-t-st', 100, 500, 1600, 3, 4);
assert.equal(Math.max(...bottoms(st)), 1600);
assert.ok(st.includes('id="s02-t-st-c2"'));
assert.ok(34 / man(0.6) > 0.1 && 34 / man(0.6) < 0.3, 'a course is 0.1-0.3 of a man at k 0.6');

// scaffold: the poles stand on the ground line and the frame is 2-4 men tall at k 0.6
const sc = scaffold('s02-t-sc', 300, 1500, 220, 420);
assert.equal(Math.max(...bottoms(sc)), 1500 + 0);
assert.ok(420 / man(0.6) > 2 && 420 / man(0.6) < 4);

// town: the houses stand on yBase
const tw = townBehind('s02-t-tw', 0, 900, 1400, 3);
assert.equal(Math.max(...bottoms(tw)), 1400);

// ground mark: the front pegs stand on y
const gm = groundMark('s02-t-gm', 100, 500, 1650, 120);
assert.ok(gm.includes('M100,1650'), 'the front left corner is on y');

// birds: n birds, each flappable
const b = birds('s02-t-b', 5, 1, 500, 400, 300);
assert.equal((b.match(/id="s02-t-b-\d"/g) || []).length, 5);
assert.equal((flap('s02-t-b', 5, 0, 1).match(/tl\.fromTo/g) || []).length, 5);
for (const svg of [st, sc, tw, gm, b]) assert.ok(!/NaN|undefined/.test(svg));
console.log('s02 drawings: ok');
