# STATE: one-go pipeline (resume here)

Resume: `claude --model claude-sonnet-5-5 --effort high "Read TASK-one-go.md and complete it. Read STATE-one-go.md if it exists to resume. Write the report to RESULT-one-go.md and the handoff to STATE-one-go.md"`

Updated: 06-Dec-2026 (session 1)

## Where I am
- **Phase 0: DONE.**
- **Next: phase 1** (the style kit, proved by the golden Zorawar v6 rebuild).

## Phase log
| Phase | Result |
|---|---|
| 0 | Repo https://github.com/sarfaraz1212/video-automation (private, branch main, pushed). `env.json` + `scripts\envcfg.py` + `scripts\preflight.py`; preflight prints all OK. HyperFrames 0.9.37 pinned in `kit\package.json`, installed in `kit\node_modules` (npm cache on E:). |

## Test counts
- Baseline 06-Dec: 11 files in `n8n\scripts\`, **107 tests, all pass** (db 7, find_sources 9, gui_server 5, library 15, open_findings 1, research_agent 24, research_db 7, run_all 5, save_brief 10, script_agent 11, video_agent 13).
- New: `scripts\test_preflight.py` 9 tests, pass. Run from `E:\video automation`: `python -I -X utf8 scripts\test_preflight.py`.

## Decisions and deviations (so the next session does not redo them)
- `.gitignore` is GOTCHAS' list plus `n8n/searxng/settings.yml` (it holds a local `secret_key`), `n8n/logs/`, `n8n/downloads/`. `**/assets/sfx/` became `**/assets/sfx/*.*` with `!CREDITS.txt` so the credits file can be committed.
- `.gitattributes` is `* -text`: no line-ending conversion, so the golden byte-identical tests are exact.
- Chrome for the probe: HyperFrames' own headless shell already sits in `C:\Users\admin\.cache\hyperframes\chrome\...` (installed before this task, a cache). `env.json` points at it. Nothing new was installed on C:.
- New top-level tests live in `scripts\test_*.py` (run from `E:\video automation`); the old n8n tests stay in `n8n\scripts\`.
- Bash tool resets its cwd each call: use absolute paths, and `cd` inside each command.

## Gates hit (waiting on Razz)
- none yet. Known: R2 is off (Cloudflare 10042) so delivery uses rclone to `gdrive:YouTube Shorts/`; n8n import (phase 11) needs his go.

## Open questions
- none.
