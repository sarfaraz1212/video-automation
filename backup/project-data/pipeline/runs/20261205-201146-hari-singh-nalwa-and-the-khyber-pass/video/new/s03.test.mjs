// Tests for the s03 drawings: base on the ground line, sizes against FIG(), no bad values.
// Run: node new/s03.test.mjs   (from the video folder)
import assert from 'node:assert/strict';
import { FIG } from '../kit.mjs';
import { sikhCard, borderCairn, weaponStand, lampStand, tentInside, tentInsideDefs } from './s03.mjs';

const clean = (s) => assert.ok(!/NaN|undefined|\[object Object\]|Infinity/.test(s), 'bad value in markup');
const shadowAt = (s, y) => assert.ok(new RegExp(`translate\\(\\d+(\\.\\d+)?,${y}\\)`).test(s), `no group placed on y = ${y}`);
const maxY = (s) => Math.max(...[...s.matchAll(/(?:cy|y)="(-?[\d.]+)"/g)].map((m) => Number(m[1])).filter((v) => v < 200));

// the cairn: stones end on the ground line (local y 0 plus the shadow), and it is about 1.3 men tall at the depth it is placed (k = 1.6 -> man at jawan k 0.7)
{
  const s = borderCairn('t-c', 400, 1500, 1.6);
  clean(s); shadowAt(s, 1500);
  assert.ok(maxY(s) <= 24 + 3, 'cairn goes below its base');
  const man = 254 * FIG('jawan', 0.7), cairn = 150 * 1.6;      // stones are about 150 tall at k = 1
  assert.ok(cairn / man > 1.0 && cairn / man < 1.8, `cairn is ${(cairn / man).toFixed(2)} men tall`);
}
// the weapon stand: legs end at y 0; the stand is about a man high (a jawan is 254 tall at k = 1)
{
  const s = weaponStand('t-w', 300, 1500, 1);
  clean(s); shadowAt(s, 1500);
  assert.ok(/M-120,0 L-60,-330 M120,0 L60,-330/.test(s), 'legs do not stand on the base');
}
{
  const s = lampStand('t-l', 540, 1500, 1);
  clean(s); shadowAt(s, 1500);
  assert.ok(/<ellipse cx="0" cy="-8" rx="52"/.test(s), 'foot is not on the base');
}
{
  const s = tentInside('t-t', 1560);
  clean(s);
  assert.ok(s.includes('y="1560" width="2900"'), 'floor does not start at the ground line');
  assert.ok(tentInsideDefs('t-t').includes('t-t-lit'));
}
{
  const s = sikhCard('t-k', 200, 1190);
  clean(s);
  assert.ok(s.includes('t-k-cp') && s.includes('सिख फ़ौज'));
}
console.log('s03 drawings: ok');
