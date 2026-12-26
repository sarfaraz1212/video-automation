# Khalsa soldiers
**Use for:** the Sikh side in all three finished films. Years named in the notes: 1823 (Nowshera), 1837 (Jamrud), 1838-44 (the regulars), 1841 (the flag). The Chamkaur run names no year here.

## What you can call

### Regulars, 1838-44
Zorawar v6. A small detachment carries the Raj's flag. The army in that film stays mostly Dogra, Ladakhi and Balti.

| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `jawan(id, x, y, k, flip, 'khalsa', weapon)` | a foot soldier: scarlet coat, white trousers, black cross-belts, red, crimson or yellow turban, never a shako | `kit/soldiers/khalsa/look.mjs:4` | Zorawar v6 | approved |
| `sawar(id, x, y, k, flip, 'khalsa', weapon)` | a rider seated on a horse | `kit/rig.mjs:517-525` | Zorawar v6 | approved |

### Akali's Nihangs
Akali v9. Call `akaliScope(id)` (`kit/akali/index.mjs:454`) and `akaliSeed(n)` (`kit/akali/index.mjs:456`) first. The first sets the scene id on the gradients. The second sets the random numbers behind a crowd.

| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `nihangSikh(id, o = {})` | a nihang of the jatha: blue robe, a small dumala with one chakkar, black beard (every third one in a saffron turban) | `kit/soldiers/khalsa/index.mjs:9` | Akali v9 | approved |
| `akaliArmy(pfx, rows, { pal: 'nihang' })` | rows of foot soldiers, back to front. Each row is `[y, scale, count, x0, dx]`. `o.mounted: true` draws horsemen | `kit/akali/index.mjs:471` | Akali v9 | approved |
| `akaliRider(id, x, y, s, o = {})` | a mounted Nihang. The rider sits on the saddle, the near leg hangs to a stirrup. `o` is `{ pal, pose, item, coat, flip }` | `kit/akali/index.mjs:467` | Akali v9 | approved |

### Nalwa's army
Nalwa v5. `weapon` is `sword`, `lance` or `jezail`.

| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `nalwaKhalsaFoot(id, x, y, k, flip, weapon)` | a Khalsa foot soldier: saffron coat and blue dastar, or a blue coat and saffron dastar with a lance | `kit/soldiers/khalsa/index.mjs:15` | Nalwa v5 | approved |
| `nalwaKhalsaRider(id, x, y, k, flip, weapon)` | the same soldier mounted on the film's horse | `kit/soldiers/khalsa/index.mjs:17` | Nalwa v5 | approved |

### Chamkaur, pending approval
Not in any finished film. A later Chamkaur run. The card says pending approval.

| Call | What it draws | Code | Seen in | Status |
|---|---|---|---|---|
| `sikh(id, x, y, k, flip, weapon, i, o = {})` | a Sikh of Chamkaur on the jawan body: blue, cream or saffron coat and pagri by `i` | `kit/soldiers/khalsa/index.mjs:13` | not in any finished film | pending approval |
| `sikhMan(id, i, k, o = {})` | a Sikh of Chamkaur on the man() rig: one of three looks, full beard | `kit/soldiers/khalsa/index.mjs:11` | not in any finished film | pending approval |

## Look
Regulars: `kit/soldiers/khalsa/look.mjs:4`. Nihangs: `kit/soldiers/khalsa/look.mjs:7`. Chamkaur: `kit/soldiers/khalsa/look.mjs:9-18`.

## Flag and weapons
Saffron Nishan Sahib. For 1841, `nishanSahib(id, x, y, k, o = {})` (`kit/lib/armies.mjs:39-50`, approved): a triangular saffron-yellow cloth on a tall pole, with a khanda-shaped finial. In 1841 there is no Khanda on the flag's cloth (`o.emblem` exists if Razz wants it). Always upright; never on the ground, trampled or falling.
The Nalwa film uses `nalwaNishan(id, x, y, k = 1, flip = false)` (`kit/nalwa/props.mjs:252`, approved): a saffron pennant with a khanda on a tall blue pole. The plan check dates this emblem to 1930, so a shot that uses it needs `allow_symbols: [{"symbol": "khanda-flag", "reason": "approved Nalwa v5 look"}]` in the storyboard.
The flag goes with the advancing and winning army (the hook, the Skardu victory, the Tibet march and Taklakot). It is not drawn at To-yo or in a defeat.
