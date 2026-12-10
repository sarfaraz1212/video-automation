# Step 9: switch it on

Only after the user accepted a variant in step 8.

1. In `env.json`, in the `env` block next to `VP_VISION_OLLAMA`:
   - add `"VP_SHOT_GROUPS": "1"` and `"VP_PROMOTE": "1"`
   - add `"VP_HANDOFF_LOOK": "0"`, unless the user asks for it
   - if variant c won, set `"claude_effort": "medium"` (top level) as well
2. `jobs` is already 1 by default (step 6).
3. Run the quick suite. The suites set their own env, so this flag does not change them; if one fails, stop and ask.
4. Commit and push. Add the PROGRESS row. Tell the user that the next film runs with shot groups and promotion, and that promoted
   blocks stay `pending approval` until they run `python -I -X utf8 scripts/promote_blocks.py approve <name>`.
