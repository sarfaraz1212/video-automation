"""A narrow look at one still of every shot, by the local Ollama vision model (never Claude): yes/no questions picked from the shot's own plan.

Why narrow: asked "is anything wrong?" the model raised false alarms on good frames; asked one concrete question each, it caught floating
mountains, hidden figures, silhouettes, an empty scene and a giant throne (test of 2026-12-15, qwen3.5:9b, 7 of 8 faults). It cannot judge
factions or whose turban is whose: the storyboard check does that in code. A "yes" to a fault question is a fail; without Ollama nothing fails.
"""
import base64
import json
import os
import re
import urllib.request

from PIL import Image

import vision_review as vr

FAULTS = {   # id: (question, applies(shot)); the wording is the one that caught the faults in the 2026-12-15 test
    "empty": ("Is the scene almost empty, with no person or animal visible?", lambda s: True),
    "hidden-figure": ("Is any person mostly hidden behind a dark blob or other object?", lambda s: bool(s.get("cast")) or s["kind"] == "fight"),
    "silhouette": ("Are the people drawn as plain black silhouettes without faces?",
                   lambda s: not re.search(r"silhouett", json.dumps(s, ensure_ascii=False), re.I)),
    "floating": ("Do any mountains float, i.e. is there a visible band of plain sky or background between the bottom of the mountains and the ground?",
                 lambda s: s["kind"] != "map"),
    "flags": ("Do any flags hang in the sky with their pole not standing on any wall or ground?", lambda s: s["kind"] != "map"),
    "scale": ("Is there a throne or tent that is far larger than the person standing near it (the person is under half its height)?",
              lambda s: s["kind"] != "map"),
}
FIX = {
    "empty": "the shot is empty: put what the plan describes on screen",
    "hidden-figure": "move or shrink what covers the figure, or move the figure, so it reads",
    "silhouette": "draw the people with colour and faces, unless the plan asks for silhouettes",
    "flags": "stand each flag pole on a wall or the ground",
    "floating": "set the base of the mountain, building or pole on the ground line (kit/probe.json has the boxes)",
    "scale": "fix the scale against what stands beside it",
}


def questions(shot):
    return {k: q for k, (q, ok) in FAULTS.items() if ok(shot)}


def _png(path, width=540):
    im = Image.open(path).convert("RGB")
    im.thumbnail((width, width * 2))
    from io import BytesIO
    b = BytesIO()
    im.save(b, "JPEG", quality=85)
    return base64.b64encode(b.getvalue()).decode("ascii")


def _ask(image, qs, model, url, timeout=600):
    listing = "\n".join(f'"{k}": {q}' for k, q in qs.items())
    prompt = ("You are checking one frame of a cartoon history film. Answer each question about THIS picture only. Reply with JSON: an object whose keys "
              "are the question ids and whose values are \"yes\" or \"no\". Then a key \"sees\" with one short sentence on what the picture shows.\n" + listing)
    body = {"model": model, "stream": False, "think": False, "format": "json", "keep_alive": "30m",
            "options": {"temperature": 0, "num_ctx": 4096},
            "messages": [{"role": "user", "content": prompt, "images": [image]}]}
    req = urllib.request.Request(url + "/api/chat", json.dumps(body).encode("utf-8"), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(json.loads(r.read().decode("utf-8"))["message"]["content"])


def check_shot(png, shot, env=None):
    """[{shot, item, note, fix}] for one still; [] when the shot is fine or Ollama cannot answer (the render is never blocked by this)."""
    env = os.environ if env is None else env
    url = env.get("OLLAMA_URL", "http://localhost:11434").rstrip("/")
    qs = questions(shot)
    try:
        got = _ask(_png(png), qs, vr.local_model(env), url)
    except (OSError, ValueError, KeyError) as e:
        print(f"vision: shot {shot['id']} not looked at ({e})")
        return []
    fails = []
    for k in qs:
        v = got.get(k)
        v = v.get("a") if isinstance(v, dict) else v
        if str(v).strip().lower() == "yes":
            fails.append({"shot": shot["id"], "item": k, "note": qs[k], "fix": FIX[k]})
    return fails
