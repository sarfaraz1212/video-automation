# transitions

Every seam in a film is one of the kinds below. Inside a scene the plain cut is the default; the effects come at most once per 6 s of film (`storyboard_check.py` pace). The kit has no other. A transition is a call in the scene file at the second of the cut `t`; its motion starts before `t` (the lead) so the new shot is in place at `t`.

## The kinds the kit has

| kind | call | what it does | timing around the cut `t` | used in Zorawar v6 |
|---|---|---|---|---|
| plain cut (the default) | none: `{"kind": "cut"}` in the storyboard | the next shot starts at `t` | instant | the storyboard examples now use it for every cut that is not a change of place, time or a hit |
| whip pan | `whip(S, t, from, to, axis, dir, { strong })` | the old shot whips out, the new one whips in, with directional motion blur | out 0.17 s (power2.in) ending at `t`, in 0.22 s (power2.out) from `t`; blur on from `t - 0.16` to `t + 0.2` (strong: `t + 0.26`, blur std 96, not 46) | 18 (5 strong, on every cut from a board to the ground fight: 38.22, 49.29, 68.12, 87.36, 118.99 s) |
| snow gust | `gust(S, t, dir)` | a wall of wind-blown snow sweeps across, the shots change behind it | sweep 0.9 s, starts 0.448 s before `t` | 12 |
| prayer-flag wipe | `flagWipe(S, t, from, to)` | a string of prayer flags whips diagonally across the lens while the shots cross-fade | flags run 0.8 s from `t - 0.4`; the shots cross-fade 0.3 s from `t - 0.15` | 3 (74.43, 90.32, 160.2 s) |
| breath-fog dissolve | `fog(S, t, x, y, col)` | cold vapour blooms from a point to fill the frame, the shot changes inside it | blooms 0.42 s ending at `t`, thins 0.55 s from `t + 0.02`; the colour is a parameter (default snow white `#eef4fb`) | 10 |
| colour haze between scenes | `film.haze["a|b"]` in film.json | the old scene fades into a colour (snow white, night blue, gold), the new one comes out of it | in 0.6 s, out 0.5 s | 9 (one at each scene seam) |
| punch-in | `punch(S, sh, t, k1, d, blur)` | a camera zoom on the hit, with a short blur over the picture | zoom to `k1` (1.06) in `d` (0.1 s), blur for 0.1 s | on battle hits (see motion.md) |
| camera move | `cam`, `truck`, `truckSet` | the camera pushes, trucks or cranes; layers move by their depth (parallax) | any length; `cam` default ease power1.inOut | everywhere inside a shot |
| cross-fade | `o.fade` on a shot | the new shot fades in over the old one | 0.3 s or less (rule T03) | with the flag wipe |

The counts come from the Zorawar v6 build data (`kit/fixtures/zorawar`, 10 scenes, 43 in-scene transitions). There is no star wipe and no slide-over: do not write one in a storyboard.

## The seams of Akali v9 (in its generator, not in the kit yet)

Akali v9 has its own film language, drawn by its generator (`prompts/refs/src/akali-generator-v9.mjs`). The shared kit does not have these four. A film that wants one ports it into the kit as a block first (the findings page records the port); it is never pasted into a scene.

| kind | what it does | timing | in Akali v9 |
|---|---|---|---|
| chakkar iris | the old picture closes to a spinning steel ring (through deep Nihang blue, not black), the new one opens from a ring | 0.65 s, `power3.in`; a whirr sound at 55% of it | chapter seams: birth to dal 24.6 s, dal to takht 40.5 s, takht to summons 76.5 s, wins to nowshera 172.5 s; and inside scenes (`c.iris`) |
| nagara cut | a hard cut on a war-drum hit with a shockwave ring, a steel tint and a camera punch (1.08 to 1.0 in 0.42 s) | at the cut; the drum sound at `t + 0.02` | into the battle scenes: 112.8 s (wins), 252.0 s (elephant) |
| dusk fade | solemn moments fade through deep Nihang blue | not measured here | out of the legacy scene into the finale |
| light leak | the hook falls back into the past on a warm leak | not measured here | out of the hook into birth, 10.4 s |

<!-- src: prompts/refs/src/akali-generator-v9.mjs:547-557 -->
```js
    // chakkar iris inside a scene: group B is revealed through a growing circle over A, with the steel ring on its edge
    iris: (selB, t, x, y, d = 0.65) => {
      const n = (c._iris = (c._iris || 0) + 1) - 1;
      c.svg = c.svg.replace(`id="${selB.slice(1)}"`, `id="${selB.slice(1)}" clip-path="url(#${id}-ic${n})"`);
      c.defs = (c.defs || '') + `<clipPath id="${id}-ic${n}"><circle id="${id}-icc${n}" cx="${x}" cy="${y}" r="0"/></clipPath>`;
      c.ov += chakkarRing(`${id}-ir${n}`, x, y);
      js.push(`tl.set(${J(selB)},{opacity:1},${T(t)});`);
      js.push(`tl.fromTo("#${id}-icc${n}",{attr:{r:0}},{attr:{r:2200},duration:${d},ease:"power3.in",immediateRender:false},${T(t)});`);
      ringTween(js, `#${id}-ir${n}`, t, d, 0, 2200, 'power3.in', x, y);
      c.s('whirr', t + d * 0.55, 0.32);
    },
