# Prompts: what to read for a scene

Rules compiled on 05-Dec-2026 from the Zorawar Singh, Akali Phula Singh and Hari Singh Nalwa (v5) films, rebuilt on 06-Dec-2026 from Zorawar v6, Akali v9 and Nalwa v5. Every rule has an id (`L`, `C`, `T`, `P`, `N`) in `notes-ledger.json`, which says who said it, how it is enforced and how it is proved. `scripts\prompts_check.py` fails when a frame or code path here does not exist, when a block named here is not in `kit\blocks.json`, when a rule has no ledger id, or when a scene kind has no row below.

**Always first:** `process\working-with-razz.md`. **Cast and assets already approved** (Hari Singh Nalwa, Akali Phula Singh, Maharaja Ranjit Singh, Zorawar Singh, elephants, forts, maps): `library\LIBRARY.md`; draw nobody new when a card exists.

## Routing table: one row per scene kind
The scene writer reads only its row, left to right. A row gives: the worked example file, the topic files (each ends with its rules, how the films drew it, and good and bad frames), `style\transitions.md`, and the kit's block cards (`kit\blocks\<group>.md`, listed in `kit\blocks.json`).

| scene kind | worked examples | topic files, in order | transitions | block cards |
|---|---|---|---|---|
| hook | `scenes\hook.md` | `story\script.md`, `style\style.md`, `style\text-and-framing.md`, `people\characters.md` | `style\transitions.md` | `text`, `skies-and-land`, `people-and-rig`, `camera-and-transitions`, `characters` |
| journey | `scenes\journey.md` | `style\style.md`, `style\motion.md`, `people\soldiers.md`, `animals\animals.md`, `buildings\places-and-props.md` | `style\transitions.md` | `armies`, `skies-and-land`, `camera-and-transitions`, `people-and-rig`, `soldiers`, `characters` |
| court | `scenes\court.md` | `people\characters.md`, `people\soldiers.md`, `story\respect.md`, `buildings\places-and-props.md` | `style\transitions.md` | `people-and-rig`, `flags-and-small-things`, `armies`, `soldiers`, `characters` |
| places | `scenes\places.md` | `buildings\castles.md`, `buildings\places-and-props.md`, `style\style.md` | `style\transitions.md` | `forts-and-ground`, `skies-and-land`, `flags-and-small-things` |
| maps | `scenes\maps.md` | `battles\maps-and-battles.md`, `story\script.md`, `style\text-and-framing.md` | `style\transitions.md` | `maps-and-battles`, `text` |
| battles | `scenes\battles.md` | `battles\maps-and-battles.md`, `people\soldiers.md`, `weapons\weapons.md`, `style\motion.md`, `audio\sound.md` | `style\transitions.md` | `maps-and-battles`, `armies`, `effects`, `camera-and-transitions`, `soldiers` |
| sieges | `scenes\sieges.md` | `buildings\castles.md`, `battles\maps-and-battles.md`, `weapons\weapons.md`, `people\soldiers.md`, `audio\sound.md` | `style\transitions.md` | `forts-and-ground`, `maps-and-battles`, `effects`, `armies`, `soldiers` |
| animals | `scenes\animals.md` | `animals\animals.md`, `people\soldiers.md`, `audio\sound.md` | `style\transitions.md` | `people-and-rig`, `armies`, `soldiers`, `characters` |
| death-and-honour | `scenes\death-and-honour.md` | `story\respect.md`, `people\characters.md`, `style\motion.md`, `audio\sound.md` | `style\transitions.md` | `flags-and-small-things`, `effects`, `people-and-rig`, `characters` |
| legacy-and-endings | `scenes\legacy-and-endings.md` | `story\respect.md`, `style\text-and-framing.md`, `audio\voice.md`, `style\style.md` | `style\transitions.md` | `flags-and-small-things`, `text`, `skies-and-land` |

