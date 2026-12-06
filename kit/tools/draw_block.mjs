// Draws kit blocks alone, from the arguments of their first call in a film (usage.json from usage.mjs), and writes <out>/<id>.png and
// <out>/report.json ({ id: { bbox, problems[], skipped? } }). The block is wrapped in a real Scene + shot and assembled by the engine's
// own build(), so its defs, fonts and CSS are the film's. A block that takes a Scene or a function is skipped with a reason.
//
//   node kit/tools/draw_block.mjs <blocks.json> <usage.json> <out dir> [block id ...]
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { Scene, shot, build } from '../engine.mjs';

const KIT = dirname(dirname(fileURLToPath(import.meta.url)));
const ROOT = dirname(KIT);
const [blocksPath, usagePath, outDir, ...only] = process.argv.slice(2);
const data = JSON.parse(readFileSync(resolve(blocksPath), 'utf8'));
const usage = JSON.parse(readFileSync(resolve(usagePath), 'utf8'));
const cfg = JSON.parse(readFileSync(join(ROOT, 'env.json'), 'utf8'));
mkdirSync(outDir, { recursive: true });
mkdirSync(join(outDir, 'assets', 'fonts'), { recursive: true });
cpSync(join(KIT, 'assets', 'fonts'), join(outDir, 'assets', 'fonts'), { recursive: true });

const modules = {};
const mod = async (m) => modules[m] || (modules[m] = await import(pathToFileURL(join(ROOT, m)).href));
const revive = (v) => Array.isArray(v) ? v.map(revive) : (v && typeof v === 'object' ? (v.__undef ? undefined : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)]))) : v);

const standalone = (html) => {
  const inner = html.replace(/^<template>/, '').replace(/<\/template>\s*$/, '').replace(/<script>[\s\S]*?<\/script>/g, '');
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#b9c6d6}</style></head><body>${inner}</body></html>`;
};

const ids = only.length ? only : Object.keys(data.blocks);
const report = {};
const browser = await puppeteer.launch({ executablePath: cfg.chrome, headless: 'shell', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920 });
for (const id of ids) {
  const b = data.blocks[id];
  const rep = report[id] = { problems: [], bbox: null };
  if (!b) { rep.problems.push('no such block'); continue; }
  const u = usage.blocks[b.export];
  if (!u || !u.args) { rep.skipped = 'takes a Scene or a function: not a static drawing'; continue; }
  try {
    const fn = (await mod(b.module))[b.export];
    const out = fn(...revive(u.args));
    const svg = typeof out === 'string' ? out : (out && typeof out.svg === 'string' ? out.svg : null);
    if (svg === null) { rep.skipped = 'returns a value that is not SVG text'; continue; }
    if (!/^\s*</.test(svg)) { rep.skipped = 'returns text that is not markup'; continue; }
    if (/NaN|undefined|\[object Object\]/.test(svg)) rep.problems.push('NaN/undefined in the markup');
    const file = join(outDir, `${id}.html`);
    const measure = async (markup) => {
      const S = new Scene('blk', 4);
      shot(S, 'A', 0, 4, { cam: [1, 540, 960], layers: [[0, markup]] });
      writeFileSync(file, standalone(build(S, false)));
      await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      return page.evaluate(() => { const g = document.querySelector('#blk-shots'); const r = g.getBBox(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
    };
    const round = (bb) => ({ x: Math.round(bb.x * 10) / 10, y: Math.round(bb.y * 10) / 10, width: Math.round(bb.width * 10) / 10, height: Math.round(bb.height * 10) / 10 });
    const m = 24;
    let bb = await measure(svg);
    rep.bbox = round(bb);                       // where the film puts it, not where the picture is taken
    // a block the film draws off to the side (people at x < 0, a horse at the origin) is moved into the frame for the picture
    const outside = bb.x < m || bb.y < m || bb.x + bb.width > 1080 - m || bb.y + bb.height > 1920 - m;
    if (outside && bb.width < 1080 - 2 * m && bb.height < 1920 - 2 * m) {
      const tx = Math.round(540 - (bb.x + bb.width / 2)), ty = Math.round(960 - (bb.y + bb.height / 2));
      bb = await measure(`<g transform="translate(${tx},${ty})">${svg}</g>`);
    }
    const x0 = Math.max(0, bb.x - m), y0 = Math.max(0, bb.y - m);
    const clip = { x: x0, y: y0, width: Math.max(8, Math.min(1080 - x0, bb.width + 2 * m)), height: Math.max(8, Math.min(1920 - y0, bb.height + 2 * m)) };
    const shotBuf = await page.screenshot({ clip, encoding: 'base64' });
    writeFileSync(join(outDir, `${id}.png`), Buffer.from(shotBuf, 'base64'));
    rep.ink = await page.evaluate(async (b64) => {            // the share of pixels that differ from the corner pixel: a blank picture is 0
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 24) n++;
      return Math.round((n / (d.length / 4)) * 1000) / 1000;
    }, shotBuf);
  } catch (e) {
    rep.problems.push(`${e.name}: ${e.message}`);
  }
}
await browser.close();
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 1));
const bad = Object.entries(report).filter(([, r]) => r.problems.length);
console.log(`drew ${Object.values(report).filter((r) => r.bbox).length}, skipped ${Object.values(report).filter((r) => r.skipped).length}, problems ${bad.length}`);
for (const [id, r] of bad) console.log(`  ${id}: ${r.problems.join('; ')}`);
