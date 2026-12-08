# Handoff (live; newest facts win)

Updated 08-Dec-2026 15:30 by the unattended session. Week usage 74% (resets 09-Dec 20:29), window 0% at 15:10.
The older text of this file (written 10:40) was stale: phases 9 and 10 were finished and committed after it.

## Done (all committed and pushed; HEAD 96434d3; 552 tests green: `python -I -X utf8 scripts\run_all_tests.py`)
- Phases 0 to 10.
- Phase 11 step 1: `n8n\scripts\video_agent.py` runs storyboard -> scene loop -> whole film; stages `storyboard ready`, `scenes built`, `self-review passed|self-review: N open`, `waiting for voice`, `film ready`; ElevenLabs briefs write the one-take text and wait for `voice\take.mp3`; `scripts\cut_take.py` cuts the take into lines. Form option renamed "Scratch voice" (save_brief maps old OmniVoice briefs). `n8n\video-pipeline.json` has the renamed option (NOT imported into n8n: gate).

## Open
- Phase 8 eval: PASSED 08-Dec 16:00 (80 %, modes match). Nothing else open before phase 12.

## Next, in this order
1. (Phase 11 done 08-Dec 16:00: gui_server Approve/notes/Go, make_video moved to pipeline\old; only the n8n import waits for Razz.)
2. Phase 12 (Zorawar from script, then a new 2:30 film with scratch voice, then the Khyber rerun). Check `/usage` before each; one finished film beats three half ones.
3. At the end: re-sync prompts\process\build-and-render.md, write RESULT-one-go.md, create one-go\auto\DONE.flag.

## Waiting on Razz
- n8n workflow import (phase 11). Any upload / Drive delivery (`deliver_film.py --go`).
