# Space Videos: build state

## Done
- Task 0. three 0.188.0 in space/. Probes through claude_cli.run (Claude Code 2.1.341): claude-opus-5-6 xhigh replied "ok", claude-sonnet-5-6 medium replied "ok". No update needed.
- Task 1. `python -X utf8 -m space.video testcard` -> pipeline/runs/space-testcard/video/renders/final.mp4: 1080x1920, 30 fps, 6.000 s, one video and one audio stream; two renders gave identical framemd5 (4 workers); render_jobs rows workspace "space" succeeded; hyperframes check: 0 errors, 1 warning. Tests: test_space_builder, test_space_render, test_space_timeline.
- Task 2. catalogue.json (11 surfaces, 5 NASA models, sizes and SHA-256), bodies.json (read once from the four NASA/JPL pages), `python -X utf8 -m space.assets fetch`: 20 files present and matching, second run 0 downloaded (43 MB). test_space_assets. No Pluto/Ceres surface map was added (first film is the 8 planets).

## Baseline (Task 0, 2026-12-23, before any Space code)
- run_all_tests.py --quick: 892 tests, 2 failing: scripts/test_research_agent.py (Depth.test_short_is_lighter_in_every_way), scripts/test_battle_plan.py (Generic.test_no_real_battle_is_named_in_code_or_prompts).
- api/test_api.py: 123 tests, all OK.

## Deviations from the plan
- builder.py: `.label` is anchored by its bottom (bottom: 1600px), so a two-line label cannot run into the tag.
- director.start(custom) takes the film's custom Body modules from index.html.
- The test card keeps its asset entries in space/fixtures/testcard/assets.json (the 2k files are not catalogue entries).
- hyperframes check is not inside render_film: film-check (check.py) runs it.
- All five NASA models are Draco-compressed (hubble and parker also carry WebP textures), so the project ships three's DRACOLoader and decoder (Task 3).
- The Moon has no sun_distance_e6km: the fact sheet's distance for it is from Earth.

## Edited, not committed
- (none; .gitignore was clean and is committed)

## Next
- Task 3.

## Waiting for the user
- Nothing.

## Settled with the user
- First film: the 8 planets only (no Pluto or Ceres), no voice.
