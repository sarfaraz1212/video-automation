# Handoff (live; newest facts win)

Updated 08-Dec-2026 22:30 by the interactive session. Week usage was 83% at 22:00 (resets 09-Dec 20:29).

## Done (committed and pushed)
- Phases 0 to 11 (563 tests green: `python -I -X utf8 scripts\run_all_tests.py`).
- Phase 12 so far: tail fit for a voice that ends in silence; `prompts\process\build-and-render.md` rewritten.

## Running now
- Khyber test: `python -X utf8 -B n8n\scripts\video_agent.py 20261205-201146-hari-singh-nalwa-and-the-khyber-pass --approve` (log `pipeline\tmp\khyber-run.err`, result `khyber-run.json`). The old flat film to compare with: its `video\renders\*-scratch.mp4` of 05-Dec.

## Next, in this order (check `/usage` before each; one finished film beats three half ones)
1. Khyber sheet beside the old flat one.
2. Zorawar from its script: `pipeline\tmp\accept-zorawar\film` (real voice and words): `storyboard.py <film> --research pipeline\tmp\eval-zorawar\inputs\RESEARCH.md`, then `scene_agent.py <film>`, sheet beside v6.
3. New 2:30 film, "Maharaja Ranjit Singh and the capture of Multan" (form, Approve, scratch voice).
4. RESULT-one-go.md, STATE-one-go.md, create `one-go\auto\DONE.flag`.

## Waiting on Razz
- n8n workflow import (phase 11). Any upload / Drive delivery (`deliver_film.py --go`).
