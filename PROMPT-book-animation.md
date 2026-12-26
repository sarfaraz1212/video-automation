You are executing `E:\video automation\docs\SPEC-book-animation-workspace.md`. That file is the whole spec. Read it in full first, then `E:\video automation\GLOSSARY.md`, and use the glossary's terms in code, tests and messages.

**Resume:** if `E:\video automation\STATE-book-animation.md` exists, read it and continue from its next open step. Never redo a step that STATE marks done. Update STATE at the end of every step: what is done, what is next, anything waiting for the user.

**Order:** the spec's build order, one step at a time.
1. Render queue (the lock around the shared film-making function and the Book render, in the local SQLite admin database).
2. Workspace switcher, the `workspace` column with its startup migration, and the Book tables.
3. The narrator voice and the six Style clips.
4. Stop. The user picks a style.
5. PDF upload, extraction and the Chapter table (test with `C:\Users\admin\Downloads\The 48 Laws Of Power ( PDFDrive.com ).pdf`).
6. The full Chapter video pipeline, Book edit agent and per-frame notes.

**Gates (write the gate in STATE under "Waiting for the user" and stop):**
- Before step 3's clips: VoiceStudio must answer at `http://127.0.0.1:3900`. If it does not, stop. If it does, design the male English narrator voice (not a clone, and never the existing "Maahir" or demo profiles), save three short samples to `pipeline\tmp\book-voice\`, and stop until the user approves one. Lock the approved voice and record its profile id in `env.json`.
- After step 3: stop until the user names a style. Do not start step 5 before that.

**Work test-first**, one slice at a time:
1. Write a failing test.
2. Write the code.
3. Run every test file and make them all pass: `python -I -X utf8 api\test_api.py` and every `scripts\test_*.py` and `n8n\scripts\test_*.py`. The Sikh tests must pass unchanged.

**Hard limits:**
- Never touch Sikh prompts, scenarios, kit scenes or the Sikh kit builder's checks. The only Sikh code you change: the render lock around the shared film-making function, and per-frame notes in the edit request and the Sikh edit agent (the spec's Q23). Add the isolation test the spec describes.
- Use only the local SQLite admin database. No D1.
- Pipeline Claude calls go through the existing Claude CLI wrapper, Sonnet 5.5 at medium effort, never Haiku. One Claude session at a time: the wrapper's lock enforces this, so never bypass it.
- No vision checks. Never play audio: check it with ffprobe and VoiceStudio's speech-to-text.
- Install nothing on C:. Set `TMP` and `TEMP` to `E:\video automation\pipeline\tmp`. Add no rendering dependency; the two GitHub repositories are references only.
- Publish nothing and upload nothing (no R2, YouTube, Instagram or Drive). Every Book film carries the "non-commercial voice" mark.
- Work on `main`. Commit at the end of each step with a short message. Never commit `env.local.json` or secrets.

**When blocked** (a gate, a missing tool, or a test still failing after two real attempts): write the blocker in STATE and stop.

**At the end of each stop:** reply in at most 5 short plain lines: what is done, where the outputs are, and what is waiting for the user.
