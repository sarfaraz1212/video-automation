"""Captured frames of a Book film, tied to Scenes by their permanent Scene ID, never by position: a frame is one record with its Scene ID, its time in the Scene,
its image and its own note. Reordering or inserting Scenes cannot move a frame; a Scene that is gone leaves its frames orphaned, for review, not on a neighbour.
Saved with the project as frames.json.
"""
import json
from pathlib import Path


def add(frames, scene, scene_t, image, note=""):
    """A new list with one more frame (ids run 1, 2, 3 ... across the whole project)."""
    nxt = max((f["id"] for f in frames), default=0) + 1
    return [*frames, {"id": nxt, "scene": scene, "scene_t": scene_t, "image": image, "note": note or "", "orphaned": False}]


def _edit(frames, frame_id, **changes):
    if not any(f["id"] == frame_id for f in frames):
        raise KeyError(f"no frame {frame_id}")
    return [{**f, **changes} if f["id"] == frame_id else f for f in frames]


def set_note(frames, frame_id, note):
    return _edit(frames, frame_id, note=note)


def replace_image(frames, frame_id, image, scene_t=None):
    return _edit(frames, frame_id, image=image, **({} if scene_t is None else {"scene_t": scene_t}))


def reconcile(frames, tl):
    """Marks the frames of a Scene the timeline no longer has as orphaned (and a Scene that comes back makes them whole again)."""
    ids = {s["id"] for s in tl["scenes"]}
    return [{**f, "orphaned": f["scene"] not in ids} for f in frames]


def of_scene(frames, scene):
    return [f for f in frames if f["scene"] == scene and not f["orphaned"]]


def orphans(frames):
    return [f for f in frames if f["orphaned"]]


def load(path):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except OSError:
        return []


def save(path, frames):
    Path(path).write_bytes(json.dumps(frames, ensure_ascii=False, indent=1).encode("utf-8"))
