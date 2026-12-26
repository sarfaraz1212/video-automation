# Props: tiger, cannons, Nishan Sahib: id `props`

| Prop | Approved in | Frame | Code (paths from `E:\coding\shorts-github\`) | Kit |
|---|---|---|---|---|
| **Tiger** (side view, the jaw opens; the young Hari Singh's bare-handed fight) | Nalwa v5 | `refs\tiger-v5.jpg` (0:44) | `tools\nalwa-generator.mjs` `tiger(id, x, y, k, flip)` 1082-1106, `jungleBg(pre)` 1298 | port |
| **Field cannon** (with flash and recoil; bronze option) | Nalwa v5; Akali v9 | `refs\multan-v9-fort.jpg` (cannons before Multan) | `tools\nalwa-generator.mjs` `cannon(id, x, y, k, flip)` 1108-1122 with `muzzle()` line 1124 and the `fireC()` tween inside its scene (about line 1401); `tools\akali-assets.mjs` `cannon(id, x, y, s, flip, bronze)` from line 166 (`ART.cannon`) | port |
| **Nishan Sahib** (saffron, blue Khanda) and the Khalsa army flags | Zorawar v4 research (Khalsa flag); Nalwa v5 | `refs\riders-v5.jpg` (flag behind the riders) | `lib\armies.mjs` `nishanSahib(id, x, y, k, o)` line 39 (use this one: it follows the v4 flag research); older `nishan()` 1145-1154 and `khanda()` 1136 in `nalwa-generator.mjs` | native |

Rules: `animals\animals.md` §4 (tiger: bloodless, non-graphic), `weapons\weapons.md` (cannons, held weapons), `people\soldiers.md` §5, `people\soldiers\khalsa.md` (the Nishan Sahib) and `story\respect.md` (flags and Sikh symbols).
