# Plan: an interview step between research and script (grilling → to-spec, in the panel)

Status: built 2026-12-11 (steps 1–6 and the style guide). Not yet tried on a real run: start one from the panel and answer round 1. Step 0 (reference films) was done the same day.

## Context
Today the run goes research → script with no say from you about *how* the film looks or what it stresses. Later sessions (script writer, shot planner, scene writers, edit sessions) each guess on their own, so Gurus, Panj Pyare dress, flags and so on drift between scenes and videos.
The fix is an interview after research: Opus 5.5 grills you about the video (never technical), in rounds, in the panel. When the frontier is empty, the same session writes a short per-video spec. Every later session implements from that spec. Standing answers go into a channel style guide, so later videos ask less.

## How it is wired today (what I found)
- n8n `n8n/video-pipeline-admin.json`: Save brief → Research agent → Script agent → Video agent --approve (each one is `python scripts\X.py <run_id>`).
- **The pause pattern already exists:** `script_agent.run()` raises `WaitingForPicks` → exit 3 → the n8n execution stops. `bridge.sync` shows the step as *waiting* (`fact_picks.unpicked`). The panel's facts-card POSTs `/videos/{id}/facts` (`api/app.py` `pick_facts`), and with nothing left it calls `pipeline.continue_run` → webhook with `resume` → each agent skips what is done. **The interview copies this exactly.**
- `claude_cli.run()` (`scripts/claude_cli.py`) takes the one-session lock, has `model=`, runs with `--setting-sources project`, **so plugins/skills are not loaded** in pipeline sessions. The skill text must therefore be adapted into our own prompt file. It has no `--resume` yet.
- What the pipeline can make is already written down: `kit/REFERENCE.md` (the kit on one page, ~9k tokens), `prompts/library/LIBRARY.md` (figure library, ~1k), `prompts/style/style.md` (house look).
- Script approval stays automatic (bridge `STEPS` "approval").

## Design

### 0. Reference films: only Akali Phula Singh, Zorawar Singh, Hari Singh Nalwa v5 (user, 2026-12-11), as its own commit first
The prompts every writer reads (and the interviewer will read) still cite **Lakshmana vs Indrajit** and **Nalwa v6/v7**. About 30 lines in `prompts/` mention them: `style/style.md`, `style/text-and-framing.md`, `style/motion.md`, `story/script.md`, `story/respect.md`, `audio/voice.md`, `audio/sound.md`, `people/characters.md`, `animals/animals.md`, `buildings/places-and-props.md`, `process/*.md`, `weapons/weapons.md`, `INDEX.md`.
- Delete rules that exist only because of Lakshmana: §7 "mythology-specific places", the glowing-eyes/astra row in the style table, the vanara line, the Lakshmana voice settings, the Lakshmana hook example, and the "only Lakshmana drew" list in reusable-code.
- Rules that hold anyway (the Khanda drawn right, loudness fixes, the "no painted plates" lesson) stay. Their Lakshmana / Nalwa v7 citations go.
- `style.md` line 3 then names only Akali, Zorawar and Nalwa v5. The cast card's line "Nalwa v6/v7 are **not** this look" stays, because it's a warning against those cuts and not a reference to copy.
- Not touched: `prompts/refs/src/nalwa-generator-v5.mjs` (it is the v5 source; its comments mention the shared engine) and `backup/`.
- Save it as a feedback memory so it sticks.

### 1. Session: one Opus session, resumed every round
- `claude_cli.run(..., resume=None)` gets `--resume <session_id>` and returns `session_id` from the JSON (≈5 lines plus a test).
- Why resume: grilling keeps a design tree across rounds, and to-spec is "synthesise *the conversation*". Resume gives both for free. Between rounds no process runs and no lock is held. Each round costs only the new answers plus a cache read of the earlier context.
- Model: `model="claude-opus-5-5"`, effort medium (the global default).

### 2. `agents/interviewer.md`: the adapted skills (credited to mattpocock-skills 1.3.1)
- **grilling**, as written: design tree, rounds, frontier, numbered questions, a recommended answer for each, worded so "yes" accepts it. It decides how many rounds; it is done only when the frontier is empty and you confirm a shared understanding.
- **domain-modeling**, adapted: `docs/GLOSSARY.md` (names and spellings: Panj Pyare, Khanda, Nishan Sahib…) and `docs/decisions/NNNN-*.md` (ADR format, offered sparingly), written *as decisions settle*. "Cross-reference with code" becomes "cross-reference with the dossier": it challenges an answer the dossier contradicts.
- **Scope rules:** ask only about the video (story, which moments, how figures/Gurus/Panj Pyare look, flags, settings, maps, tone, what to avoid). Never ask anything technical. It looks up facts itself (dossier, raw sources) and never asks you for them.
- **Hidden capabilities:** read `kit/REFERENCE.md`, `prompts/library/LIBRARY.md` and `prompts/style/style.md` before round 1. Only offer options the kit can make, and never name files, blocks or code. No new summary file: those pages already are the summary.
- Read `prompts/style/channel-decisions.md` (the style guide) first, and don't ask what it already settles unless this video needs an exception.
- Round output: write `docs/interview/round-NN.json` = `{"questions":[{"n","title","question","recommended"}], "done": false}`. The last round is `{"done": true}` after your confirmation.
- **The final round always includes one question:** "Make these standing rules for the channel? (list)". A yes appends them to the style guide. You approve every channel rule, and no extra UI is needed.

