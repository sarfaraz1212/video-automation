// Which blocks does each shot of a film use, and when is it on screen? Builds the film from an instrumented throwaway copy of the kit
// (every exported function logs its calls) and writes usage.json:
//   { film, shots: [{scene, shot, t0, t1, film_t0, film_t1, blocks: [...]}],
//     blocks: { name: { shots, scenes: [...], first: {scene, shot, film_t, film_t0, film_t1} } }, golden: { file: sha256 } }
// args = the JSON-safe arguments of the block's first call (null when it takes a Scene or a function), so it can be drawn alone (draw_block.mjs).
// Used to cut a block's reference frame from the film at the moment it is on screen, and to write "Seen in" lines.
// The film's scenes must import the kit by relative path (the Zorawar fixture does), so the copy sits inside the same layout.
//
//   node kit/tools/usage.mjs <film dir inside kit/> <out.json>
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const KIT = dirname(dirname(fileURLToPath(import.meta.url)));
const filmDir = resolve(process.argv[2] || '');
const outJson = resolve(process.argv[3] || 'usage.json');
const rel = relative(KIT, filmDir);
if (!rel || rel.startsWith('..')) throw new Error('usage.mjs needs a film folder inside kit/ (its scenes import the kit by relative path)');

const TMP = process.env.TMP || process.env.TEMP;
const tmp = mkdtempSync(join(TMP, 'usage-'));
const T = join(tmp, 'kit');
mkdirSync(T, { recursive: true });

// ---- copy the kit; instrument the block modules ----
const MODULES = ['rig.mjs', 'engine.mjs', 'settings.mjs', 'war.mjs', 'fight.mjs', 'mapfight.mjs', 'lib/forts.mjs', 'lib/armies.mjs'];
for (const f of ['film.mjs', 'frame.mjs', 'sfx-table.mjs', 'build.mjs']) cpSync(join(KIT, f), join(T, f));
for (const d of ['assets', 'template', 'checks']) cpSync(join(KIT, d), join(T, d), { recursive: true });
cpSync(filmDir, join(T, rel), { recursive: true, filter: (s) => !s.endsWith('golden') });
mkdirSync(join(T, 'lib'), { recursive: true });
for (const m of MODULES) {
  let src = readFileSync(join(KIT, m), 'utf8');
  const names = [...src.matchAll(/^export (?:function|const|let) ([A-Za-z0-9_$]+)/gm)].map((x) => x[1]);
  src = src.replace(/^export const /gm, 'export let ');
  src += `\n;for (const [__n, __get, __set] of [${names.map((n) => `[${JSON.stringify(n)}, () => ${n}, (v) => { ${n} = v; }]`).join(', ')}]) { try { const f = __get(); if (typeof f === 'function') __set(globalThis.__uw(__n, f)); } catch (e) { /* not wrappable */ } }\n`;
  writeFileSync(join(T, m), src);
}

// ---- the runner ----
const OUT = join(tmp, 'out');
writeFileSync(join(T, 'run.mjs'), `
const log = [], shots = [], first = {};
const rep = (k, v) => { if (typeof v === 'function') throw new Error('fn'); if (v && typeof v === 'object' && 'shotList' in v) throw new Error('scene'); return v === undefined ? { __undef: true } : v; };
globalThis.__uw = (name, f) => {
  if (name === 'shot') return function (...a) {
    const before = log.splice(0);
    const r = f.apply(this, a);
    const inside = log.splice(0);
    shots.push({ scene: a[0].id, shot: a[1], t0: a[2], t1: a[3], blocks: [...new Set([...before, ...inside])] });
    return r;
  };
  return function (...a) {
    log.push(name);
    if (!(name in first)) { try { const j = JSON.stringify(a, rep); first[name] = j.length < 30000 ? JSON.parse(j) : null; } catch (e) { first[name] = null; } }
    return f.apply(this, a);
  };
};
process.argv = [process.argv[0], 'build.mjs', ${JSON.stringify(join(T, rel))}, '--out', ${JSON.stringify(OUT)}];
await import('./build.mjs');
globalThis.__usage = { shots, first };
`);
const r = spawnSync(process.execPath, ['-e', `
  import(${JSON.stringify('file:///' + join(T, 'run.mjs').replace(/\\/g, '/'))}).then(() => {
    require('fs').writeFileSync(${JSON.stringify(join(tmp, 'shots.json'))}, JSON.stringify(globalThis.__usage));
  }).catch((e) => { console.error(e); process.exit(1); });
`], { encoding: 'utf8', env: process.env, cwd: T });
if (r.status !== 0) { console.error(r.stdout + r.stderr); process.exit(1); }

// ---- the report ----
const { shots: shotsRaw, first: firstArgs } = JSON.parse(readFileSync(join(tmp, 'shots.json'), 'utf8'));
const timing = JSON.parse(readFileSync(join(OUT, 'timing.json'), 'utf8'));
const r3 = (n) => Math.round(n * 1000) / 1000;
const shots = shotsRaw.map((s) => ({ ...s, film_t0: r3(timing.OFF[s.scene] + s.t0), film_t1: r3(timing.OFF[s.scene] + s.t1) }));
const blocks = {};
for (const s of shots) {
  for (const b of s.blocks) {
    const e = blocks[b] || (blocks[b] = { shots: 0, scenes: [], first: null, args: firstArgs[b] ?? null });
    e.shots++;
    if (!e.scenes.includes(s.scene)) e.scenes.push(s.scene);
    if (!e.first) e.first = { scene: s.scene, shot: s.shot, film_t: r3((s.film_t0 + s.film_t1) / 2), film_t0: s.film_t0, film_t1: s.film_t1 };
  }
}
// the blocks carry data-k tags (phase 6); the golden is the build with the tags removed
const sha = (f) => createHash('sha256').update(f.endsWith('.html') ? Buffer.from(readFileSync(join(OUT, f), 'utf8').replace(/\sdata-k="[^"]*"/g, ''), 'utf8') : readFileSync(join(OUT, f))).digest('hex');
const golden = { 'index.html': sha('index.html'), 'timing.json': sha('timing.json') };
for (const f of readdirSync(join(OUT, 'compositions')).filter((x) => x.endsWith('.html')).sort()) golden[`compositions/${f}`] = sha(`compositions/${f}`);
writeFileSync(outJson, JSON.stringify({ film: timing.ORDER.join(' '), shots, blocks, golden }, null, 1));
rmSync(tmp, { recursive: true, force: true });
console.log(`usage: ${shots.length} shots, ${Object.keys(blocks).length} blocks -> ${outJson}`);
