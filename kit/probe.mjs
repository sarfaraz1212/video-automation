// kit/probe.mjs <out dir> [--step 0.5]: loads each built scene in headless Chrome, seeks it every 0.5 s (plus each shot start + 0.3 s,
// each transition and the first and last frames of the scene) and records what the film shows, into <out dir>/probe.json:
//   scenes  { id: { off, dur } }
//   els     { scene: [ { k: [tags], id, txt? } ] }       one entry per element that carries data-k, by document order
//   samples [ { t (film time), scene, why, rows: [[el, x0, y0, x1, y1, opacity %, rotation x0.1 deg, foot x, foot y], ...] } ]
//   bright  [ { t, scene, why, mean } ]                    the mean brightness (0-255) of the whole frame
// A row is a tagged element that is on screen and not hidden (opacity >= 3 %). Boxes are screen pixels in the 1080 x 1920 frame, after the camera.
// "foot" is the origin of the element's own drawing space: for a figure that is the ground point under its feet.
//
// Every scene is loaded on its own, with the GSAP the kit already carries. The check step (kit/run_checks.mjs, kit/checks/) reads probe.json.
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const KIT = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(KIT);
const GSAP = join(KIT, 'node_modules', 'hyperframes', 'dist', 'vendor', 'npm', 'gsap@3.15.0', 'dist', 'gsap.min.js');
const r1 = (n) => Math.round(n * 10) / 10;

// the times, in the scene's own seconds, at which a scene is looked at: [t, why]
export function sampleTimes(scene, step = 0.5) {
  const out = new Map();
  const add = (t, why, shot) => { const k = Math.round(t * 1000) / 1000; if (k >= 0 && k <= scene.dur && !out.has(k)) out.set(k, [why, shot]); };
  for (let t = 0; t <= scene.dur + 1e-9; t += step) add(t, 'grid');
  add(0.1, 'first'); add(scene.dur - 0.05, 'last');
  for (const sh of scene.shots || []) {
    add(sh.t0 + 0.3, 'shot', sh.name);                          // the camera at the start of the shot
    if (sh.t1 - sh.t0 > 0.8) add(sh.t1 - 0.3, 'end', sh.name);  // the camera at the end of its move
    if (sh.t0 > 0) add(sh.t0 - 0.05, 'seam'), add(sh.t0 + 0.05, 'seam');
  }
  for (const tr of scene.transitions || []) for (const d of [-0.1, 0, 0.1, 0.25]) add(tr.t + d, 'seam');
  return [...out].map(([t, [why, shot]]) => [t, why, shot]).sort((a, b) => a[0] - b[0]);
}

export const standalone = (html, { w = 1080, h = 1920 } = {}) => {
  const inner = html.replace(/^<template>/, '').replace(/<\/template>\s*$/, '');
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#0a1424}</style>`
    + `<script>window.__timelines = {};</script><script src="${pathToFileURL(GSAP).href}"></script></head><body><div style="position:relative;width:${w}px;height:${h}px;overflow:hidden">${inner}</div></body></html>`;
};

// runs in the page: the table of tagged elements, and a function that reads every tagged element at the current time
function pageCode() {
  const els = [...document.querySelectorAll('[data-k]')];
  const meta = els.map((el) => {
    const k = el.getAttribute('data-k').split(/\s+/).filter(Boolean);
    const inner = el.id ? el : el.querySelector('[id]');
    const m = { k, id: inner ? inner.id : '' };
    if (k.includes('text')) m.txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return m;
  });
  window.__probe = {
    meta,
    read(t) {
      const tl = window.__timelines[window.__sceneId];
      tl.pause(); tl.seek(t, false);
      const rows = [];
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        let op = 1, hidden = false;
        for (let n = el; n && n.nodeType === 1 && op > 0.03; n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (cs.display === 'none' || cs.visibility === 'hidden') { hidden = true; break; }
          op *= parseFloat(cs.opacity);
        }
        if (hidden || op < 0.03) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0 || r.right < 0 || r.left > window.__fw || r.bottom < 0 || r.top > window.__fh) continue;
        let rot = 0, fx = 0, fy = 0;
        if (el.getScreenCTM) { const m = el.getScreenCTM(); if (m) { fx = m.e; fy = m.f; } }
        // the lean of a soldier is on its inner .ln group (the jog); every other element is measured as it stands
        const re = el.classList && el.classList.contains('jw') ? el.querySelector('.ln') || el : el;
        if (re.getScreenCTM) { const m = re.getScreenCTM(); if (m) rot = (Math.atan2(-m.c, m.d) * 180) / Math.PI; }
        rows.push([i, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), Math.round(op * 100), Math.round(rot * 10), Math.round(fx), Math.round(fy)]);
      }
      return rows;
    },
  };
  return meta;
}

