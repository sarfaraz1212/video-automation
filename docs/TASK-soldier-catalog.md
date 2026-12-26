# Task: turn soldiers.md into a catalog with one file per army

You have no background on this project, so everything you need is here. Follow the steps in order. Where this file gives a path, name or value, use it; do not redesign.

## The project in five lines
- `E:\video automation` (your working folder, a git repo) makes vertical Hindi history videos. Every drawing is SVG made by JavaScript in `kit\`.
- AI agents write each scene. They read rule files in `prompts\`, and their code imports only from the kit (a generated `kit.mjs` re-exports the whole kit).
- The scene writer is told to read `prompts\people\soldiers.md` for any scene with an army.
- `E:\coding\shorts-github` holds the older finished films. **Read only. Never change anything there.**
- The only finished films to use as references are **Akali Phula Singh v9**, **Zorawar Singh v6** and **Hari Singh Nalwa v5**. Ignore every other film folder.

## Goal
`prompts\people\soldiers.md` becomes a catalog: the rules for any army, plus a table pointing to one file per army. A writer opens only the files of the armies in its scene. Every soldier listed must be callable from the kit.

## Rules for you
- There are uncommitted changes in the repo. Do not revert, reformat or commit anything. Do not commit at all.
- Keep each file's line endings as they are (some are Windows CRLF).
- Never edit inside `<!-- topic:begin ... topic:end -->` or `<!-- ledger:begin ... ledger:end -->`: scripts write those.
- Never edit generated files by hand: `kit\blocks.json`, `kit\blocks\*.md`, `kit\REFERENCE.md`.
- Copy drawings unchanged in look. Do not invent soldiers, colours, weapons, flags or history. If something is missing, write "not in any finished film" and say so in your report.

## Step 1: bring the Nalwa soldiers into the kit
The Nalwa film has its own foot soldiers and riders that the kit does not have. They are in `E:\coding\shorts-github\tools\nalwa-generator.mjs`:

| What | Function | Lines (approx.) |
|---|---|---|
| Foot soldier, Khalsa (`side 'k'`) or Afghan (`side 'a'`) | `sipahi(id, x, y, k, flip, side, weapon)` | 1018-1049 |
| Mounted soldier, same two sides | `sawar(id, x, y, k, flip, side, weapon)` | 1051-1065 |
| Horse used by `sawar` | `horse(...)` | from 477 |

Weapons in that code include `sword`, `lance` and `jezail`.

1. Create `kit\nalwa\soldiers.mjs`. Copy `sipahi`, `sawar` and `horse` into it with the helpers they need (such as `MILD`, `r1`, `SAFF`, `KBLUE`, `OL`). Copy, do not import from the other repo. `kit\nalwa\props.mjs` shows how an earlier port from the same file was done.
2. The kit already has a different function called `sawar` in `kit\rig.mjs`. Do not export anything under the names `sawar` or `sipahi`.
3. Export these four, each with a one-line comment directly above it (the comment becomes the writer's description):

| Export | In file | Calls |
|---|---|---|
| `nalwaKhalsaFoot(id, x, y, k, flip, weapon)` | `kit\soldiers\khalsa\index.mjs` | `sipahi`, side `'k'` |
| `nalwaKhalsaRider(id, x, y, k, flip, weapon)` | `kit\soldiers\khalsa\index.mjs` | `sawar`, side `'k'` |
| `nalwaAfghanFoot(id, x, y, k, flip, weapon)` | `kit\soldiers\afghan\index.mjs` | `sipahi`, side `'a'` |
| `nalwaAfghanRider(id, x, y, k, flip, weapon)` | `kit\soldiers\afghan\index.mjs` | `sawar`, side `'a'` |

4. Register them the same way `ghazi` and `nihangSikh` are registered:
   - `kit\blocks\scan-config.json`: add each of the four names with the value `"Soldiers"`, next to `"ghazi": "Soldiers"`.
   - `kit\blocks\draw-args.json`: add an entry for each, in the shape of the `ghazi` entry, so it can be drawn alone.
5. Run, from `E:\video automation`:
   ```
   python -I -X utf8 scripts\blocks.py scan
   python -I -X utf8 scripts\blocks.py cards
   python -I -X utf8 scripts\blocks.py sheets
   python -I -X utf8 scripts\blocks.py check
   ```
6. Open the four new pictures in `kit\blocks\sheets\` and check that each shows a whole soldier or rider.

## Step 2: create one file per army
Folder: `prompts\people\soldiers\`. Use this layout in every file, and keep each under about 60 lines:

```markdown
# <Army> soldiers
**Use for:** which side, which years, which finished film it comes from.
## What you can call
| Call | What it draws | Code | Seen in | Status |
## Look
## Flag and weapons
```

- **Code** is a path with line numbers, such as `kit/soldiers/dogra/look.mjs:4-7`. Check every line number by opening the file.
- **Signatures** and descriptions are in `kit\REFERENCE.md` and `kit\blocks\*.md`. Copy them; do not guess arguments.
- **Status** is what the block's card says (`approved` or `pending approval`).

| File | Calls to list | Look file | Source film | Flag (move the text from soldiers.md section 5) |
|---|---|---|---|---|
| `dogra.md` | `jawan(..., 'dogra' or 'dograW', weapon)`, `sawar(..., type, weapon)` | `kit\soldiers\dogra\look.mjs` | Zorawar v6 | saffron and crimson swallow-tail, `pennant()` |
| `khalsa.md` | four groups under separate headings, below | `kit\soldiers\khalsa\` | all three | saffron Nishan Sahib, `nishanSahib()`; `nalwaNishan()` for the Nalwa film |
| `afghan.md` (title: "Afghan (Pathan)") | `ghazi()`; `nalwaAfghanFoot`, `nalwaAfghanRider`; `akaliArmy(..., { pal: 'afghan' })`, also with `mounted: true` | `kit\soldiers\afghan\` | Nalwa v5, Akali v9 | plain green, no text, `afghanBanner()` |
| `tibetan.md` | `jawan(..., 'tibet', weapon)` | `kit\soldiers\tibetan\look.mjs` | Zorawar v6 | plain banners, `pennant()`, `prayerFlags()`; no Qing dragon or snow lion in 1841 |
| `ladakhi.md` | `jawan(..., 'ladakhi', weapon)` | `kit\soldiers\ladakhi\look.mjs` | Zorawar v6 | teal, `banner()` |
| `balti.md` | `jawan(..., 'balti', weapon)` | `kit\soldiers\balti\look.mjs` | Zorawar v6 | olive, `banner()` |
| `mughal.md` | `mughal()` | `kit\soldiers\mughal\` | a later Chamkaur run; card says pending approval | none recorded |
| `french.md` | `jawan(..., 'french', weapon)` | `kit\soldiers\french\look.mjs` | check `kit\REFERENCE.md` and the fixtures; if no finished film uses it, say so | tricolour, from 1794 |

The four groups in `khalsa.md`:
1. **Regulars, 1838-44** (Zorawar v6): `jawan(..., 'khalsa', weapon)`.
2. **Akali's Nihangs** (Akali v9): `nihangSikh()`, `akaliArmy(..., { pal: 'nihang' })`, `akaliRider()`. Read `kit\akali\index.mjs` around lines 440-475 and write down any setup call these need first.
3. **Nalwa's army** (Nalwa v5): `nalwaKhalsaFoot`, `nalwaKhalsaRider`.
4. **Chamkaur, pending approval:** `sikh()`, `sikhMan()`.

Add under Flag in `khalsa.md`: in 1841 there is no Khanda on the flag's cloth.

## Step 3: make soldiers.md the catalog
In `prompts\people\soldiers.md`:
- Keep the general rules (ranks, density, upright and lean, feet and ground, two sides two looks, push-back, riders, checks) and both generated blocks.
- Replace the list "Soldiers the kit already has" with this, at the top:
  - one sentence: "Open only the files of the armies in your scene. A planner names the blocks from these files in each shot's `blocks`."
  - a table: army | file | years | source film, one row per new file.
- Move the flag table and the Dogra and Khalsa outfit text into the new files. In section 5, keep only the rules that apply to every army.
- Keep the last rule: a new soldier type gets its own folder in `kit\soldiers\`, and now also its own file in `prompts\people\soldiers\` and a row in the table.

Then:
- Search the repo's `.md` files for `soldiers.md` and fix any pointer to a section you moved.
- In `prompts\INDEX.md`, update the `soldiers.md` line in the Folders table to say it is the catalog. Leave the routing table's paths as they are.

## Step 4: check
Run from `E:\video automation`; all must pass:
```
python -I -X utf8 scripts\prompts_check.py
python -I -X utf8 scripts\blocks.py check
python -I -X utf8 scripts\run_all_tests.py
cd kit && node --test test
```
If a test failed before your change too, say so and do not fix it.

## Report back
- Files created and changed.
- The result of each command in step 4.
- Anything you could not find, and any soldier drawing in the three finished films that this file does not list.
