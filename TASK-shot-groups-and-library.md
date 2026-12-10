# Task: block library and shot-group scenes

**Built by:** Claude Sonnet 5.5, effort medium. Read this file whole at the start of every session, then read only the step file you are on.

## Goal

The scene step is 83 % of a film's Claude cost (34.87 of 42.23 USD on the last run). Bring it to half or less, with the same build and
vision results, in two parts:

- **Part A, the library** (steps 1-4): find blocks with a search instead of reading the whole catalogue, and **promote** every new drawing
  that passed into the kit, so later scenes and films import it.
- **Part B, shot groups** (steps 5-7c): write each scene in calls of 2-4 shots, one after another. Each call gets a small **slice** of
  context, and a **handoff** written by a script (not a model) carries the end state of one group to the next.

The trial (step 8) measures the result against `tasks/shot-groups/baseline.md`.

## Words used in every step

| Word | Meaning |
|---|---|
| block | an export of the kit listed in `kit/blocks.json`, with a card section in `kit/blocks/<group>.md` |
| promote | copy a film's new drawing into `kit/lib/promoted/` and the catalogue, status `pending approval` |
| gate | the conditions a drawing must meet before it is promoted (step 2) |
| group | 2-4 consecutive shots of one scene, written by one Claude call |
| part | the file one group's call writes: `scenes/<sid>/<gid>.mjs` |
| assembler | `scenes/<sid>.mjs`, written by `scene_agent`, calling the parts in order |
| stub | a placeholder shot for a group not written yet |
| slice | `work/<sid>/<gid>/group.json`, the only scene context a group call gets |
| handoff | `work/<sid>/<gid>/handoff.json`, the end state of a group, given to the next |
| stand-in | the fake Claude program tests use through `VP_CLAUDE_CMD` (see `scripts/test_scene_agent.py`, `STANDIN`) |

## Rules for every step

1. **Branch.** Work on `feat/shot-groups`.
   - If it does not exist, run `git switch -c feat/shot-groups backup/zafarnama-run`.
   - Commit at the end of each step with the message `shot-groups step <N>: <what>`, then `git push -u origin feat/shot-groups`.
   - `main` gets no commits.
2. **Claude usage: tests only.** Every step except 8 runs on the local machine, and the writer path runs only under the stand-in.
   - These commands call Claude for real: `scripts/scene_agent.py`, `scripts/storyboard.py` or `scripts/deliver_film.py` on a real film
     folder; `n8n/scripts/video_agent.py`; `n8n/scripts/script_agent.py`; the n8n `make-video` webhook; the admin panel's Make video or Continue.
   - They run only in step 8, after the user types "go".
3. **Run data is read-only.** `pipeline/runs/` and `pipeline/runs.db`: read from them and copy out of them, nothing else. A run may be
   live; `video-agent.lock` in its folder or a `video_agent.py` process means it is.
4. **Python.** Run scripts as `python -I -X utf8 <script>`. Use the standard library and Pillow only, and install nothing.
5. **Files.** The edited files use CRLF line endings: keep them. Write docstrings and comments like the codebase does: plain sentences
   saying what a function does and why.
6. **Tests.**
   - Write `unittest` files named `scripts/test_<name>.py`, runnable alone from the project root. `scripts/run_all_tests.py` finds them by name.
   - Before step 1, run `python -I -X utf8 scripts/run_all_tests.py --quick` and write the counts in `tasks/shot-groups/PROGRESS.md`.
   - Every step ends with the quick suite as green as that baseline.
   - Steps that change `kit/` also run the full suite (no `--quick`).
7. **Stop and ask the user** when:
   - a test that was green at baseline goes red for a reason outside your step
   - this brief contradicts the code
   - a step seems to need a real Claude call
   - a step's own stop rule fires
8. **Progress.** At the end of each step, add a row to `tasks/shot-groups/PROGRESS.md`: date, step, test counts, what changed, anything left over.

## Steps

Read the step file when you start that step.

| Step | File | Builds | Done when |
|---|---|---|---|
| 1 | `tasks/shot-groups/01-block-search.md` | `scripts/block_search.py`, `kit/blocks/synonyms.json` | its tests green; `block_search.py "lamp"` lists `lamp` first |
| 2 | `tasks/shot-groups/02-rescan-and-promote-report.md` | catalogue rescan; `scripts/promote_blocks.py report` | `blocks.py check` all green; report lists every export of the run's `new/` files with its gate result |
| 3 | `tasks/shot-groups/03-promote-apply.md` | `promote_blocks.py apply` / `approve`; backfill of 4 clean scenes | check green, shim exports the promoted names, full suite green; user has the approval list |
| 4 | `tasks/shot-groups/04-prompts-use-library.md` | scene and storyboard prompts search instead of reading `blocks.json` | prompt tests green; a real chamkaur prompt carries the search command |
| 5 | `tasks/shot-groups/05-timing-fit.md` | `kit/tools/fit.mjs`; scenes stop before writing when a clip does not fit | tests green; fit on the run lists the 3 lines that crash |
| 6 | `tasks/shot-groups/06-limit-stop-guard-sequential.md` | `claude_cli.LimitReached`; clean stop; guard per call; `jobs=1` | stand-in tests of a 429 green |
| 7a | `tasks/shot-groups/07a-groups-assembler-stubs.md` | `scripts/shot_groups.py`: groups, assembler, stubs, stub filter | stub-only calibration test green; full suite green |
| 7b | `tasks/shot-groups/07b-slice-and-handoff.md` | slice and handoff files | tests green; a slice is 25 KB or less |
| 7c | `tasks/shot-groups/07c-group-loop.md` | `agents/group-writer.md`; group loop in `scene_agent`; progress events | stand-in tests: write, resume after 429, final build without stubs |
| 8 | `tasks/shot-groups/08-trial.md` | trial on a copy of chamkaur (**spends Claude usage: user says go**) | numbers in PROGRESS.md; user's verdict |
| 9 | `tasks/shot-groups/09-switch-on.md` | flags on in `env.json` | the user agreed in step 8 |
