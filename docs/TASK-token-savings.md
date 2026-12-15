# Task: cut the pipeline's Claude tokens without touching quality

Executor: Claude Sonnet 5.5, medium thinking. Written 2026-12-15 by the Opus audit session.
Everything below was measured on this PC, and every code block was run against real files on 2026-12-15. Follow it in order. Where the plan says "exactly", copy exactly.

---

## 0. Read this first: the rules you must not break

1. **No model changes.** Writers stay on Sonnet and the interview on Opus. Never use Haiku anywhere (Razz, 2026-12-15). Do not change `claude_effort` in `env.json` or any `--effort`. Edit sessions stay at high effort (`edit_agent.run` forces it, so leave that alone).
2. **No real Claude calls, no real runs.** Every test uses the stand-in (`VP_CLAUDE_CMD`). Never POST the n8n `make-video` webhook. Never start `scene_agent.py`, `storyboard.py` or `video_agent.py` on a real film. Razz is on the Pro plan, and only one Claude session may run at a time on this PC: you are that session.
3. **Commit only your own files, by name.** The working tree holds many uncommitted changes from other sessions. Never use `git add -A`, `git add .` or `git commit -a`. Stage each file by its path. Work on `main` (the repo's rule).
4. **Do not edit these files**, even though the plan changes their prompts. They hold someone else's pending, uncommitted edits: `agents/scene-writer.md`, `agents/storyboard.md`, `agents/cast-writer.md`, `scripts/storyboard_check.py`, `n8n/scripts/test_script_agent.py`. The new prompt text is inserted from Python instead (see phases 2 and 3).
5. **Do not trim the worked examples, the rules or "The bar".** The savings come from giving the writer ready answers so it takes fewer turns. Nothing it was told before is removed.
6. Run Python as the repo does: `python -I -X utf8 <script>` from `E:\video automation`.
7. Shell: the Bash tool is Git Bash and PowerShell is also available. Paths with spaces need quotes: `"e:/video automation"`.

The files you will change (all clean in git today, check with `git status --short <file>`):

| File | Phase |
|---|---|
| `scripts/claude_cli.py` | 1 |
| `scripts/test_claude_cli.py` | 1 |
| `scripts/scene_agent.py` | 2 |
| `scripts/test_scene_agent.py` | 2 |
| `scripts/storyboard.py` | 3 |
| `scripts/test_storyboard.py` | 3 |
| `docs/TASK-token-savings.md` (this file: tick the status line at the end) | 1 |

If `git status --short` shows any of these six code files as modified **before you start**, stop and ask Razz. Someone else is working in them.

---

## 1. Why: what the audit found (so you understand each change)

`logs/claude-usage.jsonl` (Dec 6–12) plus the session transcripts in `C:\Users\admin\.claude\projects\E--video-automation-pipeline-runs-*-video\*.jsonl`.

The latest clean run (the 10 Gurus film) cost about $17.60:

| Step | Cost | Share |
|---|---|---|
| Scene writers (9 scenes) | $11.79 | 67% |
| Storyboard | $2.13 | 12% |
| Script | $1.56 | 9% |
| Interview (Opus) | ~$1.20 (logged as $4.94: bug, see 1c) | 7% |
| Cast | $0.88 | 5% |

**1a. Scene writers dig for facts the pipeline could hand them.**
- Each write session took 56–76 turns, and its context grew to 180–220k tokens. Every turn re-reads the whole context from the cache, so the number of turns is the cost.
- About 40% of the turns were lookups:
  - Grep and Read on `kit/rig.mjs` (opened up to 4 times in one session) and `kit/engine.mjs`, for the `P` pose names, `man()`/`toon()` options, palette keys, `hw` headwear names, the motion-verb arguments and `glowFace`;
  - reading the film's own earlier `scenes/s0*.mjs` and `new/s0*.mjs`, plus `cast.mjs`, whole, to reuse helpers and stay consistent.
- Fix: before the session starts, Python extracts exactly that information from the files and puts it in the prompt.

**1b. The storyboard writer rebuilds what the pipeline already knows.** In one 84-turn session it
- spent about 10 turns working out word times with Bash scripts (`draft_words.scene_times` already computes them);
- read the whole 37k-character `storyboard_check.py` to learn the rules;
- read the whole 44k-character `kit/blocks.json`, which also produced a 23k-character tool result too big to show inline.

Fix: put a word-time table and a compact block list in the prompt, and say the check's source stays closed.

**1c. The usage log over-counts resumed sessions.** `claude -p --resume <id>` reports in `total_cost_usd` the session's total so far, not the cost of this call. The interview's five rounds were logged as 0.64, 0.94, 1.05, 1.08 and 1.23: always rising. The round logged at $1.08 had 0 new cache writes and about 0 output tokens, so it cost cents. Fix: log the difference from the previous call of the same session.

**1d. Tests write fake rows into the real log.** `n8n/scripts/test_script_agent.py` runs `script_agent.py` with the stand-in, and the stand-in still writes to `logs/claude-usage.jsonl`: 108 rows with no cost and 0 seconds, the latest today at 00:35. This is worse than noise: `n8n/scripts/watch_pipeline.py` `usage_limit_until()` reads **the last line** of that log to see whether the usage limit was hit, so a test run can hide a real "limit reached" line. Fix it in `claude_cli.py`, not in the test file (rule 4).

Expected result: scene cost down about 30–40%, storyboard down about 40%, the same output.

---

## 2. Phase 0: baseline (do not skip)

```bash
cd "e:/video automation"
git status --short scripts/claude_cli.py scripts/test_claude_cli.py scripts/scene_agent.py scripts/test_scene_agent.py scripts/storyboard.py scripts/test_storyboard.py
python -I -X utf8 scripts/test_claude_cli.py      2>&1 | tail -5
python -I -X utf8 scripts/test_scene_agent.py     2>&1 | tail -5
python -I -X utf8 scripts/test_storyboard.py      2>&1 | tail -5
python -I -X utf8 n8n/scripts/test_interview_agent.py 2>&1 | tail -5
```

- The `git status` line must print nothing. If it prints anything, stop (see section 0).
- Write down each suite's result (`OK`, or the names of the failing tests). A test that already fails now is not yours to fix. You only need to show you didn't add new failures.
- `test_scene_agent.py` builds scenes with node and is slow (minutes). Run it in the background if needed.

Also record the prompt sizes before you change anything. You will compare them in phase 4:

```bash
python -I -X utf8 - <<'EOF'
import sys; sys.path.insert(0, "scripts")
from pathlib import Path
import scene_agent as sa, storyboard as st, envcfg
cfg = envcfg.load()
film = Path("pipeline/runs/20261211-103554-the-10-sikh-gurus-and-their-lives-from-g/video")
print("scene s06 prompt chars:", len(sa.write_prompt(film, "s06", sa.scene_data(film, "s06"), cfg)))
print("storyboard prompt chars:", len(st.build_prompt(film, film / "x.json", cfg=cfg)))
EOF
```

(`write_prompt` and `build_prompt` only build text. They start no Claude call.)

---

## 3. Phase 1: the usage log tells the truth (`scripts/claude_cli.py`)

### 3.1 Code

Open `scripts/claude_cli.py`. It's about 230 lines and `run()` is around line 163. Make these changes.

**(a) Add this helper** directly above `def run(`:

```python
def _cost_so_far(log, session_id):
    """What the last logged call of this session reported as its total: `claude --resume` reports the whole session's cost so far,
    not this call's, so the next call logs only the difference. None when the session has no logged call."""
    if not session_id or not log or not log.is_file():
        return None
    for line in reversed(log.read_text(encoding="utf-8", errors="replace").splitlines()):
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if e.get("session_id") == session_id and e.get("ok"):
            return e.get("session_cost_usd", e.get("total_cost_usd"))
    return None
```

**(b) In `run()`, replace the two lines** that set `log` and `held`:

```python
    log = Path(usage_log) if usage_log else usage_log_path(env)
    held = _one_at_a_time(log.with_suffix(".lock"), cwd, label)    # never two Claude sessions at once (the lock sits by the usage log)
```

with:

```python
    log = Path(usage_log) if usage_log else usage_log_path(env)
    held = _one_at_a_time(log.with_suffix(".lock"), cwd, label)    # never two Claude sessions at once (the lock sits by the usage log)
    if env.get("VP_CLAUDE_CMD") and not usage_log and not env.get("VP_CLAUDE_USAGE_LOG"):
        log = None    # a test's stand-in with no log of its own: its fake rows must not reach the real log (watch_pipeline reads its last line)
```

The lock path is computed **before** `log` may become `None`, so the lock still works. Keep that order.

**(c) Replace the success line:**

```python
        entry.update(ok=True, total_cost_usd=p["cost"], usage=p["usage"])
        return {**p, "raw": r.stdout, "seconds": round(time.time() - t0, 1)}
```

with:

```python
        before = _cost_so_far(log, resume) if resume else None
        cost = round(p["cost"] - before, 6) if p["cost"] is not None and before is not None and p["cost"] >= before else p["cost"]
        entry.update(ok=True, total_cost_usd=cost, session_cost_usd=p["cost"], session_id=p["session_id"], usage=p["usage"])
        return {**p, "cost": cost, "raw": r.stdout, "seconds": round(time.time() - t0, 1)}
```

**(d) In the `finally:` block replace** `_log(log, entry)` **with**:

```python
        if log:
            _log(log, entry)
```

That's all for this file. `total_cost()` needs no change: it sums `total_cost_usd`, which is now the per-call cost. Old rows have no `session_id`, so a resume of an old session falls back to the raw number (the `before is None` branch), which matches today's behaviour.

### 3.2 Tests: add to class `Run` in `scripts/test_claude_cli.py`

Put these after `test_total_cost_adds_up_the_log`:

```python
    def test_a_resumed_session_logs_only_what_this_round_cost(self):
        n = self.d / "n.txt"
        env = self.fake(f"import json, pathlib\np = pathlib.Path({str(n)!r}); k = int(p.read_text()) + 1 if p.exists() else 1; p.write_text(str(k))\n"
                        "print(json.dumps({'type': 'result', 'is_error': False, 'result': 'ok', 'session_id': 's1', 'total_cost_usd': [0.64, 0.94][k - 1], 'usage': {}}))\n")
        first = cc.run("round 1", cwd=self.d, env=env, cfg=CFG, usage_log=self.log)
        second = cc.run("round 2", cwd=self.d, env=env, cfg=CFG, usage_log=self.log, resume="s1")
        self.assertEqual(first["cost"], 0.64)
        self.assertAlmostEqual(second["cost"], 0.30)
        rows = [json.loads(x) for x in self.log.read_text(encoding="utf-8").splitlines()]
        self.assertAlmostEqual(rows[1]["total_cost_usd"], 0.30)
        self.assertEqual((rows[1]["session_cost_usd"], rows[1]["session_id"]), (0.94, "s1"))
        self.assertAlmostEqual(cc.total_cost(self.log), 0.94, msg="the log adds up to what the session really cost")

    def test_a_stand_in_with_no_log_of_its_own_writes_nothing(self):
        env = self.fake("import json\nprint(json.dumps({'type': 'result', 'is_error': False, 'result': 'ok', 'total_cost_usd': 0, 'usage': {}}))\n")
        old = cc.usage_log_path
        cc.usage_log_path = lambda env=None: self.log      # where the real log would be
        try:
            cc.run("x", cwd=self.d, env=env, cfg=CFG)
        finally:
            cc.usage_log_path = old
        self.assertFalse(self.log.exists(), "a test's stand-in call reached the real usage log")
```

Note: `run()` calls `usage_log_path(env)` through the module global, so the monkeypatch works. If you changed that call to something else, adjust the test, not the design.

### 3.3 Check and commit

```bash
python -I -X utf8 scripts/test_claude_cli.py 2>&1 | tail -5          # must be OK, plus the baseline
python -I -X utf8 n8n/scripts/test_interview_agent.py 2>&1 | tail -5 # interview uses resume: same result as baseline
git add scripts/claude_cli.py scripts/test_claude_cli.py docs/TASK-token-savings.md
git commit -m "fix(usage): a resumed session logs only what its round cost; a test's stand-in stays out of the real log

claude --resume reports the session's whole cost so far: the interview's 5 rounds were logged as \$4.94 for about \$1.20.
Stand-in calls with no log of their own wrote fake rows that could hide a real usage-limit line from watch_pipeline."
```

End the message with the Co-Authored-By line your harness gives you.

---

## 4. Phase 2: the scene writer gets the film and the rig on one page (`scripts/scene_agent.py`)

### 4.1 What the writer will see

A new section is inserted into the write prompt **just before** `# Output contract` (that heading is in `agents/scene-writer.md`; you don't edit that file). It has three parts:

1. **This film's own drawings so far:** for `cast.mjs` and each `new/*.mjs` except this scene's own, the file's leading `//` comment (its own description: who each drawing is, its ids, its call shape) and its exports with their arguments. Then, for each scene already written, what it imports and from where.
2. **The rig sheet:** the `REFERENCE.md` lines of `toon`, `man`, `heroRide` and `jawan`; `glowFace` with its comment; the `P` pose names; the `FIG` kinds and `RIG` sizes; the palette keys; the `hw` and `beardType` values; every motion verb with its arguments and the element it moves.
3. **One rule:** this page replaces opening those files to find out what exists. Open one only to copy a detail that isn't here, with Grep and then Read with offset/limit.

Measured on the 10 Gurus film: rig sheet 2.6k characters, film digest at most 16.4k characters (s06, the biggest of every film on this PC). About 6k tokens in all, read from the cache at a tenth of the price, instead of 20–30 lookup turns.

### 4.2 Code

In `scripts/scene_agent.py`, add this block **directly above** the line `def write_prompt(film_dir, sid, data, cfg):` (after `kit_lines`):

```python
# ---------------------------------------------------------------- on hand: what the writer used to dig for
# Writers spent ~40% of their turns grepping kit/rig.mjs, kit/engine.mjs and this film's earlier files for names and arguments (audit,
# 2026-12-15). Both are extracted here, from the files themselves, so the page is never out of date.
VERBS = "wave blink nod swing swingL elbow jog jogT gallop bob flutter flick cloak cheer arms fire move rot show hide face brow".split()   # as in agents/scene-writer.md
RIG_BLOCKS = ("toon", "man", "heroRide", "jawan")
DIGEST_MAX = 24000      # characters; the biggest film on this PC needs 16.4k
MARK = "# Output contract"


def rig_sheet(root=ROOT):
    """The rig on one page: poses, figure kinds, palette keys, headwear, glowFace and the motion verbs with their arguments."""
    rig = (root / "kit" / "rig.mjs").read_text(encoding="utf-8")
    engine = (root / "kit" / "engine.mjs").read_text(encoding="utf-8")
    poses = re.findall(r"^\s+(\w+): \(\) =>", re.search(r"export const P = \{(.*?)\n\};", rig, re.S).group(1), re.M)
    kinds = re.findall(r"(\w+):", re.search(r"const TALL = \{([^}]*)\}", rig).group(1)) + re.findall(r"kind === '(\w+)'", rig)
    sizes = re.search(r"export const RIG = \{[^}]*\}", rig).group(0)
    glow = re.search(r"export function glowFace\(([^)]*)\)\s*\{\s*//\s*(.*)", rig)
    verbs = []
    for v in VERBS:
        m = re.search(r"const " + v + r" = \(([^)]*)\) =>(.*)", engine)
        if not m:
            raise ValueError(f"kit/engine.mjs has no motion verb {v}: update VERBS in scene_agent.py")
        moves = re.search(r"\+ '([-. ][\w.]+)'", m.group(2))
        verbs.append(f"  - `{v}({m.group(1)})`" + (f" moves `<id>{moves.group(1)}`" if moves else ""))
    ref = [l for l in kit_page(root).read_text(encoding="utf-8").splitlines() if (m := re.match(r"- `(?:const )?(\w+)", l)) and m.group(1) in RIG_BLOCKS]
    keys = ", ".join(sorted(set(re.findall(r"\bpal\.(\w+)", rig))))
    hw = ", ".join(sorted(set(re.findall(r"hw === '(\w+)'", rig))))
    beard = ", ".join(sorted(set(re.findall(r"beardType === '(\w+)'", rig)))) or "see PAL"
    return "\n".join([
        "## The rig (from kit/rig.mjs and kit/engine.mjs)",
        *ref,
        *([f"- `glowFace({glow.group(1)})`: {glow.group(2).strip()}"] if glow else []),
        f"- Poses `P.<name>()` (arms are [shoulder, elbow, held item]): {', '.join(poses)}",
        f"- `FIG(kind, k)` kinds: {', '.join(dict.fromkeys(kinds))}. Sizes: `{sizes}`",
        f"- Keys a person's palette may set: {keys}",
        f"- `hw` (headwear) the rig draws: {hw}; `beardType`: {beard}",
        "- Motion verbs in `S.J(...)` (t is scene time, d a duration, p / sc / sel a selector such as '#s01-z'):",
        *verbs,
    ])


def _file_digest(path, rel, head_max=20):
    """A file of this film as the writer needs it: its leading // comment (what it draws, its ids, its call shape) and its exports."""
    text = path.read_text(encoding="utf-8")
    head = []
    for line in text.splitlines():
        if line.startswith("//"):
            head.append(line)
            if len(head) >= head_max:
                head.append("// … (more in the file)")
                break
        elif line.strip() and not line.startswith("import"):
            break
    calls = []
    for m in re.finditer(r"^export (?:function (\w+)\s*\(([^)]*)\)|const (\w+) = (?:\(([^)]*)\)|(\w+)) =>|const (\w+)\s*=|\{([^}]*)\})", text, re.M):
        if m.group(1):
            calls.append(f"`{m.group(1)}({m.group(2)})`")
        elif m.group(3):
            calls.append(f"`{m.group(3)}({m.group(4) if m.group(4) is not None else m.group(5)})`")
        elif m.group(6):
            calls.append(f"`const {m.group(6)}`")
        else:
            calls += [f"`{n.strip()}`" for n in m.group(7).split(",") if n.strip()]
    return "\n".join([f"### `{rel}`", *head, "Exports: " + (", ".join(calls) or "none")])


def film_digest(film_dir, sid):
    """This film's own drawings (cast.mjs, the other scenes' new/*.mjs) and what each scene written so far imports; "" when there are none."""
    film_dir = Path(film_dir)
    parts = []
    if (film_dir / "cast.mjs").is_file():
        parts.append(_file_digest(film_dir / "cast.mjs", "../cast.mjs", head_max=40))
    for f in sorted((film_dir / "new").glob("*.mjs")):
        if not f.name.endswith(".test.mjs") and f.stem != sid:
            parts.append(_file_digest(f, f"../new/{f.name}"))
    used = []
    for f in sorted((film_dir / "scenes").glob("*.mjs")):
        if f.stem != sid:
            imports = re.findall(r"^import \{([^}]*)\} from '([^']+)'", f.read_text(encoding="utf-8"), re.M)
            used.append(f"- `scenes/{f.name}`: " + "; ".join(f"{src}: {', '.join(n.strip() for n in names.split(',') if n.strip())}" for names, src in imports))
    if used:
        parts.append("### What the scenes written so far import\n" + "\n".join(used))
    text = "\n\n".join(parts)
    return text if len(text) <= DIGEST_MAX else text[:DIGEST_MAX].rsplit("\n", 1)[0] + "\n… (cut here: Grep `export` in the film's new/ folder for the rest)"


def on_hand(film_dir, sid, root=ROOT):
    """The section put before the output contract: the film so far and the rig, so the writer need not open those files."""
    digest = film_digest(film_dir, sid)
    return "\n\n".join([
        "# On hand: this film so far and the rig (read this instead of opening those files)",
        "Extracted from the files themselves just before this session. It replaces opening `cast.mjs`, the other scenes' `new/*.mjs` and "
        "`scenes/*.mjs`, `kit/rig.mjs` and `kit/engine.mjs` to learn what exists and how to call it: reuse what is listed by importing it by name. "
        "Open one of them only to copy a detail this page does not give (for example the exact view of an earlier map shot), and then Grep for "
        "the name and Read only those lines (offset and limit), never the whole file.",
        "## This film's own drawings so far",
        digest or "None yet: this scene is the first to add any.",
        rig_sheet(root),
    ])
```

`kit_page` is already imported at the top of `scene_agent.py` (`from blocks import reference as kit_page`), and so are `re` and `Path`.

**Then change `write_prompt`.** Its last lines are today:

```python
    text = PROMPT.read_text(encoding="utf-8")
    for k, v in values.items():
        text = text.replace("{{" + k + "}}", str(v))
    return spec.spec_block(film_dir.parent) + text
```

Make them:

```python
    text = PROMPT.read_text(encoding="utf-8")
    for k, v in values.items():
        text = text.replace("{{" + k + "}}", str(v))
    if MARK not in text:
        raise RuntimeError(f"agents/scene-writer.md lost its '{MARK}' heading: the on-hand section has nowhere to go")
    text = text.replace(MARK, on_hand(film_dir, sid) + "\n\n" + MARK, 1)
    return spec.spec_block(film_dir.parent) + text
```

**Also give the cast writer the rig sheet.** It opened `rig.mjs` 3 times. In `draw_cast()`, after the `for k, v in values.items(): text = text.replace(...)` loop and before `node = ...`, add:

```python
    text += "\n\n" + rig_sheet()   # the rig on one page: the cast writer grepped kit/rig.mjs for these
```

Don't change `fix_prompt`. Fix sessions are already small (11–15 turns).

### 4.3 Tests: add to class `Parts` in `scripts/test_scene_agent.py`

`self.film` is a copy of `kit/fixtures/zorawar` with the scene `wazir` (see `Base.setUp`).

```python
    def test_the_rig_sheet_names_every_motion_verb_pose_and_figure_kind(self):
        sheet = sa.rig_sheet()
        for v in sa.VERBS:
            self.assertIn(f"`{v}(", sheet)
        for word in ("swordDown", "offer", "hero", "jawan", "glowFace(svg, id)", "pagriPlain", "`toon(p, pal, o)`", "moves `<id>-RA`"):
            self.assertIn(word, sheet)

    def test_the_writer_sees_this_films_own_drawings_without_opening_them(self):
        (self.film / "new").mkdir()
        (self.film / "new" / "hook.mjs").write_text("// hut   a mud hut, base on y\nimport { r2 } from '../kit.mjs';\nexport function hut(id, x, y, k = 1) { return ''; }\nexport const HUES = { a: 1 };\n", encoding="utf-8")
        (self.film / "new" / "hook.test.mjs").write_text("export function notMe() {}\n", encoding="utf-8")
        (self.film / "new" / "wazir.mjs").write_text("export function mine() {}\n", encoding="utf-8")
        (self.film / "cast.mjs").write_text("// the hero, drawn once\nexport function hero(id, k, o = {}) { return ''; }\n", encoding="utf-8")
        (self.film / "scenes").mkdir()
        (self.film / "scenes" / "hook.mjs").write_text("import { sky, man } from '../kit.mjs';\nimport { hut } from '../new/hook.mjs';\nexport default function () {}\n", encoding="utf-8")
        text = sa.write_prompt(self.film, "wazir", sa.scene_data(self.film, "wazir"), sa.envcfg.load())
        part = text[:text.index("# Output contract")]
        for want in ("### `../new/hook.mjs`", "// hut   a mud hut, base on y", "`hut(id, x, y, k = 1)`", "`const HUES`",
                     "### `../cast.mjs`", "`hero(id, k, o = {})`", "- `scenes/hook.mjs`: ../kit.mjs: sky, man; ../new/hook.mjs: hut", "## The rig"):
            self.assertIn(want, part)
        self.assertNotIn("notMe", text)                   # a test file is not a drawing
        self.assertNotIn("`mine()`", text)                # this scene's own file is the one being rewritten

    def test_a_film_with_nothing_drawn_yet_says_so_and_a_huge_one_is_cut(self):
        text = sa.write_prompt(self.film, "wazir", sa.scene_data(self.film, "wazir"), sa.envcfg.load())
        self.assertIn("None yet: this scene is the first to add any.", text)
        (self.film / "new").mkdir()
        for i in range(60):
            (self.film / "new" / f"x{i:02d}.mjs").write_text("".join(f"export function f{i}_{j}(id, x, y, k = 1) {{}}\n" for j in range(40)), encoding="utf-8")
        self.assertLessEqual(len(sa.film_digest(self.film, "wazir")), sa.DIGEST_MAX + 200)
        self.assertIn("… (cut here", sa.film_digest(self.film, "wazir"))
```

If `scene_data(self.film, "wazir")` needs `scenes/` absent for some reason (it shouldn't, since it reads only storyboard and narration), create the files after calling it.

### 4.4 Check and commit

```bash
python -I -X utf8 scripts/test_scene_agent.py 2>&1 | tail -8   # baseline + 3 new tests passing
git add scripts/scene_agent.py scripts/test_scene_agent.py
git commit -m "feat(scenes): the writer gets this film's own drawings and the rig on one page instead of digging for them

Scene writers spent ~40% of 56-76 turns grepping kit/rig.mjs, kit/engine.mjs and the film's earlier scenes for names and arguments.
Both are extracted from the files and put before the output contract; the cast writer gets the rig sheet too."
```

---

## 5. Phase 3: the storyboard writer gets word times and the block list (`scripts/storyboard.py`)

### 5.1 Code

Add these three functions to `scripts/storyboard.py` **above** `def build_prompt(`:

```python
MARK = "# Output contract"


def words_table(film_dir):
    """Every line's words with their times, its scene, where the scene starts and its length: the planner worked these out with Bash scripts
    (~10 turns) before the audit of 2026-12-15. "" when the film has no film.json or words.json yet."""
    film_dir = Path(film_dir)
    try:
        film = json.loads((film_dir / "film.json").read_text(encoding="utf-8"))
        words = json.loads((film_dir / "narration" / "words.json").read_text(encoding="utf-8"))
        times = dw.scene_times(film, words)
        rows = []
        for sid in film["order"]:
            lid = film["line"][sid]
            start, length = times[sid]
            said = " ".join(f"{w['w']}@{w['t']:.2f}" for w in words[lid]["words"])
            rows.append(f"- `{lid}` (scene `{sid}`, starts at {start:.2f} s of the film, {length:.2f} s long): {said}")
        return "\n".join(rows)
    except (OSError, ValueError, KeyError, TypeError):
        return ""


def blocks_table(root=ROOT):
    """The kit's blocks by group, each with what it draws (cut to 90 characters), from kit/blocks.json: the planner read the whole 44k file."""
    by = {}
    for name, e in json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"].items():
        d = " ".join((e.get("draws") or "").split())
        d = "" if d.endswith("see its source") else d[:90]
        pending = " (pending approval)" if e.get("status") not in (None, "approved") else ""
        by.setdefault(e.get("group", "other"), []).append(f"`{name}`" + (f" {d}" if d else "") + pending)
    return "\n".join(f"- {g}: " + "; ".join(v) for g, v in sorted(by.items()))


def on_hand(film_dir):
    """The section put before the output contract: what the planner used to compute or dig out itself."""
    table = words_table(film_dir)
    return "\n\n".join([
        "# On hand (computed by the pipeline from the inputs above: use these, do not work them out again)",
        "## Word times (input 3)",
        "Each line: its id, its scene, where the scene starts in the film and its length, then every word as word@seconds into the line's own "
        "voice clip. A shot's `at` names one of these words. Do not open words.json or write a script to read it."
        if table else "No word times yet: read input 3.",
        table,
        "## The kit's blocks (input 7), by group: the name, then what it draws",
        "Name blocks exactly as written here. Open a block card only to settle what a block can show; never read `kit/blocks.json` whole.",
        blocks_table(),
        "## The check",
        "Run the check command (step 5): it prints each problem and what is wrong. Do not open `storyboard_check.py` or any other script to learn "
        "the rules; they are in The bar.",
    ])
```

`json` and `dw` are already imported at the top of `storyboard.py`; check with Grep.

**Then change `build_prompt`.** Its `return` is today:

```python
    return spec.spec_block(film_dir.parent) + fill(PROMPT.read_text(encoding="utf-8"), {
        ...
        "film_id": film_id, "check": check_command(film_dir, out, research, cfg)[1], "notes": notes(brief)})
```

Change it to keep the filled text in a variable and insert the section:

```python
    text = fill(PROMPT.read_text(encoding="utf-8"), {
        ...unchanged...
        "film_id": film_id, "check": check_command(film_dir, out, research, cfg)[1], "notes": notes(brief)})
    if MARK not in text:
        raise RuntimeError(f"agents/storyboard.md lost its '{MARK}' heading: the on-hand section has nowhere to go")
    return spec.spec_block(film_dir.parent) + text.replace(MARK, on_hand(film_dir) + "\n\n" + MARK, 1)
```

Don't touch `fix_prompt`. A fix session already gets the exact problems.

Why `make()` needs no change: it calls `setup()` (which writes `film.json` and draft `words.json` when missing) **before** `build_prompt`, so the table is there on a real run.

### 5.2 Tests: add to class `Write` in `scripts/test_storyboard.py`

`self.film` is a copy of `kit/fixtures/zorawar` (`narration/` plus `film.json`). Its first line is `n01_hook`, scene `hook`, whose first word is `भारत` at 0.06 s (checked 2026-12-15).

```python
    def test_the_planner_gets_word_times_and_the_blocks_in_the_prompt(self):
        p = st.build_prompt(self.film, self.film / "sb.json")
        part = p[:p.index("# Output contract")]
        self.assertIn("- `n01_hook` (scene `hook`, starts at 0.00 s of the film", part)
        self.assertIn("भारत@0.06", part)
        self.assertIn("`denseRanks`", part)
        self.assertIn("Do not open `storyboard_check.py`", part)
        self.assertNotIn("{{", p)

    def test_with_no_word_times_yet_the_planner_is_sent_to_the_file(self):
        (self.film / "narration" / "words.json").unlink()
        self.assertEqual(st.words_table(self.film), "")
        self.assertIn("No word times yet: read input 3.", st.build_prompt(self.film, self.film / "sb.json"))
```

The existing test `test_the_prompt_has_no_unfilled_placeholder_and_names_the_inputs` must still pass. It wants `narration/words.json` and `storyboard_check.py` in the prompt, and both still are.

### 5.3 Check and commit

```bash
python -I -X utf8 scripts/test_storyboard.py 2>&1 | tail -5
python -I -X utf8 scripts/test_scene_agent.py 2>&1 | tail -5    # it imports storyboard: still green
git add scripts/storyboard.py scripts/test_storyboard.py
git commit -m "feat(storyboard): word times and the kit's blocks come in the prompt; the check's source stays closed

The planner spent ~10 turns computing word times with Bash and read storyboard_check.py (37k) and blocks.json (44k) whole."
```

---

## 6. Phase 4: prove it without spending Claude

1. Re-run the prompt-size snippet from phase 0. Expect the scene s06 prompt to grow by about 17–19k characters (the digest plus the rig) and the storyboard prompt by about 25k (words plus blocks; measured 24.8k on the 10 Gurus film). Growth is the point: it's read once and then from the cache, and it replaces many turns.
2. Print the new section for a real film and **read it as the writer would**: are the names right, is anything garbled, is any line cut mid-word?
   ```bash
   python -I -X utf8 - <<'EOF'
   import sys; sys.path.insert(0, "scripts")
   import scene_agent as sa
   print(sa.on_hand("pipeline/runs/20261211-103554-the-10-sikh-gurus-and-their-lives-from-g/video", "s06"))
   EOF
   ```
   Do the same for `storyboard.on_hand(...)` on the same film folder.
3. Run all four suites from phase 0 again. The result must be the baseline plus your new tests, all passing.

---

## 7. Phase 5: measure on the next real run (Razz starts it; you don't)

On Razz's next film from the panel, compare its sessions with the 10 Gurus baseline. Save this as `pipeline/tmp/turns.py` (pipeline/tmp is git-ignored scratch) and run it with the transcript folder of the new run (`C:\Users\admin\.claude\projects\E--video-automation-pipeline-runs-<run id>-video`):

```python
import json, sys, glob, os, collections
for f in sorted(glob.glob(os.path.join(sys.argv[1], "*.jsonl")), key=os.path.getmtime):
    turns, maxctx, tools, reads, first = 0, 0, collections.Counter(), [], None
    for line in open(f, encoding="utf-8"):
        try: d = json.loads(line)
        except ValueError: continue
        if d.get("type") == "user" and first is None:
            c = d["message"]["content"]; first = (c if isinstance(c, str) else json.dumps(c))[:50]
        if d.get("type") != "assistant": continue
        u = d["message"].get("usage", {}); turns += 1
        maxctx = max(maxctx, u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) + u.get("cache_creation_input_tokens", 0))
        for c in d["message"].get("content", []):
            if c.get("type") == "tool_use":
                tools[c["name"]] += 1
                if c["name"] == "Read": reads.append(os.path.basename(c["input"].get("file_path", "")))
    print(f"{os.path.basename(f)[:8]} turns={turns} maxctx={maxctx // 1000}k {dict(tools)}\n  {first}\n  reads: {reads}")
```

**Pass if:**
- Scene write sessions: median turns ≤ 45 (baseline 56–76), `rig.mjs` and `engine.mjs` read at most once each, and no earlier `scenes/*.mjs` read whole.
- Storyboard: no Read of `storyboard_check.py` or `blocks.json`, about 10 fewer Bash turns, and the check still ends at 0 problems in the same number of calls (the run's `storyboard-report.json`, `calls`).
- `logs/claude-usage.jsonl`: interview rounds now add up to about $1, and no rows with `null` cost appear while tests run.
- **Quality, the deciding test:** Razz watches the film. Same bar as the Panj Pyare and 10 Gurus films. If Razz sees a drop, revert phase 2 or 3 with `git revert <sha>` and report which one.

If the storyboard needs more check runs than before, the cause is probably the "do not open `storyboard_check.py`" sentence. Remove only that sentence and keep the rest.

---

## 8. What is deliberately not done (don't add it)

- No change to the script writer or the interview prompts (16% of cost together, not measured in detail).
- No change to fix sessions or edit sessions (already small; edits stay at high effort by Razz's rule).
- No map-coordinate sheet for map scenes. Writers grepped `nalwaMap` city positions once per map scene. Add it only if phase 5 shows map scenes still digging.
- No new dependency, no new script file in the repo, no change to `env.json`.

## 9. If something goes wrong

- `ValueError: kit/engine.mjs has no motion verb X`: someone renamed a verb in the engine. Check `agents/scene-writer.md` line "Motion in `S.J(...)`" and the engine, then update `VERBS` to match both. Never silence the error.
- `RuntimeError: ... lost its '# Output contract' heading`: someone edited the agent prompt. Find the new heading for the output section and update `MARK`. Don't fall back to appending at the end.
- A test from phase 0 that already failed still fails: leave it, and name it in your report.
- `git commit` pulls in a file you didn't change: you used the wrong `git add`. `git reset --soft HEAD~1`, then stage again by name.

## 10. Report to Razz when done

Write a short report in plain words:
- the three commit shas;
- the test results against the baseline;
- the before and after prompt sizes from phase 4;
- one line saying phase 5 waits for the next real run, and what to look at then.

Status: phases 1-4 done 2026-12-15 (528aef3, 7b320b9, b2deaaa); phase 5 waits for the next real run.
