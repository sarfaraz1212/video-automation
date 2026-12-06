# Worked examples: 49 scenes from the 3 films

Read this in phase 4, when you write `prompts\scenes\`. The scene writer (phase 9) never reads this file; it reads the `prompts\scenes\*.md` files you make from it.

**What an example is.** An example shows the agent how a scene at Razz's level was built: the shot list, the code, the frames and why it works. It is for **learning, not copying whole**: every film gets new scene code. Razz: "nothing static; the style should be the same, all the transitions smooth; new code is no problem."

## How to write each example into `prompts\scenes\<group>.md`
1. **Read the source lines.** Grep the shot comment or `SC.<name>` first to confirm the range; the ranges are as of 06-Dec-2026.
2. **Write the shot list:** each shot with its start and end (film time), what it shows, its camera move and its transition in.
3. **Pick the code excerpt:** the 10–25 lines that carry the idea (for example the `mapFight` call and its timing, not the whole scene), with the file and lines.
4. **Make a 6-frame strip** from the film over the scene, with film times burned in: `prompts\refs\frames\<film>-<example>-strip.jpg`. Also cut 2 single frames (540×960) for the vision model's references.
5. **Write "Why it works"** in 3 lines: depth, people, motion, what the line says and what is shown.
6. **List the rules it satisfies,** by ledger id.

## Batch 1: Zorawar Singh v6
- **Source:** `E:\coding\shorts-github\zorawar-singh\gen-v6\scenes.mjs`.
- **Film:** `zorawar-singh\renders\zorawar-singh-v6.mp4`.
- **Film times:** shot A of each scene starts at the scene's start, given by `v6\timing.json` OFF:
  - hook 0;
  - wazir 9.37;
  - ladakh 27.07;
  - baltistan 50.87;
  - tibet 69.77;
  - winter 92.97;
  - toyo 112.37;
  - chorten 134.93;
  - legacy 146.40;
  - ending 171.47.

| # | Example | Shows | Scene, shot, lines | Film time | Rule files (`prompts\`) |
|---|---|---|---|---|---|
| 1 | hook question | the hero's silhouette against a pale sky in a gust; the question as the title; the first frame is already the picture | hook A, 57–75 | 0.0–3.2 | `story\script.md`, `style\text-and-framing.md` |
| 2 | realm map | a parchment map (frame, grid, compass, scale, year ribbon); territories colour in; places appear on their words; a route to the goal | hook B, 76–112 | 3.2–6.4 | `battles\maps-and-battles.md` |
| 3 | name reveal | sword raised, both flags beside him, the name title | hook D, 113–128 | 6.4–9.4 | `people\characters.md`, `story\respect.md` |
| 4 | origin walk | he walks away from home, a bundle on a stick | wazir B, 143–159 | ~11–14.2 | `style\motion.md` |
| 5 | drill yard | ranks drill before a palace; the hero marches in; the ruler watches | wazir C, 160–173 | 14.2–18.6 | `people\soldiers.md` |
| 6 | crane to the fort | a crane up from the river to a regional fort on its hill, 5 depth layers | wazir D, 174–185 | 18.6–20.3 | `buildings\castles.md`, `buildings\places-and-props.md` |
| 7 | object insert | a close-up of the object the line names (a ledger on a spoiled sack) | wazir E, 186–197 | 20.3–22.6 | `buildings\places-and-props.md` |
| 8 | court approval | the ruler approves; face to face | wazir F, 198–207 | 22.6–24.5 | `people\characters.md` |
| 9 | fort in its valley | the valley and its fort; the men raise their weapons | wazir G, 208–221 | 24.5–27.1 | `buildings\castles.md` |
| 10 | mountain climb | a roped climb on ice; one man slips and is hauled back | ladakh B, 243–258 | 32.1–34.2 | `style\motion.md` |
| 11 | campaign battle map | routes and three clashes on their words, each with a push-back and a stamp | ladakh C, 259–280 | 34.2–38.2 | `battles\maps-and-battles.md` |
| 12 | battle beat, ground | the board holds ≥1.0 s after the push-back; a strong whip-pan hit; the ground fight (2+ falls, leader recoil, punch-in, fire if stormed) | ladakh D, 281–295 (also ladakh H 338–351, baltistan F 463–475, tibet D 555–573) | 38.2–39.7 (49.3–50.9, 68.1–69.8, 87.4–90.3) | `battles\maps-and-battles.md` |
| 13 | fight on the map | the fight on the campaign map itself (14 a side, falls, swords, dust, a rout), with the camp burning; no cut-away | tibet C, 517–554 (`mapFight` at 531); legacy B, 896–920 (at 906) | 79.0–87.4; 149.7–155.1 | `battles\maps-and-battles.md` |
| 14 | tribute | the defeated ruler holds a tray and a white khata in both hands; the general bows his head | ladakh E, 296–309 | 39.7–44.9 | `people\characters.md` |
| 15 | night revolt | torches along a wall at night | ladakh F, 310–321 | 44.9–46.0 | `buildings\places-and-props.md` |
| 16 | march on the map | a fast march with a day counter | ladakh G, 322–337 | 46.0–49.3 | `battles\maps-and-battles.md` |
| 17 | river crossing | a board: the broken bridge; trees felled; logs laid; a crossing in single file | baltistan B–D, 371–435 | 53.5–63.7 | `buildings\castles.md` |
| 18 | siege board | the fort ringed; the days pass; the banner changes; a surrender, so no fire | baltistan E, 436–462 | 63.7–68.1 | `buildings\castles.md`, `story\script.md` |
| 19 | hero on horseback | the frame of the campaign: the general on his horse before mixed ranks, the sacred mountain behind | tibet B, 501–516 | 74.4–79.0 | `animals\animals.md` |
| 20 | victory title | the victory line over the taken place (फ़तेह) | tibet E, 574–588 | 90.3–93.0 | `style\text-and-framing.md` |
| 21 | supply line breaks | a map: snow over the passes; the supply line greys and breaks | winter B, 607–633 | 96.0–98.6 | `battles\maps-and-battles.md` |
| 22 | hardship | the last sack upturned; men at a dying fire; a musket stock broken for fuel | winter C–E, 634–678 | 98.6–107.5 | `weapons\weapons.md` |
| 23 | the enemy arrives | a large army crests a ridge at dawn; a long horn at the blower's mouth | winter F–G, 679–716 | 107.5–112.4 | `people\soldiers.md` |
| 24 | last stand | a board in a snowstorm; the ground fight; the matchlock shot (a jolt, no blood); he fights on; a spear ride into gold; on one knee; the snow takes the field | toyo B–G, 739–840 | 116.7–134.9 | `story\respect.md` |
| 25 | honour by the enemy | khatas at the chorten, heads bowed, eyes open | chorten B, 860–875 | 142.1–146.4 | `story\respect.md` |
| 26 | treaty | notes across a low table; the seal comes down; the seal on the map | legacy C–D, 921–951 | 155.1–160.2 | `buildings\places-and-props.md` |
| 27 | today | the place today (the tricolour over Leh) and the modern namesake (a light tank) | legacy E–F, 952–975 | 160.2–166.2 | `buildings\places-and-props.md` |
| 28 | sunrise title | sunrise; the hero on a ridge; the epithet becomes the name | legacy G, 976–994 | 166.2–171.5 | `style\style.md` |
| 29 | flag finale | the Nishan Sahib at sunrise, ranks around it; the Khalsa greeting | ending, 1002–1020 | 171.5–178.0 | `story\respect.md` |

## Batch 2: Akali Phula Singh v9 and Hari Singh Nalwa v5
- **Akali sources:** `E:\coding\shorts-github\tools\akali-generator.mjs`; film `akali-phula-singh\renders\akali-phula-singh-v9.mp4`.
- **Nalwa sources:** `tools\nalwa-generator.mjs` (the v5 look); film `hari-singh-nalwa\renders\hari-singh-nalwa-v5.mp4`.
- **Film times:** find each one from the film's own timeline section (grep `timeline` near the scene) or its build output, and confirm by looking at the frame.

| # | Example | Shows | Source | Rule files |
|---|---|---|---|---|
| 30 | cannon siege | a fort besieged by cannon: crews, recoil, one sound per shot, the wall breaking after the hit | Akali `SC.wins` A (1285–1296) and K "the Akali gun" (1361–1373) | `buildings\castles.md`, `weapons\weapons.md` |
| 31 | quiet aftermath | the aftermath in three depths: silhouettes and dropped gear, no wounds | Akali `SC.wins` B (1297–1312) | `story\respect.md` |
| 32 | time passes | sickness in the camp; months pass and the fort still stands | Akali `SC.wins` C–D (1313–1332) | `buildings\places-and-props.md` |
| 33 | sacred place | Darbar Sahib, face to face; gold leaf rising over Harmandir Sahib; the Akal Takht | Akali `SC.wins` E, G (1333–1348); `SC.takht` (872–1037) | `story\respect.md` |
| 34 | the jatha rides out | 43 riders out of a city gate, Nishan Sahibs, a gun among them | Akali `SC.wins` R (1349–1360) | `animals\animals.md`, `people\soldiers.md` |
| 35 | cavalry charge | a charge from left to right, in depth lanes | Akali `SC.wins` L (1374–1383) | `style\motion.md` |
| 36 | fort fateh | the fort is taken; the flag goes up | Akali `SC.wins` M (1384–1392) | the फ़तेह rule |
| 37 | bridge of boats | a real map, then the broken bridge of boats, then riders crossing, then a small fort ringed | Akali `SC.nowshera` (1538–1689), `boat()` 637 | `buildings\castles.md` |
| 38 | full battle | the full battle treatment (Nowshera) | Akali `SC.nowshera` timeline (1690–1844); Nalwa §5 (1764–1919) | `battles\maps-and-battles.md` |
| 39 | the elephant | the elephant, to scale with men, with no elephant sound | Akali `SC.elephant` (1845–2014), `elephant()` 388–403 | `animals\animals.md` |
| 40 | summons at court | a summons; the ruler and the hero face to face | Akali `SC.summons` (1038–1207) | `people\characters.md` |
| 41 | legend hook | his eyes open; an enemy mother hushes her child with his name | Nalwa §1 HOOK (1437–1480) | `story\script.md` |
| 42 | the gateway | a thousand years of invasions through one gate, then the gate is locked | Nalwa §2 KHYBER (1481–1562) | `battles\maps-and-battles.md` |
| 43 | tiger fight | the boy at court, the tiger, the title given | Nalwa §3 BAGHMAR (1563–1689) | `animals\animals.md`, `style\motion.md` |
| 44 | the rise on the map | a map of the rise: battle after battle, a counter | Nalwa §4 RISE (1690–1763) | `battles\maps-and-battles.md` |
| 45 | frontier sweep | the frontier line sweeps west to the mouth of the pass | Nalwa §6 PESHAWAR (1920–1954) | `battles\maps-and-battles.md` |
| 46 | a fort rises | a time-lapse: walls rise, the flag goes up, the gate shuts | Nalwa §7 JAMRUD (1955–2009) | `buildings\castles.md` |
| 47 | fort under siege | an army surrounds a small fort; the hero rides to its relief | Nalwa §8 SIEGE (2010–2122) | `battles\maps-and-battles.md` |
| 48 | the last order | the duel, the wound (non-graphic), the last order; the fort does not fall | Nalwa §9 (2123–2216) | `story\respect.md` |
| 49 | legend shadow | his shadow over the land; the child under the quilt; the name | Nalwa §10 LEGEND (2217–2279) | `style\style.md` |

## Grouping into `prompts\scenes\`
| File | Examples |
|---|---|
| `hook.md` | 1, 2, 3, 41 |
| `journey.md` | 4, 10, 16, 17, 19, 21, 22, 34, 37 |
| `court.md` | 5, 7, 8, 14, 26, 40 |
| `places.md` | 6, 9, 15, 27, 33, 42, 46 |
| `maps.md` | 2, 11, 16, 21, 44, 45 |
| `battles.md` | 11, 12, 13, 23, 35, 38 |
| `sieges.md` | 18, 30, 32, 36, 47 |
| `animals.md` | 19, 39, 43 |
| `death-and-honour.md` | 24, 25, 31, 48 |
| `legacy-and-endings.md` | 20, 28, 29, 49 |

An example may appear in two files; write it once and link it from the other.

## Choosing the kind of shot (for `agents\storyboard.md`)
- A line that names a place and a movement → a map shot (11, 16, 21, 44, 45).
- A battle → its `mode`: `map` → a fight on the map (13); `ground` → the battle beat (12); `both` → 13, then 12.
- A line that names an object → an object insert (7). A line that names a person → a shot where that person is drawn with their card.
- The first line → a hook (1 or 41), then a realm map or the topic's own picture, then a name reveal (3).
- A Sikh-history film ends with the flag finale (29).
