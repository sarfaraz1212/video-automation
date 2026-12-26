// The film build. Generalised from Zorawar v6's gen-v6/build.mjs: every constant of the film comes from <film dir>/film.json,
// the scenes from <film dir>/scenes.mjs (one SCENES() function) or <film dir>/scenes/<id>.mjs (one default function each).
// Timing comes from the voice clips themselves (film.mjs); nothing is time-stretched.
//
//   node kit/build.mjs <film dir> [--out <project dir>] [--only id,id] [--probe] [--frame landscape [--framing <framing.json>]]
//                                                                                         (default out: <film dir>/project)
//
// --frame landscape builds the same film for 1920x1080: the scenes are authored once for the portrait picture and each shot looks at it through a window
// (kit/frame.mjs). --framing is the per-shot windows from `node kit/framing.mjs <portrait project>`; without it every shot uses the default window.
//
// --only builds those scenes alone, on the film's own clock; the checks that need the whole film are left to the whole build.
//
// <film dir> holds film.json, narration/{words,lines}.json, voice/<line id>.mp3, and the scenes.
// The output is a HyperFrames project: index.html, compositions/<scene>.html, assets/, timing.json, build-report.json.
import { writeFileSync, readdirSync, unlinkSync, readFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { r2, r3 } from './rig.mjs';
import { build, Scene, configure } from './engine.mjs';
import { frameOf } from './frame.mjs';
import { loadFilm, timing } from './film.mjs';
import { SFX, SFX_DUCK, BURST } from './sfx-table.mjs';
import { runChecks } from './checks/index.mjs';

const KIT = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const VALUED = ['--out', '--only', '--frame', '--framing'];
const value = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const FILM_DIR = resolve(args.find((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1])) || '.');
const OUT = resolve(value('--out') || join(FILM_DIR, 'project'));
const FRAME = frameOf(value('--frame') || 'portrait');
const FRAMING = value('--framing') ? JSON.parse(readFileSync(resolve(value('--framing')), 'utf8')) : null;
configure({ frame: FRAME.name, framing: FRAMING });
const RIVERS = join(KIT, 'assets', 'rivers', 'ne_10m_rivers.geojson');   // Natural Earth 10 m rivers (public domain)
if (!existsSync(RIVERS)) throw new Error('missing river data: ' + RIVERS);

const film = loadFilm(FILM_DIR);
const { fps: FPS, total: TOTAL, lead: LEAD, order: ORDER, line: LINE } = film;
const ONLY = value('--only')?.split(',').filter(Boolean) || null;
for (const id of ONLY || []) if (!ORDER.includes(id)) throw new Error(`--only: the film has no scene ${id} (${ORDER.join(', ')})`);
const PICK = ONLY ? ORDER.filter((id) => ONLY.includes(id)) : ORDER;      // the scenes this build holds, in film order
mkdirSync(join(OUT, 'compositions'), { recursive: true });

// ---------------- timing ----------------
const { DUR, OFF, W, words, frames } = timing(film, FILM_DIR);
const sumFrames = ORDER.reduce((a, id) => a + frames[id], 0);
const sumDur = r3(ORDER.reduce((a, id) => a + DUR[id], 0));
if (sumFrames !== TOTAL * FPS || Math.abs(sumDur - TOTAL) > 0.0005) throw new Error(`film is ${sumDur}s / ${sumFrames} frames, must be ${TOTAL}.000s / ${TOTAL * FPS}`);

