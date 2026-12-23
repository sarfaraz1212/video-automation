"""The Space edit agent: an edit of a Space film from the panel's editor. Each Scene the user pointed at is rewritten by one Sonnet call with its own
frames and notes, checked like a new Scene, and the film is built and rendered to its own file. The narration is never touched and never made again.
    python -X utf8 -m space.edit_agent <run>/video <edit id>
Same status protocol as every edit: <run>/video/edits/<id>/status.json (queued, running, done, failed).
"""
import json
import re
import shutil
import sys
import time
from pathlib import Path

from book.edit_agent import group

from . import assets as catalogue_of
from . import briefs, builder, check, plan, scenes, video
from . import render as rendering


class Cannot(Exception):
    """The writer's answer that a Scene's code cannot do what was asked."""


def _json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def _status(folder, **kw):
    p = Path(folder) / "status.json"
    cur = _json(p) if p.exists() else {}
    p.write_bytes(json.dumps({**cur, **kw}, ensure_ascii=False, indent=1).encode("utf-8"))


def edit_prompt(tl, i, plan_bodies, assets, code, refs, note, folder):
    frames = "\n".join(f"- frame {r['n']} at film time {r['t']:.1f} s (scene time {r.get('scene_t', 0):.1f} s), file {Path(folder) / r['image']}"
                       + (f': note "{r["note"]}"' if r.get("note") else "") for r in refs)
    return scenes.scene_prompt(tl, i, plan_bodies, assets) + briefs.fill(briefs.EDIT, CODE=code, NOTE=note or "(none)", FRAMES=frames)


def run(video_dir, edit_id, ask=None, render=None, cfg=None, db=None, probe=check.probe, film_check=check.film_check, log=print):
    video_dir = Path(video_dir)
    folder, run_dir = video_dir / "edits" / edit_id, video_dir.parent
    cfg = cfg or video.envcfg.load()
    render = render or rendering.render_film
    ask = ask or (lambda prompt: video.claude(prompt, cwd=run_dir, label=f"space edit {edit_id}", model=video.WRITER_MODEL, effort=video.WRITER_EFFORT))
    original = None      # set once the project holds the new code: a failure builds the old one back

    def writer(prompt):
        reply = ask(prompt)
        if m := re.match(r"\s*CANNOT:[ \t]*(.*)", reply):
            raise Cannot(m[1].strip())
        return reply

    try:
        _status(folder, status="running", step="scenes", message="", started=time.strftime("%Y-%m-%dT%H:%M:%S"))
        req = _json(folder / "request.json")
        tl, film, have = _json(run_dir / "timeline.json"), _json(run_dir / "plan.json"), video.film_assets(run_dir)
        groups, lost = group(req.get("refs", []), tl)
        if not groups:
            raise ValueError("no captured frame points at a Scene that is still in the film: nothing to change" + (f" ({len(lost)} orphaned)" if lost else ""))
        bodies = {b["id"]: b for b in film["bodies"]}
        km = video.sizes(film, plan.known(plan.BODIES_DIR, catalogue_of.catalogue()))
        ids = [s["id"] for s in tl["scenes"]]
        new, cannot = {}, []
        for sid, refs in groups.items():
            i = ids.index(sid)
            code = (run_dir / "scenes" / f"{sid}.js").read_text(encoding="utf-8")
            prompt = edit_prompt(tl, i, bodies, have, code, refs, req.get("text", ""), folder)
            try:
                code, _, warnings = scenes.ask_code(writer, prompt, scenes.checker(run_dir, tl, i, have, km, cfg, probe, {}))
                new[sid] = code, warnings
            except Cannot as e:
                cannot.append(f"scene {i + 1}: {e}")
        if not new:
            raise Cannot("; ".join(cannot))

        _status(folder, step="render", scenes=sorted(new))
        work = run_dir / "try" / f"edit-{edit_id}" / "scenes"
        shutil.copytree(run_dir / "scenes", work, dirs_exist_ok=True)
        for sid, (code, _) in new.items():
            (work / f"{sid}.js").write_bytes(code.encode("utf-8"))
        original = lambda: builder.build(run_dir, tl, run_dir / "scenes", have)
        project = builder.build(run_dir, tl, work, have)
        found = film_check(project, tl, km, cfg)
        if not found["ok"]:
            raise ValueError("the changed film fails its check: " + "; ".join([f["message"] for f in found["faults"] if f["kind"] == "hard"] + [json.dumps(e, ensure_ascii=False) for e in found["errors"]]))
        name = f"final-edit-{edit_id}.mp4"
        res = render(run_dir, tl, cfg=cfg, db=db, log=log, final_name=name)
        if not res["ok"]:
            raise RuntimeError(f"{res['failed']}: {res['error']}")
        for sid, (code, warnings) in new.items():
            js, record = run_dir / "scenes" / f"{sid}.js", run_dir / "scenes" / f"{sid}.json"
            js.replace(js.with_name(f"{sid}.before-edit-{edit_id}.js"))
            js.write_bytes(code.encode("utf-8"))
            record.write_text(json.dumps({**_json(record), "warnings": warnings, "edited": edit_id}, ensure_ascii=False, indent=1), encoding="utf-8")
        original = None
        _status(folder, status="done", step="done", message=f"Changed {len(new)} scene(s)." + (" Not changed, " + "; ".join(cannot) if cannot else ""), render=name,
                orphaned=[{"n": r["n"], "t": r["t"], "scene": r.get("scene"), "note": r.get("note", "")} for r in lost], finished=time.strftime("%Y-%m-%dT%H:%M:%S"))
    except Exception as e:  # noqa: BLE001  every failure reaches the panel as the edit's message
        if original:
            original()
        message = f"This needs a new video, so nothing was changed. {e}" if isinstance(e, Cannot) else f"{type(e).__name__}: {e}"
        _status(folder, status="failed", step="failed", message=message, finished=time.strftime("%Y-%m-%dT%H:%M:%S"))


if __name__ == "__main__":
    run(sys.argv[1], sys.argv[2])
