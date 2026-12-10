// The blocks ported from the Nalwa v5 and Akali v9 films (kit/cast.mjs, kit/akali/, kit/nalwa/props.mjs, the new palettes and headwear in rig.mjs):
// each one draws alone without a NaN, a person stands on the ground line it is given, and heights agree with the kit's height table.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { kitEnv, ROOT } from './_env.mjs';
import { RIG } from '../rig.mjs';

const KIT = join(ROOT, 'kit');
const ARGS = JSON.parse(readFileSync(join(KIT, 'blocks', 'draw-args.json'), 'utf8')).blocks;
const BLOCKS = JSON.parse(readFileSync(join(KIT, 'blocks.json'), 'utf8')).blocks;
const tmp = mkdtempSync(join(kitEnv().TMP, 'ported-'));
after(() => { try { rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ } });

const ids = Object.keys(ARGS);
const r = spawnSync(process.execPath, [join(KIT, 'tools', 'draw_block.mjs'), join(KIT, 'blocks.json'), join(KIT, 'blocks', 'draw-args.json'), tmp, ...ids], { encoding: 'utf8', env: kitEnv(), cwd: ROOT, timeout: 280000 });
const rep = existsSync(join(tmp, 'report.json')) ? JSON.parse(readFileSync(join(tmp, 'report.json'), 'utf8')) : {};

// toon() people: the kit's rig, feet at Y. Akali's own puppets (person()) are a different rig with a different height.
const TOON = ['hariSinghNalwa', 'youngNalwa', 'ranjitSingh', 'akbarKhan', 'azimKhan', 'mahanSingh', 'ghazi', 'afghanMother'];
const AKALI_PEOPLE = ['akaliPhulaSingh', 'youngPhula', 'nainaSingh', 'nihangSikh', 'sherSingh', 'naluaInAkali'];
const GROUND = 1500;
const HIDDEN_AT_REST = ['nalwaSwordsMark', 'hariSinghiRupee'];   // appears when its timeline reveals it (opacity 0 in the markup), so a still picture is blank

test('every ported block has a block entry, a card draw-args entry and draws without a NaN', () => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const id of ids) {
    assert.ok(BLOCKS[id], `${id} is a block in kit/blocks.json`);
    assert.ok(rep[id], `${id} has a report`);
    assert.deepEqual(rep[id].problems, [], `${id}: ${rep[id].problems}`);
    assert.ok(rep[id].bbox && rep[id].bbox.width > 10 && rep[id].bbox.height > 10, `${id} has size`);
    if (!HIDDEN_AT_REST.includes(id)) assert.ok(rep[id].ink > 0.01, `${id} is not a blank picture (ink ${rep[id].ink})`);
  }
});

test('a toon person stands with the feet on the ground line (inside the contact shadow)', () => {
  for (const id of TOON) {
    const b = rep[id].bbox, bottom = b.y + b.height;
    assert.ok(bottom >= GROUND - 4 && bottom <= GROUND + 40, `${id}: feet at ${GROUND}, drawing ends at ${bottom}`);
  }
});

test('a toon person is as tall as the kit says: skull 620, plus the headgear up to about 830', () => {
  for (const id of TOON) {
    const h = rep[id].bbox.height;
    assert.ok(h >= RIG.toonH - 10 && h <= 900, `${id}: ${h} tall at scale 1 (drawn at rest)`);
  }
});

test("Akali's people stand on the ground line too, and are taller than a jawan and shorter than the temple", () => {
  for (const id of AKALI_PEOPLE) {
    const b = rep[id].bbox, bottom = b.y + b.height;
    assert.ok(bottom >= GROUND - 40 && bottom <= GROUND + 40, `${id}: feet at ${GROUND}, drawing ends at ${bottom}`);
    assert.ok(b.height > 380 && b.height < 1000, `${id}: ${b.height} tall`);   // Akali ji with his dumala and plume is the tallest
  }
});

test('buildings and props are not larger than a vertical frame by more than their own scene width', () => {
  for (const id of ['akalTakht', 'harmandirSahib', 'akaliFort', 'akaliHillFort', 'fortJamrud']) {
    const b = rep[id].bbox;
    assert.ok(b.width < 1500 && b.height < 1300, `${id}: ${b.width} x ${b.height}`);
    assert.ok(b.y + b.height >= GROUND - 60 && b.y + b.height <= GROUND + 80, `${id}: base at ${GROUND}, drawing ends at ${b.y + b.height}`);
  }
});

test('the Nalwa palettes carry the look of the film: plumes, grey beard and armour on Nalwa, a closed eye on Ranjit Singh', () => {
  const out = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { hariSinghNalwa, youngNalwa } from './kit/characters/hari-singh-nalwa/index.mjs';
    import { ranjitSingh } from './kit/characters/ranjit-singh/index.mjs';
    const a = hariSinghNalwa('n', 0, 0, 1), b = ranjitSingh('r', 0, 0, 1), c = youngNalwa('y', 0, 0, 1);
    console.log(JSON.stringify({ armor: a.includes('id="n-armor"'), plumes: (a.match(/#1a1210/g) || []).length >= 3, grey: a.includes('#8a8078'), oneEye: b.includes('translate(27,-530) scale(1.15)"><path d="M-19,-2'), young: c.includes('opacity="0.9"') }));
  `], { encoding: 'utf8', env: kitEnv(), cwd: ROOT });
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(JSON.parse(out.stdout.trim()), { armor: true, plumes: true, grey: true, oneEye: true, young: true });
});
