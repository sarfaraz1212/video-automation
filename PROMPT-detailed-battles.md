You are executing `E:\video automation\docs\SPEC-detailed-battles.md`. That file is the whole spec. Read it in full before you change anything.

**Launch:** `claude --model claude-sonnet-5-5 --effort medium "Read PROMPT-detailed-battles.md and follow it."`, started in `E:\video automation`.

**Resume:** if `E:\video automation\STATE-detailed-battles.md` exists, read it and continue from its next open step. Never redo a step that STATE marks done. Update STATE at the end of every step: what is done, the test counts, what is next, and anything blocked.

**Order:** the spec's steps 0 to 9, one at a time. Do not start a step before the one before it is green.

**Work test-first,** one slice at a time:
1. Write a failing test.
2. Write the code.
3. Run that test file, then the suite it belongs to:
   - `python -I -X utf8 scripts\test_<name>.py`;
   - `python -I -X utf8 n8n\scripts\test_<name>.py` (run it from `n8n\`);
   - `node --test "kit/test/*.test.mjs"` after any kit change.
4. At the end of a step, run `python -I -X utf8 scripts\run_all_tests.py` and compare it with the step 0 baseline.

**Before you edit a file,** read the lines the spec names. If the code is not as the spec says, follow the code's intent, keep the spec's rule, and note the difference in STATE.

**Hard limits** (the spec's list, repeated because they matter most):
- Generic only: no real battle, place, army or person in code, prompts, agents or tests.
- Never invent a number: every army size and loss carries a quote from the research.
- The Zorawar golden stays byte-identical; kit changes are additive.
- No real pipeline Claude calls; tests use the fake Claude.
- No vision checks, no new blocking kit checks, install and download nothing.
- `git add <paths>` only for files that were clean at step 0 or that you created. Leave edits to files that already held the user's uncommitted work uncommitted, and list them.

**When blocked** (a test still failing after two real attempts, or a conflict between rules): write it in STATE under "Blocked" and stop.

**At the end of each stop,** reply in at most 5 short plain lines: what is done, the test counts, the files left uncommitted for the user, and what is waiting for the user.
