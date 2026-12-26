// node kit/thumb_layers.mjs <built project> <spec.json>: the two layers of a thumbnail, drawn from the built scenes (api/thumbnail.py).
// spec: [{ file, scene, ts (scene seconds), hide: [ids] }  the scene without its captions and without these figures
//      | { file, scene, ts, only: id, face }]              one figure alone, whole and sharp, on nothing; face: { eyes, mouth, brow }
import { loadEnv } from './envcfg.mjs';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { standalone } from './probe.mjs';

const [project, specFile] = process.argv.slice(2).map((a) => resolve(a));
const cfg = loadEnv(dirname(dirname(fileURLToPath(import.meta.url))));
const browser = await puppeteer.launch({ executablePath: process.env.VP_CHROME || cfg.chrome, headless: 'shell', args: ['--no-sandbox', '--allow-file-access-from-files'] });
try {
  const page = await browser.newPage();
  for (const shot of JSON.parse(readFileSync(specFile, 'utf8'))) {
    await page.setViewport({ width: 1080, height: 1920 });
    const file = join(project, `__thumb-${shot.scene}.html`);
    writeFileSync(file, standalone(readFileSync(join(project, 'compositions', `${shot.scene}.html`), 'utf8')));
    try {
      await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      const size = await page.evaluate(({ scene, ts, hide, only, face }) => {
        const tl = window.__timelines[scene];
        tl.pause(); tl.seek(ts, false);
        if (!only) {
          for (const el of [...document.querySelectorAll('[data-k~="text"]'), ...hide.map((id) => document.getElementById(id))]) el?.style.setProperty('display', 'none', 'important');
          return null;
        }
        // a copy of the figure in its own picture: the camera cannot crop it, and it is drawn at full sharpness
        if (face) {
          const p = only.replace(/-fig$/, '');   // the rig's eye and mouth drawings are <p>-e? and <p>-m?, one of each shown
          for (const [part, keys, want] of [['e', 'OCGW', face.eyes], ['m', 'NSOC', face.mouth]]) {
            if (!document.getElementById(`${p}-${part}${want}`)) continue;
            for (const k of keys) document.getElementById(`${p}-${part}${k}`)?.style.setProperty('opacity', k === want ? '1' : '0');
          }
          document.getElementById(`${p}-bL`)?.setAttribute('transform', `rotate(${face.brow})`);
          document.getElementById(`${p}-bR`)?.setAttribute('transform', `rotate(${-face.brow})`);
        }
        // upright, in the drawn pose: the walk leans the body about 6 degrees and swings legs and arms, and a thumbnail is never caught mid-step
        const q = only.replace(/-fig$/, '');
        for (const [part, tilt] of [['upper', 'rotate(0 0 -80)'], ['back', 'rotate(0 0 -80)'], ['nod', 'rotate(0 0 -450)'], ['lgL', 'rotate(0)'], ['lgR', 'rotate(0)'], ['LA', 'rotate(0)'], ['RA', 'rotate(0)']]) {
          const el = document.getElementById(`${q}-${part}`);
          if (el) { el.style.removeProperty('transform'); el.setAttribute('transform', tilt); }
        }
        document.getElementById(`${q}-cloak`)?.removeAttribute('transform');
        const fig = document.getElementById(only), box = fig.getBBox(), pad = 12;
        const w = box.width + 2 * pad, h = box.height + 2 * pad, k = 1600 / h;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', `${box.x - pad} ${box.y - pad} ${w} ${h}`);
        const copy = fig.cloneNode(true);
        copy.removeAttribute('transform'); copy.style.transform = 'none';
        svg.append(copy);
        svg.style.cssText = `position:fixed;left:0;top:0;width:${w * k}px;height:1600px;visibility:visible`;
        document.body.style.cssText = 'visibility:hidden;background:transparent;overflow:visible';
        document.documentElement.style.background = 'transparent';
        document.body.append(svg);
        return { width: Math.ceil(w * k), height: 1600 };
      }, { hide: [], ...shot });
      if (size) await page.setViewport(size);
      await page.screenshot({ path: shot.file, omitBackground: !!size });
    } finally {
      rmSync(file, { force: true });
    }
  }
} finally {
  await browser.close();
}
