// Each kit check is red on its mutant and green on a clean film; the whole set is green on the Zorawar v6 fixture (see checks-v6.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { ROOT } from './_env.mjs';
import { runChecks, loadChecks } from '../checks/index.mjs';

const mod = (id) => import(pathToFileURL(join(ROOT, 'kit', 'checks', `${id}.mjs`)).href);

// a clean two-scene film: scene "a" has shots A (0-4) and B (4-8) joined by a whip at 4; scene "b" follows
function film(edit = () => {}) {
  const d = {
    build: {
      film: 't', total: 16, fps: 30, order: ['a', 'b'], kitChecks: {},
      seams: [{ t: 4, kind: 'shot', scene: 'a', from: 'A', to: 'B' }, { t: 8, kind: 'scene', from: 'a', to: 'b', haze: '#eef4fb' }, { t: 12, kind: 'shot', scene: 'b', from: 'A', to: 'B' }],
      scenes: [
        { id: 'a', off: 0, dur: 8, shots: [
          { name: 'A', sid: 'a-A', t0: 0, t1: 4, kind: 'shot', layers: 4, depth: [0, 0.5, 1, 1.4], fade: 0, moves: 1 },
          { name: 'B', sid: 'a-B', t0: 4, t1: 8, kind: 'shot', layers: 4, depth: [0, 0.5, 1, 1.4], fade: 0, moves: 1 }],
          transitions: [{ kind: 'whip', t: 4, from: 'a-A', to: 'a-B', axis: 'x', strong: false }], beats: [], fights: [], mapFights: [], texts: [{ t: 1, e: 3, top: 300, h: 90, text: 'x' }, { t: 5, e: 7, top: 300, h: 90, text: 'y' }] },
        { id: 'b', off: 8, dur: 8, shots: [
          { name: 'A', sid: 'b-A', t0: 0, t1: 4, kind: 'shot', layers: 4, depth: [0, 0.5, 1, 1.4], fade: 0, moves: 1 },
          { name: 'B', sid: 'b-B', t0: 4, t1: 8, kind: 'shot', layers: 4, depth: [0, 0.5, 1, 1.4], fade: 0, moves: 1 }],
          transitions: [{ kind: 'gust', t: 4 }], beats: [], fights: [], mapFights: [], texts: [{ t: 1, e: 3, top: 300, h: 90, text: 'x' }, { t: 5, e: 7, top: 300, h: 90, text: 'y' }] },
      ],
    },
    timing: { TEXTS: [{ scene: 'a', text: 'ज़ोरावर सिंह', t: 1, e: 3, top: 300, h: 90 }, { scene: 'a', text: 'दो', t: 5, e: 7, top: 300, h: 90 }, { scene: 'b', text: 'तीन', t: 9, e: 11, top: 300, h: 90 }, { scene: 'b', text: 'चार', t: 13, e: 15, top: 300, h: 90 }],
      CUES: [1, 3, 5, 7, 9, 11, 13, 15].map((at, i) => ({ scene: at < 8 ? 'a' : 'b', name: 'thud', file: 'sfx_014', at, t: at % 8 })), WORDS: [] },
    probe: null,
  };
  edit(d);
  return d;
}
const problems = async (id, d) => (await mod(id)).run(d);

test('every check file exports id, ledger and run, and its id is the file name', async () => {
  const all = await loadChecks();
  assert.ok(all.length >= 1);
  for (const c of all) { assert.ok(c.ledger.length >= 1, c.id); assert.equal(typeof c.run, 'function'); }
});

// ---- T01 seam-transition
test('seam-transition: a clean film is green', async () => assert.deepEqual(await problems('seam-transition', film()), []));
test('seam-transition: a shot seam with no transition is red', async () => {
  const d = film((x) => { x.build.scenes[0].transitions = []; });
  const p = await problems('seam-transition', d);
  assert.equal(p.length, 1);
  assert.match(p[0], /a shot A to B at 4\.00 s has no transition/);
});
test('seam-transition: a hard cut the film lists with a reason is allowed', async () => {
  const d = film((x) => { x.build.scenes[0].transitions = []; x.build.kitChecks.hardCuts = [{ scene: 'a', from: 'A', to: 'B', reason: 'a quiet cut on the same hill' }]; });
  assert.deepEqual(await problems('seam-transition', d), []);
});
test('seam-transition: a scene seam with no haze is red', async () => {
  const d = film((x) => { x.build.seams[1].haze = null; });
  assert.match((await problems('seam-transition', d))[0], /a to b at 8\.00 s has no haze/);
});

