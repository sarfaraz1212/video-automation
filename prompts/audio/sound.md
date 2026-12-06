# Sound: effects, mix and loudness

For every new film. Voice and cutting are in `audio\voice.md`.

## 1. An effect on every visible action
- Every visible action gets a sound: bow release, whoosh, impacts (rotate 2-3 kinds), thunder on lightning, shatter, chains, baby cry, monkey calls, fire whoosh on offerings, a clang when a crown lands, a riser into each big moment, **seven musket flashes means seven musket sounds**.
- **Every sound has a visible cause.** No silent gun flashes, no silent cannons (Akali v9 removed the flashes with the sounds in the quiet plea shot so nothing fired silently).
- **Vary repeated sounds.** Eye-glows rotate between a deep spell tone, a charge-up and a bass swell. **The sparkle sound is used at most once.**

## 2. Never use
- **An elephant sound** (Akali v7 notes 1 and 32: "I hate the elephant sound").
- **A layered boom after a cannon** (the first cannon sound is fine; Akali v7 note 21).
- **Cannon sounds under a quiet, personal dialogue** (Akali v8 at 3:56: the Maharaja's plea).
- **Fire or volley sounds from a removed scene** (the pyre's sounds went with it).

## 3. Beds and ducking
- Effects **duck to about 0.25-0.45 under the voice**. Quiet dialogue keeps a quiet bed.
- Drum hits that mark a beat **start on the hit**. In Zorawar v3 five short drum cues played about 7 s early in one take and were fixed by subtracting the two soundtracks.
- Audio clips on one track must not overlap; the generator packs them into lanes.
- A soft swell can replace a nagara hit where the finale shows only the flag (no drummer on screen).

## 4. Mix and loudness
- **Target -14.5 LUFS (+/- 0.5), true peak <= -1 dBTP.** Measure the render with `ffmpeg -i <file> -af ebur128=peak=true -f null -` and read the **last** summary block.
- If the render's mix lands low or high, level the audio only (`-c:v copy`): for example `-af "volume=1.3dB,alimiter=limit=0.80:attack=5:release=80:level=0" -c:a aac -b:a 192k -ar 48000 -movflags +faststart`. Keep the un-gained render in `work/`.
- Zorawar v3: raw -12.8 LUFS, TP -1.7 dBFS; -1.7 dB applied; final -14.5 LUFS, TP -3.3 dBFS. Nalwa v7: the renderer lowered the whole mix by 2.5 dB for one peak (-17.7 LUFS); +3.3 dB with a -1.5 dBFS limiter fixed it.
- No clipping.

## 5. Licensing
- **CC0, Pixabay or CC BY only.** Every CC BY credit goes in the video description and in `CREDITS.txt` (for example "Sword Clash 2" by CTCollab and "Dart-Thud-1" by CosmicEmbers, CC BY 3.0).
- Check `CREDITS.txt` for what each `sfx_0xx` file is before using it.
- HeyGen music (`heygen` CLI) has no native Windows build; music is not set up.

## 6. Checks
- [ ] Every visible action has a sound; every sound has an action.
- [ ] No elephant sound, no layered boom, no cannon under quiet speech.
- [ ] Repeated sounds rotate; sparkle at most once.
- [ ] -14.5 LUFS (+/- 0.5), true peak <= -1 dBTP, no clipping; measured on the final file.
- [ ] CC BY credits are listed in `CREDITS.txt` and given to Razz for the description.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** 

**Code** (`scripts/make_film.py:67-70`, zorawar-v6): the gain that brings the film to -14.5 LUFS, and whether the limiter is needed for the true peak

<!-- src: scripts/make_film.py:67-70 -->
```js
def plan_gain(lufs, tp, target=TARGET_LUFS, ceiling=CEILING_DBTP):
    """The gain in dB that brings the film to the target, and whether the limiter is needed to keep the true peak under the ceiling."""
    gain = round(target - lufs, 2)
    return gain, (tp + gain) > ceiling
```

## Frames

<!-- frames: none (audio: the proof is a measurement (loudness, true peak, cue list), not a picture) -->
No frames: audio: the proof is a measurement (loudness, true peak, cue list), not a picture.

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L36** Every visible action has a sound, and every sound has an action. A flash, hit or fall has a cue within 0.1 s. Repeated sounds rotate.  
  _(enforced by: check; said in akali, 2026-12-05)_
- **L37** The final file is at -14.5 ±0.5 LUFS with true peak ≤ -1 dBTP, measured on the final file.  
  _(enforced by: check; said in all, 2026-12-05)_
- **C12** Never an elephant sound; one sound per cannon shot with no layered boom; no cannon under a quiet dialogue line.  
  _(enforced by: check; said in all, 2026-12-05)_
- **C13** A sound used again rotates to another file of its kind; the sparkle is used at most once in a film.  
  _(enforced by: check; said in all, 2026-12-05)_
- **C14** Effects duck under the voice, and the voice lands on its pictures: median word-sync error 0.15 s or less, 95th percentile 1.0 s or less, at least 70% of words timed.  
  _(enforced by: check; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Lakshmana STYLE-GUIDE §7; Akali v7 notes 1, 21, 32; v8 3:56; Zorawar v3 RESULT (drum hits, measurements); Nalwa v7 RESULT (loudness).
