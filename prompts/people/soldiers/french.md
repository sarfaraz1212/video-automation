# French soldiers
**Use for:** not in any finished film. `kit/REFERENCE.md` lists `french` as a `jawan` type, and `kit/soldiers/french/look.mjs` says it is Napoleon's soldiers for the Zorawar hook. Zorawar v6 and `kit/fixtures/zorawar/scenes.mjs` never call `jawan(..., 'french')`. The hook draws `PAL.napoleon`, one man, not this rank.

## What you can call
| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `jawan(id, x, y, k, flip, 'french', weapon)` | a foot soldier on one body. `weapon` is `sword`, `musket`, `spear`, `torch`, `horn` or `none` | `kit/soldiers/french/look.mjs:4` | not in any finished film | approved |

`sawar(id, x, y, k, flip, 'french', weapon)` (`kit/rig.mjs:517-525`, approved) would seat the same soldier on a horse. No finished film calls it.

## Look
The colours are `kit/soldiers/french/look.mjs:4`: a dark coat, a shako, grey trousers.

## Flag and weapons
Tricolour, from 1794. The Zorawar fixture draws it as a local `frFlag` (`kit/fixtures/zorawar/scenes.mjs:14`), beside Napoleon. It is not a kit block. `tiranga()` is the Indian flag, not this one.