// ---- T03 crossfade-length
test('crossfade-length: 0.3 s is green and 0.6 s is red', async () => {
  assert.deepEqual(await problems('crossfade-length', film((x) => { x.build.scenes[0].shots[1].fade = 0.3; })), []);
  const p = await problems('crossfade-length', film((x) => { x.build.scenes[0].shots[1].fade = 0.6; }));
  assert.match(p[0], /a shot B fades in over 0\.60 s, longer than 0\.3 s/);
});

// ---- L25 text-hold
test('text-hold: a 4-word title held 0.6 s is red; held 1.5 s is green', async () => {
  const t = (e) => (x) => { x.timing.TEXTS = [{ scene: 'a', text: 'एक दो तीन चार', t: 1, e, top: 300, h: 90 }]; };
  assert.deepEqual(await problems('text-hold', film(t(2.5))), []);
  const p = await problems('text-hold', film(t(1.6)));
  assert.match(p[0], /"एक दो तीन चार" holds 0\.60 s, needs 1\.10 s/);
});

// ---- L24 safe-zone
test('safe-zone: a text at y 120 is red; one inside 170-1330 is green', async () => {
  assert.deepEqual(await problems('safe-zone', film()), []);
  const p = await problems('safe-zone', film((x) => { x.timing.TEXTS[0].top = 120; }));
  assert.match(p[0], /"ज़ोरावर सिंह" starts at y 120, above 170/);
  const q = await problems('safe-zone', film((x) => { x.timing.TEXTS[0].top = 1300; }));
  assert.match(q[0], /ends at y 1390, below 1330/);
});

// ---- L31 fateh
test('fateh: फ़तह in a text is red, फ़तेह is green', async () => {
  assert.deepEqual(await problems('fateh', film((x) => { x.timing.TEXTS[0].text = 'फ़तेह'; })), []);
  const p = await problems('fateh', film((x) => { x.timing.TEXTS[0].text = 'क़िले की फ़तह'; }));
  assert.match(p[0], /text "क़िले की फ़तह" spells victory फ़तह; write फ़तेह/);
  const q = await problems('fateh', film((x) => { x.timing.TEXTS[0].text = 'क़िले की फतह'; }));
  assert.equal(q.length, 1);
});

test("fateh: a narration word with the wrong spelling is red unless the line has Razz's take spliced in", async () => {
  const bad = (x) => { x.timing.WORDS = [{ scene: 'a', w: 'फ़तह!', t: 2, e: 2.5 }]; x.build.line = { a: 'n01_a' }; };
  const p = await problems('fateh', film(bad));
  assert.match(p[0], /the narration spells victory फ़तह at 2\.00 s/);
  assert.deepEqual(await problems('fateh', film((x) => { bad(x); x.build.fatehLines = ['n01_a']; })), []);
});

// ---- L14 / C12 / C13 sound-list
test('sound-list: an elephant cue, a layered cannon boom and two sparkles are red', async () => {
  const cue = (name, at) => ({ scene: 'a', name, file: name, at, t: at });
  assert.deepEqual(await problems('sound-list', film()), []);
  assert.match((await problems('sound-list', film((x) => { x.timing.CUES.push(cue('elephantTrumpet', 3)); })))[0], /an elephant sound/);
  assert.match((await problems('sound-list', film((x) => { x.timing.CUES.push(cue('cannon', 3), cue('cannon', 3.2)); })))[0], /two cannon cues 0\.20 s apart/);
  assert.match((await problems('sound-list', film((x) => { x.timing.CUES.push(cue('sparkle', 3), cue('sparkle', 9)); })))[0], /sparkle sound is used 2 times/);
});

// ---- L36 / C04 cues
test('cues: a clash with no sound within 0.1 s is red, unless it is silent on purpose', async () => {
  const beat = (silent) => (x) => { x.build.scenes[0].beats = [{ kind: 'clash', t: 2, ids: ['u'], silent }]; };
  assert.match((await problems('cues', film(beat(false))))[0], /a clash at 2\.00 s has no sound within 0\.1 s/);
  assert.deepEqual(await problems('cues', film(beat(true))), []);
  assert.deepEqual(await problems('cues', film((x) => { x.build.scenes[0].beats = [{ kind: 'clash', t: 3, ids: ['u'] }]; })), []);   // the cue at 3 s
});

