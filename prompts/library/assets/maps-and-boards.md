# Maps and battle boards: id `maps`

Two kinds, one family (parchment, mountain glyphs, blue rivers, Devanagari names). The rules for both are in `battles\maps-and-battles.md`.

| Kind | Use it for | Approved in | Frames | Code (paths from `E:\coding\shorts-github\`) | Kit |
|---|---|---|---|---|---|
| **Parchment campaign map** | where it happened, the route of a campaign, a run of victories by year | Nalwa v5 | `refs\map-v5-parchment.jpg` (1:12: the conquests with a year plaque), `refs\map-v5-peshawar.jpg` (1:44: Peshawar, Khyber, Jamrud, Attock) | `tools\nalwa-generator.mjs`: `mapBase(pre)` 1185-1217, `MAPP(lon, lat)` line 1181 (longitude and latitude to the page), `cityXY(c)` 1184 with `CITY`, `swordsMark(id, x, y, k)` 1219 (crossed-swords victory mark), `coin(id, x, y, r)` 1225 | port |
| **Battle board** | who stood where and who pushed whom: units, arrows, clashes, losses, swarms, the push-back | Zorawar v3 and v4 | `refs\board-v3-indus.jpg` (1:03), `refs\board-v3-skardu.jpg` (1:13: the siege ring), `refs\map-v3-campaign.jpg` (1:28: the Tibet campaign) | `zorawar-singh\gen-v4\war.mjs`: `campaignMap(id, box, rect, file, o)` 186-223, `unit()` 19-31, `arrow()` 91-103 and `drawArrow()`, `card()` 121-133 (the hero medallion), `clash()` 59-70, `swarm()` 137-150, `loss()`, `squeeze()`, push-back (v4) | native |

The Akali films have their own `map(pfx, file, box, rect, names)` in `tools\akali-assets.mjs` 332-363 (Natural Earth rivers); the two above cover what it does.

## The look of the parchment map (Nalwa v5)
A cream parchment page with a thin double border; brown mountain glyphs with snow caps along the north; blue rivers; black city dots with Devanagari names; orange route lines that draw in; crossed-swords marks for victories; a year plaque in a bordered box at the bottom that counts up (1807, 1818, 1819 ...).

## Rules that matter most
- Real geography: rivers from Natural Earth (`akali-phula-singh\work\v8\ref-dl\ne_10m_rivers.geojson`), places by longitude and latitude (`MAPP`), never guessed.
- A board is followed by a ground shot or a close-up (the rhythm in `battles\maps-and-battles.md` §1).
- Every number or date shown names its dossier source.
