Status: ready-for-agent
Executor: Claude Sonnet 5.5, medium effort (launch line in `PROMPT-detailed-battles.md`)
Verified against the code on 2026-12-16 (file and line numbers below were read that day; re-check a line before you edit near it).

# Detailed battles: a battle told step by step, on the board and on the ground

## Problem

Today a battle is a single beat. The storyboard gives it one board or map shot of 13 s or less (`scripts/storyboard_check.py:35`, `BATTLE_MAP_MAX`). A ground fight of 1.5 s or more follows (`kit/build.mjs:133-166`, "battle hold"). Research does not collect an order of battle, and the script writer never tells a battle move by move.

The user wants battle films whose battle is shown in detail. The visual reference is OverSimplified, *The Second Punic War (Part 3)*, 41:26–44:45 (https://www.youtube.com/watch?v=1BVJzaXv3rk), studied frame by frame on 2026-12-16. That section shows:

- **One top-down board for the whole battle.** Blocks keep their places from shot to shot, and the camera pans and zooms over it.
- **The board builds up.** Bare terrain appears first, then the blocks fade in, then a bracket with each army's size.
- **Per-unit tags.** A tag names a contingent and its size, with a small arrow.
- **Move and counter-move, 6–8 times.** Each move works the same way: an arrow, the blocks follow, an impact burst at contact, losers shrink or run.
- **Units that leave the board.** Cavalry chases off the field; the camera follows, then they come back.
- **Ticking counters** while two lines grind.
- **The mix.** After most board moves the film cuts to the **same moment on the ground**: soldiers charging, lines meeting, a melee, riders galloping. Then it returns to the board. About 60 % of the time is on the board, 25 % on the ground, and 15 % on close-ups of the commanders.

The user's own words: "there's a mix and match of an eye view of the battle and actual soldiers fighting, so the mix and match should be there."

Our tone stays heroic and serious (`prompts/battles/maps-and-battles.md` top). Borrow the grammar only: no jokes, no chess cutaway, no swearing. Draw everything ourselves.

## Decisions already made with the user

1. **No new form option. The AI decides.** A film is a *battle film* when the brief's topic names a battle, war or siege; a generic keyword rule decides this (below). In a battle film the battle the topic names (or the decisive battle of the war it names) is told in detail. In other films the script writer may still tell **one** battle in detail when it is the film's climax, the hero fights it, and the research gives the sides and at least three steps. The user's notes or spec (the interview's `docs/SPEC.md`) can override either way ("keep the battle short").
2. **Nothing is specific to one battle.** No battle, place, army or person is named in code, prompts, agents or tests. Everything is driven by data: the script writer's `script/battles.json` and the storyboard's `field`. Future battle films must work without code changes. A test enforces this (step 1).
3. **Numbers are never invented.** An army size, a unit size or a loss count is shown only with a quote from the research. Without numbers the board shows relative block sizes and no counter. A counter only ticks between sourced numbers.
4. **Every step of a detailed battle is seen from above and on the ground.** This is the mix rule, checked by the storyboard check.
5. **Length is dynamic.** It comes from the brief's length: the battle takes about 40 % of the narration words, and the number of steps is `clamp(round(length_s / 30), 3, 10)`. A 2:59 film gives 6 steps.

## Words used in this spec

- **Detailed battle:** a battle with `"mode": "detailed"` in the storyboard and `"detail": "detailed"` in `script/battles.json`.
- **Order of battle:** for a detailed battle, its sides, their units (contingents), the terrain, and the steps.
- **Phase:** one step of a detailed battle (one move and its answer). Phase `p0` is always the lineup (deployment).
- **Field:** the storyboard's copy of the order of battle, with board positions added.
- **Grid:** board coordinates 0–100 across (left to right) and 0–100 down (top to bottom). The hero's side stands at the bottom (y 55–100) and the enemy at the top (y 0–45). Units may leave the board down to -60 and up to 160, to show a pursuit off the field.
- **Board shot / ground shot:** a storyboard shot of `kind` `board`, and a shot of `kind` `scene` or `fight`.

## The data

### A. `script/battles.json` (written by the script writer for every film; `{"version": 1, "battles": []}` when the film has no battle)

```json
{"version": 1, "battles": [
  {"id": "kebab-id", "name": "English name", "hi": "देवनागरी नाम", "date": "YYYY or YYYY-MM-DD",
   "detail": "detailed",
   "why": "one line: why it is told in detail",
   "sides": [
     {"key": "a", "hi": "देवनागरी", "role": "hero", "leader": "देवनागरी name or null",
      "total": {"n": 12000, "say": "क़रीब 12,000", "quote": "copied word for word from research"},
      "units": [{"key": "a1", "kind": "cavalry", "hi": "घुड़सवार", "leader": null, "n": 4000, "quote": "…", "place": "left"}]}
   ],
   "terrain": [{"kind": "river", "hi": "नदी", "where": "plain words: along the east of the field", "quote": "…"}],
   "phases": [
     {"key": "p0", "what": "the lineup", "units": [], "contact": null, "losses": null, "quote": "…", "tradition": false},
     {"key": "p1", "what": "English: what happens", "units": ["b2", "a1"], "contact": {"atk": ["b2"], "def": ["a1"]},
      "losses": {"a": {"lost": 3000, "quote": "…"}}, "quote": "…", "tradition": false}
   ]},
  {"id": "other-fight", "name": "…", "hi": "…", "date": "…", "detail": "brief"}
]}
```

