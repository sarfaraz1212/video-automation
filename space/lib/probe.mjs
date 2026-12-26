// node probe.mjs <puppeteer-core.js> <chrome-headless-shell> <project folder> <from s> <to s>  ->  one JSON object about the pictures (no picture is saved)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , puppeteer, chrome, dir, from, to, samples = 12] = process.argv;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const server = http.createServer(async (q, s) => {
  try {
    const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    const body = await readFile(f);
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }).end(body);
  } catch { s.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => { server.on('listening', r); });
const { default: pp } = await import(pathToFileURL(puppeteer).href);
const browser = await pp.launch({ executablePath: chrome, headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const out = { errors: [], gpu: null, sentences: [], framing: [], jumps: [], sameInAnyOrder: null, differ: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920 });
  page.on('pageerror', (e) => out.errors.push(e.message));
  // a damaged texture is only a WebGL warning, and the body then renders nearly black
  page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('WebGL:')) out.errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) out.errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
  await page.evaluate(() => window.__hf.buildReady.space);
  out.gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); });
  out.sentences = await page.evaluate(() => window.__space.sentences());
  out.framing = await page.evaluate(() => window.__space.framing());
  out.jumps = await page.evaluate(() => window.__space.jumps());
  out.differ = await page.evaluate(async (a0, a1, n) => {      // the film times that drew another picture the second time
    const ts = Array.from({ length: n }, (_, i) => a0 + ((i + 0.5) * (a1 - a0)) / n), a = [], b = [];
    for (const t of ts) a.push(await window.__space.hash(t));
    for (const t of [...ts].reverse()) b.unshift(await window.__space.hash(t));
    return ts.filter((t, i) => a[i] !== b[i]);
  }, Number(from), Number(to), Number(samples));
  out.sameInAnyOrder = out.differ.length === 0;
} catch (e) { out.errors.push(String(e.message || e)); }
console.log(JSON.stringify(out));
await browser.close();
server.close();