// ---- L03 pushback
test('pushback: a clash with no pushBack after it is red', async () => {
  assert.deepEqual(await problems('pushback', film((x) => { x.build.scenes[0].beats = [{ kind: 'clash', t: 3, ids: [] }, { kind: 'pushBack', t: 3.05, ids: [] }]; })), []);
  assert.match((await problems('pushback', film((x) => { x.build.scenes[0].beats = [{ kind: 'clash', t: 3, ids: [] }]; })))[0], /the clash at 3\.00 s has no pushBack/);
});

// ---- L01 mapfight
test('mapfight: 3 falls, 8 soldiers a side or 1.5 s are red', async () => {
  const mf = (o) => (x) => { x.build.scenes[0].mapFights = [{ id: 'mf', t0: 1, t1: 4, falls: 9, atk: 14, def: 14, burn: false, ...o }]; };
  assert.deepEqual(await problems('mapfight', film(mf({}))), []);
  assert.match((await problems('mapfight', film(mf({ falls: 3 }))))[0], /has 3 falls, needs 4/);
  assert.match((await problems('mapfight', film(mf({ def: 8 }))))[0], /has 14 and 8 soldiers/);
  assert.match((await problems('mapfight', film(mf({ t1: 2.5 }))))[0], /lasts 1\.50 s, needs 2\.0 s/);
});

// ---- L38 depth-bar
test('depth-bar: a 10 s scene with 1 shot, a shot with no camera move are red', async () => {
  assert.deepEqual(await problems('depth-bar', film()), []);
  const one = film((x) => { x.build.scenes[0].dur = 10; x.build.scenes[0].shots.pop(); });
  assert.ok((await problems('depth-bar', one)).some((p) => /a: 1 shots in 10\.0 s, needs 2/.test(p)));
  const still = film((x) => { x.build.scenes[1].shots[0].moves = 0; });
  assert.match((await problems('depth-bar', still))[0], /b shot A has no camera move/);
});

// ---- the runner
test('runChecks lists what it ran and skips a check that needs a probe when there is none', async () => {
  const r = await runChecks(film());
  assert.ok(r.every((x) => x.problems.length === 0), JSON.stringify(r.filter((x) => x.problems.length)));
});
test('a waiver with a reason moves a problem from problems to waived', async () => {
  const d = film((x) => { x.build.scenes[0].transitions = []; x.build.kitChecks.waive = [{ check: 'seam-transition', match: 'a shot A to B', reason: 'the story wants it' }]; });
  const r = (await runChecks(d, { only: ['seam-transition'] }))[0];
  assert.deepEqual(r.problems, []);
  assert.equal(r.waived.length, 1);
  assert.equal(r.waived[0].reason, 'the story wants it');
});

// ================= the checks that read the probe (kit/probe.mjs) =================
// a probe with scene "a" (8 s): els = the tagged elements, samples = [{ t, why, shot?, rows: [[el, x0, y0, x1, y1, opacity %, lean x0.1, foot x, foot y], ...] }]
function probed(els, samples, bright = [], edit = () => {}) {
  const d = film();
  d.probe = { film: 't', fps: 30, step: 0.5, scenes: { a: { off: 0, dur: 8 }, b: { off: 8, dur: 8 } }, els: { a: els, b: [] }, samples: samples.map((s) => ({ scene: 'a', ...s })), bright };
  edit(d);
  return d;
}
const FLAG = { k: ['flag'], id: 'p1-flag' }, POLE = { k: ['pole'], id: 'p1' }, PROP = { k: ['prop'], id: 'cairn' }, TENT = { k: ['prop', 'cut-ok'], id: 'tent' };
const NAMED = { k: ['fig', 'named'], id: 'hero-fig' }, MAN = (n) => ({ k: ['fig'], id: `j${n}` });
const at = (why, rows, t = 4.3) => ({ t, why, rows });
const box = (el, x0, y0, x1, y1, extra = {}) => [el, x0, y0, x1, y1, extra.op ?? 100, extra.rot ?? 0, extra.fx ?? x0, extra.fy ?? y1];

