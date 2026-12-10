# Style: how every film looks and feels

Rules for any new film. They come from Lakshmana vs Indrajit, Hari Singh Nalwa, Akali Phula Singh and Zorawar Singh (reviewed by Razz over about 20 rounds). Film names appear only as "seen in" evidence.

Read with: `people\characters.md`, `people\soldiers.md`, `buildings\castles.md`, `style\motion.md`, `style\text-and-framing.md`.

## 1. Format
- **Vertical 1080x1920, 30 fps**, for YouTube Shorts and vertical video.
- **The story decides the length.** Shorts max is 3:00; an upload copy is at most **2:59**. A longer film is fine only when Razz says it is a regular vertical video (Akali ran 4:22 to 5:00).
- **Hindi first** (narration in Devanagari for the voice; Hinglish only for reading). An English version is optional with the same pictures.
- **While iterating, never overwrite a render.** Name each `v1`, `v2`, `v7b` in `renders/`. Once Razz calls a cut final, keep **one** file, `renders/<project>.mp4`, and delete the others (only after he says so; the Zorawar and Akali rules say "delete nothing" until then).
- **Pacing beats detail.** A ritual or setting gets one short line, then back to the action (Razz cut an 8 s yagya description).

## 2. The house look: flat cartoon puppets
- Flat vector characters, **thick dark-brown outline `#2b1a14`**, big heads, tube arms with armbands, small feet.
- Regal detail where it fits: crowns, jewellery, sashes, belts. Historical figures get period dress (see `people\characters.md`).
- **Faces act on every beat.** Closed (serene), open, glowing (mythology only), angry brows, fear brows, shock, shout, chant, smile, crying.
- **Realism where it counts:** a real moon (maria and craters), horses with galloping legs and harness, chains as interlocking links, cannons that look like cannons (see `weapons\weapons.md`).
- **Layering is correct:** what a character holds is never hidden behind a prop; chariot riders have legs behind the box and torso in front.
- **Never cute or silly** animals or soldiers. Armies read as armies.
- Razz rejected **painted plates** for Akali ("I want video like version 5", the puppet cut). Nalwa v7 used AI-painted plates only because he sent a reel to match; the plates cannot move their limbs, so motion comes only from camera, light and plate swaps. Default to puppets unless he sends a new reference.

## 3. Colour and atmosphere
- **Divine and dawn:** warm gold and orange, a big sun or halo **centred exactly behind the head**, god-rays.
- **Night and menace:** deep indigo and purple, violet glow.
- **Real settings use real colours:** plateau ochre-khaki `#c9b48a`, snow `#e8eef5` with blue-grey shadows `#b8c6d6`, valley grey-green `#8fa08a`, river `#3d7ca0`.
- **Atmosphere in every scene:** dust motes, soft vignette, smoke, flags and banners that flutter, birds, torches or diyas at night. Three depth layers (foreground, middle, far) plus one ambient element, so no background is empty.
- **Clouds** are dense layered banks with lit edges, never separate blobs. A sky figure is waist-deep in cloud.
- **Day and night:** the sun and moon are never up together; stars fade by day. For a passage of many days run a sun-to-moon cycle (day, dusk, night with stars, dawn), not only a counter.

## 4. Each film has its own visual language
Razz's note on Akali v4: "not a Nalwa reskin." Pick a small set of recurring motifs per film and do not reuse another film's.

