# Forts, castles, palaces and sacred places: id `forts`

Pick the drawing by the place. Each one below is approved in the film named; reuse it, and draw a new type only for a place none of them fits (then add it here). The rules for every building are in `buildings\castles.md` (never floating, scale, what a fort has, siege and fall, flags).

| Place type | Approved in | Frame | Code (paths from `E:\coding\shorts-github\`) | Kit |
|---|---|---|---|---|
| **Frontier mud-brick fort** (Jamrud, Khyber forts) | Nalwa v5 | `refs\jamrud-v5-fort.jpg` (2:02) | `tools\nalwa-generator.mjs` `fortJamrud(id, x, y, k)` 1164-1178, in `khyberBg(pre, o)` 1246-1274 | port |
| **Punjab plains fort** (Multan, Jahangira, Kasur): sandstone walls, round bastions, domes, studded gate; breach animation | Akali v9 | `refs\multan-v9-fort.jpg` (1:55), `refs\jahangira-v9-fort.jpg` (3:07) | `tools\akali-assets.mjs` `fort(id, x, y, s, o)` 185-219, `fortBreak(c, id, t)` 248-253, `hillFort(id, x, y, s)` 222-246 | port |
| **Dogra hill fort** (Reasi, Bhimgarh, Kishtwar) | Zorawar v3 (shape); v4 (footing) | `refs\hillfort-v3-reasi.jpg` (0:28) | `lib\forts.mjs` `hillFort(x, y, k, o)` line 62 with `HILL_PROFILE`, `footing()`, `groundAt()` | native |
| **Leh palace and Tibetan dzong** (Leh, Rudok, Taklakot) | Zorawar v3 (shape); v4 (footing) | `refs\dzong-v3-leh.jpg` (0:57) | `lib\forts.mjs` `dzong(x, y, k, o)` line 83, `taklakot(x, y, k, o)` line 102 | native |
| **Fort on a crag** (Skardu, Kharpocho) | Zorawar v4 | (v3 frame left out: it floated) | `zorawar-singh\gen-v4\settings.mjs` `skardu(pre, o)` 142-151; `lib\forts.mjs` `spurFort(fx, k, profile, o)` line 126 | native |
| **Lahore darbar and throne** | Nalwa v5 | `refs\ranjit-v5-throne.jpg` (0:56) | `tools\nalwa-generator.mjs` `darbarBg(pre)` 1276-1288, `throne` 1290 | port |
| **Akal Takht** (white lower storey, gold upper storey with arches, gold dome) | Akali v9 | `refs\akali-v9-full.jpg` (1:00) | `tools\akali-generator.mjs` `takht(x, y, s)` 404-415 | port |
| **Harmandir Sahib** (as close to the real building as possible) | Akali v9 | `refs\harmandir-v9.jpg` (2:19, "दरबार साहिब", with Akali ji and the Maharaja) | `tools\akali-assets.mjs` `harmandir(pfx, x, y, s)` from line 260 (`ART.harmandir`; `akali-generator.mjs` line 650 calls it) | port |

"port" means phase 3 of `TASK-film-builder.md` copies the function into `kit\settings\` unchanged in look and adds a gallery sheet; "native" means it is already in the kit.

## Rules that matter most (full list in `buildings\castles.md`)
- A building sits **in** its ground: `footing()` and `groundAt()` from `lib\forts.mjs` (Zorawar v4 fixed Kishtwar, Skardu and Taklakot, which floated in v3).
- Scale from the height table: a gate about 1.6 men tall, a wall 3-4 men tall.
- A fort has walls with crenellations, bastions, a gate with doors, flags of its holder.
- Sacred places (Harmandir Sahib, Akal Takht) follow `story\respect.md`.
