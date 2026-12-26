# Balti soldiers
**Use for:** the Balti side in Zorawar Singh v6. These notes give that film's period as 1834-1841.

## What you can call
| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `jawan(id, x, y, k, flip, 'balti', weapon)` | a foot soldier on one body. `weapon` is `sword`, `musket`, `spear`, `torch`, `horn` or `none` | `kit/soldiers/balti/look.mjs:4` | Zorawar v6 | approved |

`sawar(id, x, y, k, flip, 'balti', weapon)` (`kit/rig.mjs:517-525`, approved) seats the same soldier on a horse.

## Look
The colours are `kit/soldiers/balti/look.mjs:4` (coat and Balti cap). The Mughal soldiers of Chamkaur are drawn on this same body. See `people\soldiers\mughal.md`.

## Flag and weapons
Olive banner. `banner(id, x, y, k, flip, col = '#2a4a7a', edge = '#e8e0d0', h = 520)` (`kit/rig.mjs:601-607`, approved). Pass an olive `col`.
