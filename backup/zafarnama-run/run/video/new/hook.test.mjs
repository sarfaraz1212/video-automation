// node new/hook.test.mjs : the new hook drawings stand on their ground line, are sized against the height table (FIG) and carry their ids.
import assert from 'node:assert/strict';
import { FIG } from '../kit.mjs';
import { DIM, kalgi, scroll, scrollSpec, canopySeat, mughalArches, thornCloth, tentInterior, gateDoors, TENT } from './hook.mjs';

const JAWAN = 254;                                   // a jawan at k = 1 is 254 px tall (RIG.jawanH); FIG('jawan', 1) = 1
assert.equal(FIG('jawan', 1), 1);
const MAN = JAWAN * FIG('man', 1) * (620 / 254);     // a toon man at k = 1 (hat not counted)

// every drawing stands on y = 0
for (const [name, d] of Object.entries(DIM)) assert.equal(d.baseY, 0, `${name} stands on y = 0`);

// sizes against the table
assert.ok(DIM.kalgi.h < JAWAN, 'a kalgi stand is smaller than one man');
assert.ok(DIM.kalgi.h > 0.5 * JAWAN, 'but it is still read as a plume at phone size');
assert.ok(DIM.canopySeat.h >= 2 * JAWAN && DIM.canopySeat.h <= 2.6 * JAWAN, 'the canopy is about 2.3 men high');
assert.ok(DIM.thornCloth.h >= JAWAN * 0.9 && DIM.thornCloth.h <= JAWAN * 1.1, 'the thorn bush is about one man high');
assert.ok(DIM.rolled.h < 0.2 * JAWAN, 'a rolled farman lies low on the floor');
assert.ok(MAN > 0 && MAN > DIM.kalgi.h);

// the markup carries the ids the scene animates and puts its shadow on the ground line
const k = kalgi('t-k', 100, 200, 1.2);
assert.match(k, /id="t-k-gl"/); assert.match(k, /id="t-k-pl"/); assert.match(k, /<ellipse cx="0" cy="4"/);
assert.match(canopySeat('t-c', 0, 0, 1), /id="t-c"/);
assert.match(thornCloth('t-t', 0, 0, 1), /id="t-t-cloak"/);
const open = scroll('t-s', 0, 0, 1, { mode: 'open' }), spec = scrollSpec({});
assert.equal(spec.rows.length, 5);
spec.rows.forEach((r, i) => { assert.match(open, new RegExp(`id="t-s-cr${i}"`)); assert.ok(r.xr > r.xl && r.y < 0 && r.y > -spec.H, 'row inside the paper'); });
assert.match(scroll('t-r', 0, 0, 1, { mode: 'rolled' }), /id="t-r"/);
const wall = mughalArches('t-w', 0, 1080, 1400, 640, 5);
assert.match(wall, /id="t-w"/); assert.equal((wall.match(/fill="#4a2230"/g) || []).length, 5, 'five arches');
assert.match(gateDoors(0, 0, 1), /<path/);
assert.ok(tentInterior('t-ti').includes(`y="${TENT.floorY}"`), 'the tent floor starts at its ground line');
assert.ok(TENT.flap.y1 === TENT.floorY, 'the flap opens down to the floor');
console.log('hook new drawings: ok');
