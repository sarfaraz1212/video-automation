# Pipeline review: a better film with much less of your time

22 December 2026. Analysis only: no code, prompt, database or run folder was changed, and nothing was rendered.

How to read the labels:
- **[M]** I measured it (from files, logs, transcripts or frames).
- **[R]** I read it (in code, or on a web page I opened).
- **[G]** It is my estimate or guess.

One word needs explaining. A **usage window** is what you call a session: the 5 hours before Claude says "you've hit your 5-hour limit". To add different kinds of tokens together I use **units**: 1 unit costs the same as 1 million fresh input tokens at list prices (cache-read counts 0.1, cache-write 1.25, output 5). The fullest single-account windows I found held 9.0 and 9.6 units (8 and 16 December) **[M]**, so I count **one window as about 9 units**. Seven other windows stopped at 2.6 to 6.5 units, perhaps because of use I cannot see, so this is the hopeful figure.

---

## 1. Verdict

The pipeline can already draw at your quality bar. The spear shot was made with the same kit and the same model (Sonnet 5.5) as the weak drafts. What was different was how it was made. These are the five root causes, most important first.

1. **The scene writer is blind.** Since 11 December, the Claude session that draws a scene never sees its own picture. Its prompt says "Do not build, render or open still images" ([scene-writer.md:57](../agents/scene-writer.md)). In the hit films, sessions opened 12 to 25 pictures each. The spear session opened 91. The pipeline opened **0** for Nadir Shah and **0** for Gaddar **[M]**.
2. **The checks count things instead of judging the picture.** Every film passes "3 or more layers per shot", good or bad: Nadir 3.7, Sirhind 3.8, Gaddar 4.0 **[M]**. What you see as "no detail" is an **empty lower part of the frame**. It is 40 to 47% empty in the hits, and 72 to 79% empty in the weak first drafts **[M]**. Nothing checks for that.
3. **Your notes do not become rules that hold.** About **115 of your 219 notes (53%)** were about a kind of fault you had already reported, or that a written rule already covered **[M, my hand count]**. The rule ledger has had no new entry since 6 December. Some prompts still teach the opposite of what you asked for (drums, compass, khanda).
4. **Every shot gets the same effort.** The spear shot became great when it got its own direction, a motion reference, and testing in motion. No step in the pipeline gives any shot that treatment.
5. **Revision happens in long chats, in many small rounds, mixed with fixing the tools.** For Sirhind, about 83% of the cache-read tokens were spent in chat, not in the pipeline **[M]**. The run also stops for you four or five times before you see a film.

**Can your goal be met?**
- **30 minutes a day: yes, for about one film a day**, once phases 1 and 2 are done **[G]**.
- **One round of changes: likely for story films. For big battle films, expect a second short round** (5 to 10 notes) until phase 3 has proved itself **[G]**.
- **Several films in one session at the Sirhind bar: no.** The closest honest target is **one film per 1 to 2 usage windows**, down from about 3 to 4 **[G]**.

