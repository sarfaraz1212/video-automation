# Step 6: stop cleanly on the usage limit, guard each call, one scene at a time

**Read first:**
- `scripts/claude_cli.py` `parse()` and `run()` (lines 80-150)
- `scripts/scene_agent.py` `one_scene()`, `_session()` and `scenes()`
- `scripts/guard.py`
- `n8n/scripts/video_agent.py` lines 205-216 (`Steps.scenes`, `Steps.finish`) and 320-346 (`_draft`)
- `n8n/scripts/watch_pipeline.py` `usage_limit_until()`

## What the limit looks like

This is a real failure from 10-Dec. The CLI exits 1, and its JSON result holds:
`"api_error_status":429,"api_error_type":"rate_limit_error","api_error":"usage_limit_reached","result":"You've hit your 5-hour limit · resets 10:30am (Asia/Kolkata)"`.

The watchdog already waits for the reset. `usage_limit_until()` reads the **last line** of `logs/claude-usage.jsonl`, and needs
`usage_limit_reached` and `resets <h>[:mm]am|pm` in it. So `watch_pipeline.py` does not change. What matters is that the limit is the
last logged call, with those words in its `error`.

## Changes

**1. `claude_cli.LimitReached(RuntimeError)`**, with the attribute `reset` (for example `"10:30am (Asia/Kolkata)"`).
- In `run()`, check the full `r.stdout + r.stderr` when the exit is non-zero, and when `parse()` meets `is_error`.
- It is a limit when the text contains `usage_limit_reached`.
- The reset comes from `resets ([0-9]{1,2}(?::[0-9]{2})?\s*[ap]m(?:\s*\([^)]*\))?)`.
- Raise `LimitReached(f"usage_limit_reached: resets {reset}")`. The existing `except RuntimeError` then logs it as `error`, in the
  words the watchdog reads.

**2. `scene_agent`**
- `one_scene()` lets `LimitReached` through: catch it before the general `except RuntimeError` and re-raise it.
- `scenes()`:
  - catches `LimitReached` around the scene loop and stops at once
  - returns the reports so far, plus `"limit": e.reset`, plus the problem `f"stopped: Claude usage limit, resets {e.reset}"`
  - `jobs` defaults to **1**; with 1, use a plain loop instead of the thread pool
- `whole()` is not reached after a limit (see 4).

**3. Guard per call.** Today `scenes()` takes one `guard.snapshot(SHARED, skip=[film_dir])` before all writers. Step 7c promotes
blocks into `kit/` between calls, which that snapshot would blame on a writer. So:
- Move the snapshot into `_session()` and `draw_cast()`: take it before `claude_cli.run`, compare right after.
- Return the changes as `r["touched"]`.
- `one_scene()` adds `guard: a writer touched a shared file: <path>` to its problems for each one.
- Remove the snapshot and the compare in `scenes()`.

**4. `video_agent`**
- `Steps.scenes(film, progress=None)` passes `progress` on to `scene_agent.scenes`. Step 7c gives `scenes()` the parameter; until
  then, accept and ignore it.
- In `_draft`, right after `made = steps.scenes(film)`: if `made.get("limit")`, write the stage
  `waiting for Claude usage`, ok False, message `resets <reset>; the watchdog resumes the run after that`.
  Then return early, following the function's existing early-return pattern; do not run `steps.finish`.
- Update the fake steps in `n8n/scripts/test_video_agent.py` for the new parameter.

## Tests
- **`scripts/test_claude_cli.py`:** a stand-in that prints the JSON above and exits 1 → `LimitReached` with `reset == "10:30am (Asia/Kolkata)"`.
  The usage log's last line contains `usage_limit_reached` and `resets 10:30am`, and `watch_pipeline.usage_limit_until()` parses it
  to 10:30. Point it at a temp log by patching its `ROOT`, or by reading the function and writing the line where it looks.
- **`scripts/test_scene_agent.py`:**
  - A stand-in that hits the limit on its 2nd prompt, over 3 scenes: no 3rd prompt; `scenes()` returns `limit` and the `stopped:` problem.
  - A writer stand-in that writes a file under `kit/` gets the guard problem.
  - Default `jobs` runs the scenes in order.
- **`n8n/scripts/test_video_agent.py`:** a `limit` result writes the stage `waiting for Claude usage`, and `finish` is not called.

## Done when
- The tests are OK, and the quick suite is as green as the baseline.
- You committed, pushed, and added the PROGRESS row.
