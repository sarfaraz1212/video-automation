# Step 8: trial on chamkaur (spends Claude usage)

**Start only after the user types "go".** Before that, tell the user the plan below and its likely cost: up to about 7 USD per variant
(the baseline cost of this scene is 6.79 USD).

Chamkaur is the trial scene: clean at baseline (0 problems, 0 vision fails), 12 shots, a battle, 6.79 USD and about 38 minutes
(`tasks/shot-groups/baseline.md`). Its voice fits its slot, so step 5 does not stop it.

## Before any variant
- `kit/shots/index.json` has no `chamkaur` entry, so no variant copies the scene's own finished shots. Stop if it has one.
- `kit/API.md` is not stale: `blocks.py check` is green.

## Setup, for each variant X in a, b, c
1. Copy `pipeline/tmp/promote-zafarnama` to `pipeline/tmp/trial-X`.
2. In the copy:
   - delete `scenes/chamkaur.mjs`, `scenes/chamkaur/`, `new/chamkaur*.mjs` and `work/chamkaur/`
   - set `film.json` `id` to `trial-X`, so the usage log labels each variant apart
3. Run `scene_agent.setup(copy)`.
4. Run the scene alone, with no render:
   `python -I -X utf8 scripts/scene_agent.py pipeline/tmp/trial-X --only chamkaur --rounds 3`
   - with `--only`, `main()` skips the whole-film step
   - set the env of each variant in the shell before the command

| Variant | Env | What it measures |
|---|---|---|
| a | (none) | Part A alone: the step 4 prompts on the old one-call path |
| b | `VP_SHOT_GROUPS=1` | Part A + Part B |
| c | `VP_SHOT_GROUPS=1` `VP_CLAUDE_EFFORT=medium` | b with medium thinking |

Run a, report, then ask before b; the same before c. One variant per go.

## Measure (local; no Claude)
- **From `logs/claude-usage.jsonl`, the calls whose label contains `trial-X`:**
  - USD
  - cache-read, output and thinking tokens
  - calls
  - wall time (the sum of `seconds`)
  - **The cache check:** `cache_creation_input_tokens` of the first writer call against the later ones. The later calls should
    create far less, because the system file is read from cache. If they do not, say so in PROGRESS: the system-file saving did not happen.
- **Copying:** for each written shot, the `nearest` (or `nearest.json`) shot it was given, and whether its code starts from it.
  Compare the first `layers` lines by eye; a yes/no per shot is enough.
- **From `pipeline/tmp/trial-X/work/chamkaur/report.json`:** problems and fails left.
- **New drawings:** exports in `new/chamkaur*.mjs`.
- **Look:** a contact sheet of the stills with `scene_agent.sheets(stills, folder, out)`, put in `pipeline/tmp/trial-X/review/`, for the user to compare with the baseline stills.

Add a table to PROGRESS with the baseline row (6.79 USD) and one row per variant.

## Accept when
- cost is at most 60 % of the baseline
- 0 problems, and vision fails no more than the baseline
- the user approves the look on the contact sheets

The user decides; record the verdict in PROGRESS.

If b is accepted but looks weaker, try b with the worked example read every time (group-writer input 4 without "Only when `nearest`
is empty") before anything else. Ask the user first.

After the user's verdict, add `"chamkaur"` to the `scenes` of the zafarnama source in `kit/shots/sources.json`, run
`shot_library.py build`, and commit. The trial is over, so its scene can serve later films.