**One warning outside the ranking.** The OmniVoice model weights are licensed **CC-BY-NC, which means non-commercial use only** ([model page](https://huggingface.co/k2-fsa/OmniVoice)) **[R]**. Do not publish a film with the local OmniVoice / VoiceStudio voice, and check Gaddar first. Use it only for draft timing.

---

## 2. Evidence

### 2.1 Your revision notes

I split your panel notes, frame notes and chat messages into 219 single notes: Panj Pyare 60, Nadir Shah 33, Sirhind 125, Zorawar v6 1. I sorted them by hand, so read each count as give or take 10%. "Repeat" means the same kind of fault was reported before, or a rule for it already existed.

| Kind of note | Count | Repeat | Panj / Nadir / Sirhind | In your words | Could it be caught before you see the film? |
|---|---|---|---|---|---|
| Battle board and map | 40 | 16 | 2 / 0 / 38 | "remove the compass from here it makes no sense"; "both cards are jst staimnding they should be shown fighting" | Mostly yes, by code: card gap, tilt, order, trail lines, compass, icons |
| Art quality | 32 | 8 | 9 / 6 / 17 | "baaj looks like a joke"; "flags are fucking floating in the air" | Yes, if the writer looks. Code can catch floating things |
| Historical accuracy: khanda, wrong army | 30 | **28** | 8 / 10 / 12 | "i told khadnda is missing it still came like this"; "why are sikhs in nadar shah army" | Yes, by code, almost all of it |
| Missing or wrong figure | 23 | 14 | 15 / 1 / 7 | "why is the Throne empty when we have the figure" | Yes, by code: a named person must be on screen |
| Animation | 19 | 12 | 4 / 0 / 15 | "The legs are not moving of horses, they are just hovering" | Partly by code. The rest needs frames close together |
| Detail, depth, majesty | 17 | 8 | 3 / 7 / 7 | "bland ahh castle"; "community center" | Yes: the lower-frame check, plus the writer looking |
| Scale | 15 | **13** | 2 / 6 / 7 | "Thrones about fucking 50 feet" | Yes, by code, from sizes we already record |
| Voice, script, title text | 14 | 2 | 7 / 1 / 5 | "कहते हैं" used too often | Partly: word list and length check. Hook wording is your taste |
| Effects | 9 | 5 | 3 / 0 / 6 | "too much effect just show fighing" | Partly, by code: glow, smoke, sparks |
| Sound | 8 | 2 | 2 / 1 / 5 | "remove the drum background… I hate it" | Yes, by code: banned sounds |
| Guru's face, respect | 6 | 5 | 5 / 0 / 1 | "we cannot show the Guru's face" | Yes: one fixed face-of-light drawing |
| Camera, key moment | 6 | 2 | 0 / 1 / 5 | "Fateh Singh looks like a joke" | Only with the hero-shot step (improvement 5) |

- **About 60% of the notes (132) are about things a single still picture shows.** A writer who looks can fix most of them.
- **Pipeline failures** are not in the 219. They were a steady stream of separate messages: "stuck or what", "eta?", "why did it skip my edit request", "how limit got soaked?".
- Sources: `edits/*/request.json` for Panj Pyare and Sirhind, `video/frames/approved.json` for Nadir, `NEXT-PROMPT.md`, `NEXT-PROMPT-007.md`, and your typed messages, which I extracted by script.

### 2.2 Rules that were broken again, and why

The ledger is [notes-ledger.json](../prompts/notes-ledger.json): 70 rules, all dated 5 or 6 December **[M]**.

| How the rule is enforced | Rules | What that means today |
|---|---|---|
| A code check (alone or with something else) | 34 | Works, but many check only the *plan* or a count |
| Only a default helper in the kit | 14 | The writer can skip the helper and nothing notices |
| A default plus vision | 12 | Vision is off, so only the default is left |
| Only vision | 8 | **Not enforced at all since 11 December** |
| Open | 2 | Not enforced |

| Fault that came back | Times | Why enforcement failed |
|---|---|---|
| Khanda missing on flags or turban | about 15 | The storyboard prompt says both "always has the Khanda, whatever the year" (line 109) and "no Khanda on 1841 flags" (line 93) in [storyboard.md](../agents/storyboard.md). Ledger L34 also says no Khanda in 1841. The lint checks one code pattern, not the finished picture |
| Wrong soldiers for the Sikh army | about 15 | No ledger rule says which figure is the Sikh army. The nearest one (C03) is vision only |
| Wrong scale | 15 | L09 is only a default. No check compares sizes |
| Compass on maps | 2 | **L04 still demands a compass**, and so do the `hook.md` and `maps.md` examples |
| Drums | 3 or more | No ledger rule and no check. The storyboard's own example contains `"sfx": ["drumBed", "impact"]` (line 31). [channel-decisions.md:12](../prompts/style/channel-decisions.md) still allows single drum hits |
| Floating flags, forts, mountains | 6 | L15 needs vision, which is off. `edges.mjs` checks the frame border, not the ground |
| Horse legs still, figures slanting | about 10 | L35 needs vision. L07 only checks figures at rest |

### 2.3 Every film, all sources together

| Film | Pipeline calls (failed) | Pipeline cache-read / output | Pipeline units | Chat sessions / calls | Chat cache-read / output | Renders found | Voice takes found | Rounds | Your typed messages | Your desk time |
|---|---|---|---|---|---|---|---|---|---|---|
| Akali v9 (old folder) | – | – | – | 6 / 304 | 54.2M / 0.39M | – | – | 7 reviews | not split out | not measured |
| Zorawar (all versions) | 2 (0), v6 edit only | 0.6M / 0.02M | 0.2 | 18 / 1,095, includes tool work | 240.5M / 1.27M | – | – | 1 in the panel | not split out | not measured |
| Nalwa (v5 and Khyber test) | 69 (4) | 29.1M / 0.49M | 7.9 | 7 / 292 | 44.8M / 0.27M | 2 | not found | 0 | not split out | not measured |
| Chamkaur (stopped at storyboard) | 4 (0) | 7.5M / 0.17M | 2.4 | 2 / 44 | 7.7M / – | 0 | – | 0 | not split out | not measured |
| Zafarnama | 59 (6) | 132.9M / 1.54M | 26.2 | 7 / 681 | 139.4M / 0.65M | 1 | not found | 0 | 146 | about 5.8 h |
| Panj Pyare | 76 (12) | 103.6M / 1.36M | 23.3 | 9 / 551 | 99.0M / 0.40M | 1 kept | 1 | 7, plus chat | 92 | about 3.8 h, plus part of a 2 h mixed chat |
| 10 Gurus (never rendered) | 18 (1) | 27.7M / 0.65M | 8.4 | 3 / 91 | 18.0M / – | 0 | – | 0 | not split out | not measured |
| Nadir Shah | 63 (1) | 21.0M / 0.62M | 8.3 | 4 / 380 | 76.9M / 0.27M | 2 | 1 | 1 draft, 1 frames gate | 93 | about 3.9 h |
| **Sirhind** | 34 (1) | 26.9M / 0.68M | 9.0 | 6 / 662 | **135.7M / 0.80M** | 9 files, 10 jobs | 3 or more | 8 | 78 | about 3.1 h |
| Gaddar (not rendered) | 21 (0) | 13.7M / 0.36M | 4.8 | 1 / 36 | 10.7M / – | 0 | 1 | 0 | in Sirhind's | in Sirhind's |

- One chat session can touch several films, so the session counts overlap. "–" means I have no number.
- Pipeline numbers come from `logs/claude-usage.jsonl` and match your table **[M]**. Chat numbers are split by which film each stretch of a chat worked on, so they are **approximate**.
- Desk time is estimated: gaps under 15 minutes between your messages count as sitting there **[G from M]**. It fits your own "2 to 3 hours".
- **Sirhind in total: 162.6M cache-read and about 31 units, or 3.4 windows** **[M, approximate]**. With the tool building done in the same chats it is 39 units, or 4.3 windows. That matches your "about 4 sessions".
- **The Sirhind revision chats ran on Sonnet 5.5, not Opus.** Only the planning chat (92798858) was Opus **[M]**.
- Wall-clock: Sirhind took 4 hours from start to first film, then about 24 more hours of rounds. Zafarnama took 15.6 hours, Panj Pyare 44 hours, Nadir Shah 80 hours (`run_steps`) **[M]**.
- **The hits also took many rounds.** Akali Phula Singh was reviewed 7 times. Zorawar took 6 versions and about 40 notes **[R]**.
- The hit films are in `E:\coding\shorts-github`: Akali v9, Nalwa v5, Zorawar v6. **I found no separate Ranjit Singh film.** He is a main figure in the Akali film. I found no Instagram numbers.

**Sirhind, round by round (chat only) [M]:**

| Round | Calls | Cache-read | Pictures opened |
|---|---|---|---|
| 001 and 002 (panel) | 49 | 11.1M | – |
| 003 | 97 | 22.4M | 15 |
| 004 (first spear work) | 192 | 38.6M | 49 |
| 005 | 54 | 13.8M | 11 |
| 006 | 80 | 14.5M | 31 |
| 007 | 71 | 16.9M | 20 |
| 008 | 53 | 10.1M | 9 |

### 2.4 Where tokens and time go

**By step, pipeline only (list price, from the usage log) [M]:**

| Step | Sirhind | Panj Pyare | Zafarnama | Nadir | Gaddar |
|---|---|---|---|---|---|
| Scenes | $12.7 | $38.4 | $37.3 | $13.3 | $7.4 |
| Storyboard | $4.6 | $2.3 | not split out | $2.9 | $2.0 |
| Interview, script, cast | $1.9 | $1.0 (script) | not split out | not split out | not split out |
| Whole film | $19.1 | $44.0 | $45.7 | $18.6 | $10.2 |

- **The 15 December savings worked.** A scene session now peaks at 35k to 75k tokens, down from 180k to 220k. Drafting is no longer the big cost. Revising is.
- **What is read again and again:** every turn in a long chat re-reads the whole chat. Sirhind averaged 205k cache-read tokens per chat call **[M]**.
- **Rendering:** 10.5 minutes per full Sirhind render on average, 105 minutes over 10 jobs. Four of those jobs say "failed: stopped at sync" although the film was made **[M]**. That wrongly tells you something broke.
- **Failed calls:** 26 in total, 12 of them on Panj Pyare.

**Where you sit, wait or decide today** ([video_agent.py](../n8n/scripts/video_agent.py)) **[R]:**

| Stop | How to remove it |
|---|---|
| Picking facts, when sources disagree | Take the best-sourced fact and list the choice in the draft notes |
| Interview answers | Fill in from saved decisions and past films, and list what was assumed |
| Voice take (paste script into ElevenLabs, download, upload) | Draft with a timing-only voice. Hand you the final script with the draft, or call ElevenLabs directly (question 1) |
| Frames approval | Replace with the writer's own look plus one Claude review. Off by default |
| "Is it stuck?" | One honest status line, and a message only when the draft is ready or truly blocked |
| Many small rounds | One notes page, one round |

### 2.5 Good films against weak drafts

I took frames from the first 180 seconds of each film **[M]**.

| Film | **Lower third of the frame that is flat, empty colour** | Whole frame flat | Edges (fine detail) | Moving area | Cuts per 10 s |
|---|---|---|---|---|---|
| Akali v9 (hit) | **40%** | 42% | 16.8% | 44% | 2.7 |
| Nalwa v5 (hit) | **44%** | 48% | 9.3% | 25% | 4.5 |
| Panj Pyare e007 | **45%** | 36% | 16.1% | 53% | 4.3 |
| Zafarnama | **46%** | 42% | 12.4% | 57% | 9.0 |
| Zorawar v6 (hit) | **47%** | 48% | 12.8% | 38% | 7.5 |
| Sirhind e008 | **70%** | 50% | 12.5% | 35% | 3.6 |
| Sirhind first draft | **72%** | 49% | 12.6% | 42% | 2.6 |
| Nadir (weak) | **79%** | 57% | 10.1% | 37% | 3.9 |

- **Only the lower third separates the good films from the weak ones.** Colours, motion, cuts and planned layers do not.
- **Sirhind is still at 70%.** Its battle moments are superb, but many shots stand on bare beige sand. That is the next thing to lift.
- The simple measure also works on frames you had already judged. With a limit of 74%, it caught **6 of 7 flat frames with 1 false alarm on 24 good ones**. The limit was tuned on those same frames, so prove it on new ones.
- By eye, the hits fill the ground (tiles, paths, ranks, grass), give each scene its own building and colours, and show big faces. The weak drafts have floating mountain strips, a tiny king in a giant hall, black figures, and one sand colour everywhere.

**Depth, in numbers a script can check:**
1. The lower third is no more than 50% flat on average over the film, and no single shot is above 74%.
2. Something is drawn in front, in the middle and behind, measured from the boxes in `probe.json`, not from the plan.
3. The person the line names is on screen while the line is spoken.

**"AI slop", in numbers a script can check:**
1. The same ground colour in more than two scenes in a row, or one building drawing used for two different places.
2. Anything that should stand on the ground but touches nothing: flag poles, forts, mountains.
3. A person bigger than a horse beside them, or a throne more than about twice the height of its king.
4. A rider who gallops without moving forward, or moves with still legs.
5. A glow, smoke or flash covering the action, or text over text.
6. The wrong army's uniform in an army.

### 2.6 The spear scene

The code is `s07.mjs` in the Sirhind run's `video/scenes` folder: 175 lines, 18.4 seconds of film. The throw, flight and fall run for about 11 seconds.

**What makes it good:**

| Part | What happens | Why it works |
|---|---|---|
| Hold | Fateh Singh is calm and still | Stillness makes the next move hit hard |
| Turn | His face turns angry, the camera pushes in within 0.28 s, the background dims | You look at one thing only |
| Throw | Arm back, release. Four separately drawn poses, not one sliding picture | It reads as a real body moving |
| Flight | Flash, black bars, the camera rides beside the spear at 2.5×, the army slides behind | Slow motion makes the moment feel big |
| Reveal | The camera pulls back and Wazir Khan is there | The danger and the target meet in one move |
| Blow | Push in, slow drive through, a small recoil, no blood | It has weight and stays respectful |
| Fall | Tip, drop, land, bounce, settle, X eyes, then the empty howdah | A fall in stages looks real. The empty seat ends the story |
| Sound | One sound per beat: unsheath, whoosh, throw, flight, thud | Each action is heard |

**How it got there:**
1. Edit 003: a leap with a sword, small in one wide shot, with a white flash. You said it "looks like a joke".
2. You gave a reference clip (Scipio at Zama), and the session made five frame sheets from it.
3. On 17 December at 11:01 **you directed it shot by shot**: throw, follow the spear, zoom out, pierce, slow motion, fall.
4. The session tested it in motion, with stills every 0.1 to 0.2 seconds. It opened 91 pictures and took 42 snapshot sets.
5. At 18:29 you said "good job", with one size fix.

**The recipe** is a written beat list, a motion reference, about four drawn poses, and testing in motion, all spent on one shot. The model was Sonnet 5.5. **So the pipeline can repeat this on a first draft by giving 1 or 2 shots per film exactly that treatment** (improvement 5). Your direction in step 3 was the creative spark. The storyboard can write a beat list like it, but I cannot promise it will match yours every time.

### 2.7 Where the documents, prompts and code disagree

| Topic | One place says | Another place says |
|---|---|---|
| Source of truth | [PIPELINE.md](../pipeline/PIPELINE.md) calls itself the single source of truth: Ollama in Docker on 11435, an embedding and reranker service, WhisperX, Claude in Chrome driving ElevenLabs | The code uses Windows Ollama on 11434, faster-whisper, and your own ElevenLabs downloads or VoiceStudio |
| Vision | `scene-writer.md` tells the writer a vision model checks every frame and sends fixes | [scene_agent.py:227](../scripts/scene_agent.py) returns nothing unless `VP_VISION_FIX=1`. `env.json` still names a Claude vision model |
| Sahibzade | Both agent prompts and `respect.md` say they are never drawn | On 17 December you asked for child figures with faces of light |
| Drums | You banned them completely | The storyboard example and at least 9 worked examples still use them |
| Fix rounds | The `scene_agent.py` docstring says 1 | The code does up to 2 |

### 2.8 The smallest tracking that fills the gaps

Everything needed already exists except the link to a film.
1. `claude_cli.run` already writes cost, tokens, model and label to `logs/claude-usage.jsonl`. Also write one row to the empty `usage_log` table. Today nothing writes to it. It has no token columns, so add them.
2. Skip test calls. 108 zero-token rows in the log are tests, and that leak is already closed in `claude_cli.run`.
3. When a chat session ends, a small script adds up its tokens and links it to the run folder it touched most.
4. Count renders from `render_jobs`, voice takes from uploads, rounds from `edits/`, and notes from the notes page.
5. Measure your minutes from the panel (time with the notes page open) plus your typed messages.
6. Show one row per film in the panel: windows used, renders, takes, rounds, notes, repeated notes, your minutes. **Repeated notes is the number to watch.**

---

## 3. The main table

Sorted by value. The baseline is Sirhind at about 31 units (3.4 windows). Savings overlap, so do not add them up. The total is in section 5. All savings and desk times are **[G]**, with the basis given. Work size: small is one file or about 100 lines, medium is a few files, large is a new panel page or a new pipeline step.

| # | Improvement | Pain point it fixes (evidence) | Effect on quality | Token saving per film | Desk time saved | Work | External tool or model | Test that proves quality holds | Risk |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Let the scene writer see its own scene.** After the build, it opens about 3 stills per shot (540×960) and fixes what looks empty, wrong or floating. One look, one fix | Root cause 1. 60% of notes are visible in a still. 0 looks on Nadir and Gaddar, against 12 to 25 per session in the hits | **Very high** | Costs about 1.5 units. Saves about 5 by avoiding rounds | 30 to 45 min | Small: `take_stills` already makes the stills | None | Redo Nadir's scenes from the same script. Count your notes against its first draft (16) | Costs tokens on every film. Held down by one look only |
| 2 | **Fault checks in code**, each blocking the draft until fixed: empty lower third, khanda on every Sikh flag, right army figures, sizes, floating poles and forts, still legs, card gap and tilt, compass, banned sounds, named person on screen | Root causes 2 and 3. 53% of notes are repeats | High. Removes the most annoying faults | About 3 units | 20 to 30 min | Medium: about 10 small checks on `probe.json`, which already records boxes, tilt and foot points every 0.5 s | None | Each check must fail on the Nadir and Sirhind first drafts and pass on Akali, Nalwa and Zorawar | A false alarm blocks a good shot. Start as a warning, then block |
| 3 | **One notes page, one round.** Watch the film, pause, type or speak. All notes are sorted by scene, become a checklist, run in one go, and come back ticked with before and after pictures. No film revision in chat | Root cause 5. 83% of Sirhind's cache-read was in chat | Medium to high: no note gets lost ("why did it skip my edit request") | **8 to 12 units**: chat calls re-read about 205k tokens each, scene sessions peak at 35k to 75k | 45 to 60 min | Large: panel page plus checklist in `edit_agent.py` | None | Run Sirhind round 005 (22 notes) through it. At least 20 must be done, with nothing else broken | A misread note costs a second round. The checklist shows how each note was understood |
| 4 | **Runs without stopping.** Interview filled from saved decisions, facts picked by best source, frames gate off, timing voice for the draft. Everything assumed is listed with the draft | Section 2.4: 4 or 5 stops per film | None, if 1 and 2 are in place first | About 0.5 unit | 30 to 60 min | Medium | ElevenLabs by API, if you agree (question 1). Not costed | One full film with zero questions. You mark which assumptions were wrong: 2 or fewer | A wrong assumption shows up late. **Do not do this before 1 and 2** |
| 5 | **Hero-shot step.** The storyboard marks 1 or 2 key moments and writes a beat list. That shot gets its own high-effort session with a motion reference, about 4 poses, and stills every 0.1 to 0.2 s | Root cause 4 and the spear study | **Very high** for the moment people remember | Costs about 2.5 units. Replaces hand revision of the key shot, which was the bulk of round 004 (38.6M cache-read) | 20 to 40 min | Medium: a new session type and a beat list format | Reference clips you supply, used for motion study only | Next battle film: 1 note or fewer on the hero shot in the first draft | May fall short of your own direction. You can add one line of direction with the topic |
| 6 | **One Claude review of the whole film before you see it**, then one fix pass | Root cause 2. Calibrated on 6 December on 60 frames: **16 of 16 bad frames caught, 0 or 1 false alarm on 44 good ones** (`one-go/calibration/FINAL.md`) | High | Costs about 1 unit ($2.64 for 60 frames in calibration), plus about 1 for the fixes | 15 to 20 min | Small to medium: `look_film` exists and is switched off | None | Run it on the Nadir first draft. It must find at least 10 of your 16 notes | Adds minutes per film |
| 7 | **Clean the prompts and keep the ledger alive.** Remove drums, compass, the 1841 khanda line and the false vision text. After each round, every new note becomes a rule with a check, or is marked as taste | Root cause 3. No new rule since 6 December | High over time | About 1 unit, growing | 10 to 20 min | Small | None | Search for banned words across prompts and examples: zero hits. Repeated notes per film falls | Too many rules bloat the prompts. Prefer a code check to more text |
| 8 | **Turn the best Sirhind drawings into kit blocks**: spear flight, slow-motion bars, staged fall, battle board, Nihang riders, rich city, darbar, hawk | You asked for reuse on 10 December. Good art is trapped in one film folder | High: the next film starts at the level this one ended at | About 1 to 2 units on battle films | 10 to 20 min | Medium: `promote_blocks.py` exists | None | Use each block in a test scene with different colours and sizes | Films start to look alike. Rule: reuse people and motion, vary place, palette and camera |
| 9 | **Queue and honest status.** Topics wait in a queue, run one at a time, and carry on by themselves after a limit resets. One line in the panel: step, time left, or the exact problem | "stuck or what", "eta?", "3 sessions used and still no video" | None | About 0.5 unit from fewer dead runs | 15 to 30 min | Small to medium: `watch_pipeline.py` already reads the reset time and resumes up to 3 times | None | Queue two topics at night. Both drafts, or one clear reason, by morning | One bad film uses up the night. Stop a film after 2 failed tries and start the next |
| 10 | **Tracking per film** (section 2.8) | You cannot manage what you cannot see | None directly | Indirect | 5 min | Small | None | Totals match a hand count for one film | None |
| 11 | **Render only the changed scenes and join them.** One full-quality render at the end. Stop reporting "failed" when only the sync check complained | 105 minutes of rendering for Sirhind | None | 0 | Waiting time only: about 60 min per film | Medium: `make_film.py` lists no option to render part of a film | ffmpeg (already used) | Joined film matches a full render at every join | A visible or audible seam. Cut only at scene starts |
| 12 | **Search old scenes by meaning**, so the writer is shown the 3 closest good scenes | The catalogue has 232 blocks, chosen by name | Medium | About 0.5 unit | 0 | Small to medium | [Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B), Apache 2.0, free, 1.2 GB, already on disk | For 20 past shots, the scene you would pick is in the top 5 at least 16 times | A poor match misleads the writer. Show it as an option |
| 13 | **Make GPU models take turns.** Unload Ollama before voice and Whisper | `vision_check.py:55` keeps a 6.5 GB model loaded for 30 minutes on an 8 GB card | None | 0 | Fewer stalls | Small | None | Vision, then voice, then Whisper, three times in a row without a memory error | A reload costs about 8 s |
| 14 | **earshot for missing sounds** | You asked for it on 17 December. Hooter and fall sounds were wrong | Medium | Small | 5 min | Small | [earshot](https://github.com/Leonxlnx/earshot), MIT, free, runs on the CPU. 922 sound designs, and "every sound it makes is yours to use" | You pick blind between 10 current sounds and 10 from earshot | It also contains drums. The banned-sound check must cover it |
| 15 | **Update HyperFrames later** | We use 0.9.37. The newest is 0.10.61 | None expected | 0 | Slightly faster checks | Small, plus tests | [HyperFrames](https://github.com/heygen-com/hyperframes), Apache 2.0, free | The golden tests give the same picture | 3 golden tests were already failing on 17 December. Fix those first |

**What I looked at and do not recommend:**

| Tool | Why not |
|---|---|
| Image models for backgrounds ([Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo), [FLUX.2-klein-4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B), both Apache 2.0) | You rejected painted backgrounds twice (Zorawar v1, Nalwa v7). They also clash with the drawn figures. Use them for reference pictures at most |
| Image to vector models ([starvector-8b](https://huggingface.co/starvector/starvector-8b-im2svg), [OmniSVG](https://huggingface.co/OmniSVG/OmniSVG)) | Not tested here. Our figures need separate moving parts, and these give one flat drawing **[G]** |
| Ready-made Claude video skills ([opus-video-skills](https://github.com/tuzhechen2005/opus-video-skills), [stickman-video-director](https://github.com/doorlessai/stickman-video-director), [explainer-video](https://github.com/doorlessai/explainer-video)) | They make other styles. You tried `claude-animation-skills` on 15 December: "its even more shit". The idea worth copying is that opus-video-skills "builds and reviews every shot" |
| More HyperFrames blocks (about 450) | They are mostly titles, charts, transitions and textures. `camera-shake` may help fights. None of the categories I saw covers Sikh history. I read the summary, not every block |

**What others found.** In [Code2Video](https://arxiv.org/abs/2510.01174), a planner, a coder and a critic that *looks at the picture* work together. Its authors report about 40% better results than writing the code directly **[R]**. [TheoremExplainAgent](https://arxiv.org/abs/2502.19400) fixes code errors but does not look, and its authors still report layout faults **[R]**. Both support improvement 1.

---

## 4. Target pipeline

```
 YOU (about 5 min)
   topic, references, one line of direction if you have it
        |
        v
 ------------- RUNS WITHOUT YOU (queue, one film at a time) -------------
   research        local Qwen + search
   decisions       filled from your saved rules; assumptions are listed
   script          Claude, then code checks length and banned words
   timing voice    local, never published
   storyboard      Claude, high effort; marks 1 or 2 hero shots
   scenes          Claude writes > code builds > code checks
                   > the writer looks at its stills > one fix
   hero shots      own session, beat list, tested in motion
   whole film      code checks > one Claude review > one fix pass
   draft render
 -------------------------------------------------------------------------
        |
        v
 YOU (about 15 to 20 min)
   watch the draft, give ALL notes on one page,
   and add the ElevenLabs take of the final script
        |
        v
 ------------- RUNS WITHOUT YOU -----------------------------------------
   notes sorted by scene > fixes > the same checks and looks
   > voice timing > final render > every note ticked or explained
   > new notes become rules
 -------------------------------------------------------------------------
        |
        v
 YOU (about 5 min)
   watch once, post
```

- **It contacts you only when** the draft is ready, the final is ready, or it is truly blocked (Claude signed out, disk full, no sources).
- **Panel or tool problems get their own session**, never the film's session. Mixing them made the Sirhind chats longer.
- **The voice comes after your notes**, so script changes never cost you a second take. You chose "voice first" on 15 December, and the timing voice keeps that order. The real voice will run at a different speed, so scenes are re-timed once.

---

## 5. Budget

**One film**

| | Now: Sirhind [M, approx.] | Target: battle film [G] | Target: story film [G] |
|---|---|---|---|
| Usage windows (your "sessions") | 3.4, or 4.3 with tool work | **about 1.5** | **about 1.1** |
| Units | 31 to 39 | about 14 | about 10 |
| Claude sessions | 34 pipeline calls + 5 long chats | about 35 short ones, 0 chats | about 25 short ones, 0 chats |
| Cache-read tokens | 162.6M | about 45M | about 30M |
| Output tokens | 1.48M | about 1.0M | about 0.7M |
| Full renders | 10 | 2 | 2 |
| Rounds with you | 8 | 1, plus a likely short second round at first | 1 |
| Wall-clock | about 28 h | one night, plus a few hours after your notes | the same |
| Your time | about 3.1 h | **25 to 35 min** | **20 to 30 min** |

**How the 14 units add up:** draft 6 (Gaddar measured 4.8 up to built scenes, Nadir 8.3), the writer's looks 1.5, hero shots 2.5, film review and fixes 1.5, your revision round 2.5.

**One day, at most 30 minutes of yours**

| Time | You | The PC |
|---|---|---|
| Morning | Watch last night's draft, give all notes, add the voice take: 15 to 20 min | – |
| Daytime | – | Applies the notes, renders the final |
| Evening | Watch the final, post, give the next topic: about 10 min | – |
| Night | – | Makes the next draft |

**In plain words:**
- **Several films in one session is not possible at your bar.** Even the target needs more than one window per battle film.
- **What is possible is about one finished film a day**, limited by both your 30 minutes and the usage limit.
- Two films in one day would fit your plan only on simple topics, and would take 45 to 60 minutes of your time.

---

## 6. Local model map

| Step | Who does it now | Who should | Why |
|---|---|---|---|
| Finding sources, reading pages | Local Qwen3.5-9B + SearXNG | **Keep local** | Costs no Claude tokens |
| Choosing between conflicting facts | You | **Code**: best source wins, choice listed | Removes a stop |
| Interview | Claude Opus, and you | **Code** from saved answers, Claude for what is left | About $1 per film |
| Script | Claude | **Keep Claude** | Creative, and only about $0.6 |
| Script checks | You | **Code**: length, "कहते हैं" count, banned words | Simple counting |
| Draft voice | OmniVoice | **OmniVoice for timing only**, or Chatterbox | Licence |
| Final voice | ElevenLabs, by you | **Keep ElevenLabs** | You found the local voice skips and repeats words |
| Word timing | faster-whisper large-v3 | **Keep local** | Works, MIT licence |
| Storyboard | Claude, high effort | **Keep Claude** | Creative |
| Finding old scenes to reuse | Name lookup | **Qwen3-Embedding-0.6B** | After its test |
| Scene drawing | Claude, blind | **Claude, with eyes** | The largest quality gain |
| Fault checks | A few code checks | **Code** | Free, and never forgets |
| "Is it rich and finished?" | Nobody | **Claude**, once per film | The local model failed this test (below) |
| Narrow picture questions | Qwen3.5-9B, not acted on | **Code first**, local model only for a hint | 3 false alarms on 3 good frames on 15 December |
| Sorting your notes into rules | Nobody | **Claude, in the revision session** | Local models were not good enough (below) |
| Sounds | Kit sounds | **earshot** + code | After its test |
| Render, loudness, joining | Code | **Keep code** | – |

### Tests I ran on local models today

| Test | Result | Decision |
|---|---|---|
| Qwen3.5-9B: "does this frame look unfinished or poor?" (31 labelled frames) | **0 of 7 bad frames caught.** It says "no" to everything. About 0.9 s per frame | Cannot judge richness |
| A simple code measure on the same frames | 6 of 7 caught, 1 false alarm of 24 | **Use code** |
| `nomic-embed-text`: match 16 of your notes to the right rule | Right rule first 7 of 16, in the top five 13 of 16 | Not good enough alone |
| Qwen3.5-9B: the same 16 notes, two guesses each | 9 of 16 | Rejected |

**Why Claude vision was switched off.** It was not because it judged badly: on 6 December it caught 16 of 16 bad frames. It was switched off on 10 and 11 December because many looks running at the same time drained your Pro limit. The local replacement took 15 to 35 minutes per scene, then gave false alarms. I propose something smaller: one look per scene, one review per film, one at a time.

### Models worth knowing

Sizes are from Hugging Face **[R]**. VRAM and speed are my estimates **[G]** unless marked **[M]**. On 8 GB, all of these must take turns with Qwen3.5-9B.

| Model | Job | Licence | Size, VRAM, speed | Hindi | Claude saving | Quality gate |
|---|---|---|---|---|---|---|
| [Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B) | Research | Apache 2.0 | 6.5 GB loaded, 0.9 s per frame [M] | Yes | Already in use | – |
| [Qwen3-Embedding-0.6B](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B) | Scene search | Apache 2.0 | 1.2 GB, about 2 GB, well under 1 s | Yes, as far as I know | About 0.5 unit | Improvement 12 |
| [Qwen3-Reranker-0.6B](https://huggingface.co/Qwen/Qwen3-Reranker-0.6B) | Better order for that search | Apache 2.0 | 1.2 GB, about 2 GB | Yes, as far as I know | None extra | Only if embedding alone fails its test |
| [siglip2-base](https://huggingface.co/google/siglip2-base-patch16-384) | Spot repeated-looking frames | Apache 2.0 | 1.5 GB, about 2 GB | Not needed | None: a quality check | Must flag Sirhind's repeated sand scenes and pass Akali |
| [faster-whisper-large-v3](https://huggingface.co/Systran/faster-whisper-large-v3) | Word timing | MIT | About 3 GB, 3 to 5 GB | Yes | Already in use | – |
| [Chatterbox](https://huggingface.co/ResembleAI/chatterbox) | Draft voice with a clean licence | MIT | On disk, about 4 to 6 GB | Yes | None | Whisper reads back 98% or more of the words on 3 past scripts |
| [IndicF5](https://huggingface.co/ai4bharat/IndicF5) | The same | MIT | 1.4 GB on disk, about 3 to 4 GB | Yes | None | The same |
| [OmniVoice](https://huggingface.co/k2-fsa/OmniVoice) | Draft timing only | **CC-BY-NC** | 3.3 GB | Yes | None | Must never reach a published file |

**On disk but not really used:**
- Qwen3-Embedding, Qwen3-Reranker and Wav2Vec2 Hindi are named only in `vp_common.py`.
- I found no mention of harrier, IndicF5, Chatterbox or vocos in the pipeline code I searched.

**The honest conclusion on local models:** they will not save many more Claude tokens. The big saving is code checks and fewer chat rounds. Everything that makes the film beautiful still needs Claude.

### Films per week on your plan

| | Units per film | Films per week by limit | By your time |
|---|---|---|---|
| Before | 31 | about 3 | 1 or 2, at 3 hours each |
| After | 10 to 14 | about 7 | **about 7, at 30 min a day** |

This uses 104 units a week, which is what your machine used from 15 to 21 December **[M]**. **That week included at least one account switch**, so a single Pro account may allow less. Anthropic publishes no exact token numbers that I could find.

**Haiku:** the helper calls do not matter. I found 2 Haiku calls and 466 output tokens in the main transcripts I scanned (files under 40 MB), and none in the pipeline log **[M]**. They were not creative work.

---

## 7. Plan in phases

Each phase stands alone. Stop after any phase and you keep the gain.

| Phase | What | Why in this order | The one test that proves it |
|---|---|---|---|
| **1. Eyes and rules** | 1 (writer sees its scene), 2 (first five checks: lower third, khanda, army, scale, banned sounds), 7 (clean prompts), 13 (GPU turns) | Largest gain for the least work, and the panel does not change | Rebuild the **Nadir Shah** scenes from the same script. The first draft had 16 notes and you stopped watching midway. **Pass: 8 notes or fewer, none repeated, lower third 50% or less** |
| **2. One round, no waiting** | 3 (notes page), 4 (no stops), 6 (film review), 9 (queue), 10 (tracking), 11 (partial renders) | Safe to run alone only once phase 1 catches the bad drafts | One new story film from topic to post. **Pass: 30 minutes or less of your time, one round, 2 or fewer repeated notes, all measured by the new tracking** |
| **3. Hero moments** | 5 (hero-shot step), 8 (Sirhind blocks), the rest of the checks in 2 | Needs working eyes and checks first | One new battle film. **Pass: 1 note or fewer on the hero shot in the first draft, and you would put it beside the spear shot** |
| **4. Extras** | 12, 14, 15 | Nice to have | Each one's own test in section 3 |

**If phase 1 fails its test, do not start phase 2.** Automating weak drafts would only make them faster.

**Until then, two habits cost nothing:**
1. Watch the whole film before writing anything, then send all notes in one message.
2. Fix the panel or tools in a separate chat from the film.

---

## 8. Questions for you

1. **ElevenLabs:** may the pipeline call it directly with your account and voice? If yes, the paste, download and upload step disappears and the draft can carry the real voice. If no, that step stays, about 5 minutes per film.
2. **Claude looking at pictures:** may I turn it back on in the small form above? It costs about 0.3 to 0.5 of a window per film. **Without it I do not believe the first draft can reach your bar.**
3. **Frames approval:** you asked for it on 15 December, and now you want to see only the final draft. Can it be off by default after phase 1 passes?
4. **The Sahibzade:** drawn as children with faces of light in every film, or only in Sirhind? The prompts still say never.
5. **Your plan:** Pro or Max, and one account or more? This changes the films-per-week figure.
6. **OmniVoice voice:** is it in any film you have already published?
7. **Instagram:** can you send the insights (watch time, drop-off, shares) for the Sirhind, Akali and Nalwa films, and say which film you mean by Ranjit Singh? I judged "good" from the frames and your words, not from numbers.

---

## Not looked at

- The inside of the n8n workflow file, and the scene code of the Akali and Nalwa films (I measured their video).
- Instagram or YouTube numbers.
- How good Chatterbox and IndicF5 sound in Hindi. I did not listen to any voice.
- Speed and VRAM of any model except Qwen3.5-9B.
- Chats before 28 November, so token totals for the hit films are too low.
- Libraries for character rigging. One GitHub search gave nothing usable and I did not go further.
- Your weekly plan limit. The support page I opened gave no numbers I could use.
- Nine labelled frames in the local vision test (headwear, fort and prop questions).
