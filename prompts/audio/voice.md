# Voice: ElevenLabs, scratch voices, cutting and checking

For every new film. Script text rules are in `story\script.md`. Licences are in `process\licensing.md`.

## 1. Which voice
- **ElevenLabs, voice "Maahir - Clear & Deep Mythology Guide"** for the main narration. A deep, dramatic storyteller tone.
- **Settings:**
  - **Eleven v4 (current):** Stability 50%, Similarity 75%, Clone strength 0, Language Auto. **v4 ignores `<break>` tags**: separate lines by one blank line. Do **not** click "Auto-tag" (it inserts tags).
  - **Eleven Multilingual v2 (older, Lakshmana):** Stability about 45-50%, Similarity 75%, Style about 30%, Speed 0.9; `<break time="0.4s" />` to `0.6s` before reveals and `...` for a trailing pause; do not overuse breaks.
  - **Eleven v3:** use `[pause]`, `[short pause]`, `[long pause]` and mood tags (`[dramatic]`, `[solemn]`...).
- **Commercial use needs a paid plan.** A free plan is non-commercial and needs credit to elevenlabs.io. Say this every time.
- **Parked state (Zorawar):** ElevenLabs may be parked (`CLAUDE.md`). Use the **scratch voice** for timing and name the render `-scratch`.
- **Scratch voice:** edge-tts `hi-IN-MadhurNeural` (`tools/zorawar-tts.py`), `<break>` tags removed. For timing only; never publish it. Fallback for commercial use: Indic Parler-TTS (Apache-2.0).
- **Never use OmniVoice** (VoiceStudio's default): non-commercial.

## 2. Credits and length
- About **1 credit per character**. Akali v7: 2,853 characters used about 2,952 credits; v8 changes about 1,700 characters in one Generate. Check the balance on the page.
- Maahir v4 pace is about **11.7 characters per second** (2,853 chars is about 4:05).
- **Never regenerate a take that succeeded with the same text.** New text is fine.
- A generation returns two versions (Generation 1 and 2), charged once; use Gen 1 unless Razz picks Gen 2.
- If the film runs long, Razz drops a whole section (he chose to lose all of Multan) rather than speeding the voice past **1.08x**.

## 3. The Chrome recipe (Razz's logged-in Chrome via Claude in Chrome)
1. Load the Chrome tools in **one** ToolSearch call; read the `anthropic-skills:chrome-browser` skill; work in a **new tab**; close it at the end. The extension may say "not connected" once and work on the second try.
2. Navigate to `https://elevenlabs.io/app/speech-synthesis/text-to-speech`.
3. **Mute first:** patch `HTMLMediaElement.prototype.play` so `muted=true; volume=0`; pause every `audio` after Generate. Audio must never play aloud.
4. **Verify the settings, do not guess:** read the sliders with `[...document.querySelectorAll('[role=slider]')].map(s=>s.getAttribute('aria-label')+'='+s.getAttribute('aria-valuenow'))`. If off, History tab, the earlier item, "Show details", the arrow beside "Restore all", "Restore settings only".
5. **Paste the text:** the editor is a `contenteditable` div. Click into it, ctrl+a, then dispatch a paste with a `DataTransfer` and `ClipboardEvent('paste')`. Check the counter ("N / 100,000 characters") equals the text length and the first line is the hook.
6. **One Generate, after Razz's yes in chat.** Wait until both versions show waveforms, pause audio, download each. The file name proves the settings: `ElevenLabs_<UTC>_Maahir - Clear & Deep Mythology Guide_pvc_s50_sim75_v4.mp3`.
7. Save to `narration/eleven-takes/<film>-take-gen1.mp3` (and gen2). Note credits before and after in STATE.
8. A one-take recording with `<break time="1.5s" />` between lines works in Multilingual v2; give the file as a plain `.txt` (copying from chat can fail).

## 4. Cutting the take into lines
- Transcribe with **faster-whisper large-v3 on CPU (int8)**; CUDA failed on this PC. Set `HF_HOME=E:\hf-cache` so the model goes to E:. Python: `C:\Users\admin\AppData\Local\Programs\Python\Python313\python.exe -I -X utf8` (`py -3.13` is broken).
- Cut with the film's cut tool (`tools/akali-cut-v8full.py` pattern). Conventions: pre-roll <= 0.30 s, tail <= 0.35 s, **10 ms fade in, 80 ms fade out**, cut **only at real pauses** between one line's last word and the next line's first word, or at the midpoint of the gap before the next first word.
- **Re-transcribe every piece**; it must hold exactly its line. **Whisper drops tails**, so check each piece's last words. Keep superseded takes in `narration/elevenlabs-raw/old-lines/`.
- Save each take as `assets/voice/<line_id>.mp3` and update `words.json` (Whisper word times) and `lines.json` (`at`, or `atD` for a design-time moment that moves when the scene stretches).
- **Sync check after the render:** transcribe the final file and compare word times to the plan. Akali v9 median 0.015 s; Zorawar v3 median 0.013 s, with large offsets only where Whisper places a block's first word early in the silence before it. Re-check blocks on their own cuts when the whole-film pass drops words.

## 5. Pronunciation (researched, never guessed)
- **Researched from a source or Razz's reference by ear.** आज़िम became **अज़ीम** (a-ZEEM) (Akali v9); "काणिया" (one-eyed) came from the reference video at 19:13.
- **A quote in another language is written in that script for the voice:** a Punjabi line in **Gurmukhi** gave a better accent. If the voice reads Gurmukhi badly, try Punjabi spelled in Devanagari.
- Try spellings: sanhaar `संहार`, sadsath `सड़सठ`, baan `बाण` (Whisper often hears "baal"), Brahma ji `ब्रह्मा जी`, ghamaasaan `घमासान`, yagya `यज्ञ`.
- Zorawar names to check in the Whisper transcript: ज़ोरावर, कहलूरिया, किश्तवाड़ (heard "किष्टवाड"), स्कर्दू (heard "सकर्दू"), रुदोक, गारतोक, तकलाकोट, तोयो, चुशूल, छोरतेन, and नेपोलियन, ख़ालसा, तिब्बत. Flag any doubtful one for Razz to check **by ear**.
- Mark each key name "heard right" or "doubtful" in STATE.

## 6. Other voice details
- A ritual phrase from another film's voice (the Hari Singh Fateh "वाहेगुरु जी का ख़ालसा, वाहेगुरु जी की फ़तह") is reused as a clip, not regenerated, when Razz asks.
- Lines are named `nNN_beat` (e.g. `n06a_name`); copy-paste blocks have a bold file name and a code block with only the line.
- **Devanagari fallback** for each Hinglish line: Hindi voices pronounce Devanagari more accurately.
- Hindi tokenizers need `protobuf>=5.28`; faster-whisper needs `os.add_dll_directory(torch\lib)` on Windows.

## 7. Checks
- [ ] The settings were verified on the page; the file name shows them.
- [ ] Each cut piece holds exactly its line (re-transcribed).
- [ ] Doubtful names marked for Razz.
- [ ] Voice is licensed for commercial use (paid ElevenLabs), or the render is named `-scratch`.
- [ ] Sync median under 0.1 s on the final render.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** 

**Code** (`kit/tools/splice_fateh.py:1-24`, zorawar-v6): Razz's own one-word take for every victory is spliced in and levelled to the line

<!-- src: kit/tools/splice_fateh.py:1-24 -->
```js
# Replaces the last word of a voice clip ("फ़तह!" -> "फ़तेह!") with Razz's own one-word take, cut just before the word and joined with a
# 20 ms crossfade, level matched to the 1.5 s of speech before the word. The plain cut is kept as <film>/work/<line>.cut.mp3; running it
# again starts from that file, so it is safe. (Generalised from Zorawar v6's zorawar-splice-v6.py.)
#
#   python -I -X utf8 kit\tools\splice_fateh.py <film dir> <line id> [--take <take.mp3>]      (take default: <film dir>\takes\fateh.mp3)
#
# <film dir> holds voice\<line>.mp3 and narration\words.json (film.json "fatehLines" lists the lines that end in the word).
import json, os, shutil, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(HERE)), 'scripts'))
import envcfg

args = sys.argv[1:]
take_arg = None
if '--take' in args:
    i = args.index('--take')
    take_arg = args[i + 1] if i + 1 < len(args) else sys.exit('--take needs a file')
    del args[i:i + 2]
if len(args) != 2:
    sys.exit('usage: splice_fateh.py <film dir> <line id, e.g. n04_baltistan> [--take <take.mp3>]')
FILM = os.path.abspath(args[0])
LINE = args[1]
```

## Frames

<!-- frames: none (audio: the proof is a measurement (Whisper word timing and loudness), not a picture) -->
No frames: audio: the proof is a measurement (Whisper word timing and loudness), not a picture.

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **C15** Narration transcripts are checked word by word (Whisper) for wrong words; names are flagged for Razz's ear and a quote is written in its own script.  
  _(enforced by: default; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v7 (TASK steps 1-2), v8 (§8.5), v9; Zorawar v3 and v4 tasks; Lakshmana SCRIPT-GUIDE and WORKFLOW.
