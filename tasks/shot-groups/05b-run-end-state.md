# Step 5b: a run that stopped with problems shows as failed, not running

**The bug, seen on 2026-12-10 with the zafarnama run.**
- `video_agent` ended at 11:20 with three build crashes in `video/draft-done.json`, and set the local `runs.db` status to `check`.
- `api/bridge.py` `sync()` reads only the local `stage`. It maps `self-review: 2 open` to `scenes built`, and that to the Voice step,
  so the panel showed Voice as "Working…" with no process alive.
- D1 kept `status = 'running'`. So 40 minutes later the watchdog (`n8n/scripts/watch_pipeline.py`) calls the run stalled and resumes it.
  That is up to 5 resumes, each spending Claude usage on scenes that cannot build (resume 2 cost 3.44 USD).

**Read first:** `api/bridge.py` lines 140-200 and 320-375 (`_local_runs`, `_apply_steps`, `sync`), `resume()` (it writes `resumed.at`),
and the sync tests in `api/test_api.py`.

## Change (`api/bridge.py` only; the panel already shows `failed` steps and offers Continue on a failed run)

1. **`_ended(folder) -> list[str] | None`:** the problems of the last finished attempt, when that attempt made no video.
   - Returns `None` in any of these cases:
     - `video/draft-done.json` is missing
     - `resumed.at` is newer than it (a resumed attempt is still running)
     - its `video` is set
     - its `problems` is empty
   - Otherwise it returns `problems`.
2. **`_short(problem) -> str`:** the text after `Error: ` on the first line that has it, else the first line, at most 140 characters.
   `n01_hook does not fit hook (11.033s)` is the short form of today's crash.
3. **`_apply_steps(..., failed=False)`:** with `failed`, the current step gets `failed` in place of `running`.
4. **In `sync()`**, after `current` is set, when `problems := _ended(folder)`:
   - the failed step is `scenes` when `current` is `voice`, else `current`
   - each problem becomes an item `{"label": _short(p), "status": "failed", "note": "video/draft-done.json"}` of that step
   - `notes[step] = _short(problems[0])`, plus ` (+N more)` when there are more
   - call `_apply_steps(db, run_id, step, False, items, notes, failed=True)`
   - `UPDATE runs SET status = 'failed'`, and one event, stage `failed`, message `Stopped with problems: <short of the first>`
     (only when the status was not already `failed`)
   - skip the stall item ("No progress for N min") for this run

The watchdog looks only at `status = 'running'` runs, so it stops resuming the run. Continue in the panel calls `resume()`. That writes
`resumed.at`, which makes `_ended()` return `None`, so the resumed attempt shows as running.

## Tests (`api/test_api.py`, with a temp pipeline dir as the existing sync tests make)
- **A failed run:** local status `check`, stage `self-review: 2 open`, and a `draft-done.json` with today's three crash texts and
  `video: ""`. After `sync`:
  - the run is `failed`
  - Scenes is `failed`, with the note `n01_hook does not fit hook (11.033s) (+2 more)`
  - Voice is `pending`
- **A resumed run:** the same, plus a `resumed.at` newer than `draft-done.json`: the run stays `running`.
- **A finished run:** a `draft-done.json` with a `video`: as before.
- **Watchdog:** `watch_pipeline.main()` with `LOOK` patched lists no resume for a `failed` run. Patch `bridge` and `D1` as needed;
  no network.

## Done when
- The tests are OK, and the quick suite is as green as the baseline.
- `run_all_tests.py` does not run the API tests. Run them with the API's own Python, which has FastAPI:
  `api\.venv\Scripts\python.exe -I -X utf8 api/test_api.py`. Note their count before your change, and keep it as green.
- You committed, pushed, and added the PROGRESS row.
- **Do not touch the live run's D1 row yourself.** Tell the user that the panel shows it as failed after the API restarts and next syncs.
