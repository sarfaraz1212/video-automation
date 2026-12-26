"""The Book edit agent: an edit of a Book film from the panel's editor. The prompt is built Scene by Scene: each Scene the user pointed at gets its own frames and
its own notes, and nothing of another Scene's. The model answers with a patch (layout, camera, transition, look of the people), which is checked, applied to the
timeline, and the film is built again and rendered through the Render queue. The narration is never touched and never made again.
    python -X utf8 -m book.edit_agent <run>/video <edit id>
Same status protocol as every edit: <run>/video/edits/<id>/status.json (queued, running, done, failed).
"""
import copy
import json
import sys
import time
from pathlib import Path

from . import builder, frames, stage, story, timeline
from .styles import STYLES

FIELDS = ("layout", "camera", "transition", "cast", "note", "stage")
LOOK_RANGES = {"skin": 3, "hair": 3, "cloth": 4}


def _json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def _save(path, data):
    Path(path).write_bytes(json.dumps(data, ensure_ascii=False, indent=1).encode("utf-8"))


def locate(tl, t):
    """The Scene ID that plays at film time t (a time outside the film is clamped into it)."""
    sc = tl["scenes"]
    return next((s["id"] for s in reversed(sc) if s["start"] <= t), sc[0]["id"])


def group(refs, tl):
    """({Scene ID: [frames]} in film order, [orphans]): a frame whose Scene is not in the timeline any more is an orphan, applied to no one."""
    ids = [s["id"] for s in tl["scenes"]]
    out, lost = {}, []
    for r in refs:
        sid = r.get("scene") or locate(tl, r["t"])
        (out.setdefault(sid, []) if sid in ids else lost).append(r)
    return {s: out[s] for s in ids if s in out}, lost


def edit_prompt(tl, groups, text):
    by = {s["id"]: s for s in tl["scenes"]}
    blocks = []
    for sid, refs in groups.items():
        s = by[sid]
        pts = "\n".join(f"  - frame {r['n']} at film time {r['t']:.1f} s (scene time {r.get('scene_t', 0):.1f} s)" + (f': note "{r["note"]}"' if r.get("note") else "") for r in refs)
        now = (f"stage {json.dumps(s['stage'], ensure_ascii=False)}, camera {s['camera']}, transition {s['transition']}" if "stage" in s
               else f"layout {s['layout']}, camera {s['camera']}, transition {s['transition']}, cast {json.dumps(s['cast'])}")
        blocks.append(f"SCENE {sid} (scene {s['order']} of {len(tl['scenes'])}; narration: \"{s['text']}\")\n  now: {now}\n{pts}")
    return f"""A viewer watched a vertical animated explainer and asked for changes. The film is a list of Scenes; each Scene has a layout, a camera move, a transition and people with a look.
You may change ONLY the Scenes listed below (the ones the viewer pointed at), and only what each Scene's own frames and notes ask for. Never change the narration, the times or the ids, and never touch a Scene that is not listed.

The viewer's note for the whole edit: \"\"\"{text}\"\"\"

{chr(10).join(blocks)}

What you may set per Scene: layout ({', '.join(story.LAYOUTS)}), camera ({', '.join(story.CAMERAS)}), transition (null or {', '.join(story.TRANSITIONS)}), note (what happens, free text),
cast: {{"a": {{"skin": 0-2, "hair": 0-2, "cloth": 0-3, "glasses": true/false, "bun": true/false}}, "b": {{...}}}} (only the keys you change).
A Scene shown with a "stage" is acted by shadow puppets: to change what happens in it, give a complete replacement "stage" (set, actors, props, beats; each beat is fixed to ONE word of that Scene's narration) from this vocabulary:
{stage.VOCABULARY}
For such a Scene layout and cast do not apply.

Reply with ONE JSON object and nothing else, listing only the Scenes you change:
{{"scenes": {{"<scene id>": {{"layout": "map"}}}}}}"""


def check_patch(patch, tl, allowed):
    errs = []
    scenes = patch.get("scenes") if isinstance(patch, dict) else None
    if not isinstance(scenes, dict):
        return ['the reply must be {"scenes": {...}}']
    ids = {s["id"] for s in tl["scenes"]}
    for sid, ch in scenes.items():
        if sid not in ids:
            errs.append(f"{sid}: there is no such scene")
            continue
        if sid not in allowed:
            errs.append(f"{sid}: the viewer did not point at this scene, so it is not changed")
        if not isinstance(ch, dict):
            errs.append(f"{sid}: the change must be an object")
            continue
        for k in ch:
            if k not in FIELDS:
                errs.append(f"{sid}: {k} cannot be changed (only {', '.join(FIELDS)})")
        if "stage" in ch:
            scene = next(s for s in tl["scenes"] if s["id"] == sid)
            errs += [f"{sid}: {e}" for e in stage.check_stage(ch["stage"], scene["text"])]
        if "layout" in ch and ch["layout"] not in story.LAYOUTS:
            errs.append(f"{sid}: layout {ch['layout']!r} is not one of {', '.join(story.LAYOUTS)}")
        if "camera" in ch and ch["camera"] not in story.CAMERAS:
            errs.append(f"{sid}: camera {ch['camera']!r} is not one of {', '.join(story.CAMERAS)}")
        if "transition" in ch and ch["transition"] not in (None, *story.TRANSITIONS):
            errs.append(f"{sid}: transition {ch['transition']!r} is not null or one of {', '.join(story.TRANSITIONS)}")
        for role, look in (ch.get("cast") or {}).items():
            if role not in ("a", "b") or not isinstance(look, dict):
                errs.append(f"{sid}: cast role {role!r} must be a or b with a look")
                continue
            for k, v in look.items():
                ok = (isinstance(v, int) and not isinstance(v, bool) and 0 <= v < LOOK_RANGES[k]) if k in LOOK_RANGES else (isinstance(v, bool) if k in ("glasses", "bun") else False)
                if not ok:
                    errs.append(f"{sid}: cast {role} {k}={v!r} is not allowed")
    return errs


