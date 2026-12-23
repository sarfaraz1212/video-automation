# Space Videos: build plan for the pipeline

You are Claude Sonnet 5.6 at medium effort, and you build the pipeline this file describes. The pipeline turns an idea typed into the admin panel into a short vertical 3D space film. You build the machinery and prove it with technical test cards. The first real film, a spaceship's tour of the solar system, is planned by the finished machinery in Task 11 and waits there for the user's approval.

It is a third Workspace beside Sikh History and Book Animation, built the way Book Animation was built: its own package, its own panel pages, one approval, resumable stages, the shared Render queue. `book/` is your model for structure, style and tests.

**Two kinds of plan.** This file is the *build plan*. Later, for every film, Opus writes a *film plan* (`plan.json`). "Plan" below always means the film plan unless it says build plan.

Everything marked **[tested]** was run on this PC on 2026-12-23. Everything else is design: build it, then prove it with the task's check.

---

# Part 1. How you work

**Start of every session.** Read this file. Then read `space/STATE.md` if it exists, and continue at its first open task. Skip whatever it marks done. Run all commands from the project root, `E:\video automation`.

**End of every task.** Run the task's check, and update `space/STATE.md`: done, next, open points, waiting for the user. Then commit.

**Test first.** For each piece: a failing test, the code, all tests green. Tests are `unittest` files named `scripts/test_space_<part>.py`, written like `scripts/test_book_<part>.py`, with fakes for the model, the voice and the renderer. Keep one test file under a minute. Commands:

```
python -I -X utf8 scripts\test_space_<part>.py
api\.venv\Scripts\python.exe -I -X utf8 api\test_space_api.py
python -I -X utf8 scripts\run_all_tests.py --quick
```

**Files you may change**

| Files | What you may do |
|---|---|
| `space/`, `api/spaces.py`, `api/test_space_api.py`, `scripts/test_space_*.py`, `admin/src/app/(main)/dashboard/space/`, `admin/src/server/space-actions.ts`, `admin/src/app/(main)/dashboard/_components/space-views.tsx` | Create them. They are yours. |
| `api/app.py`, `api/store.py`, `api/edits.py`, `admin/src/lib/api.ts`, `admin/src/lib/workspace.ts`, `admin/src/navigation/sidebar/sidebar-items.ts`, `admin/src/app/(main)/dashboard/_components/sidebar/app-sidebar.tsx` and `render-queue-status.tsx`, the pages `default`, `library`, `videos/[id]` under `dashboard/`, `.gitignore`, `GLOSSARY.md` | Make only the small edits named in reference L and M. |
| Everything else, above all `book/`, `kit/`, `agents/`, `prompts/`, `n8n/`, `scripts/` | Read or import. Leave unchanged. |

