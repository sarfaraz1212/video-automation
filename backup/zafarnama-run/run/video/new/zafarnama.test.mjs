// Tests for new/zafarnama.mjs: every drawing is well-formed (no NaN, every id starts with zafarnama-, ids unique in a call), and what stands
// has its base on the ground line it is given (measured in Chrome with getBBox) at a size that fits FIG().
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { FIG } from '../kit.mjs';
import * as Z from './zafarnama.mjs';

const G = 1000;                               // the ground line every standing thing is drawn on
const ids = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const things = {
  waxSeal: Z.waxSeal('zafarnama-t-sl', 540, G, 30, { state: 'broken', gap: 8 }),
  scrollSheet: Z.scrollSheet('zafarnama-t-sc', { x: 540, y: G, w: 800, h: 500, head: true, gold: 2, ttl: true }),
  rolledScroll: Z.rolledScroll('zafarnama-t-rs', { x: 540, y: G, len: 200, r: 24 }),
  reedPen: Z.reedPen('zafarnama-t-pen', 540, G, 1, 20),
  lowTable: Z.lowTable('zafarnama-t-tb', 540, G, 600, 130),
  deskTop: Z.deskTop('zafarnama-t-dk', G),
  tentRoom: Z.tentRoom('zafarnama-t-tr', { hole: [700, 980, 520] }),
  rug: Z.rug('zafarnama-t-rg', 0, 1000, G, G + 300),
  carpetPersp: Z.carpetPersp('zafarnama-t-cp', 540, G, G + 500, 230, 760),
  holyBook: Z.holyBook('zafarnama-t-bk', 540, G, 1),
  kalgi: Z.kalgi('zafarnama-t-kl', 540, G, 1),
  mudWall: Z.mudWall('zafarnama-t-mw', 540, G, 700, 300),
  hillock: Z.hillock('zafarnama-t-hl', 0, 800, G - 200, G).svg,
  skyline: Z.skyline('zafarnama-t-sk', { x: 540, y: G, k: 1 }),
  longShadow: Z.longShadow('zafarnama-t-ls', 540, G, 600),
  dais: Z.dais('zafarnama-t-ds', 540, G, 620, 3, 30).svg,
  cushion: Z.cushion('zafarnama-t-cu', 540, G, 300),
  hallArches: Z.hallArches('zafarnama-t-ha'),
  lampStand: Z.lampStand('zafarnama-t-lp', 540, G, 1),
  bird: Z.bird('zafarnama-t-bd', 540, G, 1),
  arrowFly: Z.arrowFly('zafarnama-t-ar', 540, G, 1, 0),
  letterCase: Z.letterCase('zafarnama-t-lc', 540, G, 1, 0),
};

test('every drawing is markup with no NaN or undefined and ids that start with zafarnama- and are unique', () => {
  for (const [name, svg] of Object.entries(things)) {
    assert.equal(typeof svg, 'string', name);
    assert.ok(svg.length > 100, `${name} is not empty`);
    assert.ok(!/NaN|undefined|Infinity/.test(svg), `${name} has a bad number`);
    const all = ids(svg);
    assert.ok(all.every((i) => i.startsWith('zafarnama-')), `${name}: ${all.filter((i) => !i.startsWith('zafarnama-'))}`);
    assert.equal(new Set(all).size, all.length, `${name} repeats an id`);
  }
});

test('the drawing hooks the scene animates exist', () => {
  assert.ok(things.scrollSheet.includes('zafarnama-t-sc-l0') && things.scrollSheet.includes('zafarnama-t-sc-hd1') && things.scrollSheet.includes('zafarnama-t-sc-gll') && things.scrollSheet.includes('zafarnama-t-sc-ttl'));
  assert.ok(things.waxSeal.includes('zafarnama-t-sl-a') && things.waxSeal.includes('zafarnama-t-sl-b'), 'the seal breaks in two halves');
  assert.ok(things.kalgi.includes('zafarnama-t-kl-gl'));
  assert.ok(things.skyline.includes('zafarnama-t-sk-w15'), 'sixteen lit windows to put out');
  assert.ok(things.tentRoom.includes('zafarnama-t-tr-dl') && things.tentRoom.includes('zafarnama-t-tr-dr'), 'two drapes that sway');
});

const cfg = existsSync('E:/video automation/kit/env.json') ? JSON.parse(readFileSync('E:/video automation/kit/env.json', 'utf8')) : {};
const chrome = process.env.VP_CHROME || cfg.chrome;
let browser = null, page = null;
if (chrome) {
  const { default: puppeteer } = await import('file:///E:/video%20automation/kit/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js');
  browser = await puppeteer.launch({ executablePath: chrome, headless: 'shell', args: ['--no-sandbox'] });
  page = await browser.newPage();
}
after(async () => { if (browser) await browser.close(); });
const box = async (svg) => {
  await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="5000" viewBox="-900 -1500 3000 5000"><g id="probe">${svg}</g></svg>`);
  return page.evaluate(() => { const b = document.getElementById('probe').getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height, bottom: b.y + b.height }; });
};

test('what stands has its base on the ground line (within its contact shadow)', { skip: !chrome && 'no Chrome in kit/env.json' }, async () => {
  for (const [name, lo, hi] of [['lowTable', 0, 36], ['holyBook', -2, 22], ['mudWall', 0, 36], ['dais', 0, 24], ['cushion', 0, 18], ['lampStand', 0, 14], ['skyline', -2, 6], ['bird', -30, 10]]) {
    const b = await box(things[name]);
    if (name === 'bird') continue;                       // a bird is in the air
    assert.ok(b.bottom >= G + lo && b.bottom <= G + hi, `${name}: base at ${b.bottom}, ground ${G}`);
  }
});

test('sizes fit FIG(): a low table under a man, a brass lamp about a man and a quarter, a wall a little over a man, three steps', { skip: !chrome && 'no Chrome in kit/env.json' }, async () => {
  const man = FIG('man', 1) * 620;                     // a man at k = 1, px
  const tb = await box(things.lowTable), lp = await box(things.lampStand), mw = await box(things.mudWall), ds = await box(things.dais);
  assert.ok(tb.h > 130 && tb.h < man * 1.1, `table is ${tb.h}px, a man ${man}px`);
  // the box holds the 170 px glow disc around the flame: the brass body alone is 338 px, 1.27 men at the same k
  assert.ok(lp.h / man > 1.5 && lp.h / man < 2.2, `lamp with its glow ${lp.h}px against a man ${man}px`);
  assert.ok(mw.h > 330 && mw.h < 400, `wall ${mw.h}px (300 plus parapet and shadow)`);
  assert.ok(ds.h > 80 && ds.h < 130, `three steps are ${ds.h}px`);
});
