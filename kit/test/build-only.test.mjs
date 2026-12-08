// build.mjs --only <ids>: one scene alone, with the film's own timing, and no check that needs the whole film.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync, mkdirSync, copyFileSync, writeFileSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { kitEnv, ROOT } from './_env.mjs';

const KIT = join(ROOT, 'kit');
const FIX = join(KIT, 'fixtures', 'zorawar');
const tmp = mkdtempSync(join(kitEnv().TMP, 'only-'));
after(() => { try { rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ } });

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
function build(film, name, ...more) {
  const out = join(tmp, name);
  const r = spawnSync(process.execPath, [join(KIT, 'build.mjs'), film, '--out', out, ...more], { encoding: 'utf8', env: kitEnv() });
  return { r, out, text: r.stdout + r.stderr };
}

test('one scene of a film builds alone, on the film clock, with no film-wide complaint', () => {
  const { r, out, text } = build(FIX, 'wazir', '--only', 'wazir');
  assert.equal(r.status, 0, text);
  const data = read(join(out, 'build-data.json'));
  assert.deepEqual(data.scenes.map((s) => s.id), ['wazir']);
  assert.ok(data.scenes[0].off > 5, 'its place on the film clock is kept');
  assert.equal(data.total, 178);
  assert.deepEqual(data.partial, { first: false });
  assert.deepEqual(readdirSync(join(out, 'compositions')), ['wazir.html']);
  assert.deepEqual([...new Set(read(join(out, 'timing.json')).WORDS.map((w) => w.scene))], ['wazir']);
  assert.ok(read(join(out, 'timing.json')).CUES.every((c) => c.scene === 'wazir'));
  assert.ok(data.seams.every((s) => s.kind === 'shot' && s.scene === 'wazir'));
});

test('the first scene alone still answers for the first frame, and two neighbours keep their seam', () => {
  const { r, out, text } = build(FIX, 'two', '--only', 'hook,wazir');
  assert.equal(r.status, 0, text);
  const data = read(join(out, 'build-data.json'));
  assert.deepEqual(data.scenes.map((s) => s.id), ['hook', 'wazir']);
  assert.deepEqual(data.partial, { first: true });
  assert.deepEqual(data.seams.filter((s) => s.kind === 'scene').map((s) => [s.from, s.to]), [['hook', 'wazir']]);
});

test('with one file a scene, only the scene asked for is read', () => {
  const film = join(tmp, 'film');
  for (const d of ['narration', 'voice']) cpSync(join(FIX, d), join(film, d), { recursive: true });
  copyFileSync(join(FIX, 'film.json'), join(film, 'film.json'));
  mkdirSync(join(film, 'scenes'), { recursive: true });
  writeFileSync(join(film, 'scenes', 'ending.mjs'), 'export default function ({ open, scenes }) { const [S] = open("ending"); scenes.push(S); }\n');
  const { out, text } = build(film, 'ending', '--only', 'ending');
  assert.ok(!/missing scene file/.test(text), text);
  assert.deepEqual(read(join(out, 'build-data.json')).scenes.map((s) => s.id), ['ending']);
});

test('an unknown scene is refused by name', () => {
  const { r, text } = build(FIX, 'none', '--only', 'nowhere');
  assert.notEqual(r.status, 0);
  assert.match(text, /nowhere/);
});