```

Frames: the iris closing and opening at 24.5 s and 24.7 s, and the nagara cut's ring at 112.95 s, are in the Frames list below.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `whip`, `gust`, `flagWipe`, `fog`, `punch`, `cam`, `truck`

**Code** (`kit/engine.mjs:119-128`, zorawar-v6): a whip pan: the old shot whips out, the new one whips in, with directional motion blur; strong = the heavier hit for the cut from a board to the ground fight

<!-- src: kit/engine.mjs:119-128 -->
```js
export function whip(S, t, from, to, axis = 'x', dir = 1, o = {}) {
  S.transitions.push({ kind: 'whip', t: r2(t), from: from.sid, to: to.sid, axis, strong: !!o.strong });
  if (!S._mb) { S.defs += `<filter id="${S.id}-mbx" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="46 0"/></filter><filter id="${S.id}-mby" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="0 46"/></filter>`; S._mb = true; }
  // v6 (battle hit): o.strong = a heavier blur (std 96) and a longer, harder run-out, for the cut from a board to the ground fight
  if (o.strong && !S._mbs) { S.defs += `<filter id="${S.id}-mbsx" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="96 0"/></filter><filter id="${S.id}-mbsy" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="0 96"/></filter>`; S._mbs = true; }
  const D = axis === 'x' ? S.W + 20 : S.H - 20, fl = o.strong ? `mbs${axis}` : `mb${axis}`;
  S.J(`tl.set('#${S.id}-shots', { attr: { filter: 'url(#${S.id}-${fl})' } }, ${r2(t - 0.16)}); tl.set('#${S.id}-shots', { attr: { filter: 'none' } }, ${r2(t + (o.strong ? 0.26 : 0.2))});
      tl.fromTo('#${from.sid}-tr', { ${axis}: 0 }, { ${axis}: ${-dir * D}, duration: 0.17, ease: 'power2.in', immediateRender: false }, ${r2(t - 0.17)});
      tl.fromTo('#${to.sid}-tr', { ${axis}: ${dir * D} }, { ${axis}: 0, duration: 0.22, ease: 'power2.out', immediateRender: false }, ${r2(t)});`);
}
```

## Frames

**Good**

![a snow gust over the hook title: the picture moves from the first second](../refs/frames/zorawar-v6-transitions-good-0000.jpg)
a snow gust over the hook title: the picture moves from the first second (zorawar-v6 at 0.5 s)

![the gust's edge sweeps across; the next shot is already behind it](../refs/frames/zorawar-v6-transitions-good-0031.jpg)
the gust's edge sweeps across; the next shot is already behind it (zorawar-v6 at 31.8 s)

![a whip pan in x: the palace whips in with motion blur](../refs/frames/zorawar-v6-transitions-good-0014.jpg)
a whip pan in x: the palace whips in with motion blur (zorawar-v6 at 14.2 s)

![the strong whip on the cut from the board to the ground fight](../refs/frames/zorawar-v6-transitions-good-0038.jpg)
the strong whip on the cut from the board to the ground fight (zorawar-v6 at 38.1 s)

![a breath-fog bloom fills the frame (bright, never black) while the shot changes inside it](../refs/frames/zorawar-v6-transitions-good-0020.jpg)
a breath-fog bloom fills the frame (bright, never black) while the shot changes inside it (zorawar-v6 at 20.3 s)

![the prayer-flag wipe: flags whip across while the shots cross-fade](../refs/frames/zorawar-v6-transitions-good-0114.jpg)
the prayer-flag wipe: flags whip across while the shots cross-fade (zorawar-v6 at 74.4 s)

![the colour haze between scenes: the old scene fades into snow white, the new one out of it](../refs/frames/zorawar-v6-transitions-good-0009.jpg)
the colour haze between scenes: the old scene fades into snow white, the new one out of it (zorawar-v6 at 9.4 s)

![Akali's chakkar iris closing on a steel ring (the next frame is deep blue, not black)](../refs/frames/akali-v9-transitions-good-0024-t245.jpg)
Akali's chakkar iris closing on a steel ring (the next frame is deep blue, not black) (akali-v9 at 24.5 s)

![the iris opening on the next chapter](../refs/frames/akali-v9-transitions-good-0024-t247.jpg)
the iris opening on the next chapter (akali-v9 at 24.7 s)

![Akali's nagara cut: a hard cut on a drum hit, a shockwave ring on the new picture](../refs/frames/akali-v9-transitions-good-0152.jpg)
Akali's nagara cut: a hard cut on a drum hit, a shockwave ring on the new picture (akali-v9 at 113.0 s)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **T01** Every seam uses a transition from prompts/style/transitions.md (whip-pan hit, snow gust, prayer-flag wipe, fog, haze between scenes, crossfade, punch-in); no hard jump between unrelated shots.  
  _(enforced by: check; said in all, 2026-12-06)_
- **T02** No black frame at any seam: the mean brightness at each seam stays above the floor.  
  _(enforced by: check; said in all, 2026-12-06)_
- **T03** A crossfade lasts 0.3 s or less; a long full-frame crossfade is never used.  
  _(enforced by: check; said in all, 2026-12-06)_

<!-- ledger:end -->