// ---------------- voice ----------------
const NARR = JSON.parse(readFileSync(join(FILM_DIR, 'narration', 'lines.json'), 'utf8'));
const VOICE_LUFS = film.voiceLufs;
const VOICE = PICK.map((scene) => {
  const id = LINE[scene];
  if (!NARR.lines.some((l) => l.id === id)) throw new Error('lines.json has no ' + id);
  const f = join(FILM_DIR, 'voice', `${id}.mp3`);
  if (!existsSync(f)) throw new Error('missing voice clip ' + f);
  const len = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
  if (Math.abs(len - words[id].dur) > 0.1) throw new Error(`${id}: clip is ${len}s but words.json says ${words[id].dur}s; run film_words.py again`);
  if (LEAD + len > DUR[scene] - 0.25) throw new Error(`${id} does not fit ${scene} (${DUR[scene]}s)`);
  const log = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const m = [...log.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  const gain = m ? r2(Math.min(2, Math.pow(10, (VOICE_LUFS - Number(m[1])) / 20))) : 1;
  return { id, scene, gain, file: `${id}.mp3`, start: r3(OFF[scene] + LEAD), len: r3(len) };
});

// ---------------- sound ----------------
const CUES = [];
// film.json "sfx": a film's own sounds, {name: [file, peak, length]}, files in <film>/sfx/. A kit name is replaced for that film only.
const OWN = film.sfx || {}, TABLE = { ...SFX, ...OWN };
function sfx(S, name, t, vol, o = {}) {
  if (!TABLE[name]) throw new Error('unknown sound ' + name);
  if (t < 0 && t > -0.5) t = 0;   // a cue a fraction before its word, in a scene whose voice starts early
  if (!(t >= -0.001 && t < S.dur)) throw new Error(`sound ${name} at ${t}s is outside scene ${S.id} (${S.dur}s)`);
  const at = OFF[S.id] + t;
  const [file, peak, dur] = TABLE[name];
  // a short drum or yell burst starts just before the file's strong hit; without this its first seconds played, ~7 s early
  if (BURST[name] !== undefined && !OWN[name] && o.len && o.from === undefined) o = { ...o, from: BURST[name], fin: o.fin ?? 0.08 };
  let start = at + 1 / 30 - (peak - (o.from || 0)), mediaStart = o.from || 0;
  if (start < 0) { mediaStart -= start; start = 0; }
  const len = Math.min(o.len || dur - mediaStart, dur - mediaStart, TOTAL - start);
  if (len <= 0.02) throw new Error(`sound ${name} in ${S.id} at ${t}s has no length`);
  CUES.push({ file, name, start: r3(start), mediaStart: r3(mediaStart), len: r3(len), vol, ...(o.full && { full: true }), fin: o.fin || 0, fout: o.fout || 0, scene: S.id, t: r2(t) });
}

// ---------------- build the scenes ----------------
const scenes = [];
const open = (id) => { const S = new Scene(id, DUR[id]); S.sfx = (name, t, vol, o) => sfx(S, name, t, vol, o); return [S, (word, nth) => W(id, word, nth)]; };
const ctx = { sfx, scenes, DUR, W, RIVERS, open, film, OFF };
const monolith = join(FILM_DIR, 'scenes.mjs');
if (existsSync(monolith)) {
  await (await import(pathToFileURL(monolith).href)).SCENES(ctx);
} else {
  for (const id of PICK) {
    const f = join(FILM_DIR, 'scenes', `${id}.mjs`);
    if (!existsSync(f)) throw new Error(`missing scene file ${f}`);
    const m = await import(pathToFileURL(f).href);
    const fn = m.default || m.scene;
    if (typeof fn !== 'function') throw new Error(`${f} has no default function`);
    await fn(ctx);
  }
}
// a film kept in one scenes.mjs makes every scene; with --only the others are dropped here, with their sounds
if (ONLY) {
  for (let i = scenes.length - 1; i >= 0; i--) if (!PICK.includes(scenes[i].id)) scenes.splice(i, 1);
  for (let i = CUES.length - 1; i >= 0; i--) if (!PICK.includes(CUES[i].scene)) CUES.splice(i, 1);
}
if (scenes.map((s) => s.id).join() !== PICK.join()) throw new Error('scene order differs from ORDER: ' + scenes.map((s) => s.id).join());
// colour haze at each scene boundary (both sides use the same colour so the change is seamless); the neighbours are the film's
scenes.forEach((S) => {
  const k = ORDER.indexOf(S.id);
  if (k > 0) S.hazeIn = film.haze[`${ORDER[k - 1]}|${S.id}`];
  if (k < ORDER.length - 1) S.hazeOut = film.haze[`${S.id}|${ORDER[k + 1]}`];
});

// ---------------- checks on the scene data ----------------
const problems = [];
// a scene must not hang on after its voice. Seconds from the line's last word to the cut (the ending is the film's closing hold
// and is checked by timing()).
for (const id of PICK.filter((s) => s !== ORDER.at(-1))) {
  const lastWord = words[LINE[id]].words.at(-1);
  const tail = r3(DUR[id] - LEAD - lastWord.e);
  const [lo, hi] = film.tailRange[id] || film.tailRange.default;
  if (tail < lo || tail > hi) problems.push(`${id}: the cut comes ${tail}s after the last word, outside ${lo}-${hi}s`);
}
const EXPECT_SHOTS = film.expectShots;
const BATTLE = film.battle;
for (const S of scenes) {
  if (EXPECT_SHOTS[S.id]) {
    const got = S.shotList.map((s) => s.name).join(' ');
    if (got !== EXPECT_SHOTS[S.id]) problems.push(`${S.id}: shots are "${got}", expected "${EXPECT_SHOTS[S.id]}"`);
    for (let i = 1; i < S.shotList.length; i++) if (Math.abs(S.shotList[i - 1].t1 - S.shotList[i].t0) > 0.005) problems.push(`${S.id}: shot ${S.shotList[i - 1].name} ends at ${S.shotList[i - 1].t1} but ${S.shotList[i].name} starts at ${S.shotList[i].t0}`);
  }
  // the battle beat: the board shows the contact and the push-back for at least `hold` s, then a ground fight of at least `fight` s
  // follows (men fall, a leader recoils, a camera punch-in with a blur; a fort or camp that fell burns behind).
  const order = S.shotList.slice().sort((a, b) => a.t0 - b.t0);
  const seen = new Set(), note = (m) => { if (!seen.has(m)) { seen.add(m); problems.push(m); } };
  for (const b of S.beats) {
    const sh = order.find((s) => s.kind !== 'fight' && b.ids.some((id) => s.html.includes(`id="${id}"`))) || order.find((s) => b.t >= s.t0 && b.t < s.t1);
    if (!sh) { note(`${S.id}: ${b.kind} at ${b.t}s is in no shot`); continue; }
    if (b.t < sh.t0 - 0.001 || b.t >= sh.t1) { note(`${S.id}: ${b.kind} at ${b.t}s happens when its board shot ${sh.name} (${sh.t0}-${sh.t1}) is not on screen`); continue; }
    // a fight ON the map (mapfight.mjs) stands in for the cut-away ground fight: the same map shot stays up past the
    // hold and the whole fight (hold + fight after the contact), and nothing cuts away from it
    const mf = S.mapFights.find((f) => f.t0 >= b.t - 0.7 && f.t0 <= b.t + 1.0);   // the soldiers run in for 0.5 s before they meet
    if (mf) {
      if (sh.t1 < mf.t1 - 0.001) note(`battle hold: ${S.id} board ${sh.name} goes off at ${sh.t1}s, before its map fight ${mf.id} ends at ${mf.t1}s`);
      if (r3(mf.t1 - b.t) < BATTLE.hold + BATTLE.fight - 0.001) note(`battle hold: ${S.id} map fight ${mf.id} ends only ${r3(mf.t1 - b.t)}s after the ${b.kind} at ${b.t}s (needs ${r3(BATTLE.hold + BATTLE.fight)}s)`);
      continue;
    }
    // the next shot to start after the contact (a shot that starts while the board is still up covers it)
    const next = order.filter((s) => s !== sh && s.t0 > b.t + 0.001)[0];
    const gone = next ? Math.min(sh.t1, next.t0) : sh.t1;
    const hold = r3(gone - b.t);
    if (hold < BATTLE.hold - 0.001) note(`battle hold: ${S.id} board ${sh.name}: ${b.kind} at ${b.t}s, board gone ${gone}s, held only ${hold}s (needs ${BATTLE.hold}s)`);
    if (!next || next.kind !== 'fight') note(`battle hold: ${S.id} board ${sh.name}: the ${b.kind} at ${b.t}s is not followed by a ground fight (next shot: ${next ? next.name : 'none'})`);
    else if (r3(next.t1 - next.t0) < BATTLE.fight - 0.001) note(`battle hold: ${S.id} fight ${next.name} is only ${r3(next.t1 - next.t0)}s (needs ${BATTLE.fight}s)`);
  }
  for (const f of S.fights) {
    const sh = order.find((s) => s.sid === f.sid);
    const miss = [f.falls < 2 && `${f.falls} fallen men (needs 2)`, !f.recoil && 'no recoil of the losing leader', !f.plain && !f.punch && 'no punch-in', !f.plain && !f.blur && 'no blur on the punch-in', f.burnNeeded && !f.burn && 'no burning fort or camp behind'].filter(Boolean);
    if (miss.length) problems.push(`battle hold: ${S.id} fight ${sh ? sh.name : f.sid}: ${miss.join(', ')}`);
  }
  for (const f of S.mapFights) {
    const miss = [f.falls < 4 && `${f.falls} fallen men (needs 4)`, f.atk < 10 && `${f.atk} Dogra soldiers (needs 10)`, f.def < 10 && `${f.def} enemy soldiers (needs 10)`].filter(Boolean);
    if (miss.length) problems.push(`battle hold: ${S.id} map fight ${f.id}: ${miss.join(', ')}`);
    for (const sh of order) if (sh.kind === 'fight' && sh.t0 < f.t1 && sh.t1 > f.t0) problems.push(`battle hold: ${S.id} shot ${sh.name} cuts away from the map fight ${f.id} (${f.t0}-${f.t1}s)`);
  }
  for (const sh of order) if (sh.kind === 'fight' && !S.fights.some((f) => f.sid === sh.sid)) problems.push(`battle hold: ${S.id} shot ${sh.name} is marked a fight but registered none`);
  const list = S.texts.slice().sort((a, b) => a.t - b.t);
  list.forEach((a, i) => {
    if (a.t < 0 || a.e > S.dur + 0.01 || a.e - a.t < 0.7) problems.push(`${S.id}: text "${a.text}" ${a.t.toFixed(2)}-${a.e.toFixed(2)} is too short or outside the scene (${S.dur})`);
    for (const b of list.slice(i + 1)) if (b.t < a.e - 0.05 && b.top < a.top + a.h && a.top < b.top + b.h) problems.push(`${S.id}: texts overlap: "${a.text}" (to ${a.e.toFixed(2)}) and "${b.text}" (from ${b.t.toFixed(2)})`);
  });
}

for (const f of readdirSync(join(OUT, 'compositions'))) if (f.endsWith('.html')) unlinkSync(join(OUT, 'compositions', f));
const hosts = [];
scenes.forEach((S, i) => {
  if (Math.abs(S.dur - DUR[S.id]) > 1e-6) throw new Error(`scene ${S.id} dur ${S.dur} != ${DUR[S.id]}`);
  const body = build(S, S.id === ORDER.at(-1));
  const ids = [...body.matchAll(/\sid="([^"$]+)"/g)].map((m) => m[1]);
  const dup = [...new Set(ids.filter((x, k) => ids.indexOf(x) !== k))];
  if (dup.length) problems.push(`${S.id}: duplicate ids ${dup.slice(0, 8).join(', ')} (${dup.length})`);
  const bad = body.match(/.{60}(NaN|undefined|\[object Object\]|Infinity).{40}/g);
  if (bad) problems.push(`${S.id}: bad value in markup: ${bad.slice(0, 3).join(' || ')}`);
  const neg = body.match(/duration: -[\d.]+|repeat: -[2-9]\d*|\}, -\d+\.?\d*\);|(?:show|hide)\('[^']+', -[\d.]+\)/g);
  if (neg) problems.push(`${S.id}: negative timing: ${neg.slice(0, 5).join(' | ')}`);
  writeFileSync(join(OUT, 'compositions', `${S.id}.html`), body);
  hosts.push(`      <div id="${S.id}" data-composition-id="${S.id}" data-composition-src="compositions/${S.id}.html" data-start="${OFF[S.id]}" data-duration="${DUR[S.id]}" data-track-index="1" data-track-kind="graphics" data-width="${FRAME.w}" data-height="${FRAME.h}"></div>`);
});