### 3. to-spec, adapted (same resumed session, after `done`)
Writes `pipeline/runs/<id>/docs/SPEC.md`, kept **short (≤ ~1,200 words)** because every later session gets it inline. No issue tracker, no tickets, no testing seams. Template:
- The film in one paragraph · Moments, in order (numbered, what each shows) · Look (figures, Gurus, Panj Pyare, flags, settings, maps, transitions) · Tone and voice · Avoid · Decisions (links to docs/decisions) · Changes after the first cut (appended by edits, see 6).

### 4. `n8n/scripts/interview_agent.py` (new, beside script_agent)
`run(run_id)`:
1. `docs/SPEC.md` exists → return "already written" (resume-safe, as script_agent does).
2. Fact picks unpicked → exit 3 (the picks come first so the interview sees settled facts; reuse `fact_picks.unpicked`).
3. Last round has no answers → exit 3 with status "waiting for interview answers".
4. Otherwise run one Claude call: the first round with the full prompt, later rounds with `--resume` and "Answers to round N: Q1: yes (accepted: …) …". `done` → one more resumed call: "write the spec now".
- `db.set_stage`: "interviewing", then "spec written". Errors → `db.mark_stopped` (as script_agent does).
- n8n: insert the node "Interview agent" between Research agent and Script agent. Import with n8n **stopped** (`import:workflow` + `publish:workflow`).

### 5. API and panel
- `api/interview.py` (shaped like `api/facts.py`): `listing(run_id)` returns rounds, answers and whether it is waiting. `save(run_id, answers)` writes `round-NN.answers.json`.
- `api/app.py`: `GET/POST /videos/{id}/interview`. After saving, call `pipeline.continue_run` (copied from `pick_facts`).
- `api/bridge.py`: a new step `("interview", "Interview", "Opus asks about the story and the look; your answers become the video's spec")` between research and script. `STAGE_STEP`: "research done" / "interviewing" → interview, "spec written" → script. `waiting` is also true when the interview is waiting for answers.
- `admin/.../videos/_components/interview-card.tsx` (modelled on `facts-card.tsx`): the current round as numbered cards (title, question, ➡ recommended answer) with one textbox each. An empty box or "yes" accepts the recommendation. Earlier rounds are folded, there's one Send answers button, and the card shows once SPEC.md exists. Hook it into `videos/[id]/page.tsx` where facts-card is.

### 6. Everything after implements from the spec
A helper `spec_text(run_dir)` returns SPEC.md, or "" when there is none (old runs are unchanged). It is inlined as "The user's spec for this video (decided with them; it wins over your own taste, never over the facts or the kit's rules)" in:
- `n8n/scripts/script_agent.py` `build_prompt`
- the shot planner's prompt (`scripts/storyboard.py`)
- `scripts/scene_agent.py`, beside `notes_line`
- `scripts/edit_agent.py` `edit_prompt`
- **Edits append to it:** after each edit, `edit_agent` appends the note and its checklist result to "Changes after the first cut" in Python, with no Claude tokens. Later edits and re-renders keep what you asked for.

### Style guide (channel-wide)
`prompts/style/channel-decisions.md`, one line per standing decision with the video it came from. Only the interviewer writes to it, and only after your "yes" in the final round. It is listed in `prompts/INDEX.md`. Downstream sessions don't read it: the spec already carries it into each video.

## Skipped (say if you want them)
- A "That's enough, write the spec" button that ends the grilling early.
- A per-video switch to skip the interview (it always runs after research).
- A fallback if `--resume` fails (sessions stay on disk for 30 days, so it would only show as a stop in the panel).

## Files
New: `agents/interviewer.md`, `n8n/scripts/interview_agent.py`, `n8n/scripts/test_interview_agent.py`, `api/interview.py`, `admin/.../_components/interview-card.tsx`, `prompts/style/channel-decisions.md`.
Changed: `scripts/claude_cli.py` (resume), `n8n/video-pipeline-admin.json`, `api/app.py`, `api/bridge.py`, `api/test_api.py`, `videos/[id]/page.tsx`, `script_agent.py`, `storyboard.py`, `scene_agent.py`, `edit_agent.py` (+ their tests), `prompts/INDEX.md`.

## Verification
- Unit tests with the existing `VP_CLAUDE_CMD` stand-in: round 1 → exit 3, waiting. The answers file → the next call carries `--resume` and the answers. `done` → the spec call. SPEC exists → skip. Unpicked facts → exit 3 before any Claude call.
- `test_claude_cli`: `--resume` is in the args and `session_id` is parsed.
- API test: POST answers → file written → `continue_run` called (mocked). The bridge test shows the interview step as waiting.
- Prompt tests: SPEC text is in the script, scene and edit prompts when present and absent when not. The edit appends to SPEC.
- `npx tsc --noEmit` in admin. Then one real run in the panel: the interview pauses, round 1 shows, "yes" answers carry on, SPEC.md appears, and the script starts. No webhook test POSTs; start it from the panel.
- Cost to expect: one Opus session of ~40–60k context (the dossier and kit pages read once), then a cache read plus a few k per round. That is about one scene writer's worth of your 5-hour budget for the whole interview.
