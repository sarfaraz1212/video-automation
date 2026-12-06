# Ledger seed: every note Razz has given, as a rule with its proof

Read this in phase 5 (the ledger), phase 6 (the checks) and phase 7 (the vision calibration). It is the answer key: each row is one of Razz's notes, generalised into a rule for every film, with how it is enforced and how to prove that the enforcement works.

**Enforce**, strongest first:
- **default**: the kit or the storyboard does the right thing by itself.
- **check**: the build or the storyboard check refuses the film.
- **vision**: the vision reviewer judges it from frames.
- **open**: no way to enforce it yet.

A row may have more than one.

**Proof** names how to show that the enforcement works:
- **mutant:** a copy of the v6 fixture with the one change named; the check must be red on it and green on v6.
- **old build:** a built version in `E:\coding\shorts-github\zorawar-singh\vN\` that must be red.
- **frame:** a frame from an old render. Times are film times, ±1 s; pick the frame that shows the problem. The vision item must fail on it.

## Paths
- Renders: `zorawar-singh\renders\zorawar-singh-v3-scratch.mp4`, `zorawar-singh-v4-scratch.mp4` and `zorawar-singh-v5.mp4`, plus `zorawar-singh\work\v6\zorawar-singh-v6-round1.mp4`.
- Good frames: `zorawar-singh\renders\zorawar-singh-v6.mp4` and `work\v6\final-sheets\frames\`.

## Battles and maps
| id | Razz said (film, date) | Rule for every film | Enforce | Proof |
|---|---|---|---|---|
| L01 | "01:21 1:27 b/w this timeline all fights on map nothing outside of it"; "02:31 … fight only on map no dedicated fight scene outside of the map" (Zorawar v6, 06-Dec) | A battle in mode `map` is fought on the campaign map:<br>- 10+ soldiers a side, 4+ falls, swords, dust, a rout;<br>- it lasts 2.0 s or more;<br>- fire on the map if the place burns;<br>- the map shot stays up until it ends;<br>- no fight shot overlaps it.<br>Campaign-map battles default to mode `map`. | default (storyboard mode) + check (`mapfight`) + vision ("the fight is on the map") | mutant: remove `t-mf` and restore a `groundFight` F1 in tibet C → red. Frames: v6-round1 at 83.0 and 153.0 (cut-away fights) must fail "on the map" when the storyboard says mode `map`. |
| L02 | Battles never seen; "board then fight" (Zorawar v6 notes 4 and 6, 05-Dec) | Every push-back on a board is followed by its fight. The board holds ≥1.0 s after the push-back lands. Then:<br>- **mode ground:** a strong whip-pan hit into a ground fight ≥1.5 s with 2+ falls, a leader recoil, a punch-in with blur, and fire where the place is stormed;<br>- **mode map:** L01. | check (battle beat, already in v6 `build.mjs`) | old build: v5 (10 problems). Mutant: delete `groundFight` D in ladakh. |
| L03 | No push-back (Zorawar v4 note 4, on v3) | Advancing armies push the others back: the defender jolts, gives ground along the arrow and may shrink. | default (`clash` calls `pushBack`) + check (every clash has a push-back within 0.3 s) | mutant: a `clash` with no `pushBack`. Frame: v3 at 50.0 (a strip of 4 frames). |
| L04 | Better, more detailed map (Zorawar v5, on v4 at 0:04) | A campaign map is a parchment map with:<br>- frame, degree grid, compass and km scale;<br>- a year ribbon;<br>- territories and named real rivers;<br>- places appearing on their words.<br>No modern borders. | default (`campaignMap` + `mapFrame`) + vision ("detailed period map") | frame: v4 at 4.0 must fail; v6 at 4.0 must pass |
| L05 | Arrows, board length (Akali, Zorawar v3 audit) | Arrows point where the blocks go, with the head on the last segment. A board lasts ≤8 s. Moves and labels land on their word ±0.15 s. | check (`board`) | mutant: a board of 9 s; an arrow head 40 px off its block |
| L06 | Story facts (Zorawar v3/v6: no ladders at Skardu, no fire after a surrender, no Zorawar at Chushul) | Each battle's `outcome` decides the picture: a burn only if stormed; a dead person never appears after their death; every movement shown is in the research file. | check (`storyboard_check`) | mutants: fire at Skardu; Zorawar present at Chushul |

## People and armies
| id | Razz said | Rule | Enforce | Proof |
|---|---|---|---|---|
| L07 | Tilted figures (Zorawar v4 note 1, on v3 at 0:18) | Standing figures are upright (0°) when not moving; they lean only while walking or running. | default (`jog()` resets the lean) + check (probe: every `fig` at rest has rotation ≤1°) | frame: v3 at 18.0. Mutant: `jog()` without the reset. |
| L08 | Thin march (Zorawar v4 note 3, on v3 at 0:32); thin armies (v3 audit) | An army on the ground has:<br>- 3+ ranks reaching past both frame edges;<br>- back ranks smaller (depth);<br>- at least 40 figures in a march shot. | default (`denseRanks`) + check (probe: figure count and x-span per march shot) | frame: v3 at 32.0. Mutant: `denseRanks` with 2 ranks of 6. |
| L09 | Height table; small young Zorawar (v3 audit) | Every figure follows the one height table (`FIG()`). A ruler is the same body size; only the headgear is taller. Background figures sharing a shot with a main character are scaled up. | default (rig) + check (probe: body heights at one depth within 8%) | mutant: a soldier at k 0.7 beside the hero at k 1.0 at the same y |
| L10 | Hat gap on Napoleon (Zorawar v6 note 1, on v5 hook) | Headwear sits on the head: its lower edge is on the brow, with no gap to the skull. | check (rig assertion on every `hw` type) + vision ("headwear sits on the head") | old build: v5 (`tools\test-zorawar-hat-v6.mjs` is red on v5). Frame: v5 at 1.0. |
| L11 | Gold eyes; Tibetans' eyes closed (v3 audit) | Both eyes are open except where history says otherwise. The hero is fierce at rest and angry in a fight. | default (rig) + vision ("faces readable, eyes open") | frame: v2 renders if present; otherwise a mutant with the eyes closed |
| L12 | Bundle covers the face; tray floats; horn beside its blower (v3 audit) | Faces are never covered by props or titles. Held things sit in the hands (both hands for a tray). A horn is at the mouth. | default (`held()`) + check (probe: no `prop` bbox over a face bbox) + vision | mutant: the bundle at the head's height |
| L13 | Soldiers on a drawn line; mist makes them float (v3 audit) | Feet are on the ground with contact shadows. Mist and fog never cover feet so that they look like floating. | default (`contactShadow`) + check (probe: the feet of every `fig` within 4 px of `groundAt`) | mutant: a rank lifted 30 px |
| L14 | Riders, animals (Akali; prompts `animals\animals.md`) | Everyone who rides is on a horse, seated correctly. Animals are to scale with men at the same depth. No elephant sound. | check (sound list) + vision | — |

## Buildings, places, props
| id | Razz said | Rule | Enforce | Proof |
|---|---|---|---|---|
| L15 | Kishtwar floating, Skardu floating, Taklakot floating (Zorawar v4 notes 2, 5, 6, on v3) | Every building stands on its ground at every x of its base: footing, plinth and shadow, with no gap and no hard flat line. | default (`footing()` in `lib\forts.mjs`) + check (probe: the base of every `fort` within 4 px of its ground) | frames: v3 at 28.0, 73.0 and 91.0. Mutant: `dograFort` lifted 40 px. |
| L16 | Reasi fort and Kishtwar look European (Zorawar v6 note 3, on v5) | A named place is drawn in its regional type, from a reference. For a Dogra fort: dressed stone, round burj, a kangura crest, an arched studded gate, a jharokha, a chhatri and the flag. Different places do not share one drawing. | default (regional fort functions; the new-design loop) + vision ("fort matches its regional type") | frames: v5 at 20.5 (Reasi) and 27.0 (Kishtwar) must fail; v6 must pass (`work\v6\snaps\cmp1\v5-vs-v6-reasi-kishtwar.jpg`) |
| L17 | Sword reversed (Zorawar v4 note 7, on v3 at 2:16) | Every blade is widest under the guard and tapers to the point. A planted sword points down. Talwars are curved. | default (rig blade) + check (rig assertion on every blade path) | frame: v3 at 136.0. Mutant: the blade path flipped. |
| L18 | Better tank (Zorawar v5, on v4) | A modern prop reads as the real thing: its real parts are present (a tank: sloped hull, skirts, a turret with bustle, a gun with muzzle brake, road wheels). | vision ("prop reads as the real thing") | frame: v4, legacy tank shot |
| L19 | Depth; empty backgrounds (Akali, Zorawar v6 Reasi) | Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people). | check (build-report: layers per shot) + vision ("background has depth and life") | mutant: a ground shot with sky + one ridge only |
| L20 | A wall breaks after its cause; bridges whole first (Akali) | A wall is intact until the shot that breaks it, breaks after its cause, and has a sound. A bridge is shown whole before it breaks. | vision + check (a `break` cue has a cause cue ≤0.5 s before it) | — |

## Framing, text, edges
| id | Razz said | Rule | Enforce | Proof |
|---|---|---|---|---|
| L21 | Cairn half outside the frame; 12 flags cut by the edge (Zorawar v6 note 8, on v5) | Every flag, pole and prop is fully inside 0–1080 × 0–1920 on every sampled frame, unless it is tagged `cut-ok` (big grounded things: trees, tents, rocks, palace domes, a column entering). | default (`pennant` flips its cloth inward near an edge) + check (probe, every 0.5 s) | old build: v5 (`tools\test-zorawar-edges-v6.mjs` lists 8 flags). Mutant: a pennant at x 1060. |
| L22 | (found in v6) duplicate ids | Every id is unique per composition. | check | mutant: two `id="x"` |
| L23 | Contrast fail mid-whip (Zorawar v6 check at 49.4 s) | Text contrast ≥3:1 on every sampled frame, including inside whips and crossfades. | check (`hyperframes check --at` every shot start + 0.3 s, every seam and every whip midpoint) | mutant: the ladakh dawn sky middle stop back to `#d87a5a` |
| L24 | Keyword strips too high; title over men (v3 audit) | Nothing important above y 170 or below y 1330, nor in the right rail. Texts are never over heads, crowns or flags. Two titles never sit at the top at once. | check (probe: `text` bbox inside the safe zone and not over a `fig` head or `flag`) | mutant: a `kw` at y 120 |
| L25 | Text unread (7 `line_unread` warnings in v6) | Each text holds ≥0.5 s + 0.3 s per word. | check | mutant: a 4-word title held 0.6 s |
| L26 | Thumbnail (prompts) | The first frame works as a thumbnail: a face or eyes, never black. | check (frame 0 is not dark) + vision | mutant: a 0.3 s fade from black |

