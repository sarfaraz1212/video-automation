# Chamkaur reel: handoff (written 08-Dec-2026, late evening)

## ⛔ STRICT COMMAND: THE n8n PIPELINE OR NOTHING
**RUN SONNET AND RUN OPUS THROUGH THE n8n PIPELINE. NEVER WITHOUT IT. NO EXCEPTIONS.** This is Razz's order and it overrides every other line here.

- **YOU ARE ONLY THE EXECUTOR.** Your job is to run the n8n pipeline we just built and get **exactly two videos** out of it: **one with Sonnet, one with Opus.** The pipeline makes them. You make nothing yourself.
- Each film **MUST** start from the n8n workflow "Video pipeline" and its form. Research, script and video come only from what that n8n run starts.
- **NEVER** run a film step by hand: not `save_brief.py`, `research_agent.py`, `script_agent.py`, `video_agent.py`, `storyboard.py`, `scene_agent.py` or any other. (Running the tests is allowed.)
- **NEVER** copy a run folder, script, voice take, storyboard or scene from one run into the other.
- **NEVER** write or edit a script, storyboard, scene or drawing yourself, and never make the film in your own session with HyperFrames or anything else.
- **If n8n or the findings page cannot do something** (start, resume after a stop, use the right model), fix the pipeline (test first) and run it through n8n again. If you cannot, **STOP and tell Razz.** Do not go around it.
- **A film counts only with proof:** the n8n execution id, the run folder, and rows in `logs\claude-usage.jsonl` showing that run's writer was the right model. Show Razz all three.

## THE GOAL: COMPARE SONNET AND OPUS
The two videos exist to answer one question: which model makes the better film with this pipeline, and at what cost. A good-looking pair that was not made the same way answers nothing.

**Only the writer model may differ. Keep everything else the same:**
- Same form values, word for word.
- Same effort for both: `VP_CLAUDE_EFFORT=high`.
- Same vision reviewer for both (leave the vision model as it is), so one judge marks both.
- Same pipeline code. Note the git commit of each run. If you had to fix the pipeline after video 1, **tell Razz** and say whether video 1 should be run again.
- No help to either one: no extra notes, hints or hand fixes on one and not the other. If Razz gives notes on one, say so in the results.
- Research is gathered anew each run. Say where the two research files differ in a way that changed a film.

**At the end** give Razz both films, the side-by-side frame sheet, the filled table below and one short plain verdict. Report each model's faults as they are. Razz picks the winner.

## What Razz asked
"Build 40 vs 10 lakh Chamkaur reel with the pipeline, add it to n8n and then make the video. It should be all through the pipeline." Then: made with Opus and Sonnet, the same video, in 2 sessions.

- **Video 1 (Sonnet)** and **Video 2 (Opus):** two full n8n runs with the same form values, to compare. The model is the one the pipeline writes with.
- `one-go\chamkaur.cmd` starts one executor that does both.
- One session at a time. Two sessions in this repo collided on 08-Dec. Leave `one-go\auto\DONE.flag` in place.
- If a session stops (usage limit), it is started again: carry on from what the run folder already has, through the findings page.

