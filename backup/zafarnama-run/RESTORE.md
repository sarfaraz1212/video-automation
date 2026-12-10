# Restore on another PC: zafarnama-run

The Guru Gobind Singh / Zafarnama reel, run id `20261209-220500-guru-gobind-singh-ji`. Snapshot taken 10-Dec-2026 at about 11:05.
**The run was still working when this was taken.** `video_agent.py` was resumed at 11:03, and a Claude session was fixing
`scenes/end.mjs`. Files written after that are not in here.

## Where the run stood at the snapshot
- **Done:** research (16 sources), script (411 words, approved), storyboard (85 shots in 8 scenes), scratch voice (edge-tts, for timing only).
- **Scenes:** guru, oath, sarsa and chamkaur were clean (0 build problems, 0 vision fails).
  - hook, sirhind and zafarnama fail only on timing: `kit/build.mjs:61` says `n01_hook does not fit hook (11.033s)`,
    `n06_sirhind ... (21.2s)` and `n07_zafarnama ... (44.167s)`. The film total is 202 s.
  - end was cut off twice by the 5-hour Claude limit, and was being fixed at the snapshot.
- **Not started:** the whole-film build, the film vision check, the draft render, self-review on a real build, the real voice and the
  final film. There is no music step in the pipeline; the sound effects are placed by the scenes.
- **Database:** `runs.db` says `self-review passed`, but that review ran after a crashed build, so the film is not ready.
- **`status.json` is stale:** it says `research done`.

## What is in this folder
- `runs.db`: the findings database (runs, events, sources, facts, artifacts) for all runs on this PC.
- `run/`: the run folder, text only:
  - `brief.json`, `status.json`, `resumed.at`, `research/`, `script/`
  - `video/storyboard.json`, `film.json`, `scenes/*.mjs`, `new/*.mjs` (+ tests), `narration/` (`lines.json`, `words.json`), `review/`, `draft-done.json`
  - `video/work/<scene>/report.json`, `scene.json`, `asked.json`, `review-*.json`
    - With these, `scene_agent --keep` skips a clean scene instead of building, looking at and fixing it again.
- **Not in here, on purpose:**
  - voice clips, `takes/fateh.mp3`, stills, `work/*/project` builds, renders
  - `video/kit.mjs` (it points at the kit by absolute path, and the agent writes it again)
  - `video-agent.lock`
  - `logs/claude-usage.jsonl`
  - n8n's own database
  - `one-go/auto/DONE.flag` and `pipeline/watchdog.json` (machine state of the home PC)

## Put it back
1. `git fetch origin backup/zafarnama-run` and `git checkout backup/zafarnama-run`.
   This branch also holds the uncommitted code of 10-Dec and `TASK-shot-groups-and-library.md`.
2. Copy `backup\zafarnama-run\run\*` to `pipeline\runs\20261209-220500-guru-gobind-singh-ji\`.
3. Copy `backup\zafarnama-run\runs.db` to `pipeline\runs.db`.
   **If the other PC has runs of its own, do not overwrite:** ask first, or copy only this run's rows.
4. `brief.json` (field `folder`) and `runs.db` (`runs.folder`) hold the absolute path
   `E:\video automation\pipeline\runs\20261209-220500-guru-gobind-singh-ji`. If the project sits elsewhere, change it in both.
5. Voice:
   - `video_agent.py` makes the scratch voice again when `video\voice\<line>.mp3` is missing (`scratch_voice()`, edge-tts, needs the internet).
   - A new scratch clip can differ a little in length from the old one. The agent re-times when needed (`_needs_timing`). Not tested on a fresh folder.
6. The rest of the setup, as on the home PC:
   - Docker Desktop (Ollama container `vp-ollama` on :11435, SearXNG)
   - n8n with `n8n\video-pipeline-admin.json` imported
   - `npx wrangler login` for D1
   - `npm install` in `kit\`
   - `env.json` paths for node, ffmpeg and chrome on that PC
   - Vision is local now (`VP_VISION_OLLAMA=1` in `env.json`): the model `qwen3.5-9b:q4_k_m` must be pulled in Ollama.
7. Before resuming, fix the timing of hook, sirhind and zafarnama (C1 in `TASK-shot-groups-and-library.md`).
   Otherwise the build crashes again, and the fix rounds spend Claude usage on a problem the scene code cannot solve.
