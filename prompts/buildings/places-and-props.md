# Places, backgrounds and props

For every new film. Forts, bridges and temples have their own file (`buildings\castles.md`); weapons `weapons\weapons.md`; animals `animals\animals.md`; maps `battles\maps-and-battles.md`. This file holds the rest of the world.

## 1. Real-looking, from references
- Places and props look like the real thing, **traced from public-domain references** (photos, engravings, paintings), then simplified to the flat style. Razz: "darbar sahib should be as close as possible to real", "map should be beautiful", "sword looks trash."
- Ask Razz before downloading reference images. Reference frames and videos stay local and are never reused (`process\licensing.md`).
- Different places do not share one drawing (Rudok and Taklakot shared a dzong in Zorawar v2; Kailash was a "stylised banded dome": both redrawn).
- A named landmark (Kailash, Harmandir Sahib, Leh palace, Kharpocho) gets its own accurate shape.

## 2. Backgrounds are never empty
- **Three depth layers** (foreground, middle, far) plus **ambient life**: smoke, birds, flags, dust, water, torches, diyas, snow, motes.
- Settings keep their atmosphere: mountains with snow caps, river with a lighter edge, desert with haze, night village lights.
- Day and night shifts get a **real sky** (day, dusk, night with moon and stars, dawn).

## 3. Time passing
- A single day or night: a sky change with a colour flood.
- **Many days or years:** a sun-and-moon wheel or cycle plus a counter. The sun and moon are never up together; stars fade by day.
- A counter must **render**: check the frame (for example "१४ वर्ष", not just "वर्ष").

## 4. Show only who the line names
"Only show Afghans surrounding the castle" means no hero soldiers in that shot. A shot shows what the line says and nothing else.

## 5. Story order in the picture
- The picture order matches the narration order: cause before effect. The wall is not shown broken before the meeting that caused it (Akali v7 note 15).
- The thing a line names (the Darbar Sahib, the hilltop guns) is not hidden behind a figure or the title strip.

## 6. Time and place details worth keeping
- **Seasons and weather:** a snow layer over the map for winter; wind and snow sounds; frozen passes; supply arrows greying.
- **Tents and camps:** a tent is man-sized (a tent too big for the man was fixed in Zorawar v3).
- **Courts and darbars:** the throne, canopies, attendants, warm light; the ruler dignified and majestic, never comic.
- **Tribute and ritual objects:** a khata scarf and a tray for a formal tribute; brass vessels in a row for washing; gold leaf spreading over a dome. Respect rules in `story\respect.md`.
- **Maps:** parchment or painted; routes animated; rivers real (Natural Earth, public domain).

## 7. Mythology-specific places (Lakshmana)
Lanka at night (indigo sky, moon, golden domes with lit windows), battlefield at dusk, Swarga, Nikumbhila (dark cave with firelight), war camp, sunrise with the sun behind the hero's head, storm and maya (dark violet, heavy clouds, lightning), heaven and Brahma, ocean to Lanka. Full list in `E:\coding\shorts-github\prompts\shared\CHARACTER-BIBLE.md`.

## 8. Checks
- [ ] Each place looks like itself (traced from a reference).
- [ ] Three depth layers and ambient life; no empty background.
- [ ] Sky and time are right; counters render.
- [ ] Only the side or place the line names.
- [ ] Order of pictures matches order of narration.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `peaks`, `ridge`, `water`, `campfire`, `lamp`, `tank`, `birch`

**Code** (`kit/settings.mjs:24-48`, zorawar-v6): ranges are layered with haze so every ground shot has depth

<!-- src: kit/settings.mjs:24-48 -->
```js
export function peaks(seed, base, o = {}) {
  const R = rng(seed), x0 = o.x0 ?? -800, x1 = o.x1 ?? 1880, n = o.n || 6, hMin = o.hMin || 300, hMax = o.hMax || 700;
  const rock = o.rock || '#5a6a84', shade = o.shade || '#3e4c64', snowC = o.snow || '#f4f8ff', snowS = o.snowS || '#c8d8ee', line = o.line ?? 0.45;
  const pk = [], vl = [];
  const w = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) vl.push([x0 + i * w + (i && i < n ? (R() - 0.5) * w * 0.3 : 0), base - R() * (o.valley || 60)]);
  for (let i = 0; i < n; i++) pk.push([vl[i][0] + (vl[i + 1][0] - vl[i][0]) * (0.35 + R() * 0.3), base - hMin - R() * (hMax - hMin)]);
  if (o.big !== undefined) { const b = o.big; pk[b][1] = base - hMax * (o.bigK || 1.25); }
  let d = `M${x0},${base + 2400} L${r1(vl[0][0])},${r1(vl[0][1])}`;
  for (let i = 0; i < n; i++) d += ` L${r1(pk[i][0])},${r1(pk[i][1])} L${r1(vl[i + 1][0])},${r1(vl[i + 1][1])}`;
  d += ` L${x1},${base + 2400} Z`;
  let s = `<path d="${d}" fill="${rock}"/>`;
  for (let i = 0; i < n; i++) {
    const [px, py] = pk[i], [rx, ry] = vl[i + 1], [lx, ly] = vl[i];
    s += `<path d="M${r1(px)},${r1(py)} L${r1(rx)},${r1(ry)} L${r1(px + (rx - px) * 0.3)},${base + 2400} L${r1(px)},${base + 2400} Z" fill="${shade}"/>`;
    if (line > 0) {
      const f = line * (0.8 + R() * 0.4);
      const a = [px + (lx - px) * f, py + (ly - py) * f], b = [px + (rx - px) * f, py + (ry - py) * f];
      let z = '';
      const k = 5;
      for (let j = 1; j < k; j++) { const t = j / k; z += ` L${r1(b[0] + (a[0] - b[0]) * t)},${r1(b[1] + (a[1] - b[1]) * t + (j % 2 ? 40 + R() * 50 : -10))}`; }
      s += `<path d="M${r1(px)},${r1(py)} L${r1(b[0])},${r1(b[1])}${z} L${r1(a[0])},${r1(a[1])} Z" fill="${snowC}"/>`;
      s += `<path d="M${r1(px)},${r1(py)} L${r1(b[0])},${r1(b[1])} L${r1(px + (b[0] - px) * 0.3)},${r1(b[1] + 30)} Z" fill="${snowS}"/>`;
    }
  }
```

## Frames

**Good**

![night with a real sky and a row of torches](../refs/frames/zorawar-v6-places-and-props-good-0045.jpg)
night with a real sky and a row of torches (zorawar-v6 at 45.4 s)

![a modern prop that reads as the real thing: the tank](../refs/frames/zorawar-v6-places-and-props-good-0243.jpg)
a modern prop that reads as the real thing: the tank (zorawar-v6 at 163.0 s)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L18** A modern prop reads as the real thing: its real parts are present (a tank: sloped hull, skirts, a turret with bustle, a gun with muzzle brake, road wheels).  
  _(enforced by: vision; said in zorawar-v5, 2026-12-05)_
- **L19** Every ground shot has 3+ depth layers plus ambient life (birds, smoke, water glints, people).  
  _(enforced by: check, vision; said in akali, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v7 notes 7, 10, 12, 14, 15, 18, 23; v8 images 1, 3, 5; Zorawar v2/v3 audit rows 5, 14, 20.
