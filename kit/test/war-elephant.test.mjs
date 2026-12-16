// The plain war elephant (kit/assets/animals/warElephant.mjs) and the Mughal horseman.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { warElephant } from '../assets/animals/warElephant.mjs';
import { mughalRider } from '../soldiers/mughal/index.mjs';
import { sawar, RIG } from '../rig.mjs';

const num = (s) => s.split(/[ ,]+/).map(Number);

test('its feet stand on y', () => {
  const svg = warElephant('e', 0, 0);
  // a leg is a group hung at the hip: translate(x, -hip) > g.la|lb > rect from the hip down
  const legs = [...svg.matchAll(/translate\(([^)]*)\)"><g class="(la|lb)"><rect x="[^"]*" y="([^"]*)" width="[^"]*" height="([^"]*)"/g)];
  assert.equal(legs.length, 4);
  assert.deepEqual(legs.map((l) => l[2]).sort(), ['la', 'la', 'lb', 'lb']);
  const bottoms = legs.map((l) => num(l[1])[1] + Number(l[3]) + Number(l[4]));
  assert.ok(Math.max(...bottoms) <= 2 && Math.max(...bottoms) >= -6, String(bottoms));
});

test('its shoulder is about 1.65 of a man', () => {
  const [, cy, ry] = warElephant('e', 0, 0).match(/id="e-body" cx="[^"]*" cy="([^"]*)" rx="[^"]*" ry="([^"]*)"/).map(Number);
  const shoulder = -(cy - ry);
  assert.ok(shoulder >= 380 && shoulder <= 460, String(shoulder));
  assert.ok(shoulder / RIG.jawanH > 1.5 && shoulder / RIG.jawanH < 1.8);
});

test('flip mirrors it, its ids start with its id, and its options work', () => {
  assert.match(warElephant('e', 5, 9, 0.5), /translate\(5,9\) scale\(0.5,0.5\)/);
  assert.match(warElephant('e', 5, 9, 0.5, true), /translate\(5,9\) scale\(-0.5,0.5\)/);
  const svg = warElephant('e', 0, 0, 1, false, { cloth: '#123456', mahout: '<circle id="m"/>' });
  for (const [, id] of warElephant('e', 0, 0).matchAll(/ id="([^"]*)"/g)) assert.ok(id === 'e' || id.startsWith('e-'), id);
  assert.ok(svg.includes('#123456') && svg.includes('<circle id="m"/>') && svg.includes('id="e-howdah"'));
  assert.ok(!warElephant('e', 0, 0, 1, false, { howdah: false }).includes('e-howdah'));
  assert.ok(warElephant('e', 0, 0, 1, false, { colors: { hide: '#010203' } }).includes('#010203'));
});

test('the Mughal horseman is the jawan rider on the kit\'s horse, coat and cap by i', () => {
  const a = mughalRider('r', 0, 0, 1, false, 'sword', 0), b = mughalRider('r', 0, 0, 1, false, 'sword', 1);
  assert.notEqual(a, b);
  assert.ok(a.includes('id="r-h"') && a.includes('id="r-j"') && a.includes('#3a5a3e'));
  assert.ok(!sawar('r', 0, 0, 1, false, 'balti').includes('#3a5a3e'));
});
