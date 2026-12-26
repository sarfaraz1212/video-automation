import test from 'node:test';
import assert from 'node:assert/strict';
import { nihangFoot } from '../soldiers/khalsa/index.mjs';

// groundFight fells a man with rotate() on #id, so #id's own origin must be his feet, or he flies across the frame
test('a nihang on foot pivots at his feet', () => {
  assert.match(nihangFoot('n', 648, 1814, 1.3, false, 'khalsa'), /^<g transform="translate\(648,1814\)"><g id="n" data-k="fig"><ellipse cx="0" cy="4"/);
});
