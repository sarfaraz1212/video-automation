# Progress

One row per step, newest last. Test counts are from `python -I -X utf8 scripts/run_all_tests.py --quick`, plus the full suite where a step changed `kit/`.

| Date | Step | Tests (quick / full) | What changed | Left over |
|---|---|---|---|---|
| 2026-12-10 | baseline | 560 / not run | (counts before step 1) quick: n8n 134, scripts 369, kit/tools 57, all green. Taken with the uncommitted work of backup/zafarnama-run in the tree (block import, promote_blocks.py, panel and API). | |
| 2026-12-10 | 1 | 567 / 656, 5 failing | `scripts/block_search.py` (BM25 over blocks, PRELUDE motions, rig poses, library; synonyms; a literal id wins over one that only normalises to the query, as stampIn/stamp and groundAt/ground do), `kit/blocks/synonyms.json`, `scripts/test_block_search.py` (7 tests). `block_search.py "lamp"` lists lamp first. | The 5 full-suite failures are all in `kit/test/usage.test.mjs` and are older than this step: `kit/tools/usage.mjs` MODULES lacks `frame.mjs`, which `engine.mjs` imports since b4829e6 (16:9). Not fixed here. |
