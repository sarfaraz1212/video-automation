# Step 1: `scripts/block_search.py`

Goal: a fast catalogue search, so writers ask for the blocks they need instead of reading all of `kit/blocks.json` (140 KB).

## Read first
- `scripts/blocks.py`: how the catalogue is read (`exports_of`, `signature_of`).
- The shape of `kit/blocks.json`, given here so you need not read the 140 KB file. Load it with `json`.
  - Top keys: `version`, `films`, `modules`, `groups`, `helpers`, `blocks`.
  - `groups`: `{gid: {"title", "card"}}`. The titles are Armies, Camera and transitions, Effects, Flags and small things, Forts and
    ground, Maps and battles, People and rig, Skies and land, Text.
  - `blocks`: `{id: {"group", "module", "export", "lines", "signature", "draws", "status", "sheet", "library_card", "reference", ...}}`.
    The optional fields are `usage`, `base`, `options`, `draws_note`, `size`.
- `scripts/storyboard_check.py` `library_entries()`: the approved library, entries with `id`, `names`, `card`.

## Build `scripts/block_search.py`

**Index** (one list of dicts, built once per process, kept in a module variable):

| kind | from | id | text fields |
|---|---|---|---|
| `block` | every entry of `blocks.json` `blocks` (promoted ones included, with their status) | the block id | id, `draws`, signature, `usage`, `base`, `options`, `draws_note`, the group title |
| `motion` | the `PRELUDE` helpers of `kit/engine.mjs`: `show hide kwIn kwOut face brow blink rot swing swingL elbow nod jog leg jogT turn arms cheer gallop bob wave flutter flick cloak fire move` | the name | a one-line description each, written by you from the `PRELUDE` source, in a `MOTION` dict in the module |
| `pose` | the presets of `P` in `kit/rig.mjs`: `rest swordDown swordUp swordHigh swordGuard swordPlant offer bless point ledger handInCoat` | `P.<name>` | `"arm pose: "` + the camelCase words (`swordUp` → "arm pose: sword up") |
| `library` | `library_entries()` | the entry id | id, every name |

**Normalise** text and queries the same way:
1. Split camelCase and anything that is not a letter or digit (`hillFort` → `hill fort`), then lower-case.
2. Drop the stop words `the a an of in on at to and with for from by its is it as or see source`.
3. Stem: cut a trailing `ing`, `ed`, `es` or `s` when at least 3 letters remain.

**Synonyms:**
- Create `kit/blocks/synonyms.json` with exactly this content:
  ```json
  {
   "note": "Words that mean the same block. scripts/block_search.py expands a query with every group one of its words is in. Add a group when a search misses a block it should find.",
   "groups": [
    ["talwar", "sword", "blade", "kirpan"],
    ["takht", "gaddi", "throne", "seat", "dais"],
    ["diya", "lamp", "lantern"],
    ["nishan", "flag", "banner", "pennant"],
    ["qila", "fort", "garhi", "fortress"],
    ["farman", "letter", "scroll", "zafarnama", "parchment"],
    ["kalgi", "plume"],
    ["jawan", "soldier", "warrior"],
    ["walk", "jog", "march"],
    ["raise", "up", "high"],
    ["horse", "rider", "cavalry", "sawar"],
    ["tent", "camp"],
    ["hill", "peak", "mountain"]
   ]
  }
  ```
- Normalise the synonym words too.
- When a normalised query token is in a group, add the group's other words to the query.

**Score:**
- BM25 with k1 = 1.2 and b = 0.75. Weight the fields by repeating them in the document: id x3, `draws` x2, every other text field x1.
- Multiply by 1.1 when the status is `approved`.
- A query that normalises to exactly a block's normalised id puts that block first.
- Ties are broken by id.
- Results with score 0 are dropped.

**Interface:**
- `index(root=ROOT)` returns the list. `search(query, n=8, group=None, root=ROOT)` returns dicts with `id, kind, group, status, signature, draws, module, lines, card, score`.
  - `card`: `<groups[gid].card>#<id>` for blocks; the library card path; `kit/engine.mjs PRELUDE` for motion; `kit/rig.mjs P` for poses.
- CLI: `python -I -X utf8 scripts/block_search.py "<words>" [--n 8] [--group <gid>] [--json]`.
  - The text output has two lines per hit: `id  [group, status]  signature`, then 4 spaces and `draws` cut to 120 characters.
  - `--json` prints the list.
  - The exit code is 0, also for no hits.

## Tests: `scripts/test_block_search.py` (on the real catalogue)
- Each block id of `blocks.json`, searched alone, comes back first.
- `"hill fort"` has `hillFort` in the top 3.
- `"throne"` has `nalwaThrone` in the top 5.
- `"raise sword"` has `P.swordUp` in the top 5.
- `"walk"` has `jog` in the top 5.
- `"zzzz"` returns `[]`.
- `--json` output parses, and every hit has the keys above.
- Building the index plus 20 queries takes under 2 seconds.

## Done when
- `python -I -X utf8 scripts/test_block_search.py` is OK.
- `python -I -X utf8 scripts/block_search.py "lamp"` lists `lamp` first.
- The quick suite is as green as the baseline.
- You committed, pushed and added the PROGRESS row.