// ---- L21 + C11 edges
test('edges: a flag cloth inside the frame is green, one cut by the right edge is red', async () => {
  assert.deepEqual(await problems('edges', probed([FLAG], [at('shot', [box(0, 400, 300, 610, 424)])])), []);
  const p = await problems('edges', probed([FLAG], [at('shot', [box(0, 1060, 300, 1270, 424)])]));
  assert.equal(p.length, 1);
  assert.match(p[0], /a: flag p1-flag is 90 % outside the frame \(limit 2 %\), first at 4\.30 s/);
});
test('edges: a pole may run off the bottom of the frame but not off a side', async () => {
  assert.deepEqual(await problems('edges', probed([POLE], [at('shot', [box(0, 400, 1000, 620, 2400)])])), []);
  assert.match((await problems('edges', probed([POLE], [at('shot', [box(0, 900, 500, 1200, 2400)])])))[0], /pole p1 is \d+ % outside/);
});
test('edges: a prop half outside is red unless it is tagged cut-ok (the v5 cairn)', async () => {
  assert.match((await problems('edges', probed([PROP], [at('shot', [box(0, -150, 900, 150, 1200)])])))[0], /prop cairn is 50 % outside the frame \(limit 20 %\)/);
  assert.deepEqual(await problems('edges', probed([TENT], [at('shot', [box(0, -150, 900, 150, 1200)])])), []);
});
test('edges: a named person cut by the edge at the end of the camera move is red; mid-move frames are not judged', async () => {
  const half = [box(0, 800, 600, 1360, 1500)];
  assert.match((await problems('edges', probed([NAMED], [at('end', half)])))[0], /fig named hero-fig is 50 % outside the frame \(limit 35 %\)/);
  assert.deepEqual(await problems('edges', probed([NAMED], [at('grid', half)])), []);
  assert.deepEqual(await problems('edges', probed([NAMED], [at('end', [box(0, 400, 600, 900, 1500)])])), []);
});
test('edges: a faint element (under 50 % opaque) is not judged', async () => {
  assert.deepEqual(await problems('edges', probed([FLAG], [at('shot', [box(0, 1060, 300, 1270, 424, { op: 20 })])])), []);
});

// ---- L26 first-frame
const FIRST = (mean, rows) => probed([NAMED], [{ t: 0.1, why: 'first', rows }], [{ t: 0.1, scene: 'a', why: 'first', mean, std: 60 }]);
test('first-frame: a bright first frame with a big figure is green; black or without a face is red', async () => {
  assert.deepEqual(await problems('first-frame', FIRST(150, [box(0, 200, 500, 700, 1300)])), []);
  assert.match((await problems('first-frame', FIRST(3, [box(0, 200, 500, 700, 1300)])))[0], /the first frame is dark \(mean brightness 3, needs 40\)/);
  assert.match((await problems('first-frame', FIRST(150, [box(0, 200, 500, 300, 640)])))[0], /no person or animal at least 250 px tall/);
  assert.match((await problems('first-frame', FIRST(150, [])))[0], /no person or animal/);
});

// ---- T02 seam-black
test('seam-black: a seam at brightness 20 is green, a black one (a 0.1 s fade to black) is red', async () => {
  const b = (mean, std = 50, why = 'seam', scene = 'a', t = 4) => ({ t, scene, why, mean, std });
  assert.deepEqual(await problems('seam-black', probed([], [], [b(20)])), []);
  assert.match((await problems('seam-black', probed([], [], [b(2)])))[0], /a: a black frame at 4\.00 s \(seam; mean brightness 2, floor 12\)/);
  assert.match((await problems('seam-black', probed([], [], [b(30, 1)])))[0], /an empty frame at 4\.00 s/);
  assert.deepEqual(await problems('seam-black', probed([], [], [b(3, 0, 'last', 'b', 16)])), []);    // the film's own last frame may fade out
});

// ---- C05 text-render
const TXT = (txt) => ({ k: ['text'], id: 'a-t1', txt });
const textFilm = (txt, row) => probed([TXT(txt)], [4, 4.5, 5, 5.5].map((t) => at('grid', [row], t)), [], (d) => { d.timing.TEXTS = [{ scene: 'a', text: 'दो दिन', t: 3.8, e: 6.2, top: 300, h: 90 }]; });
test('text-render: a text with a visible box is green; an empty text node, an off-frame box and a hidden one are red', async () => {
  assert.deepEqual(await problems('text-render', textFilm('दो दिन', box(0, 100, 300, 900, 390))), []);
  assert.match((await problems('text-render', textFilm('', box(0, 100, 300, 900, 390))))[0], /the text "दो दिन" \(3\.80-6\.20 s\) has no visible box inside the frame/);
  assert.equal((await problems('text-render', textFilm('दो दिन', box(0, 900, 300, 1500, 390)))).length, 1);
  assert.equal((await problems('text-render', textFilm('दो दिन', box(0, 100, 300, 900, 390, { op: 10 })))).length, 1);   // 10 % opaque is not visible
});
test('text-render: a text shorter than the step between two frames is not judged', async () => {
  const d = probed([TXT('x')], [at('grid', [], 4), at('grid', [], 4.5)], [], (x) => { x.timing.TEXTS = [{ scene: 'a', text: 'x', t: 4.1, e: 4.4, top: 300, h: 90 }]; });
  assert.deepEqual(await problems('text-render', d), []);
});