## Folders
| Folder | File | What it covers |
|---|---|---|
| `scenes\` | one file per scene kind (the table above) | 49 worked examples from the three films: what each shows, its shot list with times, its code, a frame strip, why it works, the rules it satisfies |
| `style\` | `style.md` | Format, the flat puppet look, palette and atmosphere, each film's own visual language, camera, endings |
| | `motion.md` | The natural walk, no fake motion, nobody floats, hits, charges |
| | `text-and-framing.md` | Safe zones, keyword strips, labels, thumbnail, fonts |
| | `transitions.md` | Every seam the films use (whip pan, gust, flag wipe, fog, haze, punch-in, Akali's iris and drum cut): the block, its timing, a frame strip |
| | `channel-decisions.md` | Standing decisions Razz approved in a video's interview (how a Guru is shown, the flag, the look); only the interviewer writes it |
| `people\` | `characters.md` | The one height table, a distinctive hero, eyes and faces, held objects, the rig |
| | `soldiers.md` | Army density, ranks, upright vs lean, feet on the ground, flags and outfits, push-back, riders |
| `buildings\` | `castles.md` | Forts, palaces, temples, bridges: never floating, scale, features, siege and fall, regional types |
| | `places-and-props.md` | Real-looking places, backgrounds with depth, time passing, picture order |
| `animals\` | `animals.md` | Horses, elephants, yaks, tigers: scale, riders, fording, no elephant sound |
| `weapons\` | `weapons.md` | Swords (blade direction), cannons, muskets, spears, bows, held props |
| `battles\` | `maps-and-battles.md` | Campaign maps, battle boards, the battle beat, the fight on the map, ground shots, swarms, sound |
| `story\` | `script.md` | Order of work, the hook, story shape, facts and tradition, narration format |
| | `respect.md` | Sikh symbols, non-graphic death, dignity for both sides, accuracy |
| `audio\` | `voice.md` | ElevenLabs settings and the Chrome recipe, scratch voice, cutting, pronunciation, sync check |
| | `sound.md` | Effects, what never to use, ducking, mix and loudness |
| `library\` | `LIBRARY.md` | The approved cast and assets: one card per person, animal, building type and map kind |
| `process\` | `working-with-razz.md` | How Razz reviews and talks, session rules (one session, no polling, E: only, STATE files), the hand-over note |
| | `build-and-render.md` | Tools, the step list, exact length, upload copy, code and Windows traps |
| | `reusable-code.md` | The kit's modules and block groups, the scripts, what is not in the kit |
| | `review-checklist.md` | The whole checklist in one place, plus the audit step |
| | `licensing.md` | Pictures, voice, sound, fonts, uploads |
| `refs\` | `frames\`, `src\` | The frames the files show (the film time is in the file name) and the two generators the examples cite |
| | `notes-ledger.json` | Every note as a rule: id, who said it, how it is enforced, its proof |

To add a rule: add it to `notes-ledger.json` with an id, run `python -I -X utf8 scripts\ledger.py sync-prompts`, and it appears in its topic file. For a new scene kind: add its worked examples file under `scenes\` and a row above.

## Where the film notes are
The old briefs, results, states, research and scripts for each film are **not** in this folder. They stay in `E:\coding\shorts-github\prompts\` (`shared\`, `zorawar-singh\`, `akali-phula-singh\`, `hari-singh-nalwa\`, with its own `INDEX.md`), 51 files, unchanged. The topic files point there by full path where they need a source, for example `E:\coding\shorts-github\prompts\shared\CHARACTER-BIBLE.md` for the look of each character. The guides at `E:\coding\shorts-github\` (`WAR-SCENES-GUIDE.md`, `FORTS-GUIDE.md`, `ARMIES-GUIDE.md`, `REVIEW-CHECKLIST.md`, `CHARACTER-BIBLE.md`) are folded into the topic files above as of 06-Dec-2026; the topic files win where they differ.