**Git.** Work on `main`. Many shared files hold the user's own uncommitted changes. Before your first edit of a shared file run `git diff --quiet HEAD -- <file>`:
- exit 0 (clean): edit it and commit it with your task;
- exit 1 (the user's changes are in it): edit it, leave it uncommitted, and list it in STATE under "Edited, not committed".

Stage files by name, so that a commit holds your work only. Secrets stay out of commits.

**Installs.** You may install what this plan needs, inside `space/`. First set `npm_config_cache`, `TMP` and `TEMP` to the folders in `env.json`, because C: is nearly full. Add every install to the table in reference O. Ask the user first when something costs money, needs an account or key, or is over 2 GB.

**Real model calls** use the user's plan limits. Make them only where a task says "real call".

**When blocked** (a missing tool, or a check that still fails after two real attempts): write the blocker in STATE, tell the user in at most five plain lines, and stop.

**Words with one meaning here**

| Word | Meaning |
|---|---|
| Scene | One place and one continuous camera move, holding 1 to 3 sentences. Its permanent ID (`sc-` and 8 hex digits) is made once and never depends on position. |
| Sentence | One spoken (or shown) sentence. The Take numbers them `s01`, `s02`, ... through the whole film. |
| Beat | What visibly changes in 3D while one sentence is spoken. Every sentence has one. |
| Body | A named 3D object: a planet, a star, a probe. |
| Take | The film's narration audio with each sentence's times. A silent film has a silent Take. |
| Test card | A 6-second two-Scene film from fixture files, used to prove the machinery. |

---

# Part 2. Build tasks

Do them in order. Letters point to Part 3. A task is finished when every line of its **Check** is true.

### Task 0. Ground
1. Create `space/STATE.md` and `space/__init__.py`. Add `space/assets/files/` to `.gitignore`.
2. Write `space/package.json` (private, dependency `three` at exactly `0.188.0`) and run `npm install --prefix space`.
3. Record the baseline: `run_all_tests.py --quick`, and `api\.venv\Scripts\python.exe -I -X utf8 api\test_api.py`. Failures that exist now are not yours; list them in STATE.
4. Two real calls through `claude_cli.run` with the prompt `Reply with the word ok`: one with model `claude-opus-5-6` and effort `xhigh`, one with `claude-sonnet-5-6` and `medium`. The docs ask for Claude Code 2.1.354 or later for these models, and 2.1.341 was installed on 2026-12-23. If a call fails on the model or the effort, that is a blocker: ask the user to run `claude update`.

**Check:** `space/node_modules/three/package.json` says 0.188.0; both calls returned text; STATE holds the baseline counts.

### Task 1. Test card, end to end
The smallest complete path: fixture files in, MP4 out, silent.
1. Create the files of the Appendix exactly as given: `space/lib/director.js`, `space/lib/space.js`, `space/lib/probe.mjs`, and the two test-card Scenes in `space/fixtures/testcard/scenes/`.
2. Write `space/fixtures/testcard/timeline.json` in the format of reference F, with the two Scenes and times of the Appendix's `data.js`.
3. Write `space/builder.py` (reference I), `space/render.py` (reference K) and the silent half of `space/timeline.py` (reference F).
4. For now, download only the four textures the test card needs, with the size check of reference H.
5. Add `python -X utf8 -m space.video testcard`. It builds into `pipeline/runs/space-testcard/`, renders through the Render queue and prints the path of the MP4.

**Check:**
- `ffprobe` on the MP4 shows 1080x1920, 30 fps, 6.0 s (within 0.15 s), one video and one audio stream.
- Two renders give the same picture: `ffmpeg -i <mp4> -map 0:v -f framemd5 -` prints the same frame hashes for both. If they differ while the probe says `sameInAnyOrder: true`, set the render to one worker and record it in STATE.
- `render_jobs` in the admin database has a `space` row with status `succeeded`.
- `scripts/test_space_builder.py` and `scripts/test_space_render.py` are green.

### Task 2. Assets, licences and known numbers
Reference H (catalogue, fetch, credits) and reference G (`bodies.json`).

**Check:**
- `python -X utf8 -m space.assets fetch` ends with every catalogue file present and its SHA-256 equal to the catalogue; a second run downloads nothing.
- `scripts/test_space_assets.py` proves that a file shorter than its declared length is refused and deleted, that a licence outside the allowed list is refused, and that credits hold one line per asset used.
- `bodies.json` holds Venus with radius 6051.8 and rotation -243.018, Earth 6371.0084, Jupiter 69911, the Moon 1737.4.

### Task 3. The 3D library
Every function of reference I's table, in `space/lib/space.js`, and its description in `space/lib/API.md`. For each builder, make a one-Scene project that shows it, then run the probe and `hyperframes snapshot` at two times.

**Check:**
- Every builder's project passes the hard checks of reference J.
- You opened each still with the Read tool, and it looks like what it claims to be: Saturn has rings with a gap, the black hole has a dark centre with a bright ring, no picture is blobby or blown out. Write one line per builder in STATE.
- `scripts/test_space_library.py` proves that the functions documented in `API.md` and the functions that exist on `k` are the same set.

### Task 4. Automatic checks
`space/check.py`, reference J.

**Check:** `scripts/test_space_check.py` runs the real probe and shows that the test card passes, and that each of these copies fails with a message naming the Scene and the fault: a cut-short texture, `rotation.y += 0.01` in `update`, `Math.random()`, a Scene that throws, a black Scene, a subject out of the frame, a still Scene, a Moon drawn at half of Earth's size with scale `sizes`.

### Task 5. The film plan and its facts
`space/plan.py`, `space/facts.py`, and the PLAN and REVISE prompts in `space/briefs.py`. References D, E, G. Write `space/fixtures/plan.json`: a valid film plan of two Scenes, "Mars" and "Earth and the Moon", with real facts that pass the fact check.

**Check:** `scripts/test_space_plan.py` has one failing example for every rule in reference D, and the fixture passes. `scripts/test_space_facts.py` works on a fake page fetcher and covers every row of the status table in reference G. Run once against the real pages, the fixture's facts all come back `verified`.

### Task 6. Voice, silent timing, words on screen
The rest of `space/timeline.py`, reference F.

**Check:** `scripts/test_space_timeline.py` proves, for a voiced and a silent Take: Scenes cover the film with no gap or overlap; each beat lies inside its Scene; one text per sentence, no captions; every label and tag appears with its sentence; a film over 179 s is refused. Rebuild the test card with a silent Take made from the fixture plan, and it still renders.

### Task 7. The Scene writer
`space/scenes.py`, and the SCENE and BODY prompts. References E, I, J.

**Check:** `scripts/test_space_scenes.py` proves with a fake model: a good reply is saved; a bad reply is sent back with its faults named; the third bad reply fails the stage (hard fault) or is kept with a warning (soft fault); a Scene whose inputs have not changed is not asked for again; a custom Body is written once and shared by all its Scenes. Then one run with **real calls** on the fixture plan: Sonnet writes both Scenes and they pass the checks.

### Task 8. The stages wired together
`space/video.py`, references C and L. Commands: `new`, `run`, `approve`, `feedback`, `retry`, `testcard`.

**Check:** `scripts/test_space_video.py` proves with fakes: a run stops at the approval gate; answers with a note send the plan back to Opus; answers that are all "Keep it" repeat only the fact check; an approval given to an older plan does not count; a stage killed half way resumes at that stage and redoes no finished one; a silent film never calls VoiceStudio; a voiced film carries the non-commercial mark and a silent one does not. `scripts/test_space_isolation.py` is green (reference B).

### Task 9. API and panel
References L and M.

**Check:** `api/test_space_api.py` is green. `python -c "import sys; sys.path.insert(0,'api'); import spaces"` works with the API's own Python. In `admin`, `npx tsc --noEmit` shows no error that was not there before, and `npx biome check` on the files you touched is clean. Leave `npm run build` to the user, because it replaces the files the running panel serves: write in STATE that they must build and restart.

### Task 10. Editing a finished film
`space/edit_agent.py`, reference N.

**Check:** `scripts/test_space_edit.py` proves with fakes: a note changes only the Scene its frame belongs to; the old Scene file is kept; the new film gets its own file name; the voice is not made again; an edit that asks for new narration ends with a clear message. `scripts/test_book_edit.py` still passes, and a Book project still launches the Book agent.

### Task 11. Acceptance
1. Run the fixture plan through the whole pipeline with real Sonnet calls and no voice, by placing it as a finished `plan` stage. Kill the process while it writes the second Scene, press Retry, and confirm that the first Scene is not written again.
2. One **real Opus call**, which plans the user's first film. The session that started you runs this step, because it is the one that talks to the user: `python -X utf8 -m space.video new "<the user's idea>" --no-voice --seconds 90`. It must stop at the approval gate by itself. Every sentence has a beat that could be filmed, and every number has a status. The run then waits for the user; nothing is rendered from it before they approve.
3. If VoiceStudio answers at `http://127.0.0.1:3900`, make one voiced test card. If not, write in STATE that voice is proven with fakes only.
4. Update `GLOSSARY.md` (three Workspaces; the words of Part 1 that are new) and finish STATE.

**Check:** `run_all_tests.py --quick` and `api\test_api.py` show no failure beyond the baseline of Task 0. The run of step 2 waits at `approval`. STATE lists what the user must do: commit or review the shared files, build the panel, restart the API, open Space Videos.

---

# Part 3. Reference

## A. What the user sees

1. `start-all.cmd` starts everything, as today. In the panel they switch the Workspace to **Space Videos** and open **New video**.
2. The form: the idea (text), voice (on or off), language (English or Hindi), length (30, 60, 90 or 150 seconds; 60 is preselected).
3. Opus researches and writes the plan, and the program checks the facts. The page then shows **one pause**: each sentence beside its beat, the facts with sources and status, and the open questions.
4. They answer questions or write a note, and the plan is revised and shown again. Or they approve, which is possible once no question is open.
5. The film is made without further stops, plays on the page, and opens in the existing editor for notes on captured frames.

The same from a terminal: `python -X utf8 -m space.video new "<idea>" [--no-voice] [--language Hindi] [--seconds 60]`, and `run <run_id> [--confirm]`; also `approve <run_id>`, `feedback <run_id> [--answer ID=TEXT]... [--note TEXT]` and `retry <run_id> [stage]`.

## B. Decisions and reasons

| Choice | Reason |
|---|---|
| HyperFrames 0.9.37, already pinned in `kit/`, renders the film | It is the Book renderer, and it hands the page an exact time for every frame. |
| three.js 0.188.0 makes the 3D, with `WebGLRenderer` | **[tested]** It runs on the RTX 4060 inside the renderer, a simple planet takes under 1 ms a frame, and Scenes are plain JavaScript that Sonnet writes well. Blender would add an install, much longer renders and a second step for text. |
| three.js is loaded as ES modules through an import map | **[tested]** `hyperframes check` rejects a bundled three.js because the bundle contains `Math.random` and `requestAnimationFrame`. As modules it passes. |
| No GSAP; the root element has `data-no-timeline` | **[tested]** Motion comes from the frame's time, and without the attribute the check fails with `missing_timeline_registry`. |
| Opus 5.6 at `xhigh` writes the plan | The user's choice. The docs call `max` prone to overthinking. |
| Sonnet 5.6 at `medium` writes Scenes, custom Bodies and edits | The user's choice, and the same as Book. |
| One Sonnet call per Scene | A failed run repeats one Scene, not the film. |
| The stage engine is `book/stages.py`, imported | It already has resume, retry, the gate and the heartbeat. |
| No new database table | The `runs` row and the run folder hold everything. |
| Checks are numbers, with no vision model and no music | The same as Book. |

**Isolation.** Space code may import shared infrastructure in `scripts/` (`envcfg`, `claude_cli`, `render_queue`, and the loudness and check helpers of `make_film`) and these Book modules: `book.stages`, `book.voice`, `book.captions`, `book.frames`, `book.story` (`ask_json`, `parse_json`, `words`, `WORDS_PER_SECOND`), `book.render` (`inspect`, `validate`, `MARK`), `book.edit_agent` (`group`, `locate`), `book.chapter` (`LANGUAGE_RULE`). `scripts/test_space_isolation.py` uses the banned-word pattern of `scripts/test_book_isolation.py` on every `.py`, `.js`, `.mjs`, `.json` and `API.md` file under `space/`, except `node_modules`, `assets/files` and `package-lock.json`. That pattern also bans `kit/`, so take the renderer's path from `env.json` through `envcfg`.

**Python.** `space/` uses the standard library only, because the API imports it with its own small environment.

## C. Stages and files

The run folder is `pipeline/runs/sp-<8 hex>/`. `create()` writes `request.json` (`run_id`, `idea`, `voice`, `language`, `seconds`, `created`) and the `runs` row (`workspace` = `space`, `platform` = `space video`, 1080x1920; copy the INSERT of `book/chapter.py`).

`NAMES = ["plan", "fact-check", "approval", "voice", "timeline", "assets", "scenes", "film-check", "render", "output-check", "finalize"]`

| Stage | Done by | Reads | Writes |
|---|---|---|---|
| `plan` | Opus 5.6, `xhigh`, tools `WebSearch` and `WebFetch`, timeout 3600 s | `request.json`, `feedback.json`, the last `plan.json` | `plan.json` (the older one becomes `plan.v<n>.json`) |
| `fact-check` | code, internet | `plan.json`, `accepted.json`, `space/assets/bodies.json` | `facts.json`: a status for each fact, and the open questions |
| `approval` | the user | `approval.json`, `facts.json` | nothing; raises `Gate` until approved |
| `voice` | VoiceStudio, or code when silent | `plan.json` | `voice/take.wav`, `voice/take.json` |
| `timeline` | code | `plan.json`, `voice/take.json` | `timeline.json` |
| `assets` | code; Sonnet 5.6 `medium` for a custom Body | `timeline.json`, the catalogue | `assets.json`, `credits.txt`, `bodies/<id>.js` |
| `scenes` | Sonnet 5.6, `medium`, one call per Scene | `timeline.json`, `assets.json`, `space/lib/API.md` | `scenes/<scene id>.js`, `scenes/<scene id>.json` |
| `film-check` | code, headless Chrome | everything above | `video/project/`, `film-check.json` |
| `render` | HyperFrames, through the Render queue | `video/project/` | `video/renders/final.mp4`, `render.json` |
| `output-check` | ffprobe, ffmpeg | the MP4, `timeline.json` | `output-check.json` |
| `finalize` | code | all of them | `result.json`; length and title in the `runs` row |

**Passing `names`.** Every call into `book.stages` (`init`, `status`, `retry`, `run`) gets `names=NAMES`. Its default is the Book's list, and leaving it out would add Book stages to the run.

**Calling a model.** `claude_cli.run(prompt, role="writer", cwd=<run folder>, tools=..., model=..., effort=..., label="space <what>", timeout=...)["text"]`. It holds the one-session-at-a-time lock and logs the cost. Keep the four constants at the top of `space/video.py`: `PLAN_MODEL = "claude-opus-5-6"`, `PLAN_EFFORT = "xhigh"`, `WRITER_MODEL = "claude-sonnet-5-6"`, `WRITER_EFFORT = "medium"`. Every dependency on the outside (ask, narrate, render, probe, fetch page) sits in a `Deps` dataclass like the one in `book/chapter.py`, so tests can replace it.

## D. The film plan: template and rules

Opus replies with one JSON object in this shape. `ask_json` parses it, `plan.check_plan(plan, request)` returns a list of faults, and a faulty reply goes back once with the faults named (`tries=2`).

```json
{
  "title": "Why a day on Venus outlasts its year",
  "promise": "The viewer learns that Venus turns more slowly than it orbits.",
  "look": {"mood": "calm, golden, slow", "palette": ["#0b1020", "#f2c27a", "#e8f1ff"], "stars": 0.5, "bloom": 0.3},
  "bodies": [
    {"id": "venus", "source": "known"},
    {"id": "sun", "source": "builder", "builder": "star", "options": "warm white, radius 3"},
    {"id": "dayhand", "source": "custom", "build": "a thin glowing clock hand, 1.6 long, standing on a small disc", "size_km": null}
  ],
  "facts": [
    {"id": "f1", "claim": "Venus turns once in 243 Earth days", "value": 243.018, "unit": "day", "kind": "measured",
     "body": "venus", "field": "rotation_d", "formula": null,
     "sources": [{"url": "https://ssd.jpl.nasa.gov/planets/phys_par.html", "printed": "243.018", "near": "Venus"}]}
  ],
  "scenes": [
    {"scene": 1, "purpose": "hook", "what_if": false, "scale": "single", "distances": [],
     "subject": "venus", "bodies": ["venus"],
     "set": "Venus alone at the origin, radius 1. Sunlight from the upper right, a little behind the camera.",
     "camera": "Starts 9 radii away, level with the equator, and glides in to 5 radii, looking at the centre of Venus.",
     "sentences": [
       {"text": "On Venus, one day lasts longer than one year.", "facts": ["f1"],
        "beat": "Venus grows from a small disc to fill the middle of the frame while it turns by only a few degrees.",
        "label": {"text": "243 days", "fact": "f1"}}
     ],
     "transition": "cut"}
  ],
  "questions": [
    {"id": "q1", "question": "Do you mean the solar day or the full turn?", "why": "They are 117 and 243 Earth days.",
     "options": ["The full turn (243)", "The solar day (117)"], "recommended": "The full turn (243)", "scenes": [1]}
  ]
}
```

| Field | Values |
|---|---|
| `purpose` | `hook`, `context`, `point`, `comparison`, `what-if`, `conclusion` |
| `transition` | `cut`, `dip` (a quick dip to black before this Scene) |
| `scale` | `single`: no sizes are compared. `sizes`: sizes true to each other, distances not. `true`: sizes and distances both true. `none`: neither is true. |
| `distances` | Only for `true`: `[{"a": "earth", "b": "moon", "fact": "f4"}]`, the fact's value in km |
| body `source` | `known` (in the catalogue or in `space/assets/bodies/`), `builder` (a function of reference I), `custom` (described in `build`) |
| fact `kind` | `measured`, `estimate`, `debated`, `computed`, `what-if` |

**Rules `check_plan` enforces.** Each fault names the Scene and the sentence.

*Story*
1. Title up to 60 characters; `promise`, `look`, `bodies`, `facts`, `scenes` and `questions` are present. `stars` is 0 to 1, `bloom` is 0 to 0.8.
2. 2 to 20 Scenes, numbered 1, 2, 3 in order, each with 1 to 3 sentences.
3. The narration's word count is 80% to 115% of `seconds * WORDS_PER_SECOND[language]`.
4. `text` is exactly one sentence of at most 22 words: one closing `.`, `?`, `!` or `।`, at the end. A decimal point does not count.
5. The first Scene is the hook, and its first sentence has at most 14 words. The last Scene is the conclusion.

*Picture*

6. Every sentence has its own `beat` of at least 6 words, different from every other beat in the film.
7. `set` and `camera` are filled in. `subject` is one of the Scene's `bodies`, and every Scene body is in the film's `bodies`.
8. A `known` id exists; a `builder` name exists; a `custom` body has a `build` text.
9. A Scene with two or more bodies that have a `radius_km` or a `size_km` uses `sizes`, `true` or `none`. So a spaceship drawn beside a planet it could never match in size is marked `none`. `true` has a `distances` entry for each pair the camera compares.

*Facts*

10. Every fact id used exists, and every fact listed is used.
11. A sentence outside the hook and the conclusion cites at least one fact. A sentence with a number (digits, or a number word other than "one") cites one everywhere.
12. A label has at most 5 words. Its number equals its fact's `value` within 2%, reading "million", "billion" and "%".
13. A `computed` fact has a `formula`. A `what-if` fact with a value has one too. Every other fact has at least one source with `url`, `printed` and `near`.
14. A `what-if` fact is used only in Scenes with `what_if: true`.

When the plan passes, `assign_ids` gives every Scene its permanent `scene_id`. A revised plan keeps the ID of a Scene whose `subject` and first sentence are unchanged.

## E. The prompts

They live in `space/briefs.py`. Fill the `<<NAME>>` fields with `str.replace`, because the texts contain braces. Use the wording below, and change it only when a check shows that a sentence fails to do its job; then note it in STATE.

**PLAN** (Opus)

```text
You are planning ONE short vertical 3D film about space. Another model builds it Scene by Scene from your plan alone. It sees one Scene at a time and never the idea, so every set, camera move and beat must be complete in itself.

THE IDEA, from the person who ordered the film: <<IDEA>>
LENGTH: about <<SECONDS>> seconds, which is about <<WORDS>> words of narration.
LANGUAGE of the narration and the labels: <<LANGUAGE>>. <<LANGUAGE_RULE>> Write everything else in English.
VOICE: <<VOICE>>

STEP 1, FACTS. Search the web and open the pages you rely on. Prefer nasa.gov, jpl.nasa.gov, esa.int, eso.org, iau.org and published papers. List every fact the film states, once each, in "facts".
- A program opens each source page and looks for "printed" close to "near". "printed" is the number, or a phrase of 2 to 6 words, exactly as it stands on that page. "near" is a word that stands beside it there, such as the body's name. Copy both from the page.
- When a number is in KNOWN NUMBERS below, use that value and name its body and field.
- A number you worked out has kind "computed" and a "formula" over the ids of other facts, for example "f2 / 299792.458 / 60". A program works it out again. The number of an imagined case has kind "what-if" and a formula too.
- Use "estimate" or "debated" when scientists give a range or disagree, and let the narration say so ("about", "may").

STEP 2, STORY.
- The first sentence is the hook: at most 14 words, a surprising claim or question about what is ahead in the first Scene. The last Scene is a short ending.
- Never open on an overview: the first frame is already flying toward the first subject.
- One idea per sentence, at most 22 words, easy to say aloud. Each sentence follows from the one before.
- Every sentence between the hook and the conclusion cites the facts it states. A sentence with a number always cites one.
- An imagined Scene has "what_if": true, and its first sentence says so in words ("Imagine", "If").

STEP 3, PICTURES.
- Give every sentence its own "beat": the one thing that visibly changes in 3D while that sentence is spoken, and that shows what it says. Good beats: "the camera drops from orbit to the cloud tops"; "Venus turns a quarter while the Sun circles behind it once". A beat is movement of a body, the camera or the light.
- A Scene is one place and one continuous camera move with 1 to 3 sentences. Start a new Scene when the place changes.
- "set" gives each body's position and size in units of the subject's radius, and the direction of the sunlight. "camera" gives where it starts, where it ends and what it looks at, in the same units.
- The frame is 9:16. Keep the subject in the middle, between 22% and 62% of the height: in a spaceship film the close-ups put the planet's centre lower, at 55% to 70% (see F2; `briefs.py` has the full wording).
- Make neighbouring Scenes differ in distance, direction or light: a wide view after a close one, a night side after a day side.
- Be honest about size. Choose "scale" for each Scene; the program prints the matching note on screen.
- A label is a number or a name worth remembering, at most 5 words. Use one where it helps and null elsewhere.
- Take bodies from KNOWN BODIES or BUILDERS where you can. Describe a "custom" body shape by shape, so that it can be built from simple solids.

STEP 4, QUESTIONS. In "questions", ask what only the person can decide and what would change the film: what the idea means, or which side to take when good sources disagree. Give options and your recommendation. When you are unsure of a fact, ask about it or leave it out. Use an empty list when nothing is open.

KNOWN NUMBERS (NASA and JPL):
<<BODIES_JSON>>

KNOWN BODIES (id: what it is):
<<CATALOGUE>>

BUILDERS (name: what it makes):
<<BUILDERS>>

Reply with ONE JSON object in this shape and nothing else:
<<TEMPLATE>>
```

`<<TEMPLATE>>` is the JSON of reference D plus its table of values and a short list of the checker's rules (with the word limits filled in). `<<WORDS>>` is 85% of the count for a silent film, because reading time and pauses are added to every sentence. `<<VOICE>>` is "a narrator reads the sentences" or "no voice: the sentences are read on screen, so keep them short".

**REVISE** is PLAN followed by:

```text

YOU WROTE THIS PLAN BEFORE:
<<PLAN>>

THE PERSON ANSWERED:
<<ANSWERS>>
THEIR NOTE: <<NOTE>>
WHAT THE FACT CHECK SAID:
<<FACT_REPORT>>

Change what the answers, the note and the fact check ask for, and keep the rest word for word, including the "claim" of every fact you keep. Leave out every question that has been answered. Reply with the complete new JSON object.
```

**SCENE** (Sonnet)

```text
Write the three.js code of ONE Scene of a vertical 3D space film (1080x1920, 30 frames a second).

Reply with one ES module in a single ```js block and nothing else, in the shape of the worked example.

RULES
- Frames are rendered out of order, so update(t, b) sets every moving thing from t and b alone. Assign values ("x.rotation.y = 0.3 * t"); a value that builds on its previous one gives a different film each time. t is seconds since this Scene began.
- Sentence n of this Scene, counted from 0, is spoken while b(n) goes from 0 to 1. Play its beat in exactly that span, eased with k.ease. Something always moves a little, also between sentences.
- Create every object once, before "return". Inside update, only change them.
- Follow "set" and "camera" of the Scene. Their unit is the subject's radius, and the subject has radius 1.
- Keep the subject between 22% and 62% of the frame's height, unless the camera is meant to fly into it.
- With scale "sizes" or "true", each body's radius is its radius_km divided by the subject's radius_km. With "true", distances follow the same division.
- Light it like space: one sun, deep shadows, a night side that is nearly black. Keep highlights below pure white.
- Randomness comes from k.rng(seed). Use only what k offers and k.THREE. The program adds the words, labels, notes and sound.
- The library's builders register their body. Register a shape you build yourself with k.body(id, object, radius), using the id from the plan.
- In a shader, clamp the base of every pow() to zero or more.

THE LIBRARY
<<API>>

WORKED EXAMPLE
<<EXAMPLE>>

THE FILM'S LOOK: <<LOOK>>
THE SCENE BEFORE (already built, for continuity): <<BEFORE>>
THE SCENE AFTER: <<AFTER>>

YOUR SCENE (times are film seconds):
<<SCENE>>

ITS BODIES:
<<BODIES>>
```

`<<EXAMPLE>>` is the second test-card Scene of the Appendix.

**BODY** (Sonnet) asks for one custom Body: a module `export default (k) => object` that returns a `THREE.Object3D` centred on the origin, inside a sphere of radius 1, built from simple solids and `MeshStandardMaterial`. Its first line is a comment with a one-line description. It gets the RULES that apply, the library, the look and the `build` text.

**Faulty code.** `scenes.ask_code(ask, prompt, check, tries=3)` works like `ask_json`: it takes the single `js` block, runs the checks, and on a fault asks again with the previous code and "Your previous code was rejected for these reasons:" and the faults.

## F. Voice, timing and words

**With a voice.** Call `book.voice.narrate(<all sentences in order>, <run>/voice, cfg["voicestudio_url"], profile, 11, language=...)`, choosing the profile as `voice_stage` in `book/chapter.py` does. Each sentence is one segment, so its times are exact. If VoiceStudio is not running, the stage fails with that message and Retry works after the app is opened. `TooLong` fails the stage with "send the plan back with a note to shorten it".

VoiceStudio's voice may not be used commercially. A voiced film carries `book.render.MARK` in the run's `warnings_json` and a `NON-COMMERCIAL-VOICE.txt` in its folder, as Book films do. A silent film carries neither.

**Without a voice.** `silent_take(sentences, folder, language)` gives each sentence `max(2.0, words / WORDS_PER_SECOND[language] + 0.6)` seconds, joined with 0.35 s. It writes a silent `take.wav` (48 kHz, mono, 16-bit) and the same `take.json` format with `"silent": true`. Every later stage then works the same for both.

**`timeline.json`.** `LEAD = 0.3` and `TAIL = 0.8` seconds. All times are film seconds, rounded to 3 decimals. Scene 1 starts at 0. Every other Scene starts when its first sentence starts, and ends when the next Scene starts. The film ends `TAIL` after the Take.

```json
{"workspace": "space", "duration": 6.0, "title": "...", "silent": true, "language": "English",
 "look": {"mood": "...", "palette": ["#0b1020"], "stars": 0.5, "bloom": 0.3},
 "scenes": [{"id": "sc-00000001", "order": 1, "start": 0, "end": 3, "duration": 3, "purpose": "hook", "scale": "single",
   "distances": [], "subject": "mars", "bodies": ["mars"], "set": "...", "camera": "...", "transition": "cut", "tags": [],
   "sentences": [{"id": "s01", "text": "This is Mars.", "start": 0.3, "end": 2.6, "speech": [0.3, 2.6], "beat": "...", "label": null}],
   "instructions": []}]}
```

`distances` holds `{"a", "b", "km"}` here, with the fact's value filled in. `validate()` refuses gaps, overlaps, a Scene of zero length, a sentence outside its Scene, a repeated ID, and a film over 179 s. Model it on `book/timeline.py`.

**Text on screen** (changed 2026-12-23 at the user's request: no captions, no plate or box behind any text). HTML over the canvas, legible through type (EB Garamond and Montserrat, bundled with HyperFrames) and a soft shadow, faded in and out by `director.js` from film time, at the top of the Reel safe band (y 168 to 1330), never on the ship.

| Element | Content | When |
|---|---|---|
| `.say` | the sentence's label as a short headline, the whole sentence, and the Scene's tiny scale note (`sizes`: "Sizes to scale, distances not"; `true`: "Sizes and distances to scale"; `none`: "Not to scale"; `what_if`; `illustration`) | from the sentence's start until the next sentence or the Scene's end |
| `.say` on a travel leg | "Next: <planet>" | the leg |
| `.hint` | "Hold to speed up" with chevrons, right side, mid-height (clear of Instagram's buttons) | travel legs only |

## F2. Travel flights and planet close-ups (added 2026-12-23)

- A film with a spaceship (body id `ship`) shows it only on the way. At a planet there is no ship: the camera is alone, with a slow cinematic approach and close orbit over the real surface. (This replaces the chase view in every Scene, at the user's request.)
- No overview opening: the first frame is already close to the first subject.
- The film is an Instagram Reel: 179.0 s at most (hard). Before each Scene with a new subject (not the conclusion) the Take gets `timeline.TRAVEL` = 7 s of silence and the timeline a `travel` Scene, written by the program (`k.cruise(planet)`: seen from behind, the ship comes up into view, the planet grows from a dot, dust streams past). No words but "Next: <planet>", so nothing is lost when a viewer holds to play at 2x. No interaction is built: the 2x is Instagram's own.
- `timeline.assemble` takes `ship` out of every other Scene's bodies and marks it `close` (unless the ship is its subject). The plan's `set`, `camera` and beats are kept; the SCENE prompt gets `briefs.CLOSE`, which overrides what they say about a ship.
- Camera helpers for close-ups: `k.view(position, at)` (the planet's centre at screen height `at`), `k.over(id, lat, lon, distance)`, `k.swing(a, b, x)`. `scenes.PLACES` says where the Great Red Spot, Valles Marineris and the like are on the pictures.
- Joins: over the last 2.6 s of a leg the ship runs ahead and out of sight and the camera settles on `k.view(JOIN, 0.5)` (`JOIN` = [0,0,8], Saturn [0,2.8,8], Uranus [5.2,1.2,6]), planet rotation 0, default sunlight; the close-up starts from exactly that, with no dip. A close-up before a leg ends on the planet; the leg starts with a short dip.
- Checks: a close-up that calls `k.chase`, `k.cruise` or `k.custom('ship')` is refused; its planet's radius must be at least 0.3 of the frame's width at every sentence (`check.CLOSE`), so it never ends on bare stars.
- The plan and its word count hold narration only. For eight planets ask for about 105 s; the legs add 49 s.

Tags follow the film's language. For Hindi, copy `book/fonts/NotoSansDevanagari.ttf` into the project and declare it as `_page` in `book/builder.py` does.

## G. Facts, numbers, scale and questions

**Known numbers.** `space/assets/bodies.json` holds, per body, the value and the page it came from. Fields: `radius_km` (mean), `equatorial_radius_km`, `mass_e24kg`, `rotation_d`, `orbit_y`, `gravity_ms2`, `escape_kms`, `sun_distance_e6km`, `tilt_deg`, `mean_temp_c`, `moons`.

| Source | Take from it |
|---|---|
| `https://ssd.jpl.nasa.gov/planets/phys_par.html` | the first seven fields, for the eight planets, Ceres and Pluto (the dwarf planets' mass is printed in 10^18 kg) |
| `https://nssdc.gsfc.nasa.gov/planetary/factsheet/` | the other four fields, for the planets, the Moon and Pluto; the Moon's first seven |
| `https://ssd.jpl.nasa.gov/sats/phys_par/` | `radius_km` of the Moon, Io, Europa, Ganymede, Callisto, Enceladus, Titan, Triton, Charon |
| `https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html` | the Sun |

All four answered on 2026-12-23. They are plain HTML tables. Read them once with a small script, look over the result, and commit the JSON. The pipeline never fetches them again.

**Status of each fact** (`facts.verify`). Work down the table and stop at the first row that fits.

| Test | Status |
|---|---|
| The claim is in `accepted.json` | `accepted` (the user decided) |
| It has `body` and `field`: absolute values agree within 1% | `verified`; otherwise `conflict`, with both numbers in the detail |
| It has a `formula`: worked out again from the other facts, it agrees within 1% | `verified` if every fact in it is verified or accepted; `conflict` if the result differs; otherwise `unverified` |
| A source on a trusted site is found | `verified` |
| Sources on two different other sites are found | `verified` |
| None of these | `unverified` |

- *Found* means: the page answers, and after removing tags and collapsing spaces, `printed` and `near` stand within 600 characters of each other, ignoring case and thousands commas. A page that refuses or is a PDF counts as not found.
- *Trusted sites*, matched by domain ending: `nasa.gov`, `esa.int`, `eso.org`, `iau.org`, `noirlab.edu`, `stsci.edu`, `usgs.gov`, `nature.com`, `science.org`, `arxiv.org`, `iop.org`.
- *Formulas* are read with `ast`: numbers, fact ids, `+ - * / **`, brackets and unary minus. Anything else is refused.
- Pages are fetched with `urllib`, a 20-second limit and the User-Agent `Mozilla/5.0`. Nothing about the user or the project goes into a request.

**Scale** is checked twice: the numbers here, and the drawn sizes in reference J.

**How the pipeline asks.** `facts.json` has `open`: the plan's own questions, and one for each fact that is `conflict` or `unverified`:
`{"id": "fact-f3", "question": "I could not confirm: <claim>. <detail>", "options": ["Keep it", "Say it without the number", "Leave it out"], "scenes": [2]}`.
A free answer is always possible. The approval stage raises `Gate` with the number of open questions, and refuses an approval while any are open.

**Answers** arrive as `{"answers": {"q1": "...", "fact-f3": "Keep it"}, "note": ""}`.
- "Keep it" on a fact adds its claim to `accepted.json`.
- If every answer is "Keep it" and there is no note, only `fact-check` runs again.
- Otherwise the round is appended to `feedback.json`, and `plan` runs again with REVISE.

`approval.json` stores the SHA-256 of the `plan.json` it approves. The gate accepts it only for that same plan.

## H. 3D assets: made, reused, licensed

A film's bodies come from three places, tried in this order:
1. **Known**: `space/assets/catalogue.json` (real surfaces and NASA models), and `space/assets/bodies/*.js` (custom Bodies from earlier films).
2. **Builder**: a function of the library that draws it by calculation (reference I).
3. **Custom**: Sonnet writes a module once for the film, in the `assets` stage, and every Scene uses that same module, so the object looks the same throughout. The stage checks it on a turntable: a Scene of 4 seconds with the camera circling it. `finalize` copies it to `space/assets/bodies/<id>.js` when that id is new, so later films can use it as a known Body.

**Catalogue entry:** `{"id", "what", "kind": "planet|sky|model", "files": {"map": "8k_mars.jpg"}, "urls": {...}, "sha256": {...}, "licence", "credit", "source_page", "radius_km", "tilt_deg", "illustration"}`.

**Surfaces**, from `https://www.solarsystemscope.com/textures/download/<file>`. Licence CC BY 4.0, commercial use allowed. Credit line: `Solar System Scope, CC BY 4.0, https://www.solarsystemscope.com/textures/`.

| id | files |
|---|---|
| `sun`, `mercury`, `uranus`, `neptune` | `2k_<id>.jpg` |
| `venus` | `2k_venus_atmosphere.jpg` (what the eye sees) |
| `venus-surface` | `2k_venus_surface.jpg` |
| `earth` | `8k_earth_daymap.jpg`, `2k_earth_nightmap.jpg`, `2k_earth_clouds.jpg` |
| `moon`, `mars`, `jupiter` | `8k_<id>.jpg` |
| `saturn` | `8k_saturn.jpg`, `8k_saturn_ring_alpha.png` |
| `stars` | `8k_stars_milky_way.jpg` |

The site says that unmapped areas are filled with fictional terrain, so a texture is never evidence for a fact. Leave out its files named `_fictional`. The test card uses the `2k_` versions of Mars, Earth, the Moon and the stars.

**Spacecraft**, from `https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/<folder>/<file>.glb`. The repository says the assets are "free and without copyright". Credit `NASA`. Start with these:

| id | folder and file name |
|---|---|
| `voyager` | `Voyager Probe (A)` |
| `cassini` | `Cassini-Huygens (B)` |
| `hubble` | `Hubble Space Telescope (A)` |
| `webb` | `James Webb Space Telescope (B)` |
| `parker` | `Parker Solar Probe` |

NASA's logos need NASA's permission, and a film must not suggest that NASA endorses it. Look at a still of each model, and leave out one that shows a NASA logo.

**Allowed licences:** public domain, CC0, NASA media, CC BY 4.0. `assets.py` refuses any other value.

**Download rule. [tested]** The server once closed a download early. The file was 425,760 bytes instead of 750,547, nothing reported an error, and Mars rendered almost black. Compare the size with `Content-Length`, check that a JPEG ends in `FF D9`, write to a temporary name and rename it only when both are right, try three times, then store the SHA-256.

**Credits.** The `assets` stage writes `credits.txt` with one line per asset used. The panel shows it for pasting into the video's description.

## I. The project and the 3D library

`builder.build(folder, timeline, scenes_dir, assets)` writes `video/project/`:

| File | Content |
|---|---|
| `index.html` | the Appendix's page with this film's words, labels, tags and Scene imports, and `<audio id="vo" class="clip" src="assets/voice/take.wav" data-start="0.3" data-duration="<take>" data-track-index="2">` |
| `lib/` | `director.js`, `space.js`, and from `space/node_modules/three`: `build/three.module.js`, `build/three.core.js`, and `examples/jsm/` files `postprocessing/{EffectComposer,Pass,RenderPass,ShaderPass,MaskPass,UnrealBloomPass,OutputPass}.js`, `shaders/{CopyShader,LuminosityHighPassShader,OutputShader}.js`, `loaders/GLTFLoader.js`, `loaders/DRACOLoader.js`, `utils/{BufferGeometryUtils,SkeletonUtils}.js`, and `libs/draco/gltf/` (the NASA models are Draco-compressed), placed under `lib/addons/` |
| `lib/data.js` | `export default {timeline, catalogue}`, with only the catalogue entries this film uses |
| `scenes/<id>.js`, `bodies/<id>.js` | the Scene and custom Body modules |
| `assets/files/`, `assets/voice/take.wav` | textures, models, sound |
| `timeline.json` | a copy, with `"workspace": "space"`: it tells the editor which edit agent to use |
| `timing.json`, `build-data.json`, `hyperframes.json`, `meta.json`, `package.json` | as `book/builder.py` writes them; the editor reads the first two |

Build from a clean folder every time, so that no file of an earlier version stays behind.

**The library.** A Scene module calls `scene(id, (k) => ({ update(t, b) {} }))`. `k` is made new for each Scene. The Appendix has a working start; complete it to this table. Write `API.md` for a reader who sees only that file: for each function its options, defaults, what it returns, and one line of example.

| On `k` | What it gives |
|---|---|
| `THREE`, `scene`, `camera`, `look`, `duration`, `sentences` | the basics; the camera has a 35° view |
| `clamp01`, `lerp`, `ease`, `rng(seed)` | numbers |
| `body(id, object, radius)` | registers a Body, so that the checks can find it |
| `onFrame(f)` | runs `f(t)` before `update`; the builders use it for their own motion |
| `fly(points, x)` | a point on a smooth curve through the points, `x` from 0 to 1, for cameras and paths |
| `sunlight({from, intensity, color})` | one sun, plus very faint fill light |
| `stars({density})` | points drawn with `rng` in natural brightness steps, over the faint `stars` picture. Points stay sharp; the 2k picture alone looks blobby. |
| `planet(id, {radius, spin, clouds, night, atmosphere})` | a real surface with its tilt; for Earth, clouds, and city lights on the night side only; a thin rim of air whose colour is an option |
| `rings(id, {inner, outer})` | rings of a planet, lit and see-through; Saturn uses its picture, others a plain band |
| `star(id, {radius, color, activity})` | a glowing, slowly boiling surface that is also the Scene's light |
| `blackhole(id, {radius, tilt})` | a black sphere, a thin bright ring around it, a hot turning disc, and the far side of the disc bent over the top; marked `illustration` |
| `nebula(id, {colors, seed, size})` | soft clouds of points; marked `illustration` |
| `galaxy(id, {arms, seed, size})` | a spiral of points; marked `illustration` |
| `belt({inner, outer, count, seed})` | rocks as one instanced mesh, each on its own circular path from `t` |
| `orbit({radius, tilt, color})` | a thin circle |
| `comet(id, {size, tail})` | a small core with a tail pointing away from the sun; marked `illustration` |
| `model(id, {size})` | a NASA model scaled to `size`; a file that needs a decoder the project lacks is an error |
| `custom(id, {size})` | the film's own Body |
| `chase(path, {size, distance})` | the ship and the chase camera (used by the travel flight); returns `drive(x, t, look)` |
| `view(position, at)`, `over(id, lat, lon, distance)`, `swing(a, b, x)` | the camera of a planet close-up (F2) |
| `cruise(id, {from, speed})` | a whole travel leg |

Rules for the library:
- All motion comes from `t`.
- Shaders clamp the base of every `pow()`. One broken pixel turns a frame black through the glow.
- `preload` fetches every file before the first frame. A missing file is an error.

## J. Automatic checks

`check.static_errors(code, scene_id)` runs first and needs no browser:
- `node --check` on the code, saved as a temporary `.mjs` file;
- exactly one `scene('<its id>', ...)` call, and no import except `../lib/director.js`;
- none of these words as code: `Math.random`, `Date`, `performance`, `requestAnimationFrame`, `setTimeout`, `setInterval`, `fetch`, `XMLHttpRequest`, `import(`, `eval`, `Function(`, `document`, `window`, `globalThis`, `await`.

`check.probe(project, start, end)` runs `space/lib/probe.mjs` **[tested]** in under two seconds. The path of puppeteer-core is `Path(cfg["hyperframes"]).parents[2] / "puppeteer-core/lib/puppeteer/puppeteer-core.js"`, and Chrome is `cfg["chrome"]`. A single Scene is probed in a project that holds only that Scene, with its real film times.

`check.judge(result, timeline)` turns the numbers into faults:

| Check | Limit | Kind |
|---|---|---|
| `errors` is empty (a crash, a missing file, a damaged texture) | none allowed | hard |
| `sameInAnyOrder`: 12 frames drawn forwards and then backwards give the same bytes | true | hard |
| The frame is not blank: `bright - dark` at the middle of each sentence | at least 40 | hard |
| Sizes, with scale `sizes` or `true`: the ratio of any two drawn radii against `radius_km` | within 5% | hard |
| Distances, with scale `true`: drawn distance divided by drawn radius, against the real km | within 5% | hard |
| The subject is on screen: `front`, its circle touches the frame, and `r` | at least 0.03 of the width | hard |
| The frame is not blown out: `mean` | at most 200 | soft |
| The picture moves during each sentence: `motion` | at least 1.0 | soft |

Measured on the test card: `motion` was 18.9 and 8.9, and 0 for a still picture. If a good Scene falls near a limit, adjust the limit and write the numbers in STATE.

A **hard** fault that is left after three tries fails the stage, with Retry. A **soft** one is kept as a warning in the Scene's JSON and shown on the panel.

**`film-check`** builds the whole project, probes the whole film, and runs `hyperframes check <project> --json --browser-gpu`. It reads the report as `book/render.py` does, with `make_film.check_findings`. Any error stops the run before the render.

**`output-check`** uses `book.render.inspect` and `validate` (length within 0.15 s, an audio stream, not blank, under 179 s), and adds: 1080x1920, 30 fps, and the Scenes in the plan's order.

## K. Rendering the same film every time

- Every frame is a function of its time. `director.js` draws a frame only when HyperFrames sends `hf-seek` with that time, and nothing is carried over from the frame before. The `sameInAnyOrder` check proves it for each Scene and for the whole film.
- Versions are pinned: HyperFrames in `kit/`, three.js in `space/package-lock.json`, textures by SHA-256. The promise holds for this PC with the same graphics driver; another card may differ by invisible amounts.

`render.render_film(folder, timeline, ...)` follows `render_clip` in `book/render.py`, with these differences:

| Step | For Space |
|---|---|
| Lock | `render_queue.lock(str(folder), "space", db, log)`, held for the whole call |
| Render | `node <hyperframes> render <project> -q delivery -f 30 -w 4 --browser-gpu --no-best-effort -o <raw> --quiet` |
| Loudness, voiced | the same gain and limiter as Book |
| Loudness, silent | skipped, because silence has no loudness to correct: copy the raw file to the final name |
| Result | `{ok, failed, error, final, found, voice_mark, seconds}`; a failed step is reported, not raised |

`final_name` works as in Book, so an edit renders to its own file.

## L. Resume, API and panel data

**Resume** comes from `book.stages`: a run starts at its first unfinished stage, a failed stage waits for Retry, and a retry marks later finished stages stale until the user confirms. Two additions:
- *Scenes.* `scenes/<id>.json` holds `{key, ok, attempts, warnings, probe}`. `key` is the SHA-256 of the Scene's timeline entry, its neighbours' `set` and `camera`, the look, its bodies' entries, `API.md` and the SCENE prompt. A Scene with the same key and `ok` is kept.
- *Feedback.* It retries `plan` (or `fact-check`) and starts the run with `confirm=True`, because the user has just asked for that change.

A Claude usage limit raises `LimitReached` with a clear message. The stage fails, and Retry continues at the Scene it had reached.

**`api/spaces.py`** (not `space.py`, which would hide the `space` package inside the API) follows the Chapter video half of `api/books.py`: detached launch with `-m space.video run <id>`, heartbeat, healing of dead runs, and one Space video at a time (409).

| Endpoint in `api/app.py` | Does |
|---|---|
| `POST /space-videos` | `{idea (10 to 1000 characters), voice, language, seconds}`; answers 202 with `{run_id}` |
| `GET /space-videos/{run_id}` | the run, its state and stages, request, plan, `facts.json`, Scene warnings, credits, `render_url`, voice mark |
| `POST /space-videos/{run_id}/feedback` | `{answers, note}`; 409 while the run is working, 422 when both are empty |
| `POST /space-videos/{run_id}/approval` | approves; 409 while a question is open |
| `POST /space-videos/{run_id}/stages/{stage}/retry` and `/confirm` | as for Chapter videos |

All of them sit on the `protected` router. `render_url` is the existing `/api/videos/<run>/renders/final.mp4`.

**Small edits to shared API files**
- `api/app.py`: the endpoints above, and `"space"` in the two `Literal["sikh", "book"]` types.
- `api/store.py`, `stats()`: the library count is 0 for `space`.
- `api/edits.py`, `launch()`: when `project/timeline.json` has `"workspace": "space"`, run `-m space.edit_agent`. Everything else stays as it is.

`api/test_space_api.py` copies the setup of `ChapterVideoTests` in `api/test_api.py`. It covers: login needed, bad input refused, one at a time, never in the other Workspaces' lists, feedback, approval refused while a question is open, retry, a dead run shown as failed.

## M. Panel

Read `admin/AGENTS.md` first, and the Next.js guide it points to for what you use. Copy the look and the parts of the Book pages.

| File | Change |
|---|---|
| `src/lib/workspace.ts` | add `{ id: "space", label: "Space Videos" }`; `parseWorkspace` accepts every listed id and falls back to `sikh` |
| `src/navigation/sidebar/sidebar-items.ts` | `spaceSidebarItems`: Overview, New video (`/dashboard/space/new`), Videos |
| `_components/sidebar/app-sidebar.tsx`, `render-queue-status.tsx` | the items and the label "Space" |
| `dashboard/default/page.tsx` | `<SpaceOverview />` for this Workspace: number of videos, a New video button |
| `dashboard/library/page.tsx` | in this Workspace, redirect to `/dashboard/default` |
| `dashboard/videos/[id]/page.tsx` | in this Workspace, redirect to `/dashboard/space/<id>` |
| `dashboard/space/new/page.tsx` | the form of reference A |
| `dashboard/space/[id]/page.tsx` | the video page |
| `src/lib/api.ts`, `src/server/space-actions.ts` | types, reads and actions, like the Book's |

**The video page**, from top to bottom:
1. Title, state, voice mark if there is one, and the buttons that fit the state.
2. The film, when it exists, with "Edit this film" and the credits.
3. At the gate: each open question with its options as buttons and a free text field, a note field, **Send answers** and **Approve**. Approve is off while a question is open, and says why.
4. The plan: per Scene its scale note, and a table with one row per sentence: the sentence, its beat, its label.
5. The facts: claim, status, detail, links to the sources.
6. The stages table with Retry, as on the Chapter video page, and any Scene warnings.

The page refreshes itself while the run works.

## N. Editing a finished film

The existing editor sends captured frames, each with a time and a note. `space/edit_agent.py` keeps the protocol of `book/edit_agent.py`: `python -m space.edit_agent <run>/video <edit id>`, and `status.json` with queued, running, done or failed.

1. Group the frames by Scene with `book.edit_agent.group`.
2. For each Scene, one Sonnet call: the SCENE prompt, its present code, that Scene's notes, the note for the whole edit, and the paths of its captured frames, which the model may open with Read. It replies with the complete new module, or with one line `CANNOT: <reason>`. Changes to narration, facts or length are answered that way, because they need a new video.
3. Run the same checks as for a new Scene, build, `film-check`, and render to `final-edit-<id>.mp4`.
4. After a good render, keep the old module as `scenes/<id>.before-edit-<edit id>.js` and put the new one in its place. After a failed one, leave the film as it was.

## O. Installs, tools and versions

| What | Version | State | Command |
|---|---|---|---|
| three.js (MIT) | 0.188.0 | to install, about 19 MB | `npm install --prefix space` |
| HyperFrames (Apache-2.0) | 0.9.37 | installed in `kit/`; stay on it, because the other Workspaces share it | none |
| Chrome headless shell, Node 24, ffmpeg 9, Python 3.13 | as in `env.json` | installed | none |
| VoiceStudio | the local app | installed; the user opens it for voiced films | none |
| Claude Code | 2.1.341 on 2026-12-23 | the docs ask for 2.1.354 or later for the 5.6 models; see Task 0 | `claude update`, run by the user |

Sources checked on 2026-12-23: `https://code.claude.com/docs/en/model-config.md` (models, effort levels), `https://support.claude.com/en/articles/15036540` (`claude -p` counts against the plan's limits), `https://www.solarsystemscope.com/textures/` (licence), `https://www.nasa.gov/nasa-brand-center/images-and-media/` (NASA media), `https://github.com/nasa/NASA-3D-Resources`.

## P. Left out on purpose

Music and sound effects, publishing and uploading, style choices, a vision model, re-timing or re-writing narration in an edit, live space data, more than one film at a time, and any change to the other two Workspaces. If one seems necessary, write it in STATE as a question.

---

# Appendix. Tested starting files

These ran on this PC on 2026-12-23 inside HyperFrames 0.9.37. `hyperframes check` passed, stills taken twice were identical, and the probe caught both a cut-short texture and a Scene that accumulated its rotation. They cover `planet`, `stars`, `sunlight` and `body`; Task 3 adds the rest of reference I.

**`space/lib/director.js`**

```js
// Draws the film: picks the Scene of a time, updates it, renders one frame. Every frame is a pure function of film time, because frames are rendered out of order.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import data from './data.js';
import { clamp01, makeKit, preload } from './space.js';

const W = 1080, H = 1920, DIP = 0.25;
const makers = {};
export const scene = (id, make) => { makers[id] = make; };

export async function start() {
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const { timeline } = data;
  const store = await preload(data, renderer);
  const built = timeline.scenes.map((s) => {
    const k = makeKit(s, timeline.look, store);
    return { s, k, update: makers[s.id](k).update };
  });
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const pass = new RenderPass(built[0].k.scene, built[0].k.camera);
  composer.addPass(pass);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), timeline.look.bloom, 0.6, 0.9));
  composer.addPass(new OutputPass());

  function at(t) {
    const i = Math.max(0, built.findLastIndex((x) => x.s.start <= t));
    const { s, k, update } = built[i], next = built[i + 1];
    const b = (n) => clamp01((t - s.sentences[n].start) / (s.sentences[n].end - s.sentences[n].start));
    for (const f of k.frames) f(t - s.start);
    update(t - s.start, b);
    k.scene.updateMatrixWorld(true);
    k.camera.updateMatrixWorld(true);
    const fadeIn = s.transition === 'dip' ? clamp01((t - s.start) / DIP) : 1;
    const fadeOut = next?.s.transition === 'dip' ? clamp01((s.end - t) / DIP) : 1;
    renderer.toneMappingExposure = Math.min(fadeIn, fadeOut);
    pass.scene = k.scene;
    pass.camera = k.camera;
    composer.render();
    return built[i];
  }

  window.addEventListener('hf-seek', (e) => at(e.detail.time));
  window.__space = tools(canvas, timeline, at);
  at(window.__hfThreeTime || 0);
}

// What lib/probe.mjs asks for: numbers about the picture, never the picture itself.
function tools(canvas, timeline, at) {
  const copy = (w, h) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d', { willReadFrequently: true });
    return () => { g.drawImage(canvas, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  };
  const small = copy(54, 96), full = copy(W, H);
  const light = (t) => {
    const x = at(t), d = small(), v = [];
    for (let i = 0; i < d.length; i += 4) v.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    return { x, v };
  };
  const onScreen = (k, body) => {
    const p = body.object.getWorldPosition(new THREE.Vector3()), q = p.clone().project(k.camera), d = p.distanceTo(k.camera.position);
    const r = body.radius * body.object.getWorldScale(new THREE.Vector3()).x;
    return { x: (q.x + 1) / 2, y: (1 - q.y) / 2, front: q.z < 1, r: (r / (d * Math.tan(THREE.MathUtils.degToRad(k.camera.fov / 2)))) * (H / W) / 2, radius: r, at: p.toArray() };
  };
  return {
    sentences: () => timeline.scenes.flatMap((s) => s.sentences.map((n) => {
      const first = light(n.start + 0.05), last = light(n.end - 0.05), mid = light((n.start + n.end) / 2);
      const { k } = mid.x;
      return {
        scene: s.id, sentence: n.id, dark: Math.min(...mid.v), bright: Math.max(...mid.v), mean: mid.v.reduce((a, c) => a + c, 0) / mid.v.length,
        motion: first.v.reduce((a, c, i) => a + Math.abs(c - last.v[i]), 0) / first.v.length,
        bodies: Object.fromEntries([...k.bodies].map(([id, body]) => [id, onScreen(k, body)])),
      };
    })),
    hash: async (t) => {
      at(t);
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', full()));
      return [...h.slice(0, 8)].map((v) => v.toString(16).padStart(2, '0')).join('');
    },
  };
}
```

**`space/lib/space.js`**

```js
// The 3D library a Scene is written with (described for the writer in API.md). Nothing here keeps state between frames: motion comes from t.
import * as THREE from 'three';

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, x) => a + (b - a) * x;
export const ease = (x) => x * x * (3 - 2 * x);
export const rng = (seed) => () => {            // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Loads every file the film's bodies need, before the first frame. */
export async function preload({ catalogue }, renderer) {
  const loader = new THREE.TextureLoader(), textures = {};
  await Promise.all(Object.values(catalogue).flatMap((c) => Object.values(c.files || {})).filter((f) => /\.(jpg|png)$/.test(f)).map(async (f) => {
    const t = await loader.loadAsync(`assets/files/${f}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures[f] = t;
  }));
  return { catalogue, textures };
}

