# Animals: horses, elephants, yaks, tigers

For every new film with riders, elephants, pack animals or hunting scenes.

## 1. Scale (the repeat mistake)
- **Animals are to scale with the men around them** and sit in the same depth.
  - **Horse:** shoulder about 0.85x a man's height (Zorawar start value).
  - **Yak:** shoulder about 0.7x a man's height.
  - **Elephant:** shoulder about **1.8x a standing man at the same depth**. Put it in the **middle depth**, about 0.55-0.65 of the first draft, with soldiers in front of it (partly covering its legs), around it and behind it. The rider is a man sitting on its back, scaled to the elephant.
- **Akali v8 image 8:** "why are the elephant and Phoola Singh so big, they don't look realistic." The elephant and the hero had filled the frame.
- Animals that carry supplies (yaks, mules) read on boards as a block with one horizontal bar.

## 2. Horses
- Galloping legs, harness, plumes; hooves on the ground line with a shadow.
- **Riders:** thigh along the saddle, lower leg hanging down the horse's side, foot below the belly line. Riders on one height table (`people\soldiers.md` §7).
- **Everyone who rides is on a horse.** A column on foot beside a river is not a cavalry crossing.
- **Fording:** water over the horses' legs, a waterline, spray. Nobody walks on water (Akali v7 note 25).
- Charges in depth lanes so horses do not overlap randomly.
- Two or three ranks of mounted men behind a leading pair, with dust.

## 3. Elephants and the sound
- **Never use an elephant sound.** Razz hates it (Akali v7 notes 1 and 32). Use drums, dust and a low footfall.
- No cute or comic elephants. The rider is a man sitting on the elephant's back, scaled to it.

## 4. Tigers and other wild animals
- Side view, jaw opens; the fight is bare-handed and bloodless if the story needs it (Nalwa); death is non-graphic.

## 5. Never cute or silly
Armies of vanaras, soldiers and animals are armoured warriors and real animals, never cartoon pets (Lakshmana: "Armies look like armies").

## 6. Checks
- [ ] Elephant, horse and yak are scaled against men at the same depth.
- [ ] Riders are on horses and sit correctly.
- [ ] Water over fording legs; no walking on water.
- [ ] No elephant sound.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `heroRide`, `horse`, `yak`, `akaliElephant`, `sawar`

**Code** (`kit/rig.mjs:527-537`, zorawar-v6): a rider sits correctly on a horse drawn to scale; legs go behind the horse's body

<!-- src: kit/rig.mjs:527-537 -->
```js
export function heroRide(p, pal, o) {
  const s = FIG(o.kind || 'hero', o.k), hk = RIG.horse * o.k, fl = o.flip ? -1 : 1;
  const tX = o.X + fl * -10 * hk, tY = o.Y - 172 * hk + 300 * s;
  const hip = [tX + fl * 26 * s, tY - 300 * s], knee = [tX + fl * 70 * s, o.Y - 118 * hk], foot = [tX + fl * 54 * s, o.Y - 52 * hk];
  const leg = `<path d="M${r1(hip[0])},${r1(hip[1])} L${r1(knee[0])},${r1(knee[1])} L${r1(foot[0])},${r1(foot[1])}" fill="none" stroke="${OL}" stroke-width="${r1(44 * s)}" stroke-linecap="round" strok …
      <path d="M${r1(hip[0])},${r1(hip[1])} L${r1(knee[0])},${r1(knee[1])} L${r1(foot[0])},${r1(foot[1])}" fill="none" stroke="${pal.legs || pal.skin}" stroke-width="${r1(32 * s)}" stroke-linecap="rou …
      <ellipse cx="${r1(foot[0] + fl * 16 * s)}" cy="${r1(foot[1] + 6 * s)}" rx="${r1(30 * s)}" ry="${r1(13 * s)}" fill="${pal.shoe || pal.skin}" class="ol"/>`;
  const skirt = `<g transform="translate(${r1(tX)},${r1(tY)}) scale(${r3(fl * s)},${r3(s)})"><path d="M-70,-306 L70,-306 L104,-200 Q0,-180 -104,-200 Z" fill="${pal.cloth}" class="ol"/><path d="M-102,- …
  const horseSvg = `<g transform="translate(${r1(o.X)},${r1(o.Y)}) scale(${fl},1)">${horse(`${p}-h1`, 0, 0, hk, o.coat || '#f2eee6', o.mane || '#c8c0b0')}</g>`;
  return `<g id="${p}-ride">${horseSvg}${skirt}${toon(p, pal, { X: tX, Y: tY, s, flip: o.flip, arms: o.arms, ex: o.ex, noShadow: true })}${leg}</g>`.replace(`<g id="${p}-lgL">`, `<g id="${p}-lgL" opac …
}
```

## Frames

**Good**

![the general on his horse before mixed ranks, the sacred mountain behind](../refs/frames/zorawar-v6-animals-good-0116.jpg)
the general on his horse before mixed ranks, the sacred mountain behind (zorawar-v6 at 76.7 s)

![the elephant to scale among the men, picture only, no elephant sound](../refs/frames/akali-v9-animals-good-0423.jpg)
the elephant to scale among the men, picture only, no elephant sound (akali-v9 at 263.5 s)

<!-- topic:end -->

## Seen in
Akali v7 notes 1, 25, 32; v8 images 7 and 8; Zorawar v3 (horse and yak start values); Nalwa (tiger).
