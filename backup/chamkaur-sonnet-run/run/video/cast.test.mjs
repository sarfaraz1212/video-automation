import test from 'node:test';
import assert from 'node:assert/strict';
import * as cast from './cast.mjs';
import { FIG, RIG, groundAt, lowestGround } from './kit.mjs';
import { GARHI, GARHI_PROFILE, garhiScale, kachiGarhi, kachiGarhiMounts, kachiGarhiWall } from './cast.mjs';

const num = (svg, attr) => Number(new RegExp(`${attr}="(-?[0-9.]+)"`).exec(svg)[1]);

test('every drawing the film asked for is exported and returns svg', () => {
  assert.equal(typeof cast.kachiGarhi, 'function');
  for (const svg of [kachiGarhi(540, 1500, 0.5), kachiGarhi(300, 900, 0.3, { seed: 3 }), kachiGarhiWall(540, 1500, 900, 0.5)]) {
    assert.equal(typeof svg, 'string');
    assert.match(svg, /^<g /);
    assert.match(svg, /<\/g>\s*$/);
    assert.ok(!/NaN|undefined/.test(svg), 'no NaN or undefined in the svg');
  }
});

test('the garhi is mud: gate, towers, loopholes, merlons, beam ends; no dome and no stone fort parts', () => {
  const svg = kachiGarhi(540, 1500, 0.5);
  for (const part of ['gate', 'gatehouse', 'tower', 'wall', 'loophole', 'merlon', 'beam-end', 'chaubara', 'mound', 'stud']) assert.match(svg, new RegExp(`data-part="${part}"`), part);
  assert.ok(!/chhatri|kangura|jharokha/.test(svg), 'no Dogra stone-fort parts');
  assert.ok(!/<circle[^>]*r="(4[0-9]|[5-9][0-9])"/.test(svg), 'no dome');
});

test('a place stands on its base line: the mound ends on y and nothing hangs below or above it', () => {
  const x = 540, y = 1500, k = 0.5, s = garhiScale(k);
  const svg = kachiGarhi(x, y, k);
  assert.equal(num(svg, 'data-base'), y);
  const m = kachiGarhiMounts(x, y, k);
  assert.equal(m.ground, y);
  // the mound's lowest point is 0 local (= y in the world): it never goes under the base line
  assert.equal(lowestGround(GARHI_PROFILE, -780, 780), 0);
  // the walls' base sits on the mound top at EVERY x of the footprint: no gap (base y >= ground y at each x)
  const [x0, x1] = GARHI.span;
  for (let lx = x0; lx <= x1; lx += 10) assert.ok(GARHI.baseY >= groundAt(GARHI_PROFILE, lx) - 0.01, `gap under the wall at x ${lx}`);
  // and the flat top is wider than the footprint, so no wall edge hangs over the slope
  assert.ok(groundAt(GARHI_PROFILE, x0 - 10) >= GARHI.baseY - 0.01 && groundAt(GARHI_PROFILE, x0 - 10) <= GARHI.baseY + 40);
  assert.equal(GARHI_PROFILE.filter(([px]) => Math.abs(px) <= 390).every(([, py]) => py === GARHI.baseY), true);
  // every wall block carries the same base line, on the mound top
  for (const part of ['wall', 'tower', 'gatehouse', 'gate']) {
    const bases = [...svg.matchAll(new RegExp(`data-part="${part}"[^>]*data-base="(-?[0-9.]+)"`, 'g'))].map((a) => Number(a[1]));
    assert.ok(bases.length >= 1, part);
    for (const b of bases) assert.equal(b, GARHI.baseY, `${part} base`);
  }
  // the wall top is above the base by the table height, in world px
  assert.equal(m.wallTop, Math.round((y + (GARHI.baseY - GARHI.wall) * s) * 10) / 10);
  assert.ok(m.wallTop < y && m.roof.y < m.wallTop, 'the roof mount is above the wall, above the ground');
});

test('a person\'s size comes from FIG(): the gate is 1.6 men and a man fits under it', () => {
  for (const k of [0.3, 0.5, 1]) {
    const man = RIG.jawanH * FIG('jawan', k);                  // a jawan at k is 254 * k px tall
    const hero = RIG.jawanH * 1.14 * k;                         // FIG('hero') is 1.14 of a jawan
    const m = kachiGarhiMounts(0, 0, k);
    assert.ok(Math.abs(garhiScale(k) * GARHI.man - man) < 0.5, 'a local man of 100 equals a jawan at k');
    assert.ok(Math.abs(m.gate.h - 1.6 * man) < 1, `gate height ${m.gate.h} vs 1.6 men ${1.6 * man}`);
    assert.ok(m.gate.h > hero, 'a hero stands under the gate');
    assert.ok(num(kachiGarhi(0, 0, k), 'data-gate-h') === Math.round(m.gate.h * 10) / 10 || Math.abs(num(kachiGarhi(0, 0, k), 'data-gate-h') - m.gate.h) < 0.2);
    const wallH = GARHI.wall * garhiScale(k);
    assert.ok(wallH > 2 * man && wallH < 4 * man, 'the wall is 2-4 men tall');
  }
  assert.equal(FIG('jawan', 0.5), 0.5);
});

test('two calls draw the same garhi (same shape, own ids)', () => {
  const a = kachiGarhi(100, 900, 0.4), b = kachiGarhi(700, 1200, 0.6);
  const strip = (v) => v.replace(/transform="[^"]*"/, '').replace(/data-(base|gate-h|scale)="[^"]*"/g, '').replace(/kg\d+f\d+/g, 'F');
  assert.equal(strip(a), strip(b));
});