/** The `k` of one Scene. */
export function makeKit(s, look, store) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1080 / 1920, 0.01, 5000);
  camera.position.set(0, 0, 6);
  const k = { THREE, scene, camera, look, duration: s.end - s.start, sentences: s.sentences, bodies: new Map(), frames: [], clamp01, lerp, ease, rng };
  k.onFrame = (f) => { k.frames.push(f); };
  k.body = (id, object, radius) => { k.bodies.set(id, { object, radius }); if (!object.parent) scene.add(object); return object; };
  k.sunlight = ({ from = [5, 2, 4], intensity = 3, color = 0xffffff } = {}) => {
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(...from);
    scene.add(l, new THREE.AmbientLight(0x8899bb, 0.03));
    return l;
  };
  k.stars = ({ density = look.stars } = {}) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2000, 64, 32), new THREE.MeshBasicMaterial({ map: store.textures[store.catalogue.stars.files.map], side: THREE.BackSide, color: new THREE.Color().setScalar(density), depthWrite: false }));
    scene.add(m);
    return m;
  };
  k.planet = (id, { radius = 1 } = {}) => {
    const c = store.catalogue[id];
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), new THREE.MeshStandardMaterial({ map: store.textures[c.files.map], roughness: 1 }));
    m.scale.setScalar(radius);
    m.rotation.z = THREE.MathUtils.degToRad(c.tilt_deg || 0);
    return k.body(id, m, 1);
  };
  return k;
}
```

**`space/lib/probe.mjs`**

```js
// node probe.mjs <puppeteer-core.js> <chrome-headless-shell> <project folder> <from s> <to s>  ->  one JSON object about the pictures (no picture is saved)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , puppeteer, chrome, dir, from, to] = process.argv;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const server = http.createServer(async (q, s) => {
  try {
    const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    const body = await readFile(f);
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }).end(body);
  } catch { s.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => { server.on('listening', r); });
