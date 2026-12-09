// Landscape (16:9, 1920 x 1080): the same film built for a wider frame. The portrait output is guarded by golden.test.mjs; here
// the frame maths, the framing from a probe, and a whole-fixture landscape build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { kitEnv, ROOT } from './_env.mjs';
import { FRAMES, frameOf, viewWindow, viewTransform, DEFAULT_FOCUS } from '../frame.mjs';
import { subjectBox, focusFor } from '../framing.mjs';
import { outside } from '../checks/lib.mjs';
import { run as safeZone } from '../checks/safe-zone.mjs';

const KIT = join(ROOT, 'kit');
const FIX = join(KIT, 'fixtures', 'zorawar');
const L = FRAMES.landscape;
const row = (k, x0, y0, x1, y1, op = 1) => ({ k, x0, y0, x1, y1, op });

test('a frame is found by name or by ratio and anything else is refused', () => {
  assert.equal(frameOf('16:9'), FRAMES.landscape);
  assert.equal(frameOf('9:16'), FRAMES.portrait);
  assert.equal(frameOf(), FRAMES.portrait);
  assert.throws(() => frameOf('1:1'), /portrait and landscape/);
});

test('the window is never bigger than the portrait picture and stays inside it', () => {
  const v = viewWindow(L, { px: 540, py: 100, s: 1 });
  assert.equal(v.py, L.h / 2);                                    // pulled down so the top of the window is the top of the picture
  assert.equal(viewWindow(L, { px: 540, py: 5000, s: 1 }).py, 1920 - L.h / 2);
  assert.equal(viewWindow(L, { s: 3 }).s, 1);                      // never zoomed in
  assert.equal(viewWindow(L, { s: 0.1 }).s, 0.5);                  // never zoomed out past half
  assert.deepEqual(viewWindow(L), { ...DEFAULT_FOCUS, py: 1150 });
});

test('the window puts its centre in the middle of the landscape frame', () => {
  assert.equal(viewTransform(L, { px: 540, py: 1150, s: 1 }), 'translate(960,540) scale(1) translate(-540,-1150)');
});

test('a shot shows its named people alone when it has any, and the subject fits the window', () => {
  const crowd = [row(['fig'], 0, 600, 300, 1500), row(['fig', 'named'], 400, 700, 700, 1300), row(['text'], 100, 100, 900, 200)];
  assert.deepEqual(subjectBox(crowd), [400, 700, 700, 1300]);
  const f = focusFor(L, [400, 700, 700, 1300]);
  assert.equal(f.why, 'subjects');
  assert.ok(f.s <= 1 && f.s >= 0.5);
  assert.equal(focusFor(L, null).why, 'default');
  assert.equal(subjectBox([row(['text'], 0, 0, 500, 100), row(['fig'], 0, 0, 100, 100, 0.1)]), null);
});

test('a tall subject makes the window zoom out so that it fits', () => {
  const f = focusFor(L, [300, 200, 780, 1500]);                    // 1300 px tall into a 1080 px frame
  assert.ok(f.s < 0.8, `scale ${f.s}`);
});

test('the edge checks measure against the frame the probe was taken in', () => {
  const r = { x0: 1800, y0: 100, x1: 2000, y1: 300 };
  assert.ok(outside(r) > 0.5);                                    // portrait: far outside
  assert.ok(outside(r, { frame: { w: 1920, h: 1080 } }) < 0.5);    // landscape: 120 of its 200 px are in
});

test('the Shorts safe zone does not apply to a landscape film', () => {
  const timing = { TEXTS: [{ scene: 'a', text: 'x', top: 10, h: 80 }] };
  assert.equal(safeZone({ timing, build: {} }).length, 1);
  assert.deepEqual(safeZone({ timing, build: { frame: { name: 'landscape', w: 1920, h: 1080 } } }), []);
});

let built = null;
function buildOnce() {
  if (built) return built;
  const out = mkdtempSync(join(kitEnv().TMP, 'landscape-'));
  const framing = join(out, 'framing.json');
  writeFileSync(framing, JSON.stringify({ 'hook:A': { px: 626.5, py: 1000, s: 0.653, why: 'subjects' } }));
  const r = spawnSync(process.execPath, [join(KIT, 'build.mjs'), FIX, '--out', join(out, 'p'), '--frame', 'landscape', '--framing', framing], { encoding: 'utf8', env: kitEnv() });
  built = { out: join(out, 'p'), r };
  return built;
}

test('the fixture builds in landscape with the same timing and 0 problems', () => {
  const { r } = buildOnce();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /total 178\.000 s, 5340 frames at 30 fps/);
  assert.match(r.stdout, /0 problems/);
});

test('every part of the landscape project is 1920 x 1080', () => {
  const { out } = buildOnce();
  const index = readFileSync(join(out, 'index.html'), 'utf8');
  assert.match(index, /data-resolution="landscape"/);
  assert.match(index, /width=1920, height=1080/);
  assert.doesNotMatch(index, /data-width="1080"/);
  for (const f of readdirSync(join(out, 'compositions'))) {
    const html = readFileSync(join(out, 'compositions', f), 'utf8');
    assert.match(html, /data-width="1920" data-height="1080"/, f);
    assert.match(html, /viewBox="0 0 1920 1080"/, f);
    assert.doesNotMatch(html, /data-width="1080"/, f);
  }
  const data = JSON.parse(readFileSync(join(out, 'build-data.json'), 'utf8'));
  assert.deepEqual(data.frame, { name: 'landscape', w: 1920, h: 1080 });
});

test('each shot sits in a window group and the framing file moves the shot it names', () => {
  const { out } = buildOnce();
  const hook = readFileSync(join(out, 'compositions', 'hook.html'), 'utf8');
  assert.match(hook, /id="h-A-vf" transform="translate\(960,540\) scale\(0\.653\) translate\(-626\.5,-1000\)"/);
  assert.match(hook, /id="h-B-vf" transform="translate\(960,540\) scale\(1\) translate\(-540,-1150\)"/);   // not named in the framing: the default window
  const data = JSON.parse(readFileSync(join(out, 'build-data.json'), 'utf8'));
  assert.equal(data.scenes.find((s) => s.id === 'hook').views.A.s, 0.653);
});
