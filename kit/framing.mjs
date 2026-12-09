// Where a landscape film looks. Reads the probe of the PORTRAIT build of the same film (probe.json: every tagged element's box on the
// portrait screen, sampled through every shot) and, for each shot, finds the people and props in it and the window of the portrait screen
// that holds them. build.mjs --frame landscape --framing <portrait project dir>/framing.json hands the result to the engine (frame.mjs viewWindow).
// Nothing is guessed from the scene code: only what the portrait film actually shows is used. A shot with no probe data gets the default.
//   node kit/framing.mjs <portrait project dir>     writes <dir>/framing.json and prints the window of every shot
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { FRAMES, viewWindow, DEFAULT_FOCUS } from './frame.mjs';
import { probeRows } from './checks/lib.mjs';

const SUBJECT = ['fig', 'prop', 'fort', 'flag', 'pole', 'board'];   // what the viewer must see; text, map units and fight markers are not subjects
const PORTRAIT = FRAMES.portrait;
const MARGIN = { w: 0.92, h: 0.9 };                                  // the subject may fill at most this much of the window

/** Union box of the subjects of one shot, clipped to the portrait picture, or null. Named people (the story's own figures) are used
 *  alone when the shot has any: a crowd around them should not push them out of the middle. */
export function subjectBox(rows) {
  const keep = rows.filter((r) => r.op >= 0.5 && !r.k.includes('text') && !r.k.includes('mapfight') && SUBJECT.some((k) => r.k.includes(k)));
  const named = keep.filter((r) => r.k.includes('named'));
  const use = named.length ? named : keep;
  let box = null;
  for (const r of use) {
    const b = [Math.max(0, r.x0), Math.max(0, r.y0), Math.min(PORTRAIT.w, r.x1), Math.min(PORTRAIT.h, r.y1)];
    if (b[2] - b[0] < 4 || b[3] - b[1] < 4) continue;
    box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b;
  }
  return box;
}

/** The window for one box in a frame: centred on the box, scaled down only when the box would not fit. */
export function focusFor(frame, box) {
  if (!box) return { ...viewWindow(frame, DEFAULT_FOCUS), why: 'default' };
  const [w, h] = [box[2] - box[0], box[3] - box[1]];
  const s = Math.min(1, (MARGIN.w * frame.w) / w, (MARGIN.h * frame.h) / h);
  return { ...viewWindow(frame, { px: (box[0] + box[2]) / 2, py: (box[1] + box[3]) / 2, s }), why: 'subjects' };
}

/** { "scene:shot": { px, py, s, why } } for every shot of the portrait build in `dir`. */
export function deriveFraming(dir, frame) {
  dir = resolve(dir);
  const build = JSON.parse(readFileSync(join(dir, 'build-data.json'), 'utf8'));
  const probe = existsSync(join(dir, 'probe.json')) ? JSON.parse(readFileSync(join(dir, 'probe.json'), 'utf8')) : null;
  const rows = new Map();   // "scene:shot" -> rows seen while that shot was on
  if (probe) {
    const window = new Map(build.scenes.flatMap((S) => S.shots.map((sh) => [`${S.id}:${sh.name}`, [S.off + sh.t0, S.off + sh.t1]])));
    for (const r of probeRows(probe)) {
      for (const [key, [a, b]] of window) {
        if (key.split(':')[0] === r.scene && r.t >= a - 0.001 && r.t < b - 0.001) { (rows.get(key) || rows.set(key, []).get(key)).push(r); }
      }
    }
  }
  const out = {};
  for (const S of build.scenes) for (const sh of S.shots) out[`${S.id}:${sh.name}`] = focusFor(frame, subjectBox(rows.get(`${S.id}:${sh.name}`) || []));
  return out;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const dir = process.argv[2];
  if (!dir || !existsSync(join(resolve(dir), 'build-data.json'))) { console.error('usage: node kit/framing.mjs <portrait project dir>  (build it with --probe first)'); process.exit(2); }
  const framing = deriveFraming(dir, FRAMES.landscape);
  writeFileSync(join(resolve(dir), 'framing.json'), JSON.stringify(framing, null, 1) + '\n');
  for (const [k, v] of Object.entries(framing)) console.log(k.padEnd(18), `centre ${v.px},${v.py}  scale ${v.s}  (${v.why})`);
}
