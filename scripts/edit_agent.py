"""Edits: the user watched the film, pointed at moments (captured frames, times in the note) and asked for changes. The scenes they point at are
changed by a Claude session each, the film is rebuilt, and a new draft is rendered next to the old one (the final check is skipped: the build's probe ran every kit check).

    python -I -X utf8 scripts\\edit_agent.py <film dir> <edit id> [--no-render]

<film dir> is a run's video folder. (scene_agent and make_film are imported inside the functions: the API imports this file for locate() and its Python has no PIL.) Reads edits/<id>/request.json, writes edits/<id>/status.json at every step, before/<scene>.mjs (the scene as it was) and the render
renders/<film>-edit-<id>.mp4.
"""
import json
import os
import re
import shutil
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import claude_cli
import envcfg

TIME = re.compile(r"(?<![\d:.])(\d{1,2}):(\d{2}(?:\.\d+)?)(?![\d:])|\bat\s+(\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?\b", re.I)


def _json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def times_in(text):
    """The film times (seconds) written in a note: 0:42, 1:05.5, at 42s."""
    return [int(m.group(1)) * 60 + float(m.group(2)) if m.group(1) else float(m.group(3)) for m in TIME.finditer(text)]


def locate(film_dir, t):
    """(scene id, time in the scene, shot name or None) of a film time; a time outside the film is clamped into it."""
    project = Path(film_dir) / "project"
    timing = _json(project / "timing.json")
    t = max(0.0, min(float(t), float(timing["TOTAL"])))
    sid = next((s for s in reversed(timing["ORDER"]) if timing["OFF"][s] <= t), timing["ORDER"][0])
    scene_t = round(t - timing["OFF"][sid], 2)
    shots = next((s["shots"] for s in _json(project / "build-data.json")["scenes"] if s["id"] == sid), [])
    shot = next((s["name"] for s in shots if s["t0"] <= scene_t < s["t1"]), shots[-1]["name"] if shots else None)
    return sid, scene_t, shot


def by_scene(film_dir, refs, text):
    """{scene id: [refs]} in film order: the scenes of the captured frames, and the scenes of the times written in the note."""
    found = {}
    for r in refs:
        found.setdefault(r.get("scene") or locate(film_dir, r["t"])[0], []).append(r)
    for t in times_in(text):
        found.setdefault(locate(film_dir, t)[0], [])
    order = _json(Path(film_dir) / "project" / "timing.json")["ORDER"]
    return {s: found[s] for s in order if s in found}


def lines_of(film_dir):
    """[(scene id, start, end, narration, shot names)] for the planner."""
    project = Path(film_dir) / "project"
    timing = _json(project / "timing.json")
    try:   # an imported film (Zorawar v6) has no shot plan: its narration lines name their scene
        said = {l.get("scene"): l.get("text", "") for l in _json(Path(film_dir) / "narration" / "lines.json").get("lines", [])}
    except (OSError, ValueError):
        said = {}
    out = []
    for s in _json(project / "build-data.json")["scenes"]:
        try:
            words = _json(Path(film_dir) / "work" / s["id"] / "scene.json").get("line", "")
        except (OSError, ValueError):
            words = said.get(s["id"], "")
        off = timing["OFF"][s["id"]]
        out.append((s["id"], off, off + timing["DUR"][s["id"]], words, [x["name"] for x in s["shots"]]))
    return out


def plan_scenes(film_dir, text, env=None, cfg=None):
    """No frame and no time in the note: one cheap Claude call, with no tools, names the scenes it is about."""
    rows = "\n".join(f"- {sid}: {a:.1f}-{b:.1f} s, shots {', '.join(shots)}. Narration: {words}" for sid, a, b, words, shots in lines_of(film_dir))
    prompt = f"""A short history film has these scenes:
{rows}

The viewer wrote this note about the film:
\"\"\"{text}\"\"\"

Which scenes does the note ask to change? Reply with JSON only: {{"scenes": ["scene id", ...]}}. Reply {{"scenes": []}} if the note does not say."""
    r = claude_cli.run(prompt, role="writer", tools=[], label="edit planner", env=envcfg.child_env(cfg, base=env), cfg=cfg, timeout=300)
    m = re.search(r"\{.*\}", r["text"], re.S)
    try:
        ids = json.loads(m.group(0)).get("scenes", []) if m else []
    except ValueError:
        ids = []
    known = [s[0] for s in lines_of(film_dir)]
    return [s for s in known if s in ids]


