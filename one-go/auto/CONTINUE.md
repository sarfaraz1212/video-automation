Continue the one-go pipeline task in this folder (E:\video automation). Razz is away: work on your own, ask nothing, wait for nobody.

Read first, in this order:
1. one-go\auto\HANDOFF.md (where the work stands and what is next; it is the truth when it differs from STATE)
2. STATE-one-go.md, then only the parts of TASK-one-go.md you need (grep; it is long)
3. one-go\GOTCHAS.md

Razz's rules:
- Tests first, one red/green slice at a time. Keep all tests green. Commit and push after every phase with the trailer: Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
- Install nothing on C:. No subagents. Films in E:\coding\shorts-github are read-only.
- R2 is off: delivery uses rclone to 'gdrive:YouTube Shorts/'. Upload NOTHING and import NOTHING into n8n: both need Razz's go. Record them as waiting.
- Many project files are CRLF; patches keep it. Files with Windows paths or Devanagari are written with Write/Edit or Python, never shell heredocs.
- Run the full vision calibration again only if the vision items or the review prompt change (about 2.6 USD a run).
- Audio is checked with ffprobe/Whisper, never played. Scratch-voice renders end in -scratch.mp4.
- Victory is written फ़तेह. Every battle is seen (a campaign-map battle is fought on the map; a set-piece gets a ground fight). Approved cast is reused (Hari Singh Nalwa = the Nalwa v5 look). Films must match Akali v9 / Zorawar v6 depth: flat, empty pictures were rejected.
- Be honest in RESULT-one-go.md about anything incomplete. Keep messages to Razz short and plain.

Working unattended:
- This session ends when you stop answering, and background tasks die with it: run long commands in the FOREGROUND with a long timeout (up to 7200000 ms).
- Usage: run in the PowerShell tool (not Bash) `& 'C:\Users\admin\.local\bin\claude.exe' -p '/usage'` between big steps and before any long Claude run. The Pro plan is small: pipeline Claude calls (storyboard, scene writers, vision) spend the same limit.
- After EVERY finished step, update one-go\auto\HANDOFF.md (what is done, what is next, exact commands). A session can be cut off at any moment.
- When the current window reaches 88% or the week reaches 95%: finish the step you are on only if it is minutes, update HANDOFF.md, commit and push, then stop. A new session is started automatically at the reset.
- When phases 8 to 12 are finished (or what is left needs Razz), write RESULT-one-go.md, commit, push, and create the file one-go\auto\DONE.flag.
