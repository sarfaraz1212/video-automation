# Horses and riders: id `horses`

**Approved: Nalwa v5 for the hero on his horse; the kit (Zorawar gen-v4) for horses and cavalry in general.** Both are the same family: a side-view horse, a soldier or a full puppet in the saddle.

| | |
|---|---|
| Frames | `refs\riders-v5.jpg` (Nalwa v5 1:36: Nalua on his white horse leading the Khalsa), `refs\zorawar-v3-full.jpg` is on foot; Akali v9 cavalry fording a river at 3:00-3:10 (`akali-phula-singh-v9.mp4`) |
| Kit | Native: `horse()`, `sawar()`, `heroRide()` and the `RIDER` table are in `kit\rig.mjs` (copied from `zorawar-singh\gen-v4\rig.mjs`). |

## The code (checked 05-Dec-2026)
| What | Where |
|---|---|
| Kit horse, soldier on a horse, hero on a horse | `zorawar-singh\gen-v4\rig.mjs`: `horse(id, x, y, k, coat, mane, tack)` 392-408, `sawar(id, x, y, k, flip, type, weapon, coat)` 410-418, `heroRide(p, pal, o)` 420-430, `RIDER` line 313 |
| Nalwa v5 versions (the hero's white horse) | `tools\nalwa-generator.mjs`: `horse()` 477-492, `sawar()` 1052-1064, `heroRide(p, kind, o)` 1067-1080 (e.g. `heroRide('n-NE', 'nalwa', NE)` near line 1830) |
| Akali v9 versions | `tools\akali-assets.mjs` `mounted(id, x, y, s, o)` from line 93 and `mountedRj()` from line 114 (`ART.mounted`, `ART.mountedRj`); `horseRider()` in `akali-generator.mjs` 384-386 |
| Walk and gallop | the kit engine's `jog()`, `gallop()`, `bob()` (see KIT.md) |

## Rules (from `animals\animals.md` §2 and `people\soldiers.md` §7)
- Horse shoulder about **0.85x a man** at the same depth (`RIDER.horse`).
- Rider: thigh along the saddle, lower leg down the horse's side, foot below the belly line.
- Everyone who rides is on a horse; a fording horse has water over its legs, a waterline and spray.
- Charges run in depth lanes, two or three ranks behind a leading pair, with dust.
- The hero's horse: white for Nalua (v5), as in the frame.