- `detail`: `detailed` | `brief`. A brief battle needs only `id name hi date detail`.
- `role`: `hero` (the film's own side; exactly one per detailed battle) | `enemy` | `ally`.
- `kind` (unit): `infantry | cavalry | guns | elephants | archers | light | supplies`.
- `place` (unit): `left | centre | right | front | rear | reserve`.
- `total` may be `null` (no sourced number). `n` and `quote` go together: a number without a quote is a problem.
- `quote` must be found in the research text (whitespace and case ignored), as the storyboard's source check does (`scripts/storyboard_check.py:601-615`).
- A phase without a written source sets `"tradition": true`. The narration then marks it as tradition (the script rules already list the markers).
- `losses` is `null` or `{side key: {"lost": n, "quote": …}}`.

### B. The storyboard battle of a detailed battle (`storyboard.json` → `battles[]`)

```json
{"id": "kebab-id", "date": "…", "mode": "detailed", "outcome": "routed", "present": ["hero-id"],
 "field": {
   "unitScale": 0.75,
   "terrain": [{"kind": "river", "pts": [[90, -10], [96, 50], [88, 110]], "hi": "नदी"},
               {"kind": "hill", "at": [15, 20], "r": 10, "hi": "टीला"},
               {"kind": "place", "at": [50, -20], "hi": "शहर"},
               {"kind": "road", "pts": [[50, 120], [50, -30]]}],
   "sides": [{"key": "a", "hi": "…", "role": "hero", "leader": "people id or null", "total": {"n": 12000, "say": "क़रीब 12,000", "quote": "…"}},
             {"key": "b", "hi": "…", "role": "enemy", "leader": null, "total": null}],
   "units": [{"key": "a1", "side": "a", "kind": "cavalry", "hi": "घुड़सवार", "n": 4000, "quote": "…", "at": [20, 80]},
             {"key": "b2", "side": "b", "kind": "elephants", "hi": "हाथी", "at": [50, 25]}],
   "phases": [
     {"key": "p0", "what": "the lineup", "moves": [], "contact": null, "losses": null},
     {"key": "p1", "what": "…", "moves": [{"unit": "b2", "to": [50, 62]}, {"unit": "a1", "to": [35, 64], "via": [[25, 70]], "left": 0.7}],
      "contact": {"atk": ["b2"], "def": ["a1"]}, "losses": {"a": {"lost": 3000, "quote": "…"}}},
     {"key": "p2", "what": "…", "moves": [{"unit": "b2", "to": [50, 5], "flee": true}, {"unit": "a1", "to": [40, 140], "gone": false}],
      "contact": null, "losses": null}
   ]}}
```

- `moves[].left` is the fraction of the block that is still standing (0.05–1). It is a picture, not a number, and needs no quote.
- `gone: true` removes the block (it shrinks to nothing). `flee: true` sends it off fast with a short arrow in its colour.
- The unit keys, unit `n`, side `total.n`, phase keys and their order must equal `script/battles.json` when that file exists.
- Shot references to a detailed battle carry the phase:
  - a board shot: `"battles": [{"id": "…", "phase": "p1", "contact": {"w": "…", "d": 0.0}, "onBoard": false}]`;
  - ground shots: `"battles": [{"id": "…", "phase": "p1"}]`.
- `contact` is required only when the phase has a `contact`.
- `onBoard: true` means the contact is fought on the board (kit `mapFight`), and the board then holds 2.5 s after the contact. Otherwise a `fight` shot of the same battle and phase follows in the same scene.
- A `map` shot may carry the battle id with no phase, to show where the battle is (no contact on it).

## Build order (one step at a time; each step ends with its tests green)

### Step 0: Baseline (no code)
- Write `STATE-detailed-battles.md`: today's date and the output of `git status --porcelain`. Most files this spec touches **already hold the user's uncommitted work** (checked 2026-12-16: `agents/storyboard.md`, `agents/scene-writer.md`, `scripts/storyboard_check.py`, `scripts/storyboard.py`, `n8n/scripts/script_agent.py`, `n8n/scripts/find_sources.py`, `kit/blocks.json`, `kit/blocks/*.json`, `prompts/battles/maps-and-battles.md` and more).
- Run the suites and record the counts and any test that already fails: `python -I -X utf8 scripts\run_all_tests.py`. You must not add failures; tests that failed before you started stay listed as "failing before".

### Step 1: `scripts/battle_plan.py` (pure, new) and `scripts/test_battle_plan.py`
One module, used by the research search, the script writer and the storyboard check, so the rules live in one place.

```python
UNIT_KINDS = ("infantry", "cavalry", "guns", "elephants", "archers", "light", "supplies")
ROLES = ("hero", "enemy", "ally")
PLACES = ("left", "centre", "right", "front", "rear", "reserve")
BATTLE_WORDS = re.compile(r"\b(battles?|wars?|siege|sieges|fight|conquest|invasion|sack of|jang|jung|yudh|yuddh|ladai|larai)\b"
                          r"|युद्ध|जंग|लड़ाई|लडाई|संग्राम|घेराबंदी|ਜੰਗ|ਯੁੱਧ|ਲੜਾਈ", re.I)
def battle_film(topic: str) -> bool            # BATTLE_WORDS.search(topic)
def budget(length_s) -> dict                   # {"phases": clamp(round(length_s / 30), 3, 10), "share": 0.4, "detailed_max": max(1, int(length_s // 180))}; length_s None -> 180
def norm(s) -> str                             # NFC, "*" removed, whitespace collapsed, lower case (same as storyboard_check._check_source)
def research_text(run_dir) -> str              # research/DOSSIER.md + research/raw/*.md + research/transcripts/*.md, joined
def validate(plan, research=None, topic="", length_s=None) -> list[str]
def check_file(run_dir, brief) -> list[str]    # loads run_dir/script/battles.json (missing or bad JSON is a problem), validate(...) with research_text(run_dir)
def match(plan, storyboard) -> list[str]       # the storyboard's detailed battles against the plan (rule D6 below)
```

`validate` problems (each a plain sentence that starts with `battles.json:`):
- not `{"version": 1, "battles": [...]}`; a battle without `id`, `hi`, `date`, `detail`; `detail` not in (`detailed`, `brief`); ids not unique;
- `battle_film(topic)` and no detailed battle ("this is a battle film: tell the battle the topic names in detail");
- more detailed battles than `budget(length_s)["detailed_max"]`;
- in a detailed battle:
  - fewer than 2 sides, or not exactly one `hero` side; a unit with an unknown `kind` or `place`, or with no `hi`; unit keys not unique across the battle;
  - phases fewer than 3, or more than `budget(...)["phases"]`; the first phase not `p0`, or `p0` with units or a contact;
  - a phase `units`, `contact.atk` or `contact.def` naming an unknown unit; a `losses` key that is not a side;
  - any `n` or `lost` without `quote`; a phase without `quote` and without `"tradition": true`;
  - when `research` is given, a quote that `norm(quote) not in norm(research)`.

`match(plan, sb)` problems (each starts with `battle:`):
- a plan battle with `detail: detailed` whose storyboard battle (same id) is missing or not `mode: detailed`;
- a storyboard battle with `mode: detailed` that the plan marks `brief` or lacks;
- the field's unit keys, unit `n`, side `total.n` or phase keys (in order) differ from the plan's.

Tests (unittest, like the other `scripts/test_*.py`):
- `battle_film` is true for English, Hindi, Gurmukhi and Hinglish battle topics, and false for a travel or biography topic and for a topic that only contains "वाहेगुरु जी की फ़तेह";
- `budget(179)["phases"] == 6`, `budget(60)["phases"] == 3`, `budget(600)["phases"] == 10`;
- a good plan passes; each listed problem fails for its own reason (one test each for: missing quote, quote not in research, unknown unit in contact, `p0` with a contact, too many phases, battle film with no detailed battle);
- `match` passes on equal data and fails when a unit `n` differs;
- **generic-names guard:** the files `scripts/battle_plan.py`, `kit/battle.mjs`, `agents/storyboard.md`, `agents/scene-writer.md`, `prompts/battles/maps-and-battles.md` and `prompts/story/script.md` contain none of these words: `Sirhind`, `सरहिंद`, `Chappar`, `Zama`, `Hannibal`, `Scipio`, `Wazir Khan`, `Banda` (case-insensitive; read each file that exists). The guard runs after steps 3 and 8 add to those files.

Test data uses neutral placeholders (sides `a` and `b`, units `a1`, `b1` …), never a real battle.

### Step 2: The storyboard check knows detailed battles
Files: `scripts/storyboard_check.py`, `scripts/storyboard.py`, `scripts/test_storyboard_check.py`.

`storyboard_check.py`:
- `MODES = ("map", "ground", "both", "detailed")`.
- `check(sb, film, research=None, root=ROOT, plan=None)`: when `plan` is given, add `battle_plan.match(plan, sb)`.
- CLI `--battles <file>`: `main()` reads it as JSON and passes it as `plan`.
- New `_check_field(battle, people, research)`, called for every `mode: detailed` battle from `check()` (next to the mode and outcome checks at lines 281-289). Every problem starts `battle: <id>:`:
  - `field` is missing; or it has fewer than 2 sides, or not exactly one `hero` side; a unit side or kind is unknown (use `battle_plan.UNIT_KINDS`); unit keys are not unique; fewer than 3 phases; the first phase key is not `p0`, or `p0` has moves or a contact;
  - a coordinate (unit `at`, move `to` and `via`, terrain `at` and `pts`) is not a number in -60..160; at `p0` a hero unit has y < 55 or an enemy or ally unit has y > 45;
  - a move, contact or loss names an unknown unit or side; a move's `left` is outside 0.05..1;
  - a side `leader` that is not null and not in `sb["people"]`;
  - any `n` or `lost` without `quote`; when `research` is given, a quote not in it (the same `norm` as `_check_source`).
- `_check_battles` (lines 445-486), for a `detailed` battle:
  - a `board` shot ref needs `phase`, and that phase must exist;
  - a `map` shot ref must have no phase and no contact;
  - `contact` is required iff the phase has one (today it is always required: keep that for the other modes);
  - the `mode in ("map", "both") and kind != "map"` rule does not apply;
  - when the phase has a contact and `onBoard` is not true, the next shot must be a `fight` carrying the same id **and phase**, in the same scene;
  - every phase is on at least one board shot, and the first board shot of each phase comes in the field's phase order;
  - **mix (D5):** for every phase, at least one ground shot (`scene` or `fight`) carries `{id, phase}`. It must start after that phase's first board shot starts, and before the next phase's first board shot starts. Message: `battle: <id> phase <p>: no soldiers' view: after the board, show the same moment on the ground (a scene or fight shot carrying {"id", "phase"})`.
- `battle_shortfalls` (lines 218-247): for a detailed ref, a phase with a contact uses the `map` branch (hold HOLD + FIGHT on the board) when `onBoard` is true, and the existing ground branch otherwise. A phase with no contact has no shortfall.
- `_refs` stays as it is (string or object); read `phase` with `.get("phase")`.

`storyboard.py`:
- `make()`: `plan_path = Path(script).parent / "battles.json"` when `script` is given and that file exists. Load it once and pass it on: `_judge(film_dir, out, research_text, plan)` → `sc.check(..., plan=plan)`, and `check_command(film_dir, out, research, cfg, plan_path)` adds ` --battles "<path>"` (keep the old signature working with a default `None`). `fix_prompt` keeps using `check_command`.
- `video_agent.py` needs no change: it already passes `script/script.md`.

Tests in `test_storyboard_check.py` (new class `Detailed`). Build a detailed variant of the Zorawar example in a helper:
- In `board()`, set battle `toyo` to `mode: detailed` and give it a `field` with sides `a` (hero) and `b`, three units and three phases. `p0` is the lineup, `p1` has a contact, `p2` is a pursuit.
- Point the existing toyo shots at phases: shot B board `{id: toyo, phase: p1, contact: (its existing anchor)}`, shot B2 fight `{id: toyo, phase: p1}`.
- Add the shots needed for `p0` and `p2` in that scene. Insert a `board` shot for `p0` and a `scene` shot for `p0` before B, and a `board` plus `scene` for `p2` after B2. Take their `at` words from the toyo line, reading `FILM["words"]["n07_toyo"]` in the test so you pick real words.
- The pace check caps shots per 10 s. Prefer re-pointing and converting the scene's existing shots (C1, C2 …) to adding new ones.
- Then assert:
  - the variant passes; the test must assert `[]` (if it fails only on pace or depth, adjust the shots until it passes);
  - removing the `p2` scene shot gives the "no soldiers' view" problem;
  - removing `phase` from the board gives a phase problem;
  - a `p0` unit of the hero side at y 20 fails;
  - a unit `n` without `quote` fails;
  - `onBoard: true` without enough hold gives the hold shortfall;
  - `match` through `check(..., plan=…)` fails when the plan's unit `n` differs;
  - the plain Zorawar example still passes unchanged (the existing test stays green).

### Step 3: The board in the kit: `kit/battle.mjs` (new), two new unit kinds, `kit/test/battle.test.mjs`
`kit/war.mjs` `unit()` (lines 19-31): add the kinds `elephants` (a small filled circle with a curved trunk path) and `archers` (a bow arc with its string), in the block's dark symbol colour. **Do not change the drawing of the existing kinds.** The golden test (`kit/test/golden.test.mjs`) must stay byte-identical.

`kit/battle.mjs`, built only from existing kit pieces. Import from `./war.mjs` (`LEGEND, unit, place, arrow, drawArrow, pushBack, loss, label, labelIn, ground, water, ridge, place_`), `./mapfight.mjs` (`mapFight`) and `./rig.mjs` (`r1, r2, OL`). Write it in the kit's style: comment lines above each export say what it draws (`blocks.py scan` reads them).

```js
export const UNIT_KINDS = [...];                        // the same list as battle_plan.py
export const gridPt = ([gx, gy]) => [r1(90 + gx * 9), r1(500 + gy * 8.3)];   // grid -> portrait board pixels (action band y 500-1330)
export function fieldSides(battle)                      // registers LEGEND[`${battle.id}.${side.key}`] once per side: hero = LEGEND.us colours,
                                                        //   enemy/ally in order from ['#4a6a9a', '#2f7f6f', '#7a7a3a', '#6a4a7a']; name = side.hi. Returns {sideKey: legendKey}. Never changes an existing key.
export function fieldAt(battle, phaseKey, when = 'start')   // -> { units: {key: {x, y, left, gone, flee}}, totals: {side: n | null} } in grid units;
                                                        //   'start' applies the moves and losses of every phase before phaseKey, 'end' includes it. Throws on an unknown phase.
export function fieldFocus(battle, phaseKey, when = 'end')  // -> [x, y] pixels: the centre of the units that move in that phase (all units when none move)
export function boardStill(id, battle, phaseKey, when = 'end')   // svg: the whole board at that state, no animation (also the block's reference picture)
export function battleBoard(S, id, battle, phaseKey, o = {})     // svg for a board shot's layer, plus its timeline (below)
export function tally(S, id, x, y, from, to, t, d, o = {})       // svg: an army-size counter on the board that steps from `from` to `to`
```

`boardStill` draws, in order:
- the ground (`ground(seed, field.ground || 'plateau')`);
- the terrain (river → `water(pts)`, hill → `ridge(seed, …)` around `at` with radius `r`, road → a dashed light path, place → `place_` with its `hi`);
- each side's bracket: a thin dark line along the side's outer edge (below the hero's lowest unit, above the enemy's highest), with the side's `hi` and, when sourced, its total in the side colour beside it;
- every unit that is not gone, as `unit(`${id}-${key}`, legendKey, kind, x, y, 0, k * left)` with `k = field.unitScale || 0.75`;
- a unit's tag (`hi`, plus `~n` formatted `en-IN` when sourced), small, beside the block.

Text uses the `label()` style (Mukta 600, light fill, dark stroke, `paint-order="stroke"`). All element ids start with `id`.

`battleBoard(S, id, battle, phaseKey, o)`. Options:

| Option | Meaning |
|---|---|
| `o.at` | `'start'` (default) or `'end'`: `'end'` returns `boardStill(…, 'end')`, for a return to the board inside the same phase |
| `o.t0` | the shot start |
| `o.t1` | the shot end; required with `onBoard` |
| `o.tArrow` | when the arrows draw (moves start 0.2 s later) |
| `o.tContact` | the contact time (required when the phase has a contact) |
| `o.labels` | `{unitKey: t}`: when each tag pops in (lineup) |
| `o.onBoard` | `true`: the contact is fought on the board |
| `o.ground` | the ground kind for `ground()` |

The draw starts from the `'start'` state of the phase.

The lineup (the phase at index 0):
- the units pop in one after another, 0.05 s apart, from `t0 + 0.2`;
- the brackets, side names and totals pop in at `t0 + 0.6`;
- each tag pops in at its `o.labels` time and stays 1.8 s.

A phase with moves:
- at `tArrow`, one `arrow` + `drawArrow` per moved unit (from its start through `via` to `to`, in its side colour), and the moved units' tags show for 1.5 s;
- the units `place()` along the path from `tArrow + 0.2` until `tContact` (or for 1.4 s when there is no contact; at least 0.5 s).

At the contact:
- `pushBack(S, def ids, atk ids, tContact)`: this registers the battle beat, so the build's battle hold applies;
- a unit whose `left` drops gets `loss(S, uid, tContact + 0.2, clamp(left, 0.45, 0.95))`;
- `gone` gets `loss(…, 0)` at `tContact + 0.6`;
- `flee` moves on to its `to` with `power2.in` after the contact;
- with `o.onBoard`: `mapFight(S, `${id}-mf`, { x, y, dir, t0: tContact - 0.45, t1: o.t1, atk, def })` at the midpoint between the attackers' and defenders' centres, `dir` from attackers to defenders, `atk` and `def` the legend keys of their sides.

A phase with `losses`: `tally(...)` steps each side's shown total down by `lost`, from `(tContact ?? tArrow) + 0.3` over 1.4 s. A side with no sourced total gets no counter.

Errors: unknown phase or unit, a phase with a contact and no `tContact`, or `onBoard` without `t1` → throw an `Error` with a plain message. The scene build then shows it to the writer.

Sounds stay with the scene writer: a whoosh at `tArrow`, a gallop or drum as blocks move, a clash at the contact. Say so in the card.

`tally`:
- 10 stacked SVG `<text>` elements (`o.steps`), with values `round(from + (to - from) * i / steps)` shown as `~` + `toLocaleString('en-IN')`;
- the GSAP lines `S.J(`tl.set(...)`)` show step `i` at `t + d * i / steps` and hide the one before;
- before `t` it shows `from`. Use no `onUpdate` callback: the renderer seeks.

`kit/test/battle.test.mjs` (node:test). Build a Scene directly: `new Scene('bt', 20)` from `../engine.mjs`. Use a placeholder battle: sides `a` and `b`, units `a1 a2 b1 b2`, phases `p0`–`p3`, a river and a hill. Assert:
- `fieldAt` `'start'` of `p0` equals the units' `at`; `'end'` of `p2` includes the moves of `p1` and `p2`, and a `gone` unit stays gone later;
- `gridPt([0, 0])` is `[90, 500]` and `gridPt([100, 100])` is `[990, 1330]`;
- `fieldSides` adds only `bt.a`-style keys and leaves `LEGEND.us`, `LEGEND.ladakh`, `LEGEND.balti` and `LEGEND.tibet` unchanged;
- `battleBoard` on the contact phase returns svg holding an element per standing unit, and registers exactly one beat in `S.beats` at `tContact`;
- with `onBoard` it pushes one entry to `S.mapFights`;
- it throws on an unknown phase and on a contact phase without `tContact`;
- `tally` writes `steps + 1` text elements, and the first and last carry `from` and `to`;
- `boardStill` needs no Scene and returns svg that contains every non-gone unit id.

The whole node suite still passes, the golden test included.

### Step 4: The ground pieces a battle needs
Look in the kit first; only these two are missing (checked 2026-12-16):

1. **A Mughal rider.** `kit/rig.mjs` `sawar(id, x, y, k, flip, type, weapon = 'sword', coat)` (line 517) gains a last parameter `jo = {}`, spread into the rider's `jawan(...)` options. Without it the output must be byte-identical (golden). In `kit/soldiers/mughal/index.mjs` add:
   ```js
   // a Mughal horseman of the host (the jawan rig on the kit's horse), i varies coat and cap like mughal()
   export const mughalRider = (id, x, y, k, flip, weapon, i, o = {}) => sawar(id, x, y, k, flip, 'balti', weapon, undefined, { coat: MUGHAL_COAT[i % 5], capCol: MUGHAL_CAP[(i + 1) % 4], ...o });
   ```
2. **A plain war elephant for any army**, `kit/assets/animals/warElephant.mjs` (new folder). One exported function `warElephant(id, x, y, k = 1, flip = false, o = {})`, with the comment `// warElephant (animals): a war elephant of any army: caparison in the army's colour, a howdah, an optional mahout (svg the caller draws)`. It follows the asset rules in `agents/scene-writer.md`:
   - (x, y) is the middle of its feet line; the colours sit in one object at the top, overridable with `o.colors`;
   - `o.cloth` is the caparison colour, `o.howdah` defaults to true, `o.mahout` is an svg string placed on the neck;
   - the legs are in groups of class `la` / `lb`, so the kit's walk motions move them;
   - the shoulder is about 1.65× a man's height: at k = 1 the shoulder is 380–460 px above y (a man is `RIG.jawanH` 254 at k = 1).
   Draw it new; do not import from `kit/akali/` (`akaliElephant` carries Akali Phula Singh and stays his alone). A test file `kit/test/war-elephant.test.mjs` (the node suite only runs `kit/test/*.test.mjs`) asserts:
   - the feet touch y (no point of the legs below y + 2, the lowest within 6 px);
   - the shoulder height range at k = 1;
   - `flip` mirrors it;
   - the ids start with `id`.

Sounds: the kit has no elephant trumpet or cannon boom. Guns use `impact` or `quake`, elephants `deep`. Adding sounds is out of scope (see "Left out").

### Step 5: Register the new blocks (cards, reference pictures, sheets)
The kit only reaches films through `kit/blocks.json` (`kit/tools/shim.mjs`), and the scene writer only sees blocks with a card.

First, a safety check. Copy `kit/blocks.json` to `<TMP>\blocks-before.json`, run `python -I -X utf8 scripts\blocks.py scan` with none of your changes registered yet, and compare the two as JSON. If the scan alone changes anything, the file holds edits that scan does not reproduce: restore the copy, write it under "Blocked" in STATE, and stop.

Then do this for `battleBoard`, `boardStill`, `tally`, `mughalRider` and `warElephant`:

1. `kit/blocks/scan-config.json`:
   - add `kit/battle.mjs` and `kit/assets/animals/warElephant.mjs` to `modules`;
   - add to `extra_groups`: `battleBoard`, `boardStill` and `tally` → `"Maps and battles"`, `mughalRider` → `"Soldiers"`, `warElephant` → `"Armies"`.
   The other exports of `kit/battle.mjs` (`UNIT_KINDS`, `gridPt`, `fieldSides`, `fieldAt`, `fieldFocus`) become helpers by themselves.
2. `kit/blocks/overrides.json`: one entry each, with:
   - `"status": "pending approval"`;
   - a `draws` text that is the whole contract the scene writer needs (copy the option table above into `battleBoard`'s `draws`, in one paragraph);
   - a one-line `usage`;
   - `"reference": {"film": "kit", "time": 0, "frame": "prompts/refs/frames/kit-<block>-0000.jpg"}`. Use the frame `kit-boardStill-0000.jpg` for `battleBoard`, `boardStill` and `tally`.
3. `kit/blocks/draw-args.json`: arguments for `boardStill` (`"t"`, a placeholder battle with two sides, five units, a river and three phases, `"p1"`, `"end"`), `mughalRider` (`["t", 540, 1500, 1.0, false, "sword", 0]`) and `warElephant` (`["t", 540, 1500, 1.0, false, {"cloth": "#4a6a9a"}]`).
4. Run `python -I -X utf8 scripts\blocks.py scan`. Then draw the three pictures with `node kit\tools\draw_block.mjs kit\blocks.json kit\blocks\draw-args.json <TMP>\battle-blocks boardStill mughalRider warElephant`, and convert each PNG with ffmpeg (`env.json` `ffmpeg`) to a 540-wide JPEG at the `reference.frame` path.
5. Run `blocks.py sheets`, then `blocks.py cards`, then `blocks.py check` (0 problems), then `python -I -X utf8 scripts\prompts_check.py` (0 problems).

Open the three JPEGs yourself once, to confirm they show a board, a rider and an elephant. That is reading your own output, not a vision check in the pipeline.

### Step 6: The script writer writes the order of battle
Files: `n8n/scripts/script_agent.py`, `n8n/scripts/test_script_agent.py`.

- Import `battle_plan` (the file already puts `scripts/` on `sys.path`, line 28).
- `build_prompt()` (lines 115-172): after `backbone_block(...)`, add `battle_block(brief)` (new function):
  - Always: write `script/battles.json` (schema A, quoted in the prompt in the compact form shown above, with the allowed values). Every battle the narration tells is listed; only the detailed ones need sides, units, terrain and phases. Quotes are copied from the research files, word for word.
  - When `battle_plan.battle_film(brief["topic"])`, add:
    > THIS IS A BATTLE FILM. Tell the battle the topic names (or the decisive battle of the war it names) as a detailed battle: about {round(share*100)} % of the narration (about {int(words*share)} words), in {phases} steps including the lineup. Order: the lineup (where, who, how many on each side, who leads) → move and answer, one step a paragraph or two sentences, in time order → the turning point → the collapse or the last stand → the toll and what it decided. Each step names who moved, where, and what it did to the other side, so a board can show it.
  - Otherwise, add one sentence: a detailed battle only for the film's climax, when the hero fights it and the research gives the sides and at least three steps; at most `detailed_max` detailed battles.
  - The user's notes and spec win: if they ask for a short battle, every battle is `brief`.
- "WRITE EXACTLY TWO FILES" becomes three: `script/battles.json`. `script.md` gets a section (8) "The battle, step by step" for each detailed battle: a table phase | what happens | the words of the narration that say it | source. The user reads it when approving the script.
- `run()` (lines 239-300): after the narration check passes, `problems += battle_plan.check_file(run_dir, brief)`. A problem sends the second attempt like a narration problem does (the existing loop, lines 266-274). Keep the resume path unchanged: a run whose narration already passes returns "already written" with no new call.
- Tests:
  - the fake Claude (`FAKE`, lines 11-20) also writes `script/battles.json` as `{"version": 1, "battles": []}`;
  - a new test: a brief topic with a battle word puts "THIS IS A BATTLE FILM" and the phase count in the prompt; a non-battle topic does not;
  - a new fake run where the fake writes a battle-film narration but an empty `battles.json` ends with the battles.json problem after the second attempt;
  - the existing tests stay green.

### Step 7: Research looks for the order of battle
Files: `n8n/scripts/find_sources.py`, `n8n/scripts/test_find_sources.py`.
- `extra_queries(topic, battle=False)`: when `battle`, also `f"{topic} army strength commanders"` and `f"{topic} order of battle casualties"`.
- `make_queries(brief)` (line 133): `extra_queries(subject[:80], battle_plan.battle_film(brief["topic"]))`. To import `battle_plan`, put `scripts/` on `sys.path` the way `script_agent.py` line 28 does.
- Test: four queries for a battle topic, two otherwise; the existing extra-queries test stays green.

### Step 8: Prompts (generic: no battle, army or person named)
- **`prompts/battles/maps-and-battles.md`**: a new section **"## 12. A detailed battle, step by step"**. Put it before the `<!-- topic:begin` block; never edit inside the generated block. Add no `**L12**`-style bold rule ids (`prompts_check.py` ties those to the ledger). Cover:
  - what it is (the battle the film is about, told in 3–10 steps);
  - the reference grammar, in generic words (the list under "Problem" above, without the reference's own armies);
  - the step loop: board (the arrow, the blocks follow, the contact, the losses) → **the same moment on the ground** → a close-up of the commander who moves next;
  - the lineup: a title over the board, the units popping in, the brackets with sourced totals, tags on their words; then a ground lineup (the commander in front of his ranks, small tags with arrows naming the contingents);
  - the ground shots by step type: a charge (riders or elephants at a line that recoils), a melee (`groundFight`), a volley (guns or archers with smoke), a pursuit (riders galloping off), an encirclement (ranks from two sides, or `swarm` dots), a leader's fall (non-graphic, `story/respect.md`), and the toll (the field after: dropped weapons, standards, no gore);
  - the camera: it follows moving blocks (`fieldFocus`), pulls out for the whole picture, and pushes in on the contact; units may leave the board and come back;
  - numbers: only sourced; with none, block sizes only; counters only between sourced numbers;
  - the share: about 60 % board, 25 % ground, 15 % close-ups;
  - the kit calls (`battleBoard`, `boardStill`, `tally`, `fieldAt`, `fieldFocus`, `mughalRider`, `warElephant`, plus the existing `groundFight`, `mapFight`, `denseRanks`, `swarm`).
  Also update the code list in section 10.
- **`prompts/story/script.md`**: a short subsection under "3. Story shape", "A detailed battle". Cover the order (lineup → moves and answers → turning point → collapse → toll), one step per paragraph or two sentences, each step saying who moved where and what it did, numbers only with a source, and the order of battle in `script/battles.json`.
- **`agents/storyboard.md`**:
  - Output contract: add `"field"` to the battle example, in a cut-down form with placeholder keys, and add `phase` and `onBoard` to the shot fields list.
  - Step 3: the mode list gains, *first*, "the battle is `detailed` in `script/battles.json` → `detailed`". Planners must still reach the same modes: the plan file decides.
  - The bar gains:
    - a detailed battle is told phase by phase, each on a board shot;
    - every phase also has a ground shot of the same moment (the mix);
    - the lineup board shows all units and the sourced totals;
    - hero units start at the bottom;
    - the board camera follows the moving blocks;
    - a contact's fight shot follows in the same scene;
    - `warElephant` is the plain war elephant for any army (`akaliElephant` stays Akali Phula Singh's);
    - `mughalRider` is the Mughal horseman.
- **`agents/scene-writer.md`**, the "Battle on a board" bullet: a shot of a detailed battle draws its board with `battleBoard(S, id, battle, phase, {...})` from the battle in `scene.json` (never placing its units by hand). It takes `tArrow` and `tContact` from the words. A return to the board in the same phase uses `{ at: 'end' }`. `fieldFocus` gives the camera target. The ground shots of a phase show what that phase's `what` says.
- Run `prompts_check.py` (0 problems) and the generic-names guard test.

### Step 9: Everything green, then stop for the user
- Run `python -I -X utf8 scripts\run_all_tests.py` (with the node suite). Compare it with the step 0 baseline: no new failures.
- Write the result in STATE: the counts, the files you changed, and the files you could not commit (below).
- **Stop.** The next step is the user's: a real battle film from the panel (a topic that names a battle, at their chosen length). That run makes Claude calls and costs usage, so it is theirs to start.

## Hard limits
- **Generic only.** No real battle, place, army or person in code, prompts, agents, test data or block examples. Use placeholders (`a`, `b`, `a1`). The guard test enforces this.
- **Never invent a number.** Every `n` and `lost` carries a quote, in both files.
- **Golden stays byte-identical.** Changes to `kit/war.mjs`, `kit/rig.mjs` and the other kit files are additive only. Run the node suite after steps 3 and 4.
- **No pipeline Claude calls.** Do not run `script_agent.py`, `storyboard.py`, `scene_agent.py`, `video_agent.py` or `make_film.py` for real. Tests use the fake Claude (`VP_CLAUDE_CMD`). One Claude session at a time is the user's rule: you are that session.
- **No vision checks**, and no new blocking checks in the kit build: the film always renders (user rule).
- **Install nothing**, add no dependency, and download nothing (no sounds).
- **Git.** Work on `main`. Commit only files that were clean in the step 0 `git status`, or that you created, with `git add <paths>` (never `-A` or `.`). Leave your edits to files that already held the user's uncommitted work **uncommitted**, and list them in STATE and in your last reply, so the user can commit them with their own work. Commit messages end with the attribution line the session gives you.
- Keep each change the smallest that does the job: no options, wrappers or "for later" code this spec does not ask for.

## When blocked
A test still failing after two real attempts, a file that is not as this spec says, or a rule that conflicts with another: write it in STATE under "Blocked" with what you tried, and stop.

## Left out on purpose (do not build)
- New sounds (elephant trumpet, cannon boom): this needs a licensed source.
- A form option for battle detail: the user chose "the AI decides".
- Rockets, camel guns, forest terrain, siege engines: add them when a film needs them.
- A rendered demo film: the user's own battle film is the proof.
- Vision items for the board (`agents/vision-items.json`): vision is off by the user's rule.
