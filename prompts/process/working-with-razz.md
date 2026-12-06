# Working with Razz: how he reviews, what he wants from a session

For every new session on a film. Razz owns the channel (vertical Sikh-history and mythology shorts, Hindi narration, HyperFrames SVG puppet films). His bar is high and he compares against a polished reference. Every complaint was real; do not argue, fix it.

## 1. How he reviews
- He watches in **VLC on Windows**. The VS Code preview cannot play the AAC audio.
- He sends **timestamped screenshots** called "image N" plus blunt notes (typos his). Image 1 may have no number. A note refers to a time in the **old** version; find the same shot in the new cut.
- **Fix exactly that moment**, check the frames around it, then re-render a new version. When he asks for one thing to go ("image 9 only remove turban"), change that thing and nothing else.
- He often adds ideas mid-work. Acknowledge them and fold them in; do not restart. He also sends side jobs (Shotcut, captions): answer them, then return to the film; `STATE-<film>.md` keeps the thread.
- **A pattern in a note is a rule for the whole film.** "Check castle floating" means check every castle. "Sword reversed" means check every sword.

## 2. What he wants from the work
- **Script first:** he approves the text before voice credits are spent.
- **Local first:** he watches the local render; **R2, YouTube, email and posting wait for his "go"**; then email him the link.
- **Length:** upload copies at most 2:59. Zorawar v3 was exactly 178.000 s (5340 frames at 30 fps).
- **Reference videos:** he gives them to learn story order, details, pronunciation and grammar of shots. Do not build 22 minutes from a 22-minute reference.
- **Reusable work:** he asks for guides ("proper md files like castles, how a castle should be made") and reusable code where possible.
- **Pronunciation** is checked by his ear; flag doubtful names.
- **Taste:** read the topic files in this folder first; they are his taste in rules.

## 3. How to talk to him
- Replies are **a few short plain lines, outcome first.** Status updates are short.
- "**stop**" means stop now: kill the running job, then say what is left.
- Ask only for **real decisions**: a model download, an account or licence step, a big change in length, spending credits. Otherwise pick the sensible default and say it.
- He stopped a heavy copy ("just create two folders and copy a json"): keep moves small and ask before copying big folders.
- Never play audio aloud on his PC.

## 4. Session discipline (he pays for the 5-hour limit)
- **One session, one film at a time.** Work only on the film named. Never touch other films. Keep old renders; **delete nothing** until he says.
- **No sub-agents unless he asks. No parallel scripts. No polling or progress monitors:** run renders in the background and wait for the notification (or one blocking `Wait-Process`).
- **Never read a whole generator** (Akali about 190-200 KB, Nalwa 2,373 lines): grep for `SC.<scene>`, function names and line ranges.
- **Look at few images,** at phone scale. Do not re-transcribe unchanged audio.
- **Write `STATE-<film>.md` after every phase**, and if the limit hits, write the exact next step and stop. The same command resumes: "Read TASK-... and complete it. Read STATE-... if it exists to resume. Write the full report to RESULT-... and the handoff to STATE-...".
- **Everything on E:.** Builds set `TMP`/`TEMP` to a folder on E:; yt-dlp with `--no-cache-dir`; models in `E:\hf-cache`; nothing installs on C:.
- **Gates** (record in STATE, then carry on with the rest): a login, CAPTCHA, a payment, a download that needs a login, anything that would land on C:.
- **Add anything new about his taste** to the topic files and the checklist as a new row.

## 5. Hand-over note (`RESULT-<film>.md`)
- The **local path first**, then length, what changed per note (his words, the old time, the new time, before and after frame), measurements, things to check by ear, licence notes (free-plan credit), CC BY credits, open questions under "Waiting on Razz".
- Tell him the file path, the length, what to listen for, and what to paste into the description.

<!-- ledger:begin (written by scripts/ledger.py sync-prompts; edit prompts/notes-ledger.json, not this block) -->

## Rules (ledger)

- **P1** Razz watches the local render first. R2, YouTube and email wait for his go.  
  _(enforced by: default; said in all, 2026-12-05)_
- **P2** After the go: the link plus a bio, sources, a Hindi description, hashtags and the CC BY credits, sent in one email.  
  _(enforced by: default; said in all, 2026-12-06)_
- **P3** A note is fixed everywhere it applies, not only at its timestamp, and becomes a ledger row.  
  _(enforced by: default; said in all, 2026-12-05)_
- **P4** Audio is checked with ffprobe and Whisper only.  
  _(enforced by: default; said in all, 2026-12-05)_
- **P5** Whatever the vision model reports becomes a fixes file for that film only (review/FIXES-<film id>.md: time, scene, shot, what is wrong, rule, fix, status); it is rewritten on every run, and the film goes to Razz only with it empty or each open row under Waiting on Razz.  
  _(enforced by: default; said in all, 2026-12-06)_
- **P8** Anyone or anything already drawn and approved (Hari Singh Nalwa, Akali Phula Singh, Maharaja Ranjit Singh, Zorawar Singh, elephants, forts, maps) is drawn from its card in prompts/library; Hari Singh is the Nalwa v5 look.  
  _(enforced by: default; said in all, 2026-12-05)_

<!-- ledger:end -->

## Seen in
Akali v5, v7, v8, v9 task headers; Zorawar v3 and v4 task headers; memory notes.
