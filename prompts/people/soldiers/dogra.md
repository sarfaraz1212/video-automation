# Dogra soldiers
**Use for:** Zorawar Singh's army, the Jammu side, in Zorawar Singh v6. These notes give that film's period as 1834-1841.

## What you can call
| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `jawan(id, x, y, k, flip, type, weapon = 'sword', o = {})` with `type` `'dogra'` or `'dograW'` | a foot soldier on one body. `weapon` is `sword`, `musket`, `spear`, `torch`, `horn` or `none` | `kit/soldiers/dogra/look.mjs:4-7` | Zorawar v6 | approved |
| `sawar(id, x, y, k, flip, type, weapon = 'sword', coat)` with the same `type` | a rider seated on a horse | `kit/rig.mjs:517-525` | Zorawar v6 | approved |

## Look
No uniform: muted layered coats, a blanket wrap over one shoulder, a pagri in saffron, crimson or yellow, matchlock or spear, talwar, round shield. `dograW` is the same with a sheepskin collar and a heavier wrap, for the Tibet march. Winter campaign gear belongs only to a snow scene.

## Flag and weapons
Saffron and crimson swallow-tail pennant. An artist's choice: no source describes it. `pennant(id, x, y, k, flip, col = '#f0962a', col2 = '#b8243a', h = 520)` (`kit/rig.mjs:595-600`, approved).
