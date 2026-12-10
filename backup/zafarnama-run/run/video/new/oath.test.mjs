// Tests for new/oath.mjs: ids, finite numbers, base on the ground line, sizes against FIG().
// Run: node --test new/oath.test.mjs   (from the video folder)
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIG } from '../kit.mjs';
import { SIZES, SEAL_AT, monthWheel, archer, emptySack, shakeSack, barrel, oathTable, splitSeal, sealFace } from './oath.mjs';

const fakeScene = () => ({ js: [], defs: '', sfxCalls: [], J(s) { this.js.push(s); }, sfx(n, t, v) { this.sfxCalls.push([n, t, v]); } });
const clean = (svg) => assert.ok(!/NaN|undefined|Infinity|\[object/.test(svg), 'no bad values: ' + (svg.match(/.{30}(NaN|undefined|Infinity|\[object).{20}/) || [''])[0]);
const ids = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

test('every drawing keeps its ids unique and starts them with the id it was given', () => {
  const S = fakeScene();
  const parts = [
    monthWheel(S, 'oath-mw', 880, 600, 6, 3.7, 2.4), archer('oath-ar', 300, 1700, 0.8, false, 'dogra'),
    emptySack(S, 'oath-es', 9.0, 10.4), barrel('oath-bar', 300, 1700, 1.5), oathTable('oath-tb', 540, 1700, 1.2), splitSeal(S, 'oath-sp', 540, 700, 170, 22.3),
  ];
  for (const svg of parts) {
    clean(svg);
    for (const id of ids(svg)) assert.ok(id.startsWith('oath-'), id);
  }
  const all = parts.flatMap(ids);
  assert.equal(new Set(all).size, all.length, 'duplicate ids');
  clean(S.js.join('\n'));
  clean(S.defs);
});

test('the month wheel counts months and gives one sound per month', () => {
  const S = fakeScene();
  const svg = monthWheel(S, 'oath-mw', 880, 600, 7, 3.7, 2.8);
  assert.match(svg, /7 महीने/);
  assert.equal(S.sfxCalls.length, 7);
  assert.ok(S.sfxCalls.every(([n]) => n === 'thud'));
});

test('the barrel stands on its base line and is hip-high on a man (0.3 to 0.6 of a jawan)', () => {
  const svg = barrel('oath-bar', 300, 1700, 1);
  const h = SIZES.barrel.h * FIG('jawan', 1), man = 254 * FIG('jawan', 1);
  assert.ok(h / man > 0.3 && h / man < 0.6, `barrel ${h} vs man ${man}`);
  // the bottom hoop's lowest point is y 0 (the shadow ellipse is centred on the base line)
  assert.match(svg, /M-40,0 Q-54,-56 -42,-112/);
  assert.match(svg, /translate\(300,1700\)/);
});

test('the table is knee-high and its feet are on the floor line', () => {
  const svg = oathTable('oath-tb', 540, 1700, 1);
  assert.match(svg, /L-158,0 L-122,0/);                    // the left leg ends on y 0
  assert.match(svg, /L122,0 L158,0/);                      // so does the right one
  const man = 254;
  assert.ok(SIZES.table.h / man > 0.25 && SIZES.table.h / man < 0.5, 'a low table');
  assert.ok(SEAL_AT[1] < -SIZES.table.h && SEAL_AT[1] > -SIZES.table.h * 1.4, 'the seal lies on the table top');
});

test('the archer is a jawan with a bow about his own height and the bow is gripped at the hand', () => {
  const svg = archer('oath-ar', 300, 1700, 0.8, true, 'dogra');
  assert.match(svg, /scale\(-0\.8,0\.8\)/);
  assert.ok(Math.abs(SIZES.archerBow.h - 254) <= 30, 'bow is about a man tall');
  assert.match(svg, /cx="33" cy="-91"/);
});

test('the sack hangs from the hands (y -392) and its grains land on the floor line (y 0)', () => {
  const S = fakeScene();
  const svg = emptySack(S, 'oath-es', 9.0, 10.4);
  assert.match(svg, /Q-62,-310 -68,-206/);
  assert.ok(S.js.some((j) => /y: 19\d(\.\d)?/.test(j)), 'a grain falls about 190-200 px, from the mouth (-196) to the floor');
  shakeSack(S, 'oath-es', 'oath-p', 9.0, 10.2);
  clean(S.js.join('\n'));
});

test('the seal stays whole until t and its halves share one jagged line', () => {
  const S = fakeScene();
  const svg = splitSeal(S, 'oath-sp', 540, 700, 170, 22.3);
  assert.match(svg, /clip-path="url\(#oath-sp-cl\)"/);
  assert.match(svg, /clip-path="url\(#oath-sp-cr\)"/);
  assert.ok(S.defs.includes('oath-sp-cl') && S.defs.includes('oath-sp-cr'));
  assert.ok(S.js.every((j) => !/, 0\);/.test(j.replace(/ 0\)\s*$/, ''))), 'nothing moves at time 0');
  assert.match(S.js.join(''), /22\.3\);/);
  assert.ok(sealFace(24).length > 100);
});
