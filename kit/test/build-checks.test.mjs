// The v6 build checks must still fire. Each case builds a mutant of the Zorawar fixture's film.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { kitEnv, ROOT } from './_env.mjs';

const KIT = join(ROOT, 'kit');
const FIX = join(KIT, 'fixtures', 'zorawar');
const dirs = [];

function mutant(edit) {
  const d = mkdtempSync(join(kitEnv().TMP, 'mut-'));
  dirs.push(d);
  const film = JSON.parse(readFileSync(join(FIX, 'film.json'), 'utf8'));
  edit(film);
  writeFileSync(join(d, 'film.json'), JSON.stringify(film));
  cpSync(join(FIX, 'narration'), join(d, 'narration'), { recursive: true });
  cpSync(join(FIX, 'voice'), join(d, 'voice'), { recursive: true });
  writeFileSync(join(d, 'scenes.mjs'), `export * from ${JSON.stringify(pathToFileURL(join(FIX, 'scenes.mjs')).href)};\n`);
  const out = join(d, 'project');
  const r = spawnSync(process.execPath, [join(KIT, 'build.mjs'), d, '--out', out], { encoding: 'utf8', env: kitEnv() });
  return { r, out, text: r.stdout + r.stderr };
}

test('a scene that hangs on after its voice is reported (tail range)', () => {
  const { r, text } = mutant((f) => { f.tailRange.default = [0.4, 0.9]; });
  assert.equal(r.status, 1);
  assert.match(text, /toyo: the cut comes 1\.531s after the last word, outside 0\.4-0\.9s/);
});

test('the hook tail has its own range', () => {
  const { r, text } = mutant((f) => { f.tailRange.hook = [0.01, 0.2]; });
  assert.equal(r.status, 1);
  assert.match(text, /hook: the cut comes [\d.]+s after the last word, outside 0\.01-0\.2s/);
  assert.doesNotMatch(text, /wazir: the cut/);
});

test('a longer battle hold than the film gives fails the battle checks', () => {
  const { r, text } = mutant((f) => { f.battle = { hold: 2.6, fight: 1.5 }; });
  assert.equal(r.status, 1);
  assert.match(text, /battle hold: /);
});

test('the hook must keep its shots A B D', () => {
  const { r, text } = mutant((f) => { f.expectShots = { hook: 'A B C D' }; });
  assert.equal(r.status, 1);
  assert.match(text, /hook: shots are "A B D", expected "A B C D"/);
});

test('a total the lines cannot fit stops the build', () => {
  const { r, text } = mutant((f) => { f.total = 177; });
  assert.notEqual(r.status, 0);
  assert.match(text, /no room: ending needs/);
});

test('a scene without a tail is refused', () => {
  const { r, text } = mutant((f) => { delete f.tail.wazir; });
  assert.notEqual(r.status, 0);
  assert.match(text, /scene wazir has no tail/);
});

test('a missing voice clip stops the build', () => {
  const { r, text } = mutant((f) => { f.line.hook = 'n99_nothing'; });
  assert.notEqual(r.status, 0);
  assert.match(text, /n99_nothing/);
});

test.after(() => { for (const d of dirs) try { rmSync(d, { recursive: true, force: true }); } catch { /* ignore */ } });
