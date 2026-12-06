# Prompts for every new video

Rules compiled on 05-Dec-2026 from the Zorawar Singh, Akali Phula Singh, Hari Singh Nalwa and Lakshmana vs Indrajit films. One folder per topic, so a new prompt for a building, an animal or a weapon goes in its own folder. Each file ends with "Seen in", naming the review notes it came from.

**Read `process\working-with-razz.md` first, then the folders for what the new film shows.**

**Reuse first:** anyone or anything already drawn and approved (Hari Singh Nalwa, Akali Phula Singh, Maharaja Ranjit Singh, Zorawar Singh, elephants, forts, maps...) has a card in `library\`. Draw it with that card's look and code; read `library\LIBRARY.md`.

## Folders
| Folder | File | What it covers |
|---|---|---|
| `library\` | `LIBRARY.md` | The approved cast and assets: one card per person, animal, building type and map kind (look, film and frames, source code with lines), `library.json` for programs, frames in `refs\` |
| `process\` | `working-with-razz.md` | How Razz reviews and talks, session rules (one session, no polling, E: only, STATE files), the hand-over note |
| | `build-and-render.md` | Tools, the step list, exact length, upload copy, code and Windows traps |
| | `reusable-code.md` | Where each helper lives (checked against the files), what is planned |
| | `review-checklist.md` | The whole checklist in one place, plus the audit step |
| | `licensing.md` | Pictures, voice, sound, fonts, uploads |
| `style\` | `style.md` | Format, the flat puppet look, palette and atmosphere, each film's own visual language, camera, endings |
| | `motion.md` | The natural walk, no fake motion, nobody floats, hits, charges, GSAP rules |
| | `text-and-framing.md` | Safe zones, keyword strips, labels, thumbnail, fonts |
| `people\` | `characters.md` | The one height table, a distinctive hero, eyes and faces, held objects, the rig |
| | `soldiers.md` | Army density, ranks, upright vs lean, feet on the ground, flags and outfits, push-back, riders |
| `buildings\` | `castles.md` | Forts, palaces, temples, bridges: never floating, scale, features, siege and fall, regional types |
| | `places-and-props.md` | Real-looking places, backgrounds with depth, time passing, picture order |
| `animals\` | `animals.md` | Horses, elephants, yaks, tigers: scale, riders, fording, no elephant sound |
| `weapons\` | `weapons.md` | Swords (blade direction), cannons, muskets, spears, bows, held props |
| `battles\` | `maps-and-battles.md` | Campaign maps, battle boards, ground shots, swarms, push-back, sound, done-when |
| `story\` | `script.md` | Order of work, the hook, story shape, facts and tradition, narration format |
| | `respect.md` | Sikh symbols, non-graphic death, dignity for both sides, accuracy |
| `audio\` | `voice.md` | ElevenLabs settings and the Chrome recipe, scratch voice, cutting, pronunciation, sync check |
| | `sound.md` | Effects, what never to use, ducking, mix and loudness |

To add a new rule, put it in the file for its topic and add a "Seen in" line. For a new topic (for example ships, or costumes), make a new folder and add a row here.

## Open items (the work has not run yet)
The Khalsa flag and period outfit research (`zorawar-singh\TASK-zorawar-v4.md` §D), the push-back study of the Carthage reference video (§C), and the shared `footing()`, `groundAt()` and `pushBack()` helpers (§E). Update `people\soldiers.md`, `buildings\castles.md` and `battles\maps-and-battles.md` when Zorawar v4 finishes.

## Where the film notes are
The old briefs, results, states, research and scripts for each film are **not** in this folder any more. They stay in `E:\coding\shorts-github\prompts\` (`shared\`, `zorawar-singh\`, `akali-phula-singh\`, `hari-singh-nalwa\`, with its own `INDEX.md`), 51 files, unchanged. The topic files point there by full path where they need a source, for example `E:\coding\shorts-github\prompts\shared\CHARACTER-BIBLE.md` for the look of each character.
