# Handoff (live; newest facts win)

Updated 08-Dec-2026 10:40, by the interactive session (VS Code). Week usage 67% (resets 09-Dec 20:30), window 44% (resets 15:00).

## Done
- Phases 0 to 7: committed and pushed (HEAD 06c1a19).
- Phase 8, built and green, NOT yet committed: scripts\draft_words.py (14 tests), storyboard_check.py (45), storyboard.py + storyboard_eval.py + guard.py (13), agents\storyboard.md, agents\examples\.
  `ledger.py check --strict` misses only the phase 10 files (deliver_film.py, note.py).

## Running now
- The real consistency eval (started 10:23): report in pipeline\tmp\eval-zorawar\out\CONSISTENCY.md, log pipeline\tmp\eval-zorawar\eval.log.
  Rerun: `python -I -X utf8 scripts\storyboard_eval.py pipeline\tmp\eval-zorawar\film --out pipeline\tmp\eval-zorawar\out --research pipeline\tmp\eval-zorawar\inputs\RESEARCH.md`
  Do not edit kit\, prompts\, agents\ or scripts\ while it runs (its guard would blame the writer).

## Next, in this order (cheap work first, Claude-heavy runs last)
1. Phase 8: read CONSISTENCY.md; fix prompt or check if it failed; add `--strict-mcp-config` and `--disable-slash-commands` to claude_cli.command (test first: saves ~29k tokens a call); run_all_tests; STATE row; commit and push.
2. Phase 9: drafts (untested) are in pipeline\tmp\p9\: scene_agent.py, self_review.py, test_scene_agent.py -> scripts\; stills.mjs -> kit\; shim.mjs -> kit\tools\; scene-writer.md, cast-writer.md -> agents\.
   Still to do: kit\build.mjs `--only <ids>` (BUILD_DATA.partial; haze from ORDER neighbours; depth-bar skips film totals and first-frame skips when partial); export `standalone` from kit\probe.mjs; draft_words.silence(film_dir, words, cfg) (clips for lines with no voice, never a real take); kit tests.
   Done-when: a scene seeded with three faults (flag off the edge, fort lifted 40 px, 0.8 s crossfade) is fixed by the loop alone (use `--only wazir --keep`), and SELF-REVIEW.md exists for the test film.
3. Phase 10: scripts\where.py, note.py, deliver_film.py (TASK section 10; v6 text: E:\coding\shorts-github\zorawar-singh\DELIVERY-v6.md; CC BY files are sfx for clash and thud, see kit\assets\sfx\CREDITS.txt).
4. Phase 11: TASK section 11. n8n import is a gate: leave it for Razz.
5. Phase 12: Zorawar from script, then "Maharaja Ranjit Singh and the capture of Multan" with scratch voice, then the Khyber rerun. These spend the most limit: check usage first, and prefer one finished film over three half ones.

## Waiting on Razz
- n8n workflow import (phase 11). Any upload.