def apply_patch(tl, patch, edit_id, groups, text):
    """A new timeline: the patched Scenes changed, and every Scene the viewer pointed at keeps what was asked of it (instructions), on that Scene only."""
    new = copy.deepcopy(tl)
    by = {s["id"]: s for s in new["scenes"]}
    for sid, ch in patch["scenes"].items():
        s = by[sid]
        for k in ("layout", "camera", "transition", "note", "stage"):
            if k in ch:
                s[k] = ch[k]
        for role, look in (ch.get("cast") or {}).items():
            s["cast"][role] = {**(s["cast"].get(role) or {"skin": 1, "hair": 0, "cloth": 0}), **look}
    for sid, refs in groups.items():
        if text.strip():
            by[sid]["instructions"].append({"edit": edit_id, "frame": None, "note": text.strip()})
        by[sid]["instructions"].extend({"edit": edit_id, "frame": r["n"], "note": r["note"]} for r in refs if r.get("note"))
    return new


def _status(folder, **kw):
    p = Path(folder) / "status.json"
    cur = _json(p) if p.exists() else {}
    _save(p, {**cur, **kw})


def run(video, edit_id, ask=None, render=None, cfg=None, db=None, log=print):
    from . import chapter, render as rendering
    video = Path(video)
    folder = video / "edits" / edit_id
    run_dir = video.parent
    ask = ask or chapter.claude_ask("edit " + edit_id, run_dir)
    render = render or rendering.render_clip
    try:
        _status(folder, status="running", step="plan", message="", started=time.strftime("%Y-%m-%dT%H:%M:%S"))
        req = _json(folder / "request.json")
        tl = _json(run_dir / "timeline.json")
        groups, lost = group(req.get("refs", []), tl)
        fs = frames.load(run_dir / "frames.json")
        for r in req.get("refs", []):
            image = f"edits/{edit_id}/{r.get('image', '')}"
            if not any(f["image"] == image for f in fs):   # a re-run has them already
                fs = frames.add(fs, r.get("scene") or locate(tl, r["t"]), r.get("scene_t", 0), image, r.get("note", ""))
        frames.save(run_dir / "frames.json", frames.reconcile(fs, tl))
        if not groups:
            raise ValueError("no captured frame points at a Scene that is still in the film: nothing to change" + (f" ({len(lost)} orphaned)" if lost else ""))
        patch, _ = story.ask_json(ask, edit_prompt(tl, groups, req.get("text", "")), lambda p: check_patch(p, tl, set(groups)))
        new = apply_patch(tl, patch, edit_id, groups, req.get("text", ""))
        take = _json(run_dir / "voice" / "take.json")
        errs = timeline.validate(new, take, _json(run_dir / "script.json"), exists=lambda f: f == timeline.AUDIO and (run_dir / "voice" / "take.wav").exists())
        if errs:
            raise ValueError("the changed timeline fails its check: " + "; ".join(errs))
        _status(folder, step="render", scenes=sorted(patch["scenes"]))
        name = f"final-edit-{edit_id}.mp4"
        res = render(run_dir, builder.build(tl.get("style", "flat-vector"), take, new), run_dir / "voice" / "take.wav", cfg=cfg, db=db, log=log, final_name=name)
        if not res["ok"]:
            raise RuntimeError(f"{res['failed']}: {res['error']}")
        _save(run_dir / f"timeline.before-edit-{edit_id}.json", tl)
        _save(run_dir / "timeline.json", {**new, "style": tl.get("style")})
        _status(folder, status="done", step="done", message=f"Changed {len(patch['scenes'])} scene(s).", render=name, orphaned=[{"n": r["n"], "t": r["t"], "scene": r.get("scene"), "note": r.get("note", "")} for r in lost],
                finished=time.strftime("%Y-%m-%dT%H:%M:%S"))
    except Exception as e:  # noqa: BLE001  every failure reaches the panel as the edit's message
        _status(folder, status="failed", step="failed", message=f"{type(e).__name__}: {e}", finished=time.strftime("%Y-%m-%dT%H:%M:%S"))


if __name__ == "__main__":
    run(sys.argv[1], sys.argv[2])
