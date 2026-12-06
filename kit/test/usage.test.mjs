// kit/tools/usage.mjs: which blocks does each shot of a film use, and when is it on screen (film time)?
// Used to cut reference frames and to write "Seen in" lines. Built from an instrumented throwaway copy of the kit.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { kitEnv, ROOT } from './_env.mjs';

const KIT = join(ROOT, 'kit');
const FIX = join(KIT, 'fixtures', 'zorawar');
const tmp = mkdtempSync(join(kitEnv().TMP, 'usage-'));
const outJson = join(tmp, 'usage.json');
const r = spawnSync(process.execPath, [join(KIT, 'tools', 'usage.mjs'), FIX, outJson], { encoding: 'utf8', env: kitEnv(), cwd: ROOT });
const U = existsSync(outJson) ? JSON.parse(readFileSync(outJson, 'utf8')) : null;
after(() => { try { rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ } });

test('the instrumented build ran and was still byte-identical to the golden', () => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(U);
  const gold = JSON.parse(readFileSync(join(FIX, 'golden', 'golden.json'), 'utf8'));
  assert.equal(U.golden['index.html'], gold['index.html'].sha256);
  for (const f of Object.keys(gold)) assert.equal(U.golden[f], gold[f].sha256, f);
});

test('every shot is listed with its film time and the blocks it used', () => {
  assert.ok(U.shots.length >= 40, `shots: ${U.shots.length}`);
  for (const s of U.shots) {
    assert.ok(s.film_t0 >= 0 && s.film_t1 <= 178.01 && s.film_t1 > s.film_t0, JSON.stringify(s));
    assert.ok(Array.isArray(s.blocks));
  }
});

test('known blocks are found where the scenes draw them', () => {
  const first = (name) => U.blocks[name] && U.blocks[name].first;
  assert.ok(first('campaignMap'), 'campaignMap is on screen in the hook');
  assert.equal(first('campaignMap').scene, 'hook');
  assert.ok(first('mapFight'), 'mapFight');
  assert.equal(first('mapFight').scene, 'tibet');
  assert.ok(first('groundFight'), 'groundFight');
  assert.ok(first('jawan') && first('toon'), 'people');
  assert.ok(first('whip'), 'whip');
  assert.ok(first('sky') && first('peaks'), 'settings');
});

test('every block records how many shots use it, and a film time inside the film', () => {
  const names = Object.keys(U.blocks);
  assert.ok(names.length >= 60, `blocks seen: ${names.length}`);
  for (const n of names) {
    const b = U.blocks[n];
    assert.ok(b.shots >= 1 && b.first.film_t >= 0 && b.first.film_t <= 178, n);
  }
});

test('static blocks carry the arguments of their first call, so they can be drawn alone', () => {
  const j = U.blocks.jawan;
  assert.ok(Array.isArray(j.args), 'jawan args');
  assert.equal(typeof j.args[0], 'string');          // id
  assert.equal(typeof j.args[1], 'number');          // x
  assert.equal(typeof j.args[2], 'number');          // y (feet)
  assert.ok(Array.isArray(U.blocks.hillFort.args) || U.blocks.hillFort.args === null);
  assert.equal(U.blocks.whip.args, null, 'whip takes a Scene: not static');
  assert.equal(U.blocks.shot, undefined, 'shot is logged on its own, not as a block');
});