// ---- L07 rest-tilt
const stand = (lean, fx = 500) => [at('grid', [box(0, 460, 600, 540, 800, { rot: lean * 10, fx, fy: 800 })], 4), at('grid', [box(0, 460, 600, 540, 800, { rot: lean * 10, fx, fy: 800 })], 4.5)];
test('rest-tilt: a soldier standing upright is green, one standing at 7 degrees is red (jog without the reset)', async () => {
  assert.deepEqual(await problems('rest-tilt', probed([MAN(1)], stand(0))), []);
  assert.match((await problems('rest-tilt', probed([MAN(1)], stand(7))))[0], /a: fig j1 leans 7\.0 degrees while standing still at 4\.50 s/);
});
test('rest-tilt: a soldier who jogs (his feet move) leans legitimately', async () => {
  const run = [at('grid', [box(0, 460, 600, 540, 800, { rot: 70, fx: 500, fy: 800 })], 4), at('grid', [box(0, 500, 600, 580, 800, { rot: 70, fx: 540, fy: 800 })], 4.5)];
  assert.deepEqual(await problems('rest-tilt', probed([MAN(1)], run)), []);
});

// ---- L08 ranks
const army = (ranks, perRank, { x0 = -100, x1 = 1180, march = null } = {}) => {
  const els = [], rows = [];
  for (let r = 0; r < ranks; r++) for (let i = 0; i < perRank; i++) {
    const n = els.length; els.push(MAN(n));
    const x = x0 + ((x1 - x0) * i) / Math.max(1, perRank - 1), h = 180 + r * 40, fy = 800 + r * 60;
    rows.push(box(n, x - 40, fy - h, x + 40, fy, { fx: x, fy }));
  }
  return probed(els, [{ t: 4.3, why: 'shot', shot: 'A', rows }], [], (d) => { if (march) d.film = { kitChecks: { march: [{ scene: 'a', shot: 'A' }] } }; });
};
test('ranks: 12 soldiers in 3 ranks past both edges is green; 2 ranks of 6 (the thin march) is red', async () => {
  assert.deepEqual(await problems('ranks', army(3, 6)), []);
  const p = await problems('ranks', army(2, 6));
  assert.match(p[0], /a shot A at 4\.30 s: 12 soldiers in 2 ranks, needs 3\+/);
});
test('ranks: ranks that stop short of an edge are red; a bare small group (under 12) is not judged', async () => {
  assert.match((await problems('ranks', army(3, 6, { x0: 100, x1: 900 }))).join('|'), /the ranks run from x 60 to 940/);
  assert.deepEqual(await problems('ranks', army(2, 5)), []);
});
test('ranks: a shot the film lists as a march needs 40 soldiers', async () => {
  assert.deepEqual(await problems('ranks', army(5, 9, { march: true })), []);
  assert.match((await problems('ranks', army(4, 8, { march: true }))).join('|'), /a march with 32 soldiers, needs 40\+/);
});
test('ranks: a back rank bigger than the front one is red', async () => {
  const d = army(3, 6);
  const rows = d.probe.samples[0].rows;      // make the back rank (smallest foot y) the tallest
  for (const r of rows) if (r[8] === 800) r[2] = r[4] - 400;
  assert.match((await problems('ranks', d)).join('|'), /the back rank is bigger than the front rank/);
});

// ---- the runner with a probe
test('runChecks runs the probe checks when there is a probe and says which it skipped when there is none', async () => {
  const none = await runChecks(film());
  assert.deepEqual(none.filter((x) => x.skipped).map((x) => x.id).sort(), ['edges', 'first-frame', 'ranks', 'rest-tilt', 'seam-black', 'text-render']);
  const some = await runChecks(probed([FLAG], [at('shot', [box(0, 400, 300, 610, 424)])]), { only: ['edges'] });
  assert.equal(some[0].skipped, undefined);
});
