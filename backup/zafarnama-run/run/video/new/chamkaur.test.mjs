// node new/chamkaur.test.mjs : the new Chamkaur drawings stand on their ground line, are sized against the height table (FIG) and carry their ids.
import assert from 'node:assert/strict';
import { FIG, LEGEND } from '../kit.mjs';
import { DIM, sides, SIKH, sikh, sikhMan, mudWall, garhiHill, garhiTop, kalgiStaff, steelSpear, archer, shaft, ladder, deskScroll, goldScript, moth, crow, torchPost, farVillage, groundLight, cloudStreaks, ranksOf } from './chamkaur.mjs';

const JAWAN = 254;                                   // a jawan at k = 1 is 254 px tall (RIG.jawanH); FIG('jawan', 1) = 1
assert.equal(FIG('jawan', 1), 1);

// everything that stands has its foot on y = 0 of its own group
for (const k of ['kalgi', 'spear', 'torch', 'desk']) assert.equal(DIM[k].baseY, 0, `${k} stands on y = 0`);

// sizes against the table
assert.ok(DIM.kalgi.h >= 1.8 * JAWAN && DIM.kalgi.h <= 2.6 * JAWAN, 'a kalgi standard is a little over two men at k = 1');
assert.ok(DIM.spear.h >= 1.4 * JAWAN && DIM.spear.h <= 1.8 * JAWAN, 'a spear is a man and a half');
assert.ok(DIM.torch.h > 1.0 * JAWAN && DIM.torch.h < 1.4 * JAWAN, 'a torch post is a little over one man');
assert.ok(Math.abs(DIM.gate.h - 1.6 * JAWAN) < 1, 'a gate is 1.6 men');
assert.ok(Math.abs(FIG('man', 1) - (1.05 * JAWAN) / 620) < 0.001, 'a named man at k is 5 % taller than a jawan at k');

// the sides and the palettes
sides();
assert.ok(LEGEND.sikh.fill && LEGEND.mughal.fill && LEGEND.sikh.fill !== LEGEND.mughal.fill, 'two sides, two colours');
assert.equal(SIKH.length, 3);
for (const p of SIKH) assert.ok(p.beard && p.hw === 'pagriPlain', 'a Sikh man has a turban and a full beard');
assert.match(sikh('t-s', 100, 200, 0.5, false, 'spear', 1, { pose: 0 }), /id="t-s"/);
assert.match(sikhMan('t-m', 1, 0.5, { X: 100, Y: 200 }), /id="t-m-fig"/);

// the wall: its face runs from the deck's front edge down to the base, the gate's apex is DIM.gate.h above the base
const wall = mudWall('t-w', { yTop: 1000, base: 1800, gates: [{ x: 700, w: 190, h: 400 }] });
assert.match(wall, /<rect x="-500" y="1000" width="2100" height="800"/);
assert.ok(wall.includes('M605,1800 L605,1495 A95,95 0 0 1 795,1495 L795,1800 Z'), 'the gate arch is a semicircle: its apex is 400 above the base (1495 - 95 = 1400)');
assert.ok(wall.includes('stroke="rgba(24,14,8,0.34)"'), 'the wall has its contact shadow on the ground');
for (const m of wall.matchAll(/<rect x="[-\d.]+" y="([\d.]+)" width="44"/g)) assert.ok(Number(m[1]) < 1000, 'merlons stand on the deck, above the front edge');

// the garhi on its hill: base on the plinth, burj above the bastions above the wall, the wall about three and a half men at k = 0.28
const g = garhiHill('t-g', 540, 1500, 0.86, { fieldY: 1650 });
assert.equal(g.roof.base, 1500);
assert.ok(g.roof.burj < g.roof.bastion && g.roof.bastion < g.roof.wall && g.roof.wall < 1500, 'burj, bastions, wall, ground from the top');
const men = (1500 - g.roof.wall) / (JAWAN * 0.28);
assert.ok(men >= 3 && men <= 4.5, `the wall is ${men.toFixed(1)} men tall at the sentries' scale`);
assert.match(g.svg, /id="t-g-hill"/); assert.match(g.svg, /id="t-g"/); assert.match(g.svg, /<clipPath id="t-g-fp">/, 'a plinth under the walls');

// the board garhi, the kalgi, the spear, the archer, the arrows
assert.match(garhiTop('t-gt', 540, 1000, 330, 250), /id="t-gt"/);
const k = kalgiStaff('t-k', 100, 900, 0.8);
assert.match(k, /transform="translate\(100,900\) scale\(0.8\)"/); assert.match(k, /<ellipse cx="0" cy="4"/, 'the kalgi has its contact shadow on y = 0'); assert.match(k, /id="t-k-gl"/);
assert.match(steelSpear('t-sp', 0, 0, 1), /<ellipse cx="0" cy="4"/);
const a = archer('t-a', 300, 1500, 0.8, 2);
for (const id of ['t-a', 't-a-s0', 't-a-s1', 't-a-bw']) assert.match(a, new RegExp(`id="${id}"`));
assert.match(archer('t-b', 300, 1500, 0.8, 2, { carry: true }), /id="t-b-bw"/);
assert.match(shaft('t-ar', 10, 20, 0, 90), /id="t-ar" opacity="0"/);
assert.match(ladder('t-l', 300, 1000, 380), /id="t-l"/);

// the desk and the script: the desk top is y, the legs reach 260 below; the script has its glyphs and their draw-on paths
const d = deskScroll('t-d', 500, 1380, 1.0);
assert.match(d, /transform="translate\(500,1380\) scale\(1\)"/); assert.match(d, /<ellipse cx="0" cy="272"/);
const s = goldScript('t-gs', 440, 1250, 8, 9);
for (let i = 0; i < 8; i++) { assert.match(s, new RegExp(`id="t-gs-g${i}"`)); assert.match(s, new RegExp(`id="t-gs-p${i}"`)); }
assert.match(moth('t-mo', 1, 2), /id="t-mo"/);

// crows, the torch post, the far village, the light on the ground, the clouds
const c = crow('t-c', 10, 20, 0.5);
assert.match(c, /id="t-c-wl"/); assert.match(c, /id="t-c-wr"/);
assert.match(torchPost('t-tp', 100, 1600, 0.9), /<ellipse cx="0" cy="4"/);
assert.ok(farVillage(3, 1300, 0, 800, '#000').includes('1300'), 'the far village is rooted on y');
assert.match(groundLight('t-gl', 960, 1504, 0.7), /<ellipse cx="0" cy="6" rx="130"/);
assert.ok(cloudStreaks(1, 500, 5).split('<ellipse').length > 10, 'cloud streaks');

// ranks: one group per rank, each man placed by the row
const R = ranksOf('t-r', [[1000, 1, 0, 3, 100], [940, 0.9, 0, 2, 100]], (id, r, i, x, y) => `<g id="${id}" data-xy="${x},${y}"/>`);
assert.equal(R.match(/data-xy/g).length, 5); assert.match(R, /id="t-r-r1"/); assert.match(R, /id="t-r-1-1" data-xy="100,940"/);
console.log('chamkaur new drawings: ok');