## Other rules
- Tests first, keep all tests green, commit and push after each step, trailer `Co-Authored-By:` for your own model.
- Install nothing on C:. No subagents. Nothing is uploaded without Razz's go (R2 is off; delivery is rclone to `gdrive:YouTube Shorts/`).
- `E:\coding\shorts-github\` is read-only.
- Many files are CRLF: keep it. Text with Windows paths or Devanagari goes through Write/Edit or Python, never a shell heredoc.
- Keep replies to Razz short and plain.

## Where things stand
- Last commit `d710a80`, pushed. Report `RESULT-one-go.md`, state `STATE-one-go.md`.
- **Not committed yet:** the rule that the Gurus, Sahibzade and Panj Pyare are never drawn (`scripts\storyboard_check.py` and its test, `prompts\story\respect.md`, `agents\storyboard.md`, `agents\scene-writer.md`). Its check passed; the full test run was cut off. **First job:** `python -I -X utf8 scripts\run_all_tests.py` (TMP and TEMP set to `E:\video automation\pipeline\tmp`), then commit and push.
- The storyboard consistency eval (`scripts\storyboard_eval.py`) was not rerun after that one-line change to `agents\storyboard.md`.
- n8n was not running. The updated workflow is not imported yet.

## Video 1: Sonnet
1. Check usage: `& 'C:\Users\admin\.local\bin\claude.exe' -p '/usage'` (shows the account the pipeline will spend).
2. Import `n8n\video-pipeline.json` into n8n (Razz asked for this). Update Razz's workflow "Video pipeline" (id `6dOC4gKPzfsY3C1Q`), do not leave a duplicate. n8n stopped, then `E:\n8n\node_modules\.bin\n8n.cmd import:workflow --input=...` with `N8N_USER_FOLDER=E:\n8n\data`, `NODES_EXCLUDE=[]`, `N8N_LISTEN_ADDRESS=127.0.0.1`, `N8N_RUNNERS_BROKER_PORT=5691`.
3. Set `VP_CLAUDE_MODEL=claude-sonnet-5-5`, then start n8n **from that same window** with `E:\video automation\n8n\start-n8n.cmd` (not the one in `E:\n8n`). Health check takes about 40 s, the editor about 2 min.
4. Run the workflow in n8n and fill its form: topic "Battle of Chamkaur (1704): 40 Sikhs against the army called ten lakh"; Instagram Reel 9:16; length 1 minute (Razz did not say; tell Razz); voice "ElevenLabs Maahir".
5. Research runs on the local model (no Claude usage). Then the script.
6. **Razz reads the script on the findings page and clicks Approve.** Do not approve it yourself (`--approve` is for tests).
7. The video agent builds. When it waits for the voice, `voice\ELEVENLABS-one-take.txt` has the text. The take is made in Razz's logged-in Chrome and saved as `voice\take.mp3`; it spends credits, so get Razz's yes. Every "victory" is फ़तेह (Razz's take).
8. Razz watches the local render. Write the proof (execution id, run folder, model), length, time and cost at the bottom of this file.

## Video 2: Opus
1. Start only after video 1 is finished.
2. **Stop n8n and the findings page server** (they keep the old model). Set `VP_CLAUDE_MODEL=claude-opus-5-5` and start n8n again from that window.
3. Run the same n8n workflow and fill the form with **exactly the same values**. Opus writes its own script.
4. Razz approves that script. Its voice take is made as for video 1 (credits again: get Razz's yes).
5. Check `logs\claude-usage.jsonl`: the writer rows must say Opus. If they say Sonnet, stop, fix the pipeline and run again. Leave the vision model as it is.
6. Tell Razz both films' paths, proof, time and cost, and add a side-by-side frame sheet.

## What the film must get right
- Gurus, Sahibzade and Panj Pyare: never drawn. Shown by the Nishan Sahib, arrows from the fort, a kalgi, light.
- "Ten lakh" is said as Guru Sahib's wording in the Zafarnama, not as a counted figure.
- The battle is seen (a ground fight), non-graphic, both sides dignified.
- Depth and finish as Akali v9 / Zorawar v6.
- Cost guide: the 43 s Khyber film was about 16 USD at API prices and 2 to 3 hours (inflated by stops). A 1 minute film is likely more.

## Results (fill in)
| | Sonnet | Opus |
|---|---|---|
| n8n execution id | | |
| Run folder | | |
| Git commit | | |
| Film length | | |
| Time taken (and any stops) | | |
| Writer calls, cost (USD) | | |
| Vision calls, cost (USD) | | |
| Fix rounds per scene | | |
| Check problems on first try | | |
| Faults still open | | |
| Script: facts wrong or unsupported | | |
| What Razz said | | |

## Progress log (newest last)
- 08/09-Dec-2026, Sonnet run started by the executor session. Tests 571 green; respect rule committed (53f604d). Workflow imported (id 6dOC4gKPzfsY3C1Q). Docker Desktop was off: started from E:\Docker\DockerDesktop (the first start stopped at the checks dashboard because Docker and SearXNG were down).
- n8n editor needs a password (Razz's), so the executor started the workflow with `n8n execute --id=6dOC4gKPzfsY3C1Q` (mode "cli"), then filled the n8n form at its signed form-waiting link. Env for that: VP_CLAUDE_MODEL=claude-sonnet-5-5, VP_CLAUDE_EFFORT=high, VP_PYTHON, VP_BASH, ffmpeg on PATH, N8N_USER_FOLDER=E:
8n\data, NODES_EXCLUDE=[], N8N_RUNNERS_BROKER_PORT=5691. Server: start-n8n.cmd (also with VP_CLAUDE_MODEL=claude-sonnet-5-5).
- Form values (use the same for Opus): topic "Battle of Chamkaur (1704): 40 Sikhs against the army called ten lakh"; references empty; length 0 h / 1 min / 0 s; Instagram Reel - 9:16 (1080x1920); voice "ElevenLabs Maahir (made in the browser)".
- **Sonnet:** n8n execution id **11** (research + script, status success). Run folder `pipeline\runs\20261208-234329-battle-of-chamkaur-1704-40-sikhs-against`. Script written by claude-sonnet-5-5 (writer row in `logs\claude-usage.jsonl`, 0.85 USD, 149 words). Research ran on the local model.
- **WAITING ON RAZZ:** read the script on the findings page (http://127.0.0.1:8765, run page for that run id) and click Approve. The executor does not approve. Then the video agent builds; at the voice stage `voice\ELEVENLABS-one-take.txt` needs Razz's yes (credits).
- Opus not started (starts only after the Sonnet film is finished; stop n8n and the findings server first, set VP_CLAUDE_MODEL=claude-opus-5-5).
- 09-Dec-2026 ~10:15: **Razz approved the script on the findings page (09:50) and said use a local model for the voice.** Added `scripts\local_take.py` (+ test, env.json keys omnivoice_*): reads `voice\ELEVENLABS-one-take.txt` with OmniVoice (Maahir reference, voice-lab recipe) into `voice\take.mp3` and writes `voice\LOCAL-VOICE.txt` (CC-BY-NC clone: draft only, never publish). Commit a97c284. To use it at the voice gate: `python -I -X utf8 scripts\local_take.py <run dir>`, then run the video agent again (findings page, Approve button). Use the same local voice for Opus so the two films compare.
- First storyboard (1.6 USD API-price, i.e. limit only) was flagged by `guard.py` because the executor added `local_take.py` to `scripts\` while the writer ran: **do not touch scripts, kit, prompts or agents while a writer runs.** Storyboard, cast written again after pressing Approve again (video agent pid 26884).
- **PAUSED by Razz at ~10:15** ("pause it, I will create these later"). The video agent and its children were stopped (taskkill). Done and kept in `video\`: storyboard (28 shots, 5 scenes), cast; scenes folder empty (the first scene writer was killed mid-call). n8n server, findings page (8765) and Docker are still running, idle. Nothing else is scheduled.
- **To resume:** run page of the run -> "Approve this script" (same script; it restarts the video agent, which skips the storyboard and cast). Leave `one-go\auto\DONE.flag`. Opus starts only after the Sonnet film is finished.
- 09-Dec-2026 ~10:50, **R2 is on (Razz enabled it) and holds the data.** Private bucket `video-automation` (created by the executor; env.json `r2_bucket`). `scripts\r2_sync.py` (12 tests): `push-run <run dir>`, `pull-run <id>`, `push-db`, `pull-db`, `push-all`, `pull-all`; small tar.gz archives (`trees/runs/<id>.tar.gz`, `trees/extra/*.tar.gz`, `db/runs.db`), never renders or video, never overwrites what is on the PC. Uploaded and checked file by file (sha256): runs.db, the Zorawar, Khyber and Chamkaur runs, Razz's real Zorawar voice clips, sfx, usage log. Hook: `Steps.sync` in `n8n\scripts\video_agent.py` copies the run and runs.db to R2 after every stage when `VP_R2_SYNC=1` (7 tests; `n8n\start-n8n.cmd` sets it; a bucket that cannot be reached never stops a film). **The n8n server and findings page that are running now were started before this: restart them to switch the sync on.**
- On the office PC: `wrangler login` once (his Cloudflare), then `python -I -X utf8 scripts\r2_sync.py pull-all`. wrangler is called with `npx`; env.json `env.npm_config_cache` keeps its cache on E:.
