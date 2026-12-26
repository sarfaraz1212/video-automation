# Afghan (Pathan) soldiers
**Use for:** the rival army in Hari Singh Nalwa v5 and Akali Phula Singh v9, drawn with the same care as the hero's side. Nalwa names 1823 (Nowshera) and 1837 (Jamrud). The Akali film's year is not in these notes.

## What you can call
| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `ghazi(id, X, Y, s = 1, o = {})` | a ghazi, an Afghan swordsman of the rival army, in a brown chapan | `kit/soldiers/afghan/index.mjs:6` | Nalwa v5 | approved |
| `nalwaAfghanFoot(id, x, y, k, flip, weapon)` | an Afghan foot soldier: pale turban over a maroon kulla, a green, brown or slate coat. `weapon` is `sword`, `lance` or `jezail` | `kit/soldiers/afghan/index.mjs:8` | Nalwa v5 | approved |
| `nalwaAfghanRider(id, x, y, k, flip, weapon)` | the same soldier mounted on the film's horse. In the film the riders are only seen as a dusk silhouette in the Khyber | `kit/soldiers/afghan/index.mjs:10` | Nalwa v5 | approved |
| `akaliArmy(pfx, rows, { pal: 'afghan' })` | rows of Afghan foot soldiers. Each row is `[y, scale, count, x0, dx]` | `kit/akali/index.mjs:471` | Akali v9 | approved |
| `akaliArmy(pfx, rows, { pal: 'afghan', mounted: true })` | the same rows as horsemen | `kit/akali/index.mjs:471` | Akali v9 | approved |

Call `akaliScope(id)` (`kit/akali/index.mjs:454`) and `akaliSeed(n)` (`kit/akali/index.mjs:456`) before `akaliArmy`.

## Look
The ghazi's colours are `kit/soldiers/afghan/look.mjs:4`. The Akali film's Afghan palette is `kit/soldiers/afghan/look.mjs:7`. The Nalwa rank soldiers are drawn in `kit/nalwa/soldiers.mjs`.

## Flag and weapons
Plain green, no text. `afghanBanner(id, x, y, k = 1, flip = false, col)` (`kit/nalwa/props.mjs:254`, approved): a plain green standard with a white border.
