// Golden test: the Zorawar v6 fixture, built by the kit, must equal the original v6 output byte for byte.
// Stripped golden: later phases may add data-k="..." attributes, and with them removed the output must stay byte-identical.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { kitEnv, ROOT } from './_env.mjs';

const KIT = join(ROOT, 'kit');
const FIX = join(KIT, 'fixtures', 'zorawar');
const GOLD = JSON.parse(readFileSync(join(FIX, 'golden', 'golden.json'), 'utf8'));
const SOURCE_V6 = 'E:/coding/shorts-github/zorawar-singh/v6';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const strip = (s) => s.replace(/\sdata-k="[^"]*"/g, '');

let built = null;
function buildOnce() {
  if (built) return built;
  const out = mkdtempSync(join(kitEnv().TMP, 'golden-'));
  const r = spawnSync(process.execPath, [join(KIT, 'build.mjs'), FIX, '--out', out], { encoding: 'utf8', env: kitEnv() });
  built = { out, r };
  return built;
}

test('the fixture builds with exit 0, 178.000 s, 5340 frames and 0 problems', () => {
  const { r } = buildOnce();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /total 178\.000 s, 5340 frames at 30 fps/);
  assert.doesNotMatch(r.stdout, /PROBLEMS/);
  assert.match(r.stdout, /0 problems/);
});

test('golden: index.html, timing.json and every composition are byte-identical to Zorawar v6', () => {
  const { out } = buildOnce();
  const names = Object.keys(GOLD);
  assert.equal(names.length, 12);
  const bad = [];
  for (const f of names) {
    const b = readFileSync(join(out, f));
    if (b.length !== GOLD[f].bytes || sha(b) !== GOLD[f].sha256) bad.push(`${f}: ${b.length} bytes, expected ${GOLD[f].bytes}`);
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(readdirSync(join(out, 'compositions')).filter((x) => x.endsWith('.html')).sort(), names.filter((n) => n.startsWith('compositions/')).map((n) => n.slice(13)).sort());
});

test('golden: also equal to the original files in the shorts repo, when it is there', { skip: !existsSync(SOURCE_V6) }, () => {
  const { out } = buildOnce();
  for (const f of Object.keys(GOLD)) assert.ok(readFileSync(join(out, f)).equals(readFileSync(join(SOURCE_V6, f))), `${f} differs from the original`);
});

test('stripped golden: with data-k attributes removed the output is byte-identical to v6', () => {
  const { out } = buildOnce();
  for (const f of Object.keys(GOLD).filter((n) => n.endsWith('.html'))) {
    const s = strip(readFileSync(join(out, f), 'utf8'));
    assert.equal(sha(Buffer.from(s, 'utf8')), GOLD[f].sha256, `${f} (data-k stripped) differs from v6`);
  }
});

test('the strip is exact: it removes only data-k attributes', () => {
  assert.equal(strip('<g data-k="flag" id="a" data-k="pole"></g>'), '<g id="a"></g>');
  assert.equal(strip('<g data-key="x" id="a">'), '<g data-key="x" id="a">');
});

test.after(() => { if (built) try { rmSync(built.out, { recursive: true, force: true }); } catch { /* ignore */ } });
