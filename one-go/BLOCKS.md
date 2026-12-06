# Code blocks and their references

Read this in phase 3. A **block** is a drawing function that carries the style of the 3 films: a person, an army, a fort, a map, a sky, a camera move, a transition, an effect. The agent writes new scenes for every film, but draws them with these blocks, so the style stays the same.

Every block gets a **card** in `kit\blocks\<group>.md` and an entry in `kit\blocks.json`. The card holds:
- its signature, and what it draws;
- where its feet or base are, and its size against `FIG()`;
- its options and one usage line;
- **its reference:** the source film, file and lines, a reference frame (`prompts\refs\frames\<film>-<block>.jpg`, cut from the film where it is on screen), and the library card if there is one;
- its status (`approved` | `pending approval`).

Line numbers are as of 06-Dec-2026. Confirm them with grep before cutting.

## Already in the kit (copied from Zorawar gen-v6 in phase 1): cards only
The source is `E:\coding\shorts-github\zorawar-singh\gen-v6\`, plus `lib\forts.mjs` and `lib\armies.mjs`. Each exported function gets a card and a reference frame from `zorawar-singh-v6.mp4`.

| Group | Blocks (file) |
|---|---|
| People and rig | `toon`, `PAL` (the cast), `FIG` (one height table), `man`, `jawan`, `horse`, `sawar`, `heroRide`, `yak`, `ik`/`fk`, `P` (poses), headwear inside `toon` (`rig.mjs`) |
| Flags and small things | `pennant`, `banner`, `prayerFlags`, `cairn`, `chorten`, `flames`, `campfire`, `tent`, `sack`, `tiranga`, `tank`, `lamp`, `horn` (`rig.mjs`); `nishanSahib`, `OUTFITS` (`lib\armies.mjs`) |
| Armies | `denseRanks`, `headCount`, `gapCheck` (`lib\armies.mjs`); `formation`, `swarm`, `squeeze`, `unit` (`war.mjs`) |
| Forts and ground | `groundAt`, `footing`, `contactShadow`, `hillFort`, `dograFort`, `dzong`, `taklakot`, `spurFort`, `toWorld`/`toLocal` (`lib\forts.mjs`); `dograHill`, `skardu`, `reasi`, `leh`, `jammu`, `kahlur`, `hall`, `brokenBridge`, `logBeam`, `plantedTalwar`, `kailash`, `lake` (`settings.mjs`) |
| Skies and land | `sky`, `stars`, `sun`, `moon`, `peaks`, `field`, `cloudBank`, `crevasses`, `rocks`, `poplar`, `deodar`, `birch` (`settings.mjs`); `ground`, `ridge`, `water` (`war.mjs`) |
| Maps and battles | `campaignMap`, `mapFrame`, `PLACES`, `place_`, `arrow`, `drawArrow`, `label`, `labelIn`, `card`, `place`, `clash`, `pushBack`, `recoil`, `loss`, `stamp`, `stampIn`, `dayWheel`, `northArrow`, `LEGEND` (`war.mjs`); `mapFight` (`mapfight.mjs`); `groundFight`, `burning` (`fight.mjs`) |
| Camera and transitions | `shot`, `cam`, `camC`, `truck`, `truckSet`, `whip` (`strong` = the whip-pan hit), `punch`, `gust` (snow gust), `flagWipe` (prayer-flag wipe), `fog`, `shake` (`engine.mjs`) |
| Effects | `snow`, `weather`, `drift`, `frost`/`frostOff`, `pop`, `goldIn`, `sparks`, `ring`, `burst`, `hit`, `puff`, `breath`, `glow`, `glints`, `rays` (`engine.mjs`) |
| Text | `kw` (keyword strip), `title`, `counter`, `FONTS` (`engine.mjs`) |
| Sound | `sfx` with the `SFX` table, `BURST`, `SFX_DUCK` and the voice levelling (`build.mjs`) |

## To port from Akali Phula Singh v9 (phase 3)
Sources are in `E:\coding\shorts-github\tools\`; the film is `akali-phula-singh\renders\akali-phula-singh-v9.mp4`.

| Block | Source | Library card |
|---|---|---|
| Akali Phula Singh, young Phula, Naina, nihangs (PAL entries) | `akali-generator.mjs` `PAL.phula, young, naina, nihang` 82–91; `person()` 178–215 | `library\cast\akali-phula-singh.md` |
| Akali dumala | `akali-assets.mjs` `akaliDumala()` 35–44 | same |
| Talwar | `akali-assets.mjs` `talwar()` 24–32 | — |
| Sher Singh | `akali-generator.mjs` `RJ_SHER` with `rjToon()` 614 | `library\cast\others.md` |
| Elephant | `akali-generator.mjs` `elephant()` 388–403 | `library\assets\elephant.md` |
| Akal Takht | `akali-generator.mjs` `takht()` 404–415 | `library\assets\forts-and-palaces.md` |
| Harmandir Sahib | `akali-assets.mjs` `harmandir()` 260– (wrapper at `akali-generator.mjs` 650) | same |
| Fort, hill fort, the fort breaking | `akali-assets.mjs` `fort()`, `hillFort()`, `fortBreak()` 185–260 | same |
| Cannon | `akali-assets.mjs` `cannon()` 166 | `library\assets\props.md` |
| Boat of the bridge of boats | `akali-generator.mjs` `boat()` 637–; the map boats `ns-mb` near 1556 | — |
| Riders (the jatha) | grep `SC.wins` R (1349–1360) for the rider function it calls | `library\assets\horses-and-riders.md` |

## To port from Hari Singh Nalwa v5 (phase 3)
Sources are in `E:\coding\shorts-github\tools\nalwa-generator.mjs` (the v5 look). The film is `hari-singh-nalwa\renders\hari-singh-nalwa-v5.mp4`.

| Block | Source | Library card |
|---|---|---|
| Hari Singh Nalwa, young Nalwa (PAL) | `PAL.nalwa, PAL.young` 980–987; `head()` hw `nalwa` 381–391; chainmail and hair 285–288; armour and shawl 438–452; `toon()` 416–472 | `library\cast\hari-singh-nalwa.md` |
| Maharaja Ranjit Singh | `PAL.ranjit` 989–991 | `library\cast\ranjit-singh.md` |
| Akbar Khan, Azim Khan, Mahan Singh, the Ghazi | `PAL.akbar` 993–996, `PAL.azim` 997–1000, `PAL.mahan` 1004–1006, `PAL.ghazi` 1010 | `library\cast\others.md` |
| Nalwa riding | `horse()`, `sawar()` 477–492; `heroRide()` 1052–1080 | `library\assets\horses-and-riders.md` |
| Tiger | `tiger()` 1082–1124 | `library\assets\props.md` |
| Cannon and muzzle flash | `cannon()`, muzzle 1082–1124 | same |
| Jamrud fort | `fortJamrud()` 1164–1178 | `library\assets\forts-and-palaces.md` |
| Khyber and darbar backgrounds | `khyberBg()`, `darbarBg()` 1246–1288 | same |
| Parchment map | `MAPP`, `cityXY`, `mapBase()`, `swordsMark`, `coin()` 1181–1242 | `library\assets\maps-and-boards.md` |

## How to port a block
1. Copy the function and what it needs into `kit\cast\` or `kit\settings\`.
2. Change only the shape of the code:
   - use the kit's `toon()`, `FIG()` and `OL`;
   - ids get a prefix argument;
   - the feet or base stand on a ground line, with `contactShadow`;
   - add the `data-k` tags (phase 6).
3. Draw it alone in a 1080×1920 test scene. Snapshot it, and make the side-by-side sheet with the reference frame.
4. Check that these are the same as the reference: the dastar or turban, plumes, beard, dress, colours and proportions. Note the result in STATE.
5. Set the library card's `kit` field to the new module, and keep `library.py check` green.

## New drawings (any film)
A person or thing with no block is drawn new, in the film's `cast.mjs` or `new-blocks.mjs`. It gets:
- a test: ground contact and proportions against `FIG()`;
- 2–3 references from Wikimedia Commons, with their licences noted;
- a side-by-side sheet;
- the vision item "matches its references".

Its status is `pending approval` until Razz approves it. Then it gets a card and a reference frame, and joins `blocks.json`.
