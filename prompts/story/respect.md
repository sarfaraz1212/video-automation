# Respect, dignity and accuracy: symbols, death, people

For every new film, and especially Sikh history. These are rules, not preferences; a violation is a failed review.

## 1. Sikh symbols
- **A Sikh Guru is drawn as a full figure (his own robes, dastar and signs, such as Guru Gobind Singh's kalgi and hawk) whose face is one bright round white light, the same for every Guru (the kit's `glowFace`, as on the Chamkaur ride in Panj Pyare): no eyes, nose, mouth or beard, never dark or in shadow** (Razz, 2026-12-11; before this the Gurus were not drawn at all). The same glow in every shot and video.
- **The Sahibzade and the Panj Pyare are never drawn** as figures, faces, silhouettes or statues. They are named, and shown by what stands for them: the Nishan Sahib, arrows flying from the tower, a kalgi, a light, the fort they held.
- No actor's voice or invented words for a Guru, a Sahibzada or one of the Panj Pyare.
- **A Nishan Sahib is always upright.** It is never on the ground, trampled, falling, burnt or used as a prop to be knocked over. A fort changes hands by a flag change, not a thrown-down Nishan Sahib.
- **Look:** a saffron flag with a **dark-blue Khanda** (in Nalwa, Akali and Zorawar v4), on a staff with a khanda top. The Khanda must be drawn correctly: a double-edged sword in the centre, a chakkar around it, two crossed kirpans (never a malformed "stub sword in a Φ").
- **The Khanda emblem and any other emblem must exist in the period shown.** Check when the present Khanda emblem came into use before drawing it for 1834-1841 (Zorawar v4 §D).
- **Dogra and Jammu troops** (Zorawar) were soldiers of a vassal state; v1 research said "no Sikh Nishan Sahib." Razz overrode this in Zorawar v4 and asked for the Khalsa flag with the advancing army. If the research contradicts his ask, do what he asked and put the finding first under "Waiting on Razz."
- **A relic** (Akali's talwar) is shown as the sword and the blue cloth; **without the turban** (Akali v9).
- **Respect for gurdwaras and Harmandir Sahib:** accurate shape, gold leaf spreading is respectful, no comic treatment.
- **The finale** can be **only the Khalsa flag** with the Fateh (Akali v9), filling the frame, no drummer, no title covering the flag.
- **A ritual phrase** (Waheguru ji ka Khalsa, Waheguru ji ki Fateh; Jai Shri Ram) plays on a clear picture.

## 2. Death and violence: non-graphic
- **Never show blood, wounds, beheading, bodies in detail or animal sacrifice.**
- **Death shown by a restrained effect:** **a spear in flight and a cut** (Zorawar); **shooters firing and smoke** (Akali).
- **Never show the hero taking the bullets or the blade.** Razz: "only show the shooter shooting the bullets, don't show Akali ji taking them." Remove the hit shot (v9 shot 8).
- **A non-fatal wound** (Zorawar's shoulder) may show as a spark and a jolt with no blood.
- **No cremation, pyre or samadh on screen** (Akali v9 removed both). Tradition about a memorial is said as "कहते हैं" if used.
- The research file lists what is **not** shown on purpose: the Tibetans beheaded Zorawar and sent his head, hands and ears to Lhasa (sources 1 and 2). It is neither shown nor said.
- **Camp aftermath** (Multan): no gore, only dust, abandoned gear, silhouettes, flies and heat haze.

## 3. Dignity for people
- **Dignity for both sides.** The Maharaja bows at the Akal Takht: it is a historical tankhah, not humiliation. Akali ji is a dignified jathedar, not a caricature. Show the Maharaja's acceptance as humility.
- **Opponents are shown as an army, never a caricature:** Afghans, Ghazis, Tibetans, Baltis, Ladakhis.
- **A defeated king's submission** is a formal tribute (a khata scarf), not a humiliation.
- **Fallen general honoured by the enemy** if the sources say so (the Tibetans' chorten at To-yo is a tradition and is marked "कहते हैं").
- **No modern borders:** no LAC, no LoC, no modern international lines on any map. Name regions with soft labels or tints. A "today" label needs Razz's yes.

## 4. Accuracy
- **History is fact-checked** (`story\script.md` §4). Tradition is marked "कहते हैं."
- **A famous number is said with its source,** never as a counted fact: ten lakh at Chamkaur is Guru Gobind Singh Ji's own wording in the Zafarnama.
- **Period-correct flags, dress and weapons** (`people\soldiers.md` §5).
- **No Qing flags before 1862/1889; no Tibetan snow-lion flag before the 1910s.** No Qing troops at To-yo (no unit is recorded).
- **A historical figure's look is an artist's reading** unless there is a portrait. Say so in the research file.
- **Respect the dead and the faith:** no mockery, no jokes. Our tone is heroic and serious, never comic.

## 5. Checks (before the render)
- [ ] Every Nishan Sahib is upright, correct and in period.
- [ ] No blood, wound detail or hero-hit shot; no pyre or samadh.
- [ ] Both sides dignified; opponents never caricatured.
- [ ] No modern border on any map.
- [ ] Every tradition says "कहते हैं."

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `nishanSahib`, `tiranga`, `khanda`, `pennant`, `prayerFlags`

**Code** (`kit/fixtures/zorawar/scenes.mjs:789-803`, zorawar-v6): the last stand: the matchlock shot is a jolt and a flash, the hero is never shown taking the hit

<!-- src: kit/fixtures/zorawar/scenes.mjs:789-803 -->
```js
    // D — sword in hand he fights on
    const MP = [548, 1360], tcl = w('लड़ते');
    const D = shot(S, 'D', tD, tE, { cam: [1.0, 540, 1180], layers: [
      [0, stormBack('x-D', 258, 1300)],
      [0.6, `${field(259, 1390, '#e4eaf2', { amp: 16 })}${ranks('x-bg', [[1430, 0.42, -160, 12, 122]], 'tibet', 'spear', (i) => i % 3 === 0, {}, 34)}${ranks('x-bg2', [[1500, 0.5, -80, 4, 190]], 'dogra …
      [1, `${field(260, 1770, '#f2f6fa', { amp: 16 })}<g id="x-zd">${hero('x-Z3', 1.8, { X: 320, Y: 1830, arms: P.swordUp(), ex: { e: 'O', m: 'O' } })}</g><g id="x-td">${man('x-T1', { ...PAL.tibet, cr …
    ] });
    S.J(`move('#x-zd', ${tD}, ${r2(tcl - tD)}, { x: -250 }, { x: -10 }, 'power1.in'); move('#x-td', ${tD}, ${r2(tcl - tD)}, { x: 250 }, { x: 10 }, 'power1.in'); jogT('#x-Z3', ${tD}, ${r2(tcl - tD)}, 0 …
      swing('#x-Z3', ${r2(tcl - 0.2)}, 0, 46, 0.2, 'power2.in'); swing('#x-T1', ${r2(tcl - 0.2)}, 0, 46, 0.2, 'power2.in'); swing('#x-Z3', ${r2(tcl + 0.15)}, 46, -6, 0.3, 'power2.out'); swing('#x-T1', …
      swing('#x-Z3', ${r2(w('रहे'))}, -6, 60, 0.2, 'power3.in'); face('#x-T1', ${r2(w('रहे') + 0.2)}, 'W', 'O'); brow('#x-T1', ${r2(w('रहे') + 0.2)}, -10, 0.1); cloak('#x-Z3', ${tD}, ${r2(tE - tD)}, 6 …
      tl.fromTo('#x-td', { x: 10, opacity: 1 }, { x: 430, opacity: 0, duration: 0.55, ease: 'power2.in', immediateRender: false }, ${r2(w('रहे') + 0.35)}); swing('#x-Z3', ${r2(w('रहे') + 0.5)}, 60, 0, …
    cam(D, tD, r2(tcl - tD), [1.3, MP[0], MP[1] + 40], 'power1.in'); cam(D, tcl, r2(tE - tcl), [1.08, 520, 1220], 'power1.out');
    gust(S, tD);
    shake(S, tcl, 18, 8); shake(S, w('रहे') + 0.2, 14, 6); pop(S, tcl, 0.4, 0.4);
    sfx(S, 'clash', tcl, 0.7); sfx(S, 'clang', w('रहे') + 0.2, 0.45); sfx(S, 'slash', w('रहे') + 0.4, 0.4);
```

## Frames

**Good**

![the last stand in snow: no blood, no pyre](../refs/frames/zorawar-v6-respect-good-0208.jpg)
the last stand in snow: no blood, no pyre (zorawar-v6 at 128.8 s)

![the opponents honour him with white khatas, heads bowed, eyes open](../refs/frames/zorawar-v6-respect-good-0223.jpg)
the opponents honour him with white khatas, heads bowed, eyes open (zorawar-v6 at 143.5 s)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L33** Death is non-graphic: the hero is never shown taking the hit; no pyre or samadh. A Nishan Sahib is never on the ground, trampled or falling. Both sides are dignified.  
  _(enforced by: default, vision; said in all, 2026-12-05)_
- **L34** Only symbols that existed that year are shown: no Khanda on 1841 flags, no Qing or snow-lion flags in 1841. Each side's flag is with its army.  
  _(enforced by: check, vision; said in zorawar-v4, 2026-12-05)_
- **C03** Show only the side the line names. Opponents are armies with their own colours and flags, drawn with the same care as the hero's side, never caricatured.  
  _(enforced by: vision; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v8 and v9 (shooters only, no pyre, relic without turban, finale flag only); Zorawar RESEARCH (respect notes) and v4 §D.