// ---------------- assets ----------------
for (const d of ['sfx', 'voice', 'fonts']) mkdirSync(join(OUT, 'assets', d), { recursive: true });
for (const [name, [file]] of Object.entries(TABLE)) {
  const src = OWN[name] ? join(FILM_DIR, 'sfx', `${file}.mp3`) : join(KIT, 'assets', 'sfx', `${file}.mp3`);
  if (!existsSync(src)) throw new Error(`missing sound file ${src}; run: python kit/tools/fetch_sfx.py`);
  copyFileSync(src, join(OUT, 'assets', 'sfx', `${file}.mp3`));
}
for (const f of ['Mukta-Deva.woff2', 'Inter-700.woff2', 'OFL-inter.txt']) copyFileSync(join(KIT, 'assets', 'fonts', f), join(OUT, 'assets', 'fonts', f));
for (const v of VOICE) copyFileSync(join(FILM_DIR, 'voice', v.file), join(OUT, 'assets', 'voice', v.file));
copyFileSync(join(KIT, 'template', 'hyperframes.json'), join(OUT, 'hyperframes.json'));
writeFileSync(join(OUT, 'package.json'), JSON.stringify(JSON.parse(readFileSync(join(KIT, 'template', 'package.json'), 'utf8')), null, 2).replace('"video-film"', JSON.stringify(film.id)) + '\n');
writeFileSync(join(OUT, 'meta.json'), JSON.stringify({ id: film.id, name: film.id, createdAt: film.createdAt || '2026-12-06T00:00:00.000Z' }, null, 2) + '\n');

