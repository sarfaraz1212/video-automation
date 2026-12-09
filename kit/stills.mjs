// node kit/stills.mjs <built project> --scene <id> [--out <dir>] [--seams] [--every 2] [--zoom A,B]
// Stills at 540x960 of a built scene, without rendering the film: every shot at +0.3 s and at its middle; with --seams also six
// frames across every cut inside the scene; with --every n (and no --scene) one frame every n seconds of the whole film.
// --zoom: for these shots also a 2x view of the lower middle of the middle frame (<name>-zoom.png), where buildings meet the ground.
// Writes <out>/stills.json: [{ file, scene, shot, why, t (film seconds), ts (scene seconds) }].
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { standalone } from './probe.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const r2 = (n) => Math.round(n * 100) / 100;
export const SEAM = [-0.25, -0.12, -0.04, 0.04, 0.12, 0.25];
// the lower middle of the 1080x1920 frame; at scale 2 on a half-size page it comes out 540x960, twice as sharp as the still
export const ZOOM = { x: 270, y: 760, width: 540, height: 960, scale: 2 };

// [{ name, ts, why, shot }] for one scene of build-data.json; prev / next (whole-film runs) add this scene's half of the strip
// across each scene boundary: frames 1-3 are the end of the earlier scene, 4-6 the start of the later one
export function wanted(scene, { seams = false, prev = null, next = null } = {}) {
  const out = [];
  const shots = scene.shots.slice().sort((a, b) => a.t0 - b.t0);
  for (const sh of shots) {
    out.push({ name: `${scene.id}-${sh.name}-a`, ts: r2(Math.min(sh.t0 + 0.3, sh.t1 - 0.05)), why: 'start', shot: sh.name });
    out.push({ name: `${scene.id}-${sh.name}-m`, ts: r2((sh.t0 + sh.t1) / 2), why: 'middle', shot: sh.name });
  }
  if (seams) for (let i = 1; i < shots.length; i++) {
    SEAM.forEach((d, n) => out.push({ name: `${scene.id}-seam-${shots[i - 1].name}${shots[i].name}-${n + 1}`, ts: r2(Math.min(Math.max(shots[i].t0 + d, 0), scene.dur)), why: 'seam', shot: `${shots[i - 1].name}>${shots[i].name}` }));
  }
  if (seams && prev) SEAM.slice(3).forEach((d, n) => out.push({ name: `bound-${prev}-${scene.id}-${n + 4}`, ts: d, why: 'bound', shot: shots[0].name }));
  if (seams && next) SEAM.slice(0, 3).forEach((d, n) => out.push({ name: `bound-${scene.id}-${next}-${n + 1}`, ts: r2(scene.dur + d), why: 'bound', shot: shots.at(-1).name }));
  return out;
}

export async function stills(project, { scene = null, out, seams = false, every = null, zoom = [] } = {}) {
  project = resolve(project);
  out = resolve(out || join(project, '..', 'stills'));
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out)) if (f.endsWith('.png')) rmSync(join(out, f));
  const build = JSON.parse(readFileSync(join(project, 'build-data.json'), 'utf8'));
  const cfg = existsSync(join(ROOT, 'env.json')) ? JSON.parse(readFileSync(join(ROOT, 'env.json'), 'utf8')) : {};
  const FW = build.frame ? build.frame.w : 1080, FH = build.frame ? build.frame.h : 1920;
  const browser = await puppeteer.launch({ executablePath: process.env.VP_CHROME || cfg.chrome, headless: 'shell', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const list = [];
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: FW, height: FH, deviceScaleFactor: 0.5 });
    for (const S of build.scenes) {
      if (scene && S.id !== scene) continue;
      const shotAt = (ts) => (S.shots.find((s) => ts >= s.t0 && ts < s.t1) || S.shots.at(-1)).name;
      const times = every
        ? Array.from({ length: Math.ceil(build.total / every) }, (_, i) => i * every + every / 2).filter((t) => t >= S.off && t < S.off + S.dur)
          .map((t) => ({ name: `t${String(Math.round(t * 10)).padStart(5, '0')}`, ts: r2(t - S.off), why: 'every', shot: shotAt(t - S.off) }))
        : wanted(S, { seams, ...(scene ? {} : { prev: build.scenes[build.scenes.indexOf(S) - 1]?.id, next: build.scenes[build.scenes.indexOf(S) + 1]?.id }) });
      if (!times.length) continue;
      const file = join(project, `__stills-${S.id}.html`);
      writeFileSync(file, standalone(readFileSync(join(project, 'compositions', `${S.id}.html`), 'utf8'), { w: FW, h: FH }));
      try {
        await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts && document.fonts.ready);
        for (const w of times) {
          await page.evaluate((id, t) => { const tl = window.__timelines[id]; tl.pause(); tl.seek(t, false); }, S.id, w.ts);
          const png = join(out, `${w.name}.png`);
          await page.screenshot({ path: png });
          list.push({ file: `${w.name}.png`, scene: S.id, shot: w.shot, why: w.why, t: r2(S.off + w.ts), ts: w.ts });
          if (w.why === 'middle' && zoom.includes(w.shot)) {
            await page.screenshot({ path: join(out, `${w.name}-zoom.png`), clip: ZOOM });
            list.push({ file: `${w.name}-zoom.png`, scene: S.id, shot: w.shot, why: 'zoom', t: r2(S.off + w.ts), ts: w.ts });
          }
        }
      } finally {
        try { rmSync(file); } catch { /* ignore */ }
      }
    }
  } finally {
    await browser.close();
  }
  writeFileSync(join(out, 'stills.json'), JSON.stringify(list, null, 1) + '\n');
  return list;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  const val = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
  const dir = args.find((a, i) => !a.startsWith('--') && !['--scene', '--out', '--every', '--zoom'].includes(args[i - 1]));
  if (!dir) { console.error('usage: node kit/stills.mjs <built project> [--scene id] [--out dir] [--seams] [--every s] [--zoom A,B]'); process.exit(2); }
  const list = await stills(dir, { scene: val('--scene'), out: val('--out'), seams: args.includes('--seams'), every: val('--every') ? Number(val('--every')) : null, zoom: (val('--zoom') || '').split(',').filter(Boolean) });
  console.log(`${list.length} stills -> ${resolve(val('--out') || join(dir, '..', 'stills'))}`);
}
