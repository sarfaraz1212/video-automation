You are executing `E:\video automation\TASK-film-builder.md`. That file is the whole spec. Read it in full first. Then read `E:\video automation\prompts\INDEX.md` and `E:\video automation\prompts\library\LIBRARY.md`.

**Resume:** if `E:\video automation\STATE-film-builder.md` exists, read it and continue from its next open step. Never redo a phase that STATE marks done. Update STATE at the end of every phase, with what the task asks for.

**Gate:** phase 0 checks for `E:\coding\shorts-github\RESULT-zorawar-v4.md`. If that file does not exist, do phase 1 only, write "waiting for Zorawar v4" in STATE, and stop.

**Work test-first,** one slice at a time:
1. Write a failing test.
2. Write the code.
3. Run every test file and make them all pass.

**Hard limits:**
- Install nothing on C:. Set `TMP` and `TEMP` to `E:\video automation\pipeline\tmp`.
- Treat `E:\coding\shorts-github\` as read-only. Copy from it; never edit it.
- Never play audio. Check audio with ffprobe and Whisper only.
- Upload nothing: no R2, YouTube or Drive.
- Do not restart n8n or import a workflow. If a step needs that (phase 1 step 4), write the question in STATE under "Waiting for Razz" and continue with the other steps.
- Draw every person or thing that has a card in `prompts\library\` with that card's look and code. Hari Singh Nalwa is the Nalwa v5 look.

**When blocked** (a gate, a missing file, or a test that is still failing after two real attempts): write the blocker in STATE and stop.

**At the end:** write `RESULT-film-builder.md` as phase 9 describes. Then reply in at most 5 short plain lines: what is done, the paths of the two films, and anything waiting for Razz.