const { default: pp } = await import(pathToFileURL(puppeteer).href);
const browser = await pp.launch({ executablePath: chrome, headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const out = { errors: [], gpu: null, sentences: [], sameInAnyOrder: null };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920 });
  page.on('pageerror', (e) => out.errors.push(e.message));
  // a damaged texture is only a WebGL warning, and the body then renders nearly black
  page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('WebGL:')) out.errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) out.errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
  await page.evaluate(() => window.__hf.buildReady.space);
  out.gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); });
  out.sentences = await page.evaluate(() => window.__space.sentences());
  out.sameInAnyOrder = await page.evaluate(async (a0, a1) => {
    const ts = Array.from({ length: 12 }, (_, i) => a0 + ((i + 0.5) * (a1 - a0)) / 12), a = [], b = [];
    for (const t of ts) a.push(await window.__space.hash(t));
    for (const t of [...ts].reverse()) b.unshift(await window.__space.hash(t));
    return a.join() === b.join();
  }, Number(from), Number(to));
} catch (e) { out.errors.push(String(e.message || e)); }
console.log(JSON.stringify(out));
await browser.close();
server.close();
```

**`space/fixtures/testcard/scenes/sc-00000001.js`**

```js
import { scene } from '../lib/director.js';

scene('sc-00000001', (k) => {
  k.stars();
  k.sunlight({ from: [4, 1.5, 3] });
  const mars = k.planet('mars', { radius: 1 });
  return {
    update(t, b) {
      mars.rotation.y = 0.35 * t;
      k.camera.position.set(k.lerp(-0.6, 0.4, k.ease(b(0))), 0.3, k.lerp(8, 6, k.ease(b(0))));
      k.camera.lookAt(0, -0.2, 0);
    },
  };
});
```

**`space/fixtures/testcard/scenes/sc-00000002.js`**

```js
import { scene } from '../lib/director.js';