export async function probe(outDir, { step = 0.5, only = null, log = () => {} } = {}) {
  outDir = resolve(outDir);
  const build = JSON.parse(readFileSync(join(outDir, 'build-data.json'), 'utf8'));
  const cfg = existsSync(join(ROOT, 'env.json')) ? JSON.parse(readFileSync(join(ROOT, 'env.json'), 'utf8')) : {};
  const FW = build.frame ? build.frame.w : 1080, FH = build.frame ? build.frame.h : 1920;
  const browser = await puppeteer.launch({ executablePath: process.env.VP_CHROME || cfg.chrome, headless: 'shell', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const result = { film: build.film, ...(build.frame ? { frame: build.frame } : {}), fps: build.fps, step, scenes: {}, els: {}, samples: [], bright: [] };
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: FW, height: FH });
    for (const S of build.scenes) {
      if (only && !only.includes(S.id)) continue;
      const file = join(outDir, `__probe-${S.id}.html`);
      writeFileSync(file, standalone(readFileSync(join(outDir, 'compositions', `${S.id}.html`), 'utf8'), { w: FW, h: FH }));
      try {
        await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts && document.fonts.ready);
        await page.evaluate((id, w, h) => { window.__sceneId = id; window.__fw = w; window.__fh = h; }, S.id, FW, FH);
        result.scenes[S.id] = { off: S.off, dur: S.dur };
        result.els[S.id] = await page.evaluate(pageCode);
        const times = sampleTimes(S, step);
        const wantShot = (why) => why !== 'grid' && why !== 'end';
        for (const [t, why, shot] of times) {
          const rows = await page.evaluate((tt) => window.__probe.read(tt), t);
          result.samples.push({ t: r1(S.off + t), scene: S.id, why, ...(shot ? { shot } : {}), rows });
          if (wantShot(why)) {
            const jpg = await page.screenshot({ type: 'jpeg', quality: 30, encoding: 'base64' });
            const { mean, std } = await page.evaluate(async (b64, ww, hh) => {
              const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode();
              const c = document.createElement('canvas'); c.width = 54; c.height = Math.round(54 * hh / ww);
              const g = c.getContext('2d'); g.drawImage(img, 0, 0, 54, c.height);
              const d = g.getImageData(0, 0, 54, c.height).data; let s = 0, s2 = 0; const n = d.length / 4;
              for (let i = 0; i < d.length; i += 4) { const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += y; s2 += y * y; }
              return { mean: s / n, std: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) };
            }, jpg, FW, FH);
            result.bright.push({ t: r1(S.off + t), scene: S.id, why, mean: Math.round(mean * 10) / 10, std: Math.round(std * 10) / 10 });
          }
        }
        log(`${S.id}: ${times.length} times, ${result.els[S.id].length} tagged elements`);
      } finally {
        try { rmSync(file); } catch { /* ignore */ }
      }
    }
  } finally {
    await browser.close();
  }
  writeFileSync(join(outDir, 'probe.json'), JSON.stringify(result));
  return result;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  const dir = args.find((a) => !a.startsWith('--'));
  if (!dir || !existsSync(join(resolve(dir), 'build-data.json'))) { console.error('usage: node kit/probe.mjs <built film dir> [--step 0.5] [--scene id]'); process.exit(2); }
  const si = args.indexOf('--step'), oi = args.indexOf('--scene');
  const t0 = Date.now();
  const res = await probe(dir, { step: si >= 0 ? Number(args[si + 1]) : 0.5, only: oi >= 0 ? [args[oi + 1]] : null, log: (m) => console.log(m) });
  console.log(`probe: ${res.samples.length} samples, ${res.bright.length} brightness readings in ${((Date.now() - t0) / 1000).toFixed(1)} s -> ${join(resolve(dir), 'probe.json')}`);
}
