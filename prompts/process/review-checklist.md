# Review checklist: run before every render

Every line was real feedback from Razz. Tick each in the snapshots (look at frames, not just code). Each topic file has its own detailed checks; this is the whole list in one place. Add a new row whenever a new review teaches something.

## Characters (`people\characters.md`)
- [ ] Hero, ruler and soldier in one frame are at the height table (the ruler is the same body size; only the headgear is taller).
- [ ] Two people who talk or meet stand face to face on the same ground.
- [ ] The hero has his own look; fierce at rest, angry in confrontation (angry eyes and brows, never neutral).
- [ ] Both eyes open except where history says otherwise; no glowing eyes.
- [ ] Ages look right (a baby has a baby face); faces are not covered by crowns, plumes, props or titles.
- [ ] Small background figures are scaled up when they share a shot with a main character.
- [ ] Long robes on grown figures do not read as stilts.

## Soldiers and armies (`people\soldiers.md`, `animals\animals.md`)
- [ ] Armies are many: 3+ ranks, dozens, to the frame edges, with depth.
- [ ] No tilted standing figures; lean only when moving.
- [ ] One natural walk for every walker (legs +/-12-14 degrees, 6-8 px bob, 6-8 degree lean).
- [ ] Feet on the ground with contact shadows; none floating on slopes.
- [ ] Everyone who rides is on a horse; riders sit correctly; water over fording legs.
- [ ] Animals are to scale with men at the same depth; no elephant sound.
- [ ] Only the side the line names is shown; opponents never caricatured.
- [ ] Each side's flag is period-correct and with the army; Nishan Sahibs upright.
- [ ] Advancing armies push the others back.

## Places, castles and props (`buildings\castles.md`, `buildings\places-and-props.md`, `weapons\weapons.md`)
- [ ] Every fort and building sits on the ground at every x of its base: no gap, no hard flat line.
- [ ] Forts have bastions, merlons, an arched studded gate, texture, a keep and a flag; a man at the gate is the right size.
- [ ] A wall is intact until the shot that breaks it, and breaks after the cause (a cannon shot), with a sound.
- [ ] A bridge is a believable bridge, shown whole before it breaks.
- [ ] A named place looks like itself (traced from a reference); different places do not share one drawing.
- [ ] Three depth layers plus ambient life; backgrounds are not empty; day and night have a real sky.
- [ ] Every blade tapers away from the guard; planted swords point down; talwars are curved with edge, pommel and guard.
- [ ] Cannons have a crew, recoil and one sound; no silent flashes.
- [ ] Props are in the hands (trays, horns, banners); the thing a line names is not hidden.
- [ ] Counters and numbers actually render.

## Motion (`style\motion.md`)
- [ ] No 360-degree spins, no snapping limbs, no sliding without a cause.
- [ ] Every hit is seen: the arrow, spear or shot flies in and strikes.
- [ ] Key fights have slow motion, zooms, follow-cams or cross-cuts, not flat side-on exchanges.
- [ ] Charges are staged in depth lanes: no random overlap.
- [ ] Bursts and shockwaves centre on the impact; arrows do not cross the hero's face by accident.
- [ ] Scene changes are smooth (short crossfades, iris, cut); long full-frame crossfades are avoided.

## Maps and battles (`battles\maps-and-battles.md`)
- [ ] Arrows point where blocks go; each head on the last segment.
- [ ] Moves and labels land on their spoken word (+/- 0.15 s); a board is 8 s or less and followed by a ground shot.
- [ ] Colours match the legend; emblem cards present; action inside y 500-1330.
- [ ] Geography is right; no modern borders, no LAC or LoC.
- [ ] Every movement shown is supported by the research file.

## Text and framing (`style\text-and-framing.md`)
- [ ] Keywords are readable (white on dark, dark on bright), inside the safe zone, not over heads, crowns or flags.
- [ ] Nothing important above y 170 or below y 1330, nor in the right rail.
- [ ] Two titles never at the top at once; the build shows no "title overlap".
- [ ] The first frame works as a thumbnail (a face or eyes; never black).
- [ ] End camera positions keep every named person fully inside the frame.

## Sound and voice (`audio\sound.md`, `audio\voice.md`)
- [ ] Every visible action has a sound; every sound has an action; seven flashes, seven sounds.
- [ ] No elephant sound, no layered boom after a cannon, no cannon under a quiet dialogue.
- [ ] Repeated sounds rotate; sparkle at most once.
- [ ] Effects duck under the voice; voice lines land on their pictures (median sync under 0.1 s).
- [ ] About -14.5 LUFS (+/- 0.5), true peak <= -1 dBTP, no clipping, measured on the final file.
- [ ] Narration transcripts are checked for wrong words; names flagged for Razz's ear; a quote is written in its own script for the voice.

## Script and respect (`story\script.md`, `story\respect.md`)
- [ ] The first sentence asks the whole question and works alone; every title is explained before it is given.
- [ ] Cause before effect in narration and pictures.
- [ ] Every number has a source; every tradition is marked "कहते हैं".
- [ ] Death is non-graphic; the hero is never shown taking the hit; no pyre or samadh; a relic is the sword, without the turban.
- [ ] A Nishan Sahib is never on the ground, trampled or falling; the finale may be only the flag, and no title covers it.
- [ ] Both sides are dignified; Muslim, Tibetan and other opponents are armies, not caricatures.

## Delivery (`process\build-and-render.md`, `process\licensing.md`)
- [ ] `npx hyperframes@0.9.37 check` reports 0 errors.
- [ ] The exact length is verified on the final file (ffprobe both streams); an upload copy is at most 2:59.
- [ ] Frames at every scene change were pulled from the final file; crossfade seams show no blotches.
- [ ] While iterating, each render is a new version; once final, one file only, and only after Razz says so.
- [ ] `CREDITS.txt` is updated; CC BY credits go to Razz for the description.
- [ ] Commercial licences are confirmed (paid ElevenLabs, no OmniVoice, a scratch voice is named `-scratch`).
- [ ] Nothing is uploaded until Razz says go.

## The audit step before a new version
Snapshot every scene of the last render. Check against the rows above. Write each finding into `STATE-<film>.md` with its timestamp, the rule it breaks and the planned fix. Done when every scene has a snapshot, every finding has a verdict (keep or fix, with a reason), and any new problem found is added as a row.

## Origin of the lists
`E:\coding\shorts-github\prompts\shared\REVIEW-CHECKLIST.md` (Akali v7 33 notes, 03-Dec additions), `E:\coding\shorts-github\prompts\shared\LESSONS-FROM-AKALI.md` §10, Zorawar v3 audit (25 findings) and v4 notes (7 screenshots).
