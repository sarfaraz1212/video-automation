# Motion: walking, running, hits, camera, no fake movement

For every new film. The film's engine tweens attribute transforms; these are the rules for what it animates.

## 1. The natural walk (one helper for everyone)
Akali v8 image 2: "walking style is funny." The old ±26° scissor swing was replaced by `jog()`:
- Legs **+/-12-14 degrees** (not 18-26). In Zorawar v2 `walk('#t-B', …, 18, 6)` and `walkT` 18-22 were too wide.
- A **6-8 px body bob** at half the step period.
- The upper body **leans forward 6-8 degrees**.
- The free arm **swings against the legs**.
- Use one helper for every walker and runner in the film.
- **Standing figures do not lean** (`people\soldiers.md` §2).

## 2. No fake motion
- **No 360-degree spins.** Rotation deltas take the shortest way (`norm()`). Razz: "0:01:10 hand moves 360, looks fake."
- No limbs snapping; nothing sliding without a cause.
- Arrows leave in line with the bow (`aimTo()`).
- Every move has a cause: an arrow, a push, an order. A block moves because an arrow points to it.

## 3. Nobody floats
- Feet go on the ground at their x; on slopes they follow the curve (`groundAt()`); add contact shadows.
- Mist, dust or a hill edge never lifts figures off the ground (Zorawar v2: "mist makes soldiers float").
- Figures in the sky are waist-deep in cloud, not standing on a ball.
- **Nobody hangs upside down** (Akali v7 image 4: soldiers hung over the hero in the "world turning" shot).
- Buildings and forts sit in the ground (`buildings\castles.md`).

## 4. Hits and clashes
- **Always show the hit.** The arrow, spear or cannonball visibly flies in and strikes; never just a flash.
- **Contact on boards:** dust puff, a small crossed-swords icon, a 4-8 px shake for as long as they fight, a sound.
- **Slow motion on key clashes:** punch in, creep, a shockwave ring and sparks, then snap back with a shake.
- **Speed-ramped arrows:** fast launch, slow crawl while the camera rides and pushes in, then a snap into the hit.
- **Cross-cut duels:** A fires, cut to B countering, cut back to A reacting, then a wide shot.
- **Bursts and shockwaves centre on the impact point.**

## 5. Charges and crowds
- Stage a charge in **depth lanes**. Neat ordered overlap inside ranks is fine; random pile-ups are not (Akali v7 note 22: "so bad, overlapping etc.").
- Keep every named person fully inside the frame at the end of a camera move.

## 6. Camera
- Slow push-ins and pull-outs on beats; follow-cam for projectiles; whip pans only with a cause; a punch-in at the decisive word.
- Boards start wide, push in to the contact point and end on the result (`battles\maps-and-battles.md`).
- Close-ups for emotion; background blur in close-ups when the film uses depth of field.

## 7. Engine rules that cause motion bugs (HyperFrames + GSAP)
- **Never use GSAP `svgOrigin`, or `transformOrigin` + `scale`, on SVG groups.** Things drift. Scale inside a translate wrapper (`c.pop`, `puffM()`, `flashM()`).
- Tween **attribute transforms**; keep the from and to strings in the same structure.
- Rotation and limb tweens are deltas, normalised.
- Details in `process\build-and-render.md` §5.

## 8. Checks
- [ ] One walk helper used for every walker and runner.
- [ ] No standing figure leans; no one hangs or floats.
- [ ] Every hit is seen; every contact has dust, shake and sound.
- [ ] No 360 spin, no snapping limb.
- [ ] Charges in lanes.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `cam`, `truck`, `punch`, `shake`, `whip`

**Code** (`kit/engine.mjs:346-354`, zorawar-v6): one jog() for every walker: legs swing about 13 degrees, a small bob and a slight forward lean

<!-- src: kit/engine.mjs:346-354 -->
```js
      const jog = (sc, t, d, per, a) => { per = per || 0.34; a = a || 13; const n = Math.max(1, Math.round(d / per)), end = Math.round((t + n * per) * 1000) / 1000;
        const leg = (sel, from) => tl.fromTo(sc + sel, { attr: { transform: 'rotate(' + from + ')' } }, { attr: { transform: 'rotate(' + -from + ')' }, duration: per, ease: 'sine.inOut', yoyo: true, r …
        leg(' .la', -a); leg(' .lb', a); leg(' .sa', 22); leg(' .wa', -5);
        tl.fromTo(sc + ' .ln', { attr: { transform: 'rotate(7 0 -40)' } }, { attr: { transform: 'rotate(6 0 -40)' }, duration: per, ease: 'sine.inOut', yoyo: true, repeat: n - 1, immediateRender: fals …
        tl.fromTo(sc + ' .bb', { y: 0 }, { y: -7, duration: per / 2, ease: 'sine.inOut', yoyo: true, repeat: n * 2 - 1, immediateRender: false }, t);
        // v4 (Razz, image 1): a figure that stops walking stands UPRIGHT; the lean and the leg swing belong only to the walk
        tl.set(sc + ' .ln', { attr: { transform: 'rotate(0 0 -40)' } }, end);
        tl.set([sc + ' .la', sc + ' .lb', sc + ' .sa', sc + ' .wa'], { attr: { transform: 'rotate(0)' } }, end);
        tl.set(sc + ' .bb', { y: 0 }, end); };
```

## Frames

**Good**

![one natural walk: bob, lean and a leg swing, the camera pushing in](../refs/frames/zorawar-v6-motion-good-0012.jpg)
one natural walk: bob, lean and a leg swing, the camera pushing in (zorawar-v6 at 12.6 s)

![a charge staged in depth lanes with dust](../refs/frames/akali-v9-motion-good-0408.jpg)
a charge staged in depth lanes with dust (akali-v9 at 248.0 s)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L35** One walk for every walker: legs ±12–14°, a 6–8 px bob, a 6–8° lean. No 360° spins, no snapping limbs, no sliding without a cause.  
  _(enforced by: default, vision; said in all, 2026-12-05)_
- **C06** A hit is seen before it is heard: the arrow, spear or shot flies in and strikes, and the sound lands within 0.1 s of the contact.  
  _(enforced by: vision; said in all, 2026-12-05)_
- **C07** A key fight uses slow motion, a punch-in or a follow-cam, with a leader recoil; it is never a flat side-on exchange.  
  _(enforced by: vision; said in all, 2026-12-05)_
- **C08** A charge runs in separate depth lanes, nearest rider lowest and largest, with no random overlap between riders.  
  _(enforced by: vision; said in all, 2026-12-05)_
- **C09** A burst or shockwave is centred on its impact point, and no arrow crosses the hero's face by accident.  
  _(enforced by: vision; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v8 image 2 and v9 note 8; v7 notes 7, 22, 25; Zorawar v2 audit rows 2, 14, 15; Lakshmana STYLE-GUIDE §3.
