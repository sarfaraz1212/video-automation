// kit/probe.mjs on the real Zorawar v6 fixture: the build with --probe looks at every scene in headless Chrome, and every kit check is green on v6.
// Slow (about 50 s): the fixture is built and probed once and every test reads that one result.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { kitEnv, ROOT } from './_env.mjs';
import { runChecks } from '../checks/index.mjs';
import { sampleTimes } from '../probe.mjs';

const KIT = join(ROOT, 'kit');
const FIX = join(KIT, 'fixtures', 'zorawar');
const out = mkdtempSync(join(kitEnv().TMP, 'probe-'));
const r = spawnSync(process.execPath, [join(KIT, 'build.mjs'), FIX, '--out', out, '--probe'], { encoding: 'utf8', env: kitEnv(), cwd: ROOT, timeout: 400000 });
const rd = (f) => (existsSync(join(out, f)) ? JSON.parse(readFileSync(join(out, f), 'utf8')) : null);
const P = rd('probe.json'), B = rd('build-data.json'), T = rd('timing.json'), REPORT = rd('build-report.json');
after(() => { try { rmSync(out, { recursive: true, force: true }); } catch { /* ignore */ } });

test('the build with --probe exits 0 with 0 problems and writes probe.json', () => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /0 problems/);
  assert.ok(P, 'probe.json');
  assert.equal(P.film, 'zorawar-singh-v6');
});

test('the probe saw every scene at every half second, every shot start + 0.3 s and every seam', () => {
  assert.deepEqual(Object.keys(P.scenes), B.order);
  for (const S of B.scenes) {
    const times = new Set(P.samples.filter((s) => s.scene === S.id).map((s) => s.t));
    for (let t = 0; t <= S.dur - 0.5; t += 0.5) assert.ok(times.has(Math.round((S.off + t) * 10) / 10), `${S.id} at ${t}`);
    for (const sh of S.shots) assert.ok([...times].some((x) => Math.abs(x - (S.off + sh.t0 + 0.3)) < 0.06), `${S.id} shot ${sh.name} start`);
  }
  assert.ok(P.samples.every((s) => ['grid', 'first', 'last', 'shot', 'end', 'seam'].includes(s.why)));
});

test('the probe tagged every kind of element the kit draws and read their boxes', () => {
  const kinds = new Set(Object.values(P.els).flat().flatMap((e) => e.k));
  for (const k of ['fig', 'named', 'flag', 'pole', 'prop', 'cut-ok', 'fort', 'text', 'fight', 'mapfight', 'board']) assert.ok(kinds.has(k), `no ${k} element`);
  const rows = P.samples.flatMap((s) => s.rows);
  assert.ok(rows.length > 10000, `rows: ${rows.length}`);
  assert.ok(rows.every((x) => x.length === 9 && x[3] > x[1] && x[4] > x[2]));
  const text = P.samples.find((s) => s.scene === 'hook' && s.why === 'first').rows.map((x) => P.els.hook[x[0]]).find((e) => e.k.includes('text'));
  assert.equal(text.txt, 'भारत का नेपोलियन?');
});

test('the probe measures the brightness at every seam, and a black frame would show', () => {
  assert.ok(P.bright.length > 200);
  assert.ok(P.bright.every((b) => b.mean >= 0 && b.mean <= 255 && b.std >= 0));
  const seam = P.bright.filter((b) => b.why === 'seam');
  assert.ok(seam.length > 100);
  assert.ok(Math.min(...P.bright.filter((b) => !(b.scene === 'ending' && b.why === 'last')).map((b) => b.mean)) > 12, 'v6 has no black frame');
});

test('every kit check ran on v6 and is green (its waivers all carry a reason)', async () => {
  const res = await runChecks({ build: B, timing: T, probe: P, film: JSON.parse(readFileSync(join(FIX, 'film.json'), 'utf8')) });
  assert.ok(res.length >= 16, `checks: ${res.length}`);
  assert.deepEqual(res.filter((x) => x.skipped).map((x) => x.id), []);
  assert.deepEqual(res.flatMap((x) => x.problems.map((p) => `${x.id}: ${p}`)), []);
  for (const x of res) for (const w of x.waived) assert.ok(w.reason.length > 20, `${x.id}: ${w.problem}`);
  assert.ok(REPORT.checks.every((c) => !c.skipped));
});

test('on v6 data, moving one flag to x 1060 turns the edges check red', async () => {
  const bad = JSON.parse(JSON.stringify(P));
  const s = bad.samples.find((x) => x.why === 'shot' && x.rows.some((row) => bad.els[x.scene][row[0]].k.includes('flag')));
  const row = s.rows.find((x) => bad.els[s.scene][x[0]].k.includes('flag'));
  const w = row[3] - row[1];
  row[1] = 1060; row[3] = 1060 + w;
  const res = (await runChecks({ build: B, timing: T, probe: bad, film: {} }, { only: ['edges'] }))[0];
  assert.ok(res.problems.some((p) => /flag .* outside the frame/.test(p)), JSON.stringify(res.problems));
});

test('sampleTimes: every 0.5 s, the first and last frames, shot starts + 0.3 s and the seams around each transition', () => {
  const t = sampleTimes({ dur: 4, shots: [{ name: 'A', t0: 0, t1: 2 }, { name: 'B', t0: 2, t1: 4 }], transitions: [{ t: 2 }] });
  const by = (why) => t.filter((x) => x[1] === why).map((x) => x[0]);
  assert.deepEqual(by('grid'), [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]);
  assert.deepEqual(by('first'), [0.1]);
  assert.deepEqual(by('last'), [3.95]);
  assert.ok(by('shot').includes(0.3) && by('shot').includes(2.3));
  assert.ok(by('end').includes(1.7) && by('end').includes(3.7));
  assert.ok([1.9, 1.95, 2.05, 2.1, 2.25].every((x) => t.some((y) => y[0] === x)));
  assert.deepEqual(t.map((x) => x[0]), [...t.map((x) => x[0])].sort((a, b) => a - b));
});
