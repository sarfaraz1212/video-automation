// node new/end.test.mjs : the new drawings of the last scene stand on their ground line, are sized against the height table (FIG) and carry their ids.
import assert from 'node:assert/strict';
import { FIG } from '../kit.mjs';
import { DIM, nagara, stoneTable, foldedCloth, arrowBundle, quiver, scrollDesk, reedPen, inkTrail, sirhindWindow, sirhindTower } from './end.mjs';

const JAWAN = 254;                                   // a jawan at k = 1 is 254 px tall (RIG.jawanH); FIG('jawan', 1) = 1
assert.equal(FIG('jawan', 1), 1);

// everything that stands has its foot on y = 0
for (const k of ['nagara', 'table', 'cloth', 'quiver', 'desk', 'tower']) assert.equal(DIM[k].baseY, 0, `${k} stands on y = 0`);

// sizes against the table
assert.ok(DIM.nagara.h > 0.25 * JAWAN && DIM.nagara.h < 0.6 * JAWAN, 'a war drum is between a quarter and 0.6 of a man high');
assert.ok(DIM.nagara.w > 0.5 * JAWAN && DIM.nagara.w < 0.9 * JAWAN, 'a war drum is about two thirds of a man across');
assert.ok(-DIM.table.top > 0.35 * JAWAN && -DIM.table.top < 0.6 * JAWAN, 'a table top is at a man\'s hip');
assert.ok(-DIM.desk.top > 0.35 * JAWAN && -DIM.desk.top < 0.6 * JAWAN, 'a desk top is at a man\'s hip');
assert.ok(DIM.cloth.h < 0.25 * JAWAN, 'a folded cloth is a hand thick');
assert.ok(DIM.arrowBundle.len > 0.5 * JAWAN && DIM.arrowBundle.len < 0.9 * JAWAN, 'an arrow is about two thirds of a jawan');
assert.ok(DIM.quiver.h > 0.3 * JAWAN && DIM.quiver.h < 0.6 * JAWAN, 'a quiver is under half a man');
assert.ok(DIM.pen.len < 0.2 * JAWAN, 'a reed pen is a hand long');
assert.ok(DIM.tower.h > 4 * JAWAN && DIM.tower.h < 7 * JAWAN, 'the tower is five to six men high');
assert.ok(DIM.window.w > 0.4 * JAWAN && DIM.window.h > 0.6 * JAWAN, 'the lamp window reads at phone size');

// ids the scene tweens
assert.match(nagara('t-n', 0, 0), /id="t-n-head"/);
assert.match(nagara('t-n', 0, 0), /<ellipse cx="0" cy="3"/, 'the drum has its contact shadow on y = 0');
assert.match(stoneTable('t-s', 0, 0, 300), /<ellipse cx="0" cy="4"/);
assert.match(foldedCloth('t-c', 0, 0), /id="t-c"/);
for (let i = 0; i < 5; i++) assert.match(arrowBundle('t-a', 0, 0), new RegExp(`id="t-a-h${i}"`));
assert.equal([...arrowBundle('t-a', 0, 0).matchAll(/id="t-a-h\d"/g)].length, 5, 'five arrows');
assert.match(quiver('t-q', 0, 0), /<ellipse cx="0" cy="3"/);
assert.match(scrollDesk('t-d', 0, 0), /<ellipse cx="0" cy="4"/);
assert.match(reedPen('t-p', 0, 0), /id="t-p-tip"/);
const ink = inkTrail('t-i', [[0, 0], [30, 40], [60, 0]]);
assert.ok(ink.len >= 100 && ink.svg.includes('stroke-dashoffset'), 'the ink trail starts hidden');
const win = sirhindWindow('t-w', 0, 0);
for (const id of ['t-w-gold', 't-w-fl1', 't-w-fl2', 't-w-gf1', 't-w-gf2']) assert.match(win, new RegExp(`id="${id}"`));
assert.equal([...win.matchAll(/id="t-w-fl\d"/g)].length, 2, 'two lamps');
const tw = sirhindTower('t-t', 0, 0);
assert.match(tw, /id="t-t-w-gold"/); assert.match(tw, /<ellipse cx="0" cy="8"/, 'the tower has its contact shadow on y = 0');
assert.match(tw, /<rect x="-221" y="-48" width="442" height="48"/, 'the plinth meets the ground line from its base to y = 0');
console.log('end new drawings: ok');
