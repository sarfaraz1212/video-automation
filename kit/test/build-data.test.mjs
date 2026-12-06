// build-data.json: what the checks, the probe and make_film.py need to know about the build (shots, transitions, seams, beats, texts).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { kitEnv, ROOT } from './_env.mjs';

const KIT = join(ROOT, 'kit');
const FIX = join(KIT, 'fixtures', 'zorawar');
const out = mkdtempSync(join(kitEnv().TMP, 'bd-'));
const r = spawnSync(process.execPath, [join(KIT, 'build.mjs'), FIX, '--out', out], { encoding: 'utf8', env: kitEnv() });
const data = r.status === 0 ? JSON.parse(readFileSync(join(out, 'build-data.json'), 'utf8')) : null;
after(() => { try { rmSync(out, { recursive: true, force: true }); } catch { /* ignore */ } });

test('the fixture build wrote build-data.json', () => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(data);
  assert.equal(data.total, 178);
  assert.equal(data.scenes.length, 10);
});

test('every scene lists its shots, in order and inside the scene', () => {
  for (const s of data.scenes) {
    assert.ok(s.shots.length >= 1, `${s.id} has shots`);
    for (const sh of s.shots) { assert.ok(sh.t0 >= 0 && sh.t1 <= s.dur + 0.01 && sh.t1 > sh.t0, `${s.id} shot ${sh.name}`); }
  }
  assert.deepEqual(data.scenes[0].shots.map((x) => x.name), ['A', 'B', 'D']);
});

test('whips, gusts, flag wipes and fogs are registered as transitions', () => {
  const kinds = new Set(data.scenes.flatMap((s) => s.transitions.map((x) => x.kind)));
  for (const k of ['whip', 'gust', 'fog']) assert.ok(kinds.has(k), `has a ${k}`);
  for (const s of data.scenes) for (const t of s.transitions) assert.ok(t.t >= 0 && t.t <= s.dur, `${s.id} ${t.kind} at ${t.t}`);
});

test('seams are in film time: 9 scene seams at the scene offsets, and the shot cuts inside the scenes', () => {
  const scene = data.seams.filter((x) => x.kind === 'scene');
  assert.equal(scene.length, 9);
  assert.deepEqual(scene.map((x) => x.t), data.scenes.slice(1).map((s) => s.off));
  const shotCuts = data.seams.filter((x) => x.kind === 'shot');
  assert.ok(shotCuts.length >= 30, `shot seams: ${shotCuts.length}`);
  for (const x of data.seams) assert.ok(x.t > 0 && x.t < 178, `seam ${x.t}`);
  assert.deepEqual(data.seams.map((x) => x.t), [...data.seams.map((x) => x.t)].sort((a, b) => a - b), 'sorted by time');
});

test('beats, fights, map fights and texts are carried for the checks', () => {
  const all = (k) => data.scenes.flatMap((s) => s[k]);
  assert.ok(all('beats').length >= 3);
  assert.ok(all('mapFights').length >= 2);
  assert.ok(all('texts').length >= 20);
});
