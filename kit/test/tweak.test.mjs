import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tweak } from '../assets/tweak.mjs';

const SVG = '<g fill="#AA0000" stroke="#00ff00"/>';

test('no options changes nothing', () => assert.equal(tweak(SVG), SVG));
test('scale and flip wrap around the feet', () =>
  assert.equal(tweak(SVG, { x: 10, y: 20, scale: 2, flip: true }), `<g transform="translate(10,20) scale(-2,2) translate(-10,-20)">${SVG}</g>`));
test('colors replaces only the listed colours', () =>
  assert.equal(tweak(SVG, { colors: { '#aa0000': '#111111' } }), '<g fill="#111111" stroke="#00ff00"/>'));