scene('sc-00000002', (k) => {
  k.stars();
  k.sunlight({ from: [-4, 2, 4] });
  const earth = k.planet('earth', { radius: 1 });
  const moon = k.planet('moon', { radius: 0.2727 });      // 1737.4 km / 6371.0 km
  return {
    update(t, b) {
      earth.rotation.y = 0.3 * t;
      moon.rotation.y = 0.1 * t;
      moon.position.set(k.lerp(1.6, 0.95, k.ease(b(0))), 1.45, 0.4);
      k.camera.position.set(0, 0.3, k.lerp(8.5, 7.5, b(0)));
      k.camera.lookAt(0.2, 0.2, 0);
    },
  };
});
```

**`lib/data.js` of the test card, as `builder.py` must write it**

```js
export default {"timeline":{"workspace":"space","duration":6,"look":{"stars":0.5,"bloom":0.3},"scenes":[
{"id":"sc-00000001","order":1,"start":0,"end":3,"transition":"cut","scale":"single","subject":"mars","sentences":[{"id":"s01","start":0.3,"end":2.6}]},
{"id":"sc-00000002","order":2,"start":3,"end":6,"transition":"dip","scale":"sizes","subject":"earth","sentences":[{"id":"s02","start":3.2,"end":5.4}]}]},
"catalogue":{"mars":{"files":{"map":"2k_mars.jpg"},"radius_km":3389.5,"tilt_deg":25.2},"earth":{"files":{"map":"2k_earth_daymap.jpg"},"radius_km":6371.0084,"tilt_deg":23.4},"moon":{"files":{"map":"2k_moon.jpg"},"radius_km":1737.4,"tilt_deg":6.7},"stars":{"files":{"map":"2k_stars_milky_way.jpg"}}}};
```

**`index.html` of the test card, as `builder.py` must write it (add the `<audio>` element of reference I)**

```html
<!doctype html>
<html lang="en" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1080px; height: 1920px; overflow: hidden; background: #000; }
#root { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
#gl { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
.word, .label, .tag { position: absolute; left: 60px; right: 60px; text-align: center; font-family: Inter, sans-serif; font-weight: 700; color: #fff; }
.word { bottom: 600px; font-size: 84px; line-height: 1.15; }
.label { top: 200px; font-size: 76px; line-height: 1.15; }
.tag { top: 340px; font-size: 34px; }
.word span, .label span, .tag span { display: inline-block; padding: 12px 36px; border-radius: 24px; background: #0b1020; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="6" data-width="1080" data-height="1920" data-no-timeline>
<canvas id="gl" width="1080" height="1920" data-layout-allow-overflow></canvas>
<div id="w0" class="clip word" data-start="0.3" data-duration="2.3" data-track-index="3" data-track-kind="captions"><span>This is Mars</span></div>
<div id="l0" class="clip label" data-start="3.2" data-duration="2.6" data-track-index="4" data-track-kind="graphics"><span>27% as wide</span></div>
<div id="t0" class="clip tag" data-start="3" data-duration="2.9" data-track-index="5" data-track-kind="graphics"><span>Sizes to scale, distance not</span></div>
</div>
<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}</script>
<script type="module">
import { start } from './lib/director.js';
import './scenes/sc-00000001.js';
import './scenes/sc-00000002.js';
window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady.space = start();
</script>
</body>
</html>
```
