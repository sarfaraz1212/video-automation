# Restore on another PC: chamkaur-sonnet-run

What this is: the paused Sonnet run of the Chamkaur reel (run id `20261208-234329-battle-of-chamkaur-1704-40-sikhs-against`), backed up on 09-Dec-2026.
It holds the findings database and the run folder (brief, research, approved script, storyboard, cast). It does not hold n8n's own
database (that has the editor login and keys: log in again on the other PC) or anything that is made again (voice clips, renders, scene work).

## Everything else the project needs (`backup\project-data\`, 84 MB, no renders)
Same paths as in the project: copy the folder's contents over the project folder.
- `pipeline\runs\*`: all three runs (Zorawar, Khyber, Chamkaur) without renders, videos or work folders
- `pipeline\tmp\accept-zorawar` (Razz's real Zorawar voice clips and word times) and `eval-zorawar`
- `kit\assets\sfx\*` (sound effects; credits in `CREDITS.txt`; this replaces `fetch_sfx.py`)
- `logs\claude-usage.jsonl` (the proof rows of every Claude call)
Not in the backup, on purpose: renders and all video, `kit\node_modules` (`npm install` in `kit\`), the rest of `pipeline\tmp`,
`n8n\searxng\settings.yml` (holds a secret key: the install script makes a new one), `.env*`, n8n's own database.

## Put it back
1. `git clone` the repo to `E:\video automation` (or any path) and `git fetch origin backup/chamkaur-sonnet-run`.
2. `git checkout origin/backup/chamkaur-sonnet-run -- backup/chamkaur-sonnet-run` then copy:
   - `backup\chamkaur-sonnet-run\runs.db`  ->  `pipeline\runs.db` (if the other PC has runs of its own, do not overwrite: ask first)
   - `backup\chamkaur-sonnet-run\run\*`   ->  `pipeline\runs\20261208-234329-battle-of-chamkaur-1704-40-sikhs-against\`
3. `brief.json` (field `folder`) and `pipeline\runs.db` hold the old absolute path `E:\video automation\pipeline\runs\20261208-234329-battle-of-chamkaur-1704-40-sikhs-against`.
   If the project sits somewhere else on the other PC, change that path in both.
4. `video\kit.mjs` points at the kit by absolute path: delete it, the video agent writes it again.
5. n8n: import `n8n\video-pipeline.json` (workflow "Video pipeline"), start `n8n\start-n8n.cmd`, Docker Desktop up for SearXNG.
6. Findings page: `python -X utf8 n8n\scripts\gui_server.py --port 8765`, open the run, press "Approve this script" to carry on.
   The storyboard and cast are kept, so only the scenes onward are made. The voice is the local OmniVoice take
   (`python -I -X utf8 scripts\local_take.py <run dir>`, needs `E:\voice-lab` on that PC) or an ElevenLabs take.
7. `one-go\CHAMKAUR.md` has the form values, the rules and the progress log. Opus starts only after the Sonnet film is finished.
