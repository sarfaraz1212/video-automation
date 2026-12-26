# Script and story: hook, order, facts, narration format

For every new film. Voice and cutting are in `audio\voice.md`; respect and death rules are in `story\respect.md`.

## 1. Order of work
1. **Research** first, with sources (`RESEARCH.md` in the film folder: claim, source, confidence; what was left out on purpose).
2. **Write the beat list**, then the narration (one line per beat).
3. **Give Razz the script first** in copy-paste blocks and **wait for his edits**. No credits are spent and no visuals are built before he approves the text. When he writes a line himself, **use his wording word for word** and correct only grammar, gently.
4. Script changes come before visuals. When the story changes, give the script first, then build.

## 2. The hook
- **The hook asks the whole question before it names the hero.** The first sentence works alone: the who, the what and the surprise.
  - Akali v9: "महाराजा रणजीत सिंह को इक्कीस कोड़ों की सज़ा किसने सुनाई?" (who sentenced whom, to what).
  - Zorawar v4 (Razz's own words): "भारत का नेपोलियन किसे बोला जाता था? कौन ख़ालसा राज की सीमा तिब्बत तक ले गया? मिलिए… ज़ोरावर सिंह जी से।"
- Check that the recorded take **sounds like a question** (Akali v4: "it is not sounding like a question").
- A hook plus its intro can sound doubled ("मिलिए… ज़ोरावर सिंह जी से" then "ये थे, ज़ोरावर सिंह कहलूरिया"). Flag it for Razz with one suggested rewording.
- The hook's pictures carry the question: a strong image from frame 1, the title strip says the question, the name lands on the beat where it is spoken.
- **A hook has three layers** (content-skills, viral-hooks): the first frame, the spoken line and 3 to 7 words on screen, and it works with the sound off.
- **Specific beats clever:** a concrete noun, a number, named stakes ("इक्कीस कोड़े"), never "you won't believe".
- **The hook promises what the film pays off.** A hook that oversells loses the viewers it won. Write the promise and the beat that pays it off in script.md (7).

## 3. Story shape
- **Hook** (greatness plus a paradox or a question) then **backstory** (power, feats with exact numbers, conditions, name origins, how titles were earned) then **setup**, **main conflict**, **hero moment**, **fall**, **grounded ending** (dignity, a ritual phrase).
- **Show struggle before triumph.**
- **Big words for big moments** (घमासान, अतिमहारथी, कई गुना).
- **Pay off every setup**; **explain the how** so the logic never skips a step.
- **Causal order.** Tell cause before effect, and keep the **picture order** equal to the narration order (Akali v7 notes 13 and 15: "don't straight away go into Akali ji broke the wall; tell the story that the Maharaja was struggling to win against Azim, so he requested Akali ji; Akali ji in return requested gold work on the temple.")
- **Explain the title before giving it.** Say what made him jathedar before saying he became one (Akali v7 note 6).
- **Pacing:** a ritual or setting gets one short line.
- **A moment that Razz adds** ("सोचिए… एक जत्थेदार ने अपने ही राजा को सज़ा सुनाई") is kept as written.
- **Length:** the story decides; stay at 2:59 or less for an upload copy. Zorawar v3 is exactly 178.000 s. When trimming, **drop whole sections** and keep the strongest night or council scene (Razz kept the Nowshera night council and dropped Multan).
- A passage of many days gets a sun-and-moon visual (`buildings\places-and-props.md`).

### A detailed battle
When a battle is told in detail (every battle film, or the film's climax), tell it in this order: the lineup (where, who, how many, who leads) → moves and answers → the turning point → the collapse or the last stand → the toll and what it decided.
- One step is a paragraph or two sentences, in time order, and says who moved where and what it did to the other side, so a board can show it.
- A number only with a written source.
- The order of battle (sides, units, terrain, steps) goes in `script/battles.json`.

## 3b. Tension in a Short
From shorts-kit (`docs/soul/01-voice-and-structure.md` §3c): a script that passes every check can still be flat. These are what it must **have**.
- **The hook asks; it does not give the answer.** The question of the whole film is held until the evidence is in.
- **Every paragraph ends with a pull:** a question, an unexplained detail, or a consequence not told yet. Test: read only the last sentence of each paragraph; if the viewer swiped away there, would they lose anything?
- **Evidence first, name after.** Show what happened, then name it (the oath, the betrayal, the letter).
- **The payoff never recaps.** The last paragraph adds one thing not said yet: a consequence, a reversal, or the answer to the hook. `script_agent.py` warns when it repeats the body.
- **One moment told slowly:** a person, a place, a time, an action (the night at Chamkaur, the letter being written). It may be the longest paragraph. A moment is a fact too: no source, no moment.
- **Two turns of fortune** at least: things look won, then lost, or the reverse.
- **Rhythm:** at the important point, one long sentence, then a short one. A run of equal sentences is flat.
- **Sources go in script.md, not in the mouth.** A line that only says who said it turns the narrator into a librarian; the exception is when the document is the story (the Zafarnama).

## 4. Facts and tradition
- **Primary sources first.** Valmiki, Wikipedia pages with citations, Encyclopaedia of Sikhism (eos.learnpunjabi.org), museum collections, Cunningham, *A History of the Sikhs* (1849). Read full pages; no logins.
- **Mark folk tradition as tradition**, and never present a tradition as a fact. **"कहते हैं" at most once in a film** (Razz, 2026-12-11: it was everywhere); otherwise vary the marker (मान्यता है, परंपरा है कि, साखी है कि, बताया जाता है, कहा जाता है) or name who tells it ("सिख इतिहास के मुताबिक़", "ज़फ़रनामा में").
- **Claims from a YouTube source** enter the script only after a **written source confirms them** (Zorawar v3 "only six dead", cutting Skardu's water, "700 left" were left out as unchecked).
  - **Except the video Razz gives in the form:** he wants most of the script from it. Tell its story in its order. Its claims that no written source confirms may stay when they are its story, told as its telling ("कहते हैं"), marked ⚠ and listed for Razz. A written source that says otherwise wins.
- **Read the dossier's marks:** [verified] is said as fact, [one encyclopedia] is softened or attributed, [lead only] is never said as fact.
- **Exact numbers with the source**, or "about" with a source. Do not invent numbers.
- Where sources disagree, use the safest wording (no year, no number).
- **Nicknames** ("India's Napoleon") are presented as a nickname: "कई लोग उन्हें कहते हैं".
- A research file lists **what the brief asked for but the sources do not support** and why it is left out.

## 5. Narration format Razz wants
- **Hindi in Devanagari for the voice; Hinglish for reading.** One line per scene beat, named `nNN_beat` (for example `n06a_name`).
- **Copy-paste blocks:** a bold file name, then a code block with only the line.
- A **Devanagari fallback** for each Hinglish line.
- Pauses: `<break time="0.4s" />` to `0.6s` before reveals (Multilingual v2); none for v4 (see `audio\voice.md`). `...` for a trailing pause, `!` for battle cries.
- **Check every line:** is the subject clear, does it make sense, is any word missing or wrong (sanhaar, not "sank")?
- A character count tells the **credits** and the **length** (`audio\voice.md` §2). Give Razz both.

## 6. Names and quotes
- Pronunciation is researched, never guessed (`audio\voice.md` §5).
- A quote in another language is written in that language's script for the voice (Gurmukhi for Punjabi).
- Titles: say what makes a person that title (jathedar, Wazir, Nawab) before using it.
- "Kaneya" and similar words get a spelling that matches the reference pronunciation.

## 7. Death and endings
`story\respect.md` §2. In short: non-graphic; told through the shooters or a flash and a cut; never the hero taking the hit; no cremation or samadh on screen unless Razz asks; end on the flag, the relic or the place, with the Fateh or Jai.

## 8. Checks
- [ ] The first sentence asks the whole question and works alone.
- [ ] Every paragraph ends with a pull; the payoff adds something new; one moment is told slowly.
- [ ] Cause before effect in both narration and pictures.
- [ ] Every title is explained before it is given.
- [ ] Every number has a source; every tradition is marked as one, and "कहते हैं" is said at most once.
- [ ] The script text was approved by Razz before voice and visuals.
- [ ] Length within 2:59 (or exactly 178.000 s for Zorawar).
- [ ] Names checked and flagged for Razz's ear.

<!-- topic:begin (written by scripts/build_topics.py from prompts/topics.json) -->
## How the films drew it

**Blocks:** `title`, `kw`, `label`, `campaignMap`

**Code** (`kit/fixtures/zorawar/narration/lines.json:1-14`, zorawar-v6): a script is lines with ids and the scene each belongs to; the picture follows the words

<!-- src: kit/fixtures/zorawar/narration/lines.json:1-14 -->
```js
{
  "source": "v5 voice (05-Dec-2026): narration/eleven-takes/zorawar-v5-take-gen1.mp3, one take (Maahir, Eleven v4, stability 50, similarity 75), cut by tools/zorawar-cut-v5.py. Script: narration/ELEVE …
  "voice": "ElevenLabs Maahir",
  "lines": [
    {
      "id": "n01_hook",
      "scene": "hook",
      "text": "भारत का नेपोलियन किसे बोला जाता था? कौन ख़ालसा राज की सीमा तिब्बत तक ले गया? मिलिए… ज़ोरावर सिंह जी से।"
    },
    {
      "id": "n02_wazir",
      "scene": "wazir",
      "text": "कहलूर के एक राजपूत घर में जन्मे, ज़ोरावर सिंह कहलूरिया… और जम्मू के राजा गुलाब सिंह की फ़ौज में, एक सिपाही बनकर आए। रियासी के क़िले में उन्होंने, फ़ौज के राशन की बर्बादी पकड़ी… और अपनी …
    },
```

## Frames

**Good**

![the line names the realm and the map shows it spreading](../refs/frames/zorawar-v6-script-good-0004.jpg)
the line names the realm and the map shows it spreading (zorawar-v6 at 4.6 s)

**Bad** (the frames the notes came from)

![the line names Napoleon and the picture does not show him](../refs/frames/zorawar-v4-script-bad-0001.jpg)
the line names Napoleon and the picture does not show him (zorawar-v4 at 1.5 s; rule L28)

<!-- topic:end -->

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **L27** No line repeats the claim of the line before. No two adjacent shots have the same setting and cast. Each shot adds something new.  
  _(enforced by: check; said in zorawar-v5, 2026-12-05)_
- **L28** The person or thing a line names is shown while it is said.  
  _(enforced by: check, vision; said in zorawar-v5, 2026-12-05)_
- **L29** A Sikh-history film ends on the Khalsa greeting with the Nishan Sahib (`flagFinale`). No title covers the flag.  
  _(enforced by: default, check; said in zorawar-v5, 2026-12-05)_
- **L30** The hook cuts 0.5–0.9 s after its last word; other scenes cut 0.4–1.6 s after theirs; the total is exact.  
  _(enforced by: check; said in zorawar-v6, 2026-12-05)_
- **L31** Every "victory" in a Sikh or conquest sense is written फ़तेह on screen and in the script. The voice uses Razz's own one-word take, spliced in.  
  _(enforced by: default, check; said in zorawar-v6, 2026-12-05)_
- **L32** Every number has a source in the research file. A tradition is marked as one ("कहते हैं" at most once a film). The year is said only when the sources agree.  
  _(enforced by: check; said in all, 2026-12-05)_
- **C16** The first sentence asks the whole question and works alone; every title is explained before it is given.  
  _(enforced by: open; said in all, 2026-12-05)_
- **C17** Cause comes before effect in the narration and in the pictures (the shot is fired, then the wall breaks).  
  _(enforced by: open; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v4, v7 (notes 4-6, 9, 11, 13, 20, 26-28), v8, v9 (notes 4b and the new first line); Zorawar RESEARCH (left-out section) and v4 hook.

## History must be right (user, 2026-12-23)
- Check every historical claim against 6 sources where they exist. If fewer than 6 say it, or they disagree, or you are not sure, do not assume and do not make it up: list it at the top of script.md as a question for the user.
- When a date is involved, settle the date first, then tell only that date's events, in their order. Never move an event to another date or mix two days.
