// kit/tools/draw_block.mjs draws a block alone from the arguments of its first call in a film. A person stands on the ground it is given.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { kitEnv, ROOT } from './_env.mjs';

const KIT = join(ROOT, 'kit');
const USAGE = JSON.parse(readFileSync(join(KIT, 'blocks', 'usage-zorawar.json'), 'utf8'));
const tmp = mkdtempSync(join(kitEnv().TMP, 'draw-'));
after(() => { try { rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ } });

const ids = ['jawan', 'hillFort', 'pennant', 'sky'];
const r = spawnSync(process.execPath, [join(KIT, 'tools', 'draw_block.mjs'), join(KIT, 'blocks.json'), join(KIT, 'blocks', 'usage-zorawar.json'), tmp, ...ids], { encoding: 'utf8', env: kitEnv(), cwd: ROOT });
const rep = existsSync(join(tmp, 'report.json')) ? JSON.parse(readFileSync(join(tmp, 'report.json'), 'utf8')) : null;

test('the tool ran and wrote a picture and a report for each block asked for', () => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const id of ids) {
    assert.ok(existsSync(join(tmp, `${id}.png`)), `${id}.png`);
    assert.ok(statSync(join(tmp, `${id}.png`)).size > 3000, `${id}.png is not empty`);
    assert.ok(rep[id] && rep[id].problems.length === 0, `${id}: ${rep[id] && rep[id].problems}`);
  }
});

test('a drawn block has a bounding box inside the frame', () => {
  for (const id of ids) {
    const b = rep[id].bbox;
    assert.ok(b.width > 20 && b.height > 20, `${id} has size`);
    assert.ok(b.x > -2000 && b.x + b.width < 3000, `${id} x`);
  }
});

test('a person stands on the ground it is given: the feet are at y within the contact shadow', () => {
  const y = USAGE.blocks.jawan.args[2];
  const b = rep.jawan.bbox;
  assert.ok(b.y + b.height >= y - 6 && b.y + b.height <= y + 40, `feet at ${y}, drawing ends at ${b.y + b.height}`);
});

test('a block that needs a Scene is skipped with a reason, not drawn wrong', () => {
  const r2 = spawnSync(process.execPath, [join(KIT, 'tools', 'draw_block.mjs'), join(KIT, 'blocks.json'), join(KIT, 'blocks', 'usage-zorawar.json'), tmp, 'whip'], { encoding: 'utf8', env: kitEnv(), cwd: ROOT });
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  const rep2 = JSON.parse(readFileSync(join(tmp, 'report.json'), 'utf8'));
  assert.equal(rep2.whip.skipped, 'takes a Scene or a function: not a static drawing');
});

test('a block that returns text that is not markup (a camera transform) is skipped with a reason', () => {
  const r3 = spawnSync(process.execPath, [join(KIT, 'tools', 'draw_block.mjs'), join(KIT, 'blocks.json'), join(KIT, 'blocks', 'usage-zorawar.json'), tmp, 'camC'], { encoding: 'utf8', env: kitEnv(), cwd: ROOT });
  assert.equal(r3.status, 0, r3.stdout + r3.stderr);
  const rep3 = JSON.parse(readFileSync(join(tmp, 'report.json'), 'utf8'));
  assert.equal(rep3.camC.skipped, 'returns text that is not markup');
});

test('the report says how much of the picture is ink, so a blank drawing can be told from a drawn one', () => {
  assert.ok(rep.jawan.ink > 0.05, `jawan ink ${rep.jawan.ink}`);
  assert.ok(rep.sky.ink > 0.5, `sky ink ${rep.sky.ink}`);
});

test('a block the film draws off the left edge of the frame is moved into view for the picture', () => {
  const r4 = spawnSync(process.execPath, [join(KIT, 'tools', 'draw_block.mjs'), join(KIT, 'blocks.json'), join(KIT, 'blocks', 'usage-zorawar.json'), tmp, 'horse'], { encoding: 'utf8', env: kitEnv(), cwd: ROOT });
  assert.equal(r4.status, 0, r4.stdout + r4.stderr);
  const rep4 = JSON.parse(readFileSync(join(tmp, 'report.json'), 'utf8'));
  assert.ok(rep4.horse.bbox.x < 0, 'the report keeps where the film put it');
  assert.ok(rep4.horse.ink > 0.05, `horse ink ${rep4.horse.ink}`);
});