def _at(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"


def edit_prompt(film_dir, sid, text, refs, cfg):
    import scene_agent as sa
    film_dir = Path(film_dir).resolve()
    (_, build), _ = sa.commands(film_dir, sid, cfg)
    frames ="".join(f"\n- [{r['n']}] at film time {_at(r['t'])} (scene time {r.get('scene_t', 0):.1f} s, shot {r.get('shot') or '?'}): the frame they captured is "
                     f"`{(film_dir / 'edits' / r['edit'] / r['image']).as_posix()}`; Read it." for r in refs)
    plan = film_dir / "work" / sid / "scene.json"   # an imported film (Zorawar v6) has no shot plan
    return f"""A viewer watched a vertical history film and asked for a change. Change the scene file `{(film_dir / 'scenes' / f'{sid}.mjs').as_posix()}` (edit it in place).
The contract and the bar are in `{sa.PROMPT.as_posix()}`{f"; the plan is `{plan.as_posix()}`" if plan.is_file() else ""}.

Their note, word for word:
\"\"\"{text}\"\"\"
{f'Frames they pointed at in this scene:{frames}' if frames else 'They pointed at no frame of this scene: the note or a time in it names the scene.'}
A [n] in the note that is not listed above is a frame of another scene: another session changes that one. You change this scene only.

The voice and the timing are fixed: do not change the scene's length or its cue times.
Change what the note asks for and nothing else.
Then build until it prints 0 problems: `{build}`
Do not render or open still images (no vision check: user, 2026-12-11).
Change no file outside `{film_dir.as_posix()}`.
The note's points, numbered:
{chr(10).join(f"P{k}: {p}" for k, p in enumerate(points(text), 1))}
End your reply with one line for each point that is about this scene, and none for the others:
`P<k> DONE` or `P<k> NOT DONE: <why, in a few words>`."""


def points(text):
    """The note cut into the points the panel ticks off: one per line, and a new one at every [n]."""
    return [p.strip() for p in re.split(r"\n+|(?=\[\d+\])", text) if p.strip()]


def checklist(text, replies):
    """[{text, done, why}] for each point of the note from the scene sessions' `P<k> DONE` / `P<k> NOT DONE: why` lines.
    A point one scene did is done; done is None when no session spoke of it."""
    items = [{"text": p, "done": None, "why": ""} for p in points(text)]
    for reply in replies:
        for k, state, why in re.findall(r"^[^\w\n]*P(\d+)[^\w\n]+(DONE|NOT DONE)\b[^\w\n]*(.*)$", reply or "", re.M | re.I):
            if 1 <= int(k) <= len(items) and items[int(k) - 1]["done"] is not True:
                done = state.upper() == "DONE"
                items[int(k) - 1].update(done=done, why="" if done else why.strip())
    return items


def no_check(cmd, cwd=None, env=None):
    """make_film's runner for an edit: the `check` step answers ok (the build's probe ran every kit check), the rest runs for real."""
    import make_film
    if len(cmd) > 2 and str(cmd[2]) == "check":
        return 0, '{"ok": true}'
    return make_film.run_cmd(cmd, cwd=cwd, env=env)


def run(film_dir, edit_id, render=True, env=None, cfg=None, log=print):
    """Does the edit; returns its status, which is also in edits/<id>/status.json. Any crash ends as `failed`."""
    import make_film
    import scene_agent as sa
    cfg = cfg or envcfg.load()
    env = {**(os.environ if env is None else env), "VP_CLAUDE_EFFORT": "high"}   # edits think at high effort (user, 2026-12-11); the rest of the pipeline runs at medium
    film_dir = Path(film_dir).resolve()
    folder = film_dir / "edits" / edit_id
    status = {"status": "running", "step": "start", "message": "", "scenes": [], "render": None, "started": time.strftime("%Y-%m-%dT%H:%M:%S"), "finished": None}

    def put(**kw):
        status.update(kw)
        (folder / "status.json").write_text(json.dumps(status, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    try:
        for other in (film_dir / "edits").glob("*/status.json"):
            # a status quiet for 2 hours is an edit that was killed (api/edits.py STALE), not one that is running
            if other.parent.name != edit_id and _json(other).get("status") == "running" and time.time() - other.stat().st_mtime < 2 * 3600:
                raise RuntimeError("another edit is running")
        put()
        request = _json(folder / "request.json")
        text = request["text"]
        refs = [{**r, "edit": edit_id} for r in request.get("refs", [])]
        groups = by_scene(film_dir, refs, text)
        if not groups:
            put(step="planning")
            groups = {s: [] for s in plan_scenes(film_dir, text, env=env, cfg=cfg)}
        if not groups:
            raise RuntimeError("say which moment: capture a frame or write a time")
        put(scenes=list(groups))
        if sa._node(cfg, [sa.ROOT / "kit" / "tools" / "shim.mjs", film_dir]).returncode:   # the kit may have moved since the film was made
            raise RuntimeError("the kit shim (kit.mjs) could not be written")
        notes = {}
        for sid, mine in groups.items():
            put(step=f"editing {sid}")
            target = film_dir / "scenes" / f"{sid}.mjs"
            (folder / "before").mkdir(exist_ok=True)
            shutil.copy2(target, folder / "before" / target.name)
            r = sa._session(edit_prompt(film_dir, sid, text, mine, cfg), film_dir, sid, env, cfg)
            notes[sid] = (r.get("text") or "").strip()
        put(step="building")
        problems = sa.build_film(film_dir, cfg)
        if problems:
            for sid in groups:
                put(step=f"fixing {sid}")
                sa._session(sa.fix_prompt(film_dir, sid, problems, [], cfg), film_dir, sid, env, cfg)
            problems = sa.build_film(film_dir, cfg)
        if any("crashed" in p for p in problems):         # other build problems do not stop the render (user, 2026-12-11)
            raise RuntimeError("the build crashed: " + "; ".join(p[:300] for p in problems[:5]))
        film = None
        if render:
            put(step="rendering")
            film = make_film.make_film(film_dir, draft=True, suffix=f"-edit-{edit_id}", runner=no_check, cfg=cfg, log=log,
                                       skip_sync=any(film_dir.glob("voice/*.draft")))
            if film["failed"] in ("build", "check", "render"):   # a loudness or sync miss keeps the film (user, 2026-12-11)
                raise RuntimeError(f"the render stopped at its {film['failed']} step")
        put(status="done", step="done", render=film and Path(film["film"]).name, items=checklist(text, notes.values()))
    except Exception as e:  # noqa: BLE001
        put(status="failed", message=str(e) if isinstance(e, RuntimeError) else f"{type(e).__name__}: {e}")
    finally:
        if status["status"] == "running":                 # a BaseException (Ctrl+C) is not caught above
            put(status="failed", message="stopped")
        put(finished=time.strftime("%Y-%m-%dT%H:%M:%S"))
    return status


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    if len(args) != 2:
        print(__doc__)
        return 2
    return 0 if run(args[0], args[1], render="--no-render" not in argv)["status"] == "done" else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
