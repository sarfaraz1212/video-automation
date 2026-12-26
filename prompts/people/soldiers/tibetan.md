# Tibetan soldiers
**Use for:** the Tibetan side in Zorawar Singh v6. The flag note is for 1841.

## What you can call
| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `jawan(id, x, y, k, flip, 'tibet', weapon)` | a foot soldier on one body. `weapon` is `sword`, `musket`, `spear`, `torch`, `horn` or `none` | `kit/soldiers/tibetan/look.mjs:4` | Zorawar v6 | approved |

`sawar(id, x, y, k, flip, 'tibet', weapon)` (`kit/rig.mjs:517-525`, approved) seats the same soldier on a horse.

## Look
The colours are `kit/soldiers/tibetan/look.mjs:4` (coat, fur cap, sash).

## Flag and weapons
Plain coloured banners and prayer flags. No Qing dragon and no snow-lion flag: they did not exist in 1841. `pennant(id, x, y, k, flip, col = '#f0962a', col2 = '#b8243a', h = 520)` (`kit/rig.mjs:595-600`, approved) draws a plain banner when its colours are passed. `prayerFlags(id, a, b, n, size = 36, sag = 40)` (`kit/rig.mjs:563-571`, approved) is a string of flags from `a` to `b`.