## Story and script
| id | Razz said | Rule | Enforce | Proof |
|---|---|---|---|---|
| L27 | Intro said twice (Zorawar v5, on v4 0:06–0:13); hook shot C redundant (v6 note 2) | No line repeats the claim of the line before. No two adjacent shots have the same setting and cast. Each shot adds something new. | check (script lint; storyboard adjacency) | old build: v5 hook h-B (3.24–5.85) and h-C (5.85–6.43); v4 narration n01/n02 |
| L28 | Napoleon missing on "भारत का नेपोलियन" (Zorawar v5, on v4) | The person or thing a line names is shown while it is said. | check (`storyboard_check`: every named entity in the line is a figure or prop in that line's shots) + vision ("picture shows its line") | frame: v4 at 1.5 must fail the line "भारत का नेपोलियन" |
| L29 | Waheguru ending (Zorawar v5, on v4) | A Sikh-history film ends on the Khalsa greeting with the Nishan Sahib (`flagFinale`). No title covers the flag. | default (storyboard for Sikh topics) + check | old build: v4 (no ending scene) |
| L30 | Hook ran long (Zorawar v6 note 5, on v5) | The hook cuts 0.5–0.9 s after its last word; other scenes cut 0.4–1.6 s after theirs; the total is exact. | check (tails, already in v6) | old build: v5 (hook tail 1.95 s) |
| L31 | "Say फ़तेह, not फ़तह" (Zorawar v6 notes 7 and 9) | Every "victory" in a Sikh or conquest sense is written फ़तेह on screen and in the script. The voice uses Razz's own one-word take, spliced in. | default (splice tool when the script has फ़तेह) + check (no "फ़तह"/"फतह" in texts or script) | old build: v5 texts ("फ़तह") |
| L32 | Facts and tradition (all films) | Every number has a source in the research file. A tradition is marked "कहते हैं". The year is said only when the sources agree. | check (`storyboard_check` source field) | mutant: a number shot with no source |
| L33 | Respect (all films) | Death is non-graphic: the hero is never shown taking the hit; no pyre or samadh. A Nishan Sahib is never on the ground, trampled or falling. Both sides are dignified. | default (`lastStand` template) + vision ("respect") | — |
| L34 | Flags in their year (Zorawar v4 research) | Only symbols that existed that year are shown: no Khanda on 1841 flags, no Qing or snow-lion flags in 1841. Each side's flag is with its army. | check (storyboard `symbols`) + vision | mutant: a Khanda on the 1841 Nishan Sahib |

## Motion and sound
| id | Razz said | Rule | Enforce | Proof |
|---|---|---|---|---|
| L35 | One natural walk (v3 audit; prompts `style\motion.md`) | One walk for every walker: legs ±12–14°, a 6–8 px bob, a 6–8° lean. No 360° spins, no snapping limbs, no sliding without a cause. | default (rig walk) + check (probe: leg angles within range) | mutant: a leg swing of 30° |
| L36 | Every hit seen and heard (Akali) | Every visible action has a sound, and every sound has an action. A flash, hit or fall has a cue within 0.1 s. Repeated sounds rotate. | check (cue list vs `hit`/`burst`/`loss` calls) | mutant: a `hit` with no `sfx` |
| L37 | Loudness (all films) | The final file is at -14.5 ±0.5 LUFS with true peak ≤ -1 dBTP, measured on the final file. | check (`make_film.py`) | raw render: -13.1 LUFS |
| L38 | Depth bar (Akali v9, Zorawar v3) | Per 10 s: 3+ shots, 2.5+ texts, 5+ sound cues. Every shot has a camera move. A figure is in 70%+ of the shots. | check (build-report) | mutant: a 10 s scene with 2 shots |

## Process (not checks; the pipeline does them)
| id | Razz said | Rule | Enforce |
|---|---|---|---|
| P1 | "Show film locally before R2" | Razz watches the local render first. R2, YouTube and email wait for his go. | default (`deliver_film.py` needs `--go`) |
| P2 | "once done mail me the r2 link with bio sources hashtags description" (06-Dec) | After the go: the link plus a bio, sources, a Hindi description, hashtags and the CC BY credits, sent in one email. | default (`DELIVERY.md` from the dossier) |
| P3 | "A pattern in a note is a rule for the whole film" (working-with-razz) | A note is fixed everywhere it applies, not only at its timestamp, and becomes a ledger row. | default (`note.py`) |
| P4 | Never play audio | Audio is checked with ffprobe and Whisper only. | default |
