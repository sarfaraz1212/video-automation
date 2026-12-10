# On-screen text, safe zones and framing

For every new film. Vertical 1080x1920.

## 1. Safe zones
- **YouTube Shorts UI covers** the top about **170 px**, the bottom about **590 px** (so nothing important below **y 1330**), and the right rail. Nothing important sits there.
- **Keyword strips** sit at **y 262-470** (Zorawar v3 moved them to a top of 300 after Razz's audit found them too high; Lakshmana had them about 196 px from the top, just under the UI).
- **Action band for boards** is **y 500-1330**.
- Place labels and emblem cards stay inside the same band.

## 2. Keyword strips
- **One short keyword per beat**, top centre, fading in and out. Mukta font for Hindi.
- Examples: रावण पुत्र इंद्रजीत, भयंकर युद्ध, कोई तोड़ नहीं, अजेय रथ, जय श्री राम.
- **Dark text on bright skies, white text on dark ones.** Always readable.
- **No subtitles:** the narration tells the story. Keywords anchor it.
- A title never covers the subject. Titles do not cover a flag (Akali v9 moved the "सिखों की जीत" strip off the Nishan Sahib and lowered the finale flag so the Khanda cleared both titles).
- **Two titles never share the top zone at once** (the build warns "title overlap").
- Keywords do not overlap heads or crowns.
- **End camera positions** keep every named person fully inside the frame.

## 3. Labels and names
- **Place labels (boards):** Mukta 600, 70-110 px, white fill with a 10 px dark stroke and `paint-order="stroke"`; each label pops in on its spoken word.
- **Name or title reveals:** a big centred title that burns or wipes into the new name; the name lands on the beat where it is spoken (Akali note 3: "from this scene tell the name 'ये हैं अकाली फूला सिंह जी'").
- **Names under emblem cards** in Devanagari.
- **Hook titles** match the new first sentence exactly (Akali v9 changed the strips with the hook line).
- **A quote in another language** is written in that script on screen too when shown (a Punjabi caption "दूर हो जा, कनेया" was used in v7).

## 4. Thumbnail and first frame
- The first frame works as a thumbnail: a face, eyes, the hero or a strong image. **Never black.**
- Both principals recognisable at phone size inside the safe zone in a two-person hook.

## 5. Fonts
SIL OFL only: **Mukta** (Hindi), Cinzel, Tiro Devanagari Hindi, Outfit, Inter.

## 6. Checks
- [ ] Keywords are inside the safe zone, readable, and not over heads, crowns or flags.
- [ ] Nothing important above y 170 or below y 1330.
- [ ] Two titles never at the top at once.
- [ ] The first frame is a thumbnail, not black.
- [ ] Counters and numbers render (look at the frame).
- [ ] End camera positions keep every named person in the frame.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `kw`, `title`, `counter`, `pennant`

**Code** (`kit/engine.mjs:287-297`, zorawar-v6): a title is revealed by a light sweep and blown away by wind; keywords sit in the 262-470 zone

<!-- src: kit/engine.mjs:287-297 -->
```js
export function title(S, id, t, d, text, o = {}) {
  const size = o.size || 104, top = S.sy(o.top || 300);
  S.texts.push({ t, e: o.blow !== undefined ? o.blow : t + d, top, h: Math.round(size * 1.25) + 48, text });
  S.html += `    <div id="${S.id}-${id}" class="ttl clip" data-k="text" data-start="${r2(t)}" data-duration="${r2(d)}" style="top:${top}px;font-size:${size}px"><span class="ln">${text}</span><span class="bar"></span><span class="gl g1"></span><span class="gl g2"></span><span class="gl g3"></span></div>\n`;
  const sw = o.sweep || 0.55;
  S.J(`tl.fromTo('#${S.id}-${id} .ln', { clipPath: 'inset(0% 100% 0% 0%)', opacity: 1 }, { clipPath: 'inset(0% 0% 0% 0%)', duration: ${sw}, ease: 'power2.out', immediateRender: true }, ${r2(t)});
      tl.fromTo('#${S.id}-${id} .bar', { left: '-8%', opacity: 1 }, { left: '104%', duration: ${sw}, ease: 'power2.out', immediateRender: true }, ${r2(t)}); tl.to('#${S.id}-${id} .bar', { opacity: 0, duration: 0.2 }, ${r2(t + sw)});
      tl.fromTo('#${S.id}-${id} .gl', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2)', stagger: 0.12, immediateRender: true }, ${r2(t + sw * 0.6)}); tl.to('#${S.id}-${id} .gl', { scale: 0, opacity: 0, duration: 0.3, stagger: 0.1 }, ${r2(t + sw + 0.5)});`);
  if (o.blow !== undefined) S.J(`tl.fromTo('#${S.id}-${id} .ln', { x: 0, opacity: 1, filter: 'blur(0px)', letterSpacing: '0px' }, { x: 260, opacity: 0, filter: 'blur(16px)', letterSpacing: '34px', duration: 0.55, ease: 'power2.in', immediateRender: false }, ${r2(o.blow - 0.3)});`);
  else if (!o.hold) S.J(`tl.fromTo('#${S.id}-${id} .ln', { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'power2.in', immediateRender: false }, ${r2(t + d - 0.3)});`);
}
```

## Frames

**Good**

![the victory title in the safe zone over the taken place](../refs/frames/zorawar-v6-text-and-framing-good-0131.jpg)
the victory title in the safe zone over the taken place (zorawar-v6 at 91.6 s)

![the sunrise title: the epithet becomes the name](../refs/frames/zorawar-v6-text-and-framing-good-0249.jpg)
the sunrise title: the epithet becomes the name (zorawar-v6 at 169.0 s)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L21** Every flag, pole and prop is fully inside 0–1080 × 0–1920 when the camera rests (0.3 s into every shot and 0.3 s before it ends). A pole may run off the bottom; a prop may be up to 20 % outside; big grounded things are tagged `cut-ok` (tents, chortens, sacks, lamps, trees, rocks, a column entering).  
  _(enforced by: default, check; said in zorawar-v6, 2026-12-05)_
- **L23** Text contrast ≥3:1 on every sampled frame, including inside whips and crossfades.  
  _(enforced by: check; said in zorawar-v6, 2026-12-05)_
- **L24** Nothing important above y 170 or below y 1330, nor in the right rail. Texts are never over heads, crowns or flags. Two titles never sit at the top at once.  
  _(enforced by: check; said in all, 2026-12-05)_
- **L25** Each text holds ≥0.5 s + 0.3 s per word.  
  _(enforced by: check; said in all, 2026-12-05)_
- **L26** The first frame works as a thumbnail: a face or eyes, never black.  
  _(enforced by: check, vision; said in all, 2026-12-05)_
- **C05** Every counter, number and label the script shows has a box with width and height at its time; none is empty, off-frame or behind another layer.  
  _(enforced by: check; said in all, 2026-12-05)_
- **C11** At the end of a shot's camera move every named figure is fully inside 0-1080 x 0-1920 (a figure is `fig`; a big grounded thing is `cut-ok`).  
  _(enforced by: check; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Lakshmana STYLE-GUIDE §5; Akali v9 titles; Zorawar v3 audit rows 11 and 18; REVIEW-CHECKLIST.
