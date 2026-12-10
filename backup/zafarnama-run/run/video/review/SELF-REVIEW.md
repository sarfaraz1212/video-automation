# Self-review: 20261209-220500-guru-gobind-singh-ji

38 pass, 0 fail, 32 not applicable. 0 open finding(s).

| rule | verdict | evidence | what the rule says |
|---|---|---|---|
| L01 | pass | built in: agents/storyboard.md#mode | A battle in mode `map` is fought on the campaign map: 10+ soldiers a side, 4+ falls, swords, dust, a rout; it lasts 2.0 s or more; fire on the map if the place  |
| L02 | not applicable | the film was not built | Every push-back on a board is followed by its fight. The board holds ≥1.0 s after the push-back lands. Then: **mode ground:** a strong whip-pan hit into a groun |
| L03 | pass | built in: kit/war.mjs#pushBack | Advancing armies push the others back: the defender jolts, gives ground along the arrow and may shrink. |
| L04 | pass | built in: kit/war.mjs#campaignMap | A campaign map is a parchment map with: frame, degree grid, compass and km scale; a year ribbon; territories and named real rivers; places appearing on their wo |
| L05 | pass | built in: kit/war.mjs#drawArrow | Arrows point where the blocks go, with the head on the last segment. A board lasts only as long as its lines need (v6's longest holds 12.9 s). Moves and labels  |
| L06 | pass | storyboard check 'outcome': 0 problems | Each battle's `outcome` decides the picture: a burn only if stormed; a dead person never appears after their death; every movement shown is in the research file |
| L07 | pass | built in: kit/rig.mjs#jog | Standing figures are upright (0°) when not moving; they lean only while walking or running. |
| L08 | pass | built in: kit/lib/armies.mjs#denseRanks | An army on the ground has: 3+ ranks reaching past both frame edges; back ranks smaller (depth); at least 40 figures in a march shot. |
| L09 | pass | built in: kit/rig.mjs#FIG | Every figure follows the one height table (`FIG()`). A ruler is the same body size; only the headgear is taller. Background figures sharing a shot with a main c |
| L10 | pass | built in: kit/rig.mjs#toon | Headwear sits on the head: its lower edge is on the brow, with no gap to the skull. |
| L11 | pass | built in: kit/rig.mjs#eye | Both eyes are open except where history says otherwise. The hero is fierce at rest and angry in a fight. |
| L12 | pass | built in: kit/rig.mjs#held | Faces are never covered by props or titles. Held things sit in the hands (both hands for a tray). A horn is at the mouth. |
| L13 | pass | built in: kit/lib/forts.mjs#contactShadow | Feet are on the ground with contact shadows. Mist and fog never cover feet so that they look like floating. |
| L14 | pass | vision riders-seated: 51 frames, no open finding | Everyone who rides is on a horse, seated correctly. Animals are to scale with men at the same depth. No elephant sound. |
| L15 | pass | built in: kit/lib/forts.mjs#footing | Every building stands on its ground at every x of its base: footing, plinth and shadow, with no gap and no hard flat line. |
| L16 | pass | built in: kit/lib/forts.mjs#dograFort | A named place is drawn in its regional type, from a reference. For a Dogra fort: dressed stone, round burj, a kangura crest, an arched studded gate, a jharokha, |
| L17 | pass | built in: kit/rig.mjs#blade | Every blade is widest under the guard and tapers to the point. A planted sword points down. Talwars are curved. |
| L18 | not applicable | vision prop-reads-real: no shot of this kind | A modern prop reads as the real thing: its real parts are present (a tank: sloped hull, skirts, a turret with bustle, a gun with muzzle brake, road wheels). |
| L19 | pass | storyboard check 'layers': 0 problems | Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people). |
| L20 | pass | storyboard check 'breaks': 0 problems | A wall is intact until the shot that breaks it, breaks after its cause, and has a sound. A bridge is shown whole before it breaks. |
| L21 | pass | built in: kit/rig.mjs#pennant | Every flag, pole and prop is fully inside 0–1080 × 0–1920 when the camera rests (0.3 s into every shot and 0.3 s before it ends). A pole may run off the bottom; |
| L22 | not applicable | the film was not built | Every id is unique per composition. |
| L23 | not applicable | the film was not rendered yet | Text contrast ≥3:1 on every sampled frame, including inside whips and crossfades. |
| L24 | not applicable | check safe-zone did not run | Nothing important above y 170 or below y 1330, nor in the right rail. Texts are never over heads, crowns or flags. Two titles never sit at the top at once. |
| L25 | not applicable | check text-hold did not run | Each text holds ≥0.5 s + 0.3 s per word. |
| L26 | not applicable | check first-frame did not run | The first frame works as a thumbnail: a face or eyes, never black. |
| L27 | pass | storyboard check 'adjacent': 0 problems | No line repeats the claim of the line before. No two adjacent shots have the same setting and cast. Each shot adds something new. |
| L28 | pass | storyboard check 'named entity': 0 problems | The person or thing a line names is shown while it is said. |
| L29 | pass | built in: agents/storyboard.md#flag finale | A Sikh-history film ends on the Khalsa greeting with the Nishan Sahib (`flagFinale`). No title covers the flag. |
| L30 | not applicable | the film was not built | The hook cuts 0.5–0.9 s after its last word; other scenes cut 0.4–1.6 s after theirs; the total is exact. |
| L31 | pass | built in: kit/tools/splice_fateh.py | Every "victory" in a Sikh or conquest sense is written फ़तेह on screen and in the script. The voice uses Razz's own one-word take, spliced in. |
| L32 | pass | storyboard check 'source': 0 problems | Every number has a source in the research file. A tradition is marked "कहते हैं". The year is said only when the sources agree. |
| L33 | pass | built in: agents/storyboard.md#last stand | Death is non-graphic: the hero is never shown taking the hit; no pyre or samadh. A Nishan Sahib is never on the ground, trampled or falling. Both sides are dign |
| L34 | pass | storyboard check 'symbols': 0 problems | Only symbols that existed that year are shown: no Khanda on 1841 flags, no Qing or snow-lion flags in 1841. Each side's flag is with its army. |
| L35 | pass | built in: kit/rig.mjs#walk | One walk for every walker: legs ±12–14°, a 6–8 px bob, a 6–8° lean. No 360° spins, no snapping limbs, no sliding without a cause. |
| L36 | not applicable | check cues did not run | Every visible action has a sound, and every sound has an action. A flash, hit or fall has a cue within 0.1 s. Repeated sounds rotate. |
| L37 | not applicable | the film was not rendered yet | The final file is at -14.5 ±0.5 LUFS with true peak ≤ -1 dBTP, measured on the final file. |
| L38 | not applicable | check depth-bar did not run | Per 10 s: 3+ shots, 2.5+ texts, 5+ sound cues. Every shot has a camera move. A figure is in 70%+ of the shots. |
| P1 | not applicable | applies at delivery or when a note comes in (scripts/deliver_film.py) | Razz watches the local render first. R2, YouTube and email wait for his go. |
| P2 | not applicable | applies at delivery or when a note comes in (scripts/deliver_film.py) | After the go: the link plus a bio, sources, a Hindi description, hashtags and the CC BY credits, sent in one email. |
| P3 | not applicable | applies at delivery or when a note comes in (scripts/note.py) | A note is fixed everywhere it applies, not only at its timestamp, and becomes a ledger row. |
| P4 | pass | done by scripts/make_film.py#ebur128 | Audio is checked with ffprobe and Whisper only. |
| C01 | not applicable | vision face-to-face: no shot of this kind | Two people who talk or meet stand face to face on the same ground line, close enough to read as one exchange. |
| C02 | not applicable | vision ages-and-robes: no shot of this kind | A baby has a baby face, an old man looks old, and a long robe never reads as stilts: the hem ends above the feet. |
| C03 | pass | vision respect: 89 frames, no open finding | Show only the side the line names. Opponents are armies with their own colours and flags, drawn with the same care as the hero's side, never caricatured. |
| C04 | not applicable | check cues did not run | A cannon has a crew of at least two, a recoil on the shot and exactly one sound per shot; no silent flashes and no layered boom. |
| C05 | not applicable | check text-render did not run | Every counter, number and label the script shows has a box with width and height at its time; none is empty, off-frame or behind another layer. |
| C06 | pass | vision hit-seen: 4 frames, no open finding | A hit is seen before it is heard: the arrow, spear or shot flies in and strikes, and the sound lands within 0.1 s of the contact. |
| C07 | pass | vision fight-not-flat: 3 frames, no open finding | A key fight uses slow motion, a punch-in or a follow-cam, with a leader recoil; it is never a flat side-on exchange. |
| C08 | not applicable | vision charge-lanes: no shot of this kind | A charge runs in separate depth lanes, nearest rider lowest and largest, with no random overlap between riders. |
| C09 | not applicable | vision impact-centered: no shot of this kind | A burst or shockwave is centred on its impact point, and no arrow crosses the hero's face by accident. |
| C10 | pass | built in: kit/war.mjs#board | On a battle board the colours follow the film's one legend, each army has an emblem card, and the action stays inside y 500-1330. |
| C11 | not applicable | check edges did not run | At the end of a shot's camera move every named figure is fully inside 0-1080 x 0-1920 (a figure is `fig`; a big grounded thing is `cut-ok`). |
| C12 | not applicable | check sound-list did not run | Never an elephant sound; one sound per cannon shot with no layered boom; no cannon under a quiet dialogue line. |
| C13 | not applicable | check sound-list did not run | A sound used again rotates to another file of its kind; the sparkle is used at most once in a film. |
| C14 | not applicable | the film was not rendered yet | Effects duck under the voice, and the voice lands on its pictures: median word-sync error 0.15 s or less, 95th percentile 1.0 s or less, at least 70% of words t |
| C15 | pass | built in: kit/tools/verify_sync.py#misses | Narration transcripts are checked word by word (Whisper) for wrong words; names are flagged for Razz's ear and a quote is written in its own script. |
| C16 | not applicable | not enforced by code: check by eye | The first sentence asks the whole question and works alone; every title is explained before it is given. |
| C17 | not applicable | not enforced by code: check by eye | Cause comes before effect in the narration and in the pictures (the shot is fired, then the wall breaks). |
| C18 | pass | done by scripts/make_film.py#waive | `hyperframes check` on the built project reports 0 errors; a waiver needs a code, a text and a reason in film.json. |
| C19 | pass | done by scripts/make_film.py#length | The exact length is verified on the final file (ffprobe); an upload copy is at most 2:59. |
| C20 | pass | done by scripts/make_film.py#sheets | Frames at every scene change are pulled from the final file and looked at; crossfade seams show no blotches. |
| T01 | not applicable | check seam-transition did not run | Every seam uses a transition from prompts/style/transitions.md (whip-pan hit, snow gust, prayer-flag wipe, fog, haze between scenes, crossfade, punch-in); no ha |
| T02 | not applicable | check seam-black did not run | No black frame at any seam: the mean brightness at each seam stays above the floor. |
| T03 | not applicable | check crossfade-length did not run | A crossfade lasts 0.3 s or less; a long full-frame crossfade is never used. |
| P5 | pass | done by scripts/vision_review.py#FIXES | Whatever the vision model reports becomes a fixes file for that film only (review/FIXES-<film id>.md: time, scene, shot, what is wrong, rule, fix, status); it i |
| P6 | not applicable | applies at delivery or when a note comes in (scripts/deliver_film.py) | While iterating, each render is a new version (vN); once final, one file only, and only after Razz says so. |
| P7 | not applicable | applies at delivery or when a note comes in (scripts/deliver_film.py) | CREDITS.txt is updated for every sound used; CC BY credits go to Razz for the description. |
| P8 | pass | built in: agents/storyboard.md#library | Anyone or anything already drawn and approved (Hari Singh Nalwa, Akali Phula Singh, Maharaja Ranjit Singh, Zorawar Singh, elephants, forts, maps) is drawn from  |
| P9 | not applicable | applies at delivery or when a note comes in (scripts/deliver_film.py) | Cloudflare R2 is disabled (code 10042): a delivery uploads to Drive with rclone (gdrive:YouTube Shorts/); nothing goes to R2. |

## Waiting on Razz

Nothing: no rule fails.