hosts.push(...VOICE.map((v, i) => `      <audio id="vo${i}" class="clip" src="assets/voice/${v.file}" data-start="${v.start}" data-duration="${v.len}" data-volume="${v.gain}" data-track-index="2"></audio>`));
const underVoice = (a, b) => VOICE.some((v) => a < v.start + v.len && b > v.start);
CUES.sort((a, b) => a.start - b.start);
const laneEnds = [];
hosts.push(...CUES.map((c, i) => {
  let lane = laneEnds.findIndex((end) => end <= c.start);
  if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
  laneEnds[lane] = c.start + c.len + 0.001;
  const vol = r3(!c.full && underVoice(c.start, c.start + c.len) ? c.vol * SFX_DUCK : c.vol);   // full: in a silence inside a line
  return `      <audio id="sfx${i}" class="clip" src="assets/sfx/${c.file}.mp3" data-start="${c.start}" data-duration="${c.len}" data-media-start="${c.mediaStart}" data-volume="${vol}"${c.fin ? ` data-fade-in="${c.fin}"` : ''}${c.fout ? ` data-fade-out="${c.fout}"` : ''} data-track-index="${3 + lane}"></audio>`;
}));
writeFileSync(join(OUT, 'index.html'), `<!doctype html>
<html lang="hi" data-resolution="${FRAME.name}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${FRAME.w}, height=${FRAME.h}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${FRAME.w}px; height: ${FRAME.h}px; overflow: hidden; background: #0a1424; }
      #root { width: 100%; height: 100%; position: relative; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="${FRAME.w}" data-height="${FRAME.h}">
${hosts.join('\n')}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
// a timing map for checks: scene offsets, every word and text in film time, every sound
const WORDS = PICK.flatMap((s) => words[LINE[s]].words.map((w) => ({ scene: s, w: w.w, t: r3(OFF[s] + LEAD + w.t), e: r3(OFF[s] + LEAD + w.e), rough: !!w.interp })));
const TEXTS = scenes.flatMap((S) => S.texts.map((x) => ({ scene: S.id, text: x.text, t: r3(OFF[S.id] + x.t), e: r3(OFF[S.id] + x.e), top: x.top, h: x.h })));
writeFileSync(join(OUT, 'timing.json'), JSON.stringify({ ORDER, DUR, OFF, frames, TOTAL, VOICE, TEXTS, CUES: CUES.map((c) => ({ ...c, at: r3(OFF[c.scene] + c.t) })), WORDS }, null, 1));
// what the checks, the probe and make_film.py need: shots, transitions, beats, fights, texts per scene, and every seam in film time
const seams = [];
scenes.forEach((S, i) => {
  if (i > 0 && ORDER.indexOf(S.id) === ORDER.indexOf(scenes[i - 1].id) + 1) seams.push({ t: OFF[S.id], kind: 'scene', from: scenes[i - 1].id, to: S.id, haze: film.haze[`${scenes[i - 1].id}|${S.id}`] || null });
  const sl = S.shotList.slice().sort((a, b) => a.t0 - b.t0);
  for (let k = 1; k < sl.length; k++) seams.push({ t: r3(OFF[S.id] + sl[k].t0), kind: 'shot', scene: S.id, from: sl[k - 1].name, to: sl[k].name });
});
seams.sort((a, b) => a.t - b.t);
const BUILD_DATA = {
  film: film.id, ...(FRAME.name === 'portrait' ? {} : { frame: { name: FRAME.name, w: FRAME.w, h: FRAME.h } }), total: TOTAL, fps: FPS, order: ORDER, seams, kitChecks: film.kitChecks || {}, line: film.line, fatehLines: film.fatehLines || [],
  ...(ONLY ? { partial: { first: PICK[0] === ORDER[0] } } : {}),
  scenes: scenes.map((S) => ({
    id: S.id, off: OFF[S.id], dur: DUR[S.id],
    shots: S.shotList.map(({ name, sid, t0, t1, kind, layers, depth, fade, moves }) => ({ name, sid, t0, t1, kind, layers, depth, fade, moves })),
    transitions: S.transitions, beats: S.beats, fights: S.fights, mapFights: S.mapFights, texts: S.texts,
    ...(FRAME.name === 'portrait' ? {} : { views: S.views }),
  })),
};
writeFileSync(join(OUT, 'build-data.json'), JSON.stringify(BUILD_DATA, null, 1));
// phase 6: the kit's checks. Those that need only the build data and the timing always run. With --probe the finished scenes are also looked at in
// headless Chrome (kit/probe.mjs, about 45 s for a 3-minute film) and the checks that read what the film shows run too; without it they are skipped
// and listed as skipped in build-report.json (run `node kit/probe.mjs <out>` and `node kit/run_checks.mjs <out>` later to fill them in).
const timingJson = JSON.parse(readFileSync(join(OUT, 'timing.json'), 'utf8'));
const probeData = args.includes('--probe') ? await (await import('./probe.mjs')).probe(OUT, { log: (m) => console.log(`probe ${m}`) }) : null;
const checkResults = await runChecks({ build: BUILD_DATA, timing: timingJson, probe: probeData, film });
for (const r of checkResults) for (const p of r.problems) problems.push(`[${r.id}] ${p}`);
writeFileSync(join(OUT, 'build-report.json'), JSON.stringify({ film: film.id, total: sumDur, frames: sumFrames, fps: FPS, problems, checks: checkResults.map((r) => ({ id: r.id, ledger: r.ledger, ...(r.skipped ? { skipped: r.skipped } : {}), problems: r.problems.length, waived: r.waived.length })) }, null, 1) + '\n');
console.log(ORDER.map((id) => `${id}(${DUR[id]}s ${frames[id]}f)`).join(' '));
console.log(`total ${sumDur.toFixed(3)} s, ${sumFrames} frames at ${FPS} fps`);
console.log(`${VOICE.length} voice clips (gains ${VOICE.map((v) => v.gain).join(' ')}), ${CUES.length} sound effects on ${laneEnds.length} lanes`);
if (problems.length) { console.log(`PROBLEMS (${problems.length}):\n - ${problems.join('\n - ')}`); process.exitCode = 1; }
else console.log('0 problems');