| Film | Its own motifs |
|---|---|
| Lakshmana vs Indrajit | gold and violet glowing eyes, white light-bloom dissolves, slow-motion astra clash, arrow follow-cam |
| Hari Singh Nalwa | gold eyes opening in the hook, white bloom, the golden hero rising (plus the reel's painted look in v7) |
| Akali Phula Singh | chakkar (ring) iris wipes, nagara-drum cuts, medallion bookend, Fateh on a nagara; no white flashes, no gold eyes |
| Zorawar Singh | snow gusts, prayer-flag wipe, frost, campaign maps and battle boards, a grounded sunrise ending |

For a new film: choose 3-4 motifs from its own world (its place, its weather, its sacred objects), write them in the film's `STATE` file, and keep the others out.

## 5. Camera and transitions
- **Hook:** the first frame is already a strong image (a face, eyes, the hero), **never black**. It is also the thumbnail.
- **A plain cut is the default inside a scene.** An effect (whip, gust, flag wipe, fog) marks a change of place or time, or a hit, and comes at most once per 6 s: the Guru Gobind Singh draft put a whip or fog on 77 of its 85 cuts and it read as too busy. Between scenes, a colour haze.
- **Keep full-frame crossfades short (0.3 s or less).** Long ones made blotchy blocks in Akali v7 at the seams. Prefer iris, wipe or cut.
- **Slow pushes and pull-outs** on beats; close-ups for emotion; depth of field (blurred background) in close-ups when the film uses it.
- **Every battle gets the full treatment:** establishing charge or board, cross-cut close-ups of each fighter, one slow-motion hero clash (fast launch, crawl, shockwave, snap back with a shake), a quick montage, one decisive follow-cam shot. Not only the main duel (see `battles\maps-and-battles.md`).
- **Name or title reveals:** a big centred title that burns or wipes into the new name.
- **Time passing:** a day counter or the sun-and-moon wheel in a corner; numbers must actually render (look at the frame, not just the code).

## 6. Own the ending
- Death and defeat are non-graphic (`story\respect.md`).
- Endings are grounded and dignified: a sunrise over the real place, the flag alone, a relic, a bookend of the opening image. Not a floating golden hero (Zorawar v3 replaced it with Leh at sunrise).
- If the closing line has a ritual phrase (Jai Shri Ram, a Fateh), it plays on a clear picture with no title covering it.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `sky`, `peaks`, `field`, `rays`, `gust`, `snow`, `shot`

**Code** (`kit/engine.mjs:39-51`, zorawar-v6): a shot is a stack of parallax layers (depth 0 = sky ... 1 = the action plane ... above 1 = foreground) with its own camera

<!-- src: kit/engine.mjs:39-51 -->
```js
export function shot(S, name, t0, t1, o) {
  const sid = `${S.pre}-${name}`;
  const layers = o.layers.map(([, svg], i) => `<g id="${sid}-L${i}">${svg}</g>`).join('\n');
  const c = o.cam || [1, 540, 960];
  // v6: the build checks the shot order and the battle holds from this list (html lets it find which shot a unit lives in)
  S.shotList.push({ name, sid, t0, t1, kind: o.kind || 'shot', html: o.layers.map((l) => l[1]).join(''), layers: o.layers.length, depth: o.layers.map((l) => l[0]), fade: o.fade || 0, cam: c, moves: 0 });
  // landscape: the whole shot (camera moves included) sits inside one window onto the portrait picture
  const vf = S.landscape ? S.view(name) : null;
  S.shots += `      <g id="${sid}" opacity="${t0 === 0 && !o.fade ? 1 : 0}"><g id="${sid}-tr">${vf ? `<g id="${sid}-vf" transform="${viewTransform(S.frame, vf)}">` : ''}<g id="${sid}-cam" transform="${camC(...c)}">\n${layers}\n      </g>${vf ? '</g>' : ''}</g></g>\n`;
  if (t0 > 0) S.J(o.fade ? `tl.fromTo('#${sid}', { opacity: 0 }, { opacity: 1, duration: ${o.fade}, ease: 'power1.inOut', immediateRender: false }, ${r2(t0)});` : `show('#${sid}', ${r2(t0)});`);
  if (t1 < S.dur) S.J(`hide('#${sid}', ${r2(t1)});`);
  return { S, sid, sel: `#${sid}`, depth: o.layers.map((l) => l[0]), c, off: [0, 0], t0, t1 };
}
```

## Frames

**Good**

![the first frame is already the picture: silhouette, dawn sky, ranges and a gust](../refs/frames/zorawar-v6-style-good-0000.jpg)
the first frame is already the picture: silhouette, dawn sky, ranges and a gust (zorawar-v6 at 0.3 s)

![one road and one gorge carry a thousand years: layered rock walls, haze and a dated silhouette](../refs/frames/nalwa-v5-style-good-0012.jpg)
one road and one gorge carry a thousand years: layered rock walls, haze and a dated silhouette (nalwa-v5 at 12.0 s)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L38** Per 10 s: 3+ shots, 2.5+ texts, 5+ sound cues. Every shot has a camera move. A figure is in 70%+ of the shots.  
  _(enforced by: check; said in akali-v9, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Lakshmana STYLE-GUIDE (sections 2-4), Akali v4 note ("not a Nalwa reskin"), Akali v7 note 16 (blur), Akali v8 image 1 (sun and moon), Zorawar v3 results (§8 own language).
