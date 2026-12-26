"""The vision model: judges frames against the items in agents\\vision-items.json and keeps a per-film fixes file.

    python -I -X utf8 scripts\\vision_review.py --frames a.png b.png --items level,on-the-map --context shot.json \\
        [--refs r1.jpg r2.jpg] [--out review.json] [--film-dir <film dir> --film-id <id>] [--strict]

A vision model (env.json "vision_model": a claude-* name asks Claude, anything else the local Ollama model) is shown the frames (540x960, the time burned
in), the line in Hindi and English, the shot's plan, the items with what pass and fail look like, and 2-3 reference frames of the same kind. It never sees code.
For a seam item (scope "seam") the six frames across the cut are tiled into one picture. It answers with pass | fail | unsure per frame and item, a one-line note,
the region and a suggested fix, which this script writes to review.json.

The model is the one the research step uses (OLLAMA_MODEL, default qwen3.5-9b:q4_k_m, at OLLAMA_URL, default http://localhost:11434);
VP_VISION_OLLAMA=<model> (here or in env.json "env") asks that model instead.

--context is a json file: { film, scene, shot, year, kind, mode, line_hi, line_en, plan, frames: { "<frame file name>": { t, scene, shot } } }.
With --film-dir the findings go into <film dir>\\review\\FIXES-<film id>.md (see update_fixes): a list for that film only; the notes ledger stays for rules for every film.
"""
import argparse
import base64
import json
import os
import re
import shutil
import sys
import time
import urllib.request
import uuid
from datetime import date
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
import claude_cli
import envcfg

ROOT = Path(__file__).resolve().parent.parent
ITEMS_PATH = ROOT / "agents" / "vision-items.json"
PROMPT_PATH = ROOT / "agents" / "vision-review.md"
FRAME_SIZE = (540, 960)
VERDICTS = ("pass", "fail", "unsure")


def session_root():
    return ROOT / "pipeline" / "tmp"


# ---------------------------------------------------------------- items
def load_items(path=ITEMS_PATH):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return {it["id"]: it for it in data["items"]}


def select_items(all_items, ids):
    unknown = [i for i in ids if i not in all_items]
    if unknown:
        raise ValueError(f"no such vision item: {', '.join(unknown)}")
    return [all_items[i] for i in ids]


# ---------------------------------------------------------------- the prompt
def _item_block(it):
    rules = f" (rules {', '.join(it['ledger'])})" if it.get("ledger") else ""
    return f"ITEM {it['id']}{rules}\n  Question: {it['question']}\n  Pass looks like: {it['pass']}\n  Fail looks like: {it['fail']}"


def build_prompt(items, frame_names, ref_names, ctx, template=None):
    template = template if template is not None else PROMPT_PATH.read_text(encoding="utf-8")
    meta = ctx.get("frames", {})
    frames = []
    for n, name in enumerate(frame_names):
        m = meta.get(name) or {}
        bits = [f"{m['t']:.1f} s"] if isinstance(m.get("t"), (int, float)) else []
        bits += [f"scene {m['scene']}"] if m.get("scene") else []
        bits += [f"shot {m['shot']}"] if m.get("shot") else []
        frames.append(f"FRAME {name}" + (f" ({', '.join(bits)})" if bits else ""))
    refs = [f"REFERENCE {r}" for r in ref_names] or ["(none for this shot: use the level of the other frames of the film)"]
    shot_bits = [f"{k}: {ctx[k]}" for k in ("film", "scene", "shot", "kind", "mode", "year") if ctx.get(k) not in (None, "")]
    values = {
        "SHOT": "; ".join(shot_bits) or "(no context given)",
        "LINE_HI": ctx.get("line_hi") or "(not given)",
        "LINE_EN": ctx.get("line_en") or "(not given)",
        "PLAN": ctx.get("plan") or "(not given)",
        "REFS": "\n".join(refs),
        "FRAMES": "\n".join(frames),
        "ITEMS": "\n\n".join(_item_block(it) for it in items),
        "SHEET": sheet(frame_names, [it["id"] for it in items]),
    }
    out = template
    for k, v in values.items():
        out = out.replace("{" + k + "}", v)
    return out


# ---------------------------------------------------------------- the answer
def sheet(frame_names, item_ids):
    """The answer sheet the model fills in: every frame and item is already there as [verdict, what is wrong, fix], so it cannot answer other items,
    skip one unseen, or fail one without a slot for the reason (asked as an optional object, the model wrote bare "fail"s)."""
    row = ", ".join(f'"{i}": ["?", "", ""]' for i in item_ids)
    return "{\n" + ",\n".join(f' "{f}": {{{row}}}' for f in frame_names) + "\n}"


def _json_text(raw):
    fenced = re.findall(r"```(?:json)?\s*(\{.*?\})\s*```", raw, re.S)
    if fenced:
        return fenced[-1]
    a, b = raw.find("{"), raw.rfind("}")
    return raw[a:b + 1] if 0 <= a < b else None


def parse_review(raw, frame_names, item_ids):
    """One result per (frame, item), in that order. A missing, malformed or unasked answer is `unsure`, never a pass."""
    answers = {}
    text = _json_text(raw or "")
    if text:
        try:
            data = json.loads(text)
            for r in data.get("results", []) if isinstance(data, dict) else []:
                if isinstance(r, dict):
                    answers[(r.get("frame"), r.get("item"))] = r
            for f, row in data.items() if isinstance(data, dict) else []:   # the filled sheet: {frame: {item: [verdict, what is wrong, fix]}}
                for i, a in row.items() if isinstance(row, dict) else []:
                    a = list(a) + ["", ""] if isinstance(a, list) else [a, "", ""]
                    answers[(f, i)] = {"verdict": a[0], "note": a[1], "fix": a[2]}
        except ValueError:
            pass
    out = []
    for f in frame_names:
        for i in item_ids:
            a = answers.get((f, i))
            if a is None:
                out.append({"frame": f, "item": i, "verdict": "unsure", "note": "no answer from the model for this frame and item", "region": "", "fix": ""})
                continue
            verdict = str(a.get("verdict", "")).strip().lower()
            if verdict not in VERDICTS:
                out.append({"frame": f, "item": i, "verdict": "unsure", "note": f"the model's verdict {a.get('verdict')!r} is not pass, fail or unsure: {a.get('note', '')}", "region": "", "fix": ""})
                continue
            if verdict == "fail" and not str(a.get("note", "") or "").strip():   # a fail must point at the defect; one that cannot is no fail
                out.append({"frame": f, "item": i, "verdict": "unsure", "note": "the model said fail without saying what is wrong", "region": "", "fix": ""})
                continue
            out.append({"frame": f, "item": i, "verdict": verdict, "note": str(a.get("note", "")).strip(), "region": str(a.get("region", "") or ""), "fix": str(a.get("fix", "") or "")})
    return out


LOOKS = 5   # the user's rule: the local model reviews every frame 5 times and the majority decides


def vote(runs):
    """One result per (frame, item) from LOOKS answers: the verdict 3 or more of them gave; no majority is `unsure`, never a pass.
    The writer gets one finding per frame and item, not one per look: its note and fix hold every different note and fix the looks
    that gave the winning verdict found (in look order), the region the first of them gave; `votes` keeps the count of each."""
    out = []
    for i, first in enumerate(runs[0]):
        same = [r[i] for r in runs]
        counts = {v: sum(x["verdict"] == v for x in same) for v in VERDICTS}
        win = next((v for v, n in counts.items() if n * 2 > len(same)), None)
        if win is None:
            out.append({**first, "verdict": "unsure", "note": f"no majority in {len(same)} looks: {counts}", "region": "", "fix": "", "votes": counts})
        else:
            agree = [x for x in same if x["verdict"] == win]
            merged = {k: "; ".join(dict.fromkeys(x[k] for x in agree if x[k])) for k in ("note", "fix")}
            out.append({**agree[0], **merged, "region": next((x["region"] for x in agree if x["region"]), ""), "votes": counts})
    return out


# ---------------------------------------------------------------- the pictures
def _font(size):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:                                    # an old Pillow without sized default fonts
        return ImageFont.load_default()


def _burn(im, label):
    im = im.convert("RGBA")
    over = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(over)
    size = max(14, im.size[0] // 19)
    f = _font(size)
    w = int(d.textlength(label, font=f)) + 16
    d.rectangle((0, 0, w, size + 12), fill=(0, 0, 0, 170))
    d.text((8, 4), label, font=f, fill=(255, 255, 255, 255))
    return Image.alpha_composite(im, over).convert("RGB")


def make_frame(src, out, label, size=FRAME_SIZE):
    im = Image.open(src).convert("RGB").resize(size, Image.LANCZOS)
    _burn(im, label).save(out)
    return Path(out)


def seam_strip(frames, out, labels, tile=(360, 640)):
    if len(frames) != 6:
        raise ValueError(f"a seam strip needs exactly 6 frames, got {len(frames)}")
    sheet = Image.new("RGB", (tile[0] * 3, tile[1] * 2))
    for i, (p, lab) in enumerate(zip(frames, labels)):
        im = _burn(Image.open(p).convert("RGB").resize(tile, Image.LANCZOS), lab)
        sheet.paste(im, ((i % 3) * tile[0], (i // 3) * tile[1]))
    sheet.save(out)
    return Path(out)


# ---------------------------------------------------------------- the review
OLLAMA_MODEL = "qwen3.5-9b:q4_k_m"           # the research step's model (n8n/scripts/find_sources.py)


def local_model(env=None):
    """The Ollama model that judges every frame when no Claude vision model is set (see claude_model): VP_VISION_OLLAMA names
    the model; unset or a yes/no switch means the research step's model."""
    env = os.environ if env is None else env
    v = (env.get("VP_VISION_OLLAMA") or "").strip()
    return v if v and v.lower() not in ("0", "1", "no", "yes", "false", "true") else env.get("OLLAMA_MODEL") or OLLAMA_MODEL


def claude_model(env=None, cfg=None):
    """The Claude model that judges the frames (VP_VISION_MODEL, else env.json "vision_model"), or None: then the local Ollama model does."""
    m = (os.environ if env is None else env).get("VP_VISION_MODEL") or (cfg or {}).get("vision_model") or ""
    return m if m.startswith("claude-") else None


def ready(env=None, cfg=None):
    """None when the Ollama vision model answers and can see images, else why not. Asked before a run spends anything on Claude."""
    env = {**((cfg or envcfg.load()).get("env") or {}), **(os.environ if env is None else env)}
    model, url = local_model(env), env.get("OLLAMA_URL", "http://localhost:11434").rstrip("/")
    req = urllib.request.Request(url + "/api/show", json.dumps({"model": model}).encode("utf-8"), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            caps = json.loads(resp.read().decode("utf-8")).get("capabilities") or []
    except (OSError, ValueError) as e:
        return f"vision: Ollama has no answer for {model} at {url} ({e}); is Docker running and the model pulled (ollama pull {model})?"
    if "vision" not in caps:
        return f"vision: the Ollama model {model} cannot see images (it can: {', '.join(caps) or 'nothing'}); set VP_VISION_OLLAMA in env.json to a vision model"
    return None


IMAGE_TOKENS = 560   # measured: 8 frames took ~4100 tokens on qwen3.5:9b; Ollama's default context (4096) is too small for a scene


def context_size(prompt, images):
    """The smallest context that holds the pictures, the prompt and a 4k answer, in steps of 1024: the smaller it is, the more of the model fits on the GPU."""
    return -(-(len(images) * IMAGE_TOKENS + len(prompt) // 2 + 4096) // 1024) * 1024


def _ollama(prompt, images, model, env, timeout, seed=0, keep=False):
    """The same question put to the local Ollama model (see local_model): no cost, no tools, so the pictures are attached in the order the prompt
    names them (references first). Returns {text, cost 0, seconds}. The model must take images (a vision projector in Ollama)."""
    env = os.environ if env is None else env
    note = ("The pictures are attached to this message in this order: " + ", ".join(p.name for p in images)
            + ". Where this brief says to read a file, look at that attached picture. Answer in the format asked.\n\n")
    body = {"model": model, "stream": False, "think": False, "keep_alive": "5m" if keep else 0, "options": {"temperature": 0.6, "seed": seed, "num_ctx": context_size(note + prompt, images)},   # 5 independent looks: at temperature 0 they would all be the same
            "messages": [{"role": "user", "content": note + prompt, "images": [base64.b64encode(p.read_bytes()).decode("ascii") for p in images]}]}
    req = urllib.request.Request(env.get("OLLAMA_URL", "http://localhost:11434").rstrip("/") + "/api/chat", json.dumps(body).encode("utf-8"),
                                 {"Content-Type": "application/json"})
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            text = json.loads(resp.read().decode("utf-8")).get("message", {}).get("content", "")
    except OSError as e:
        raise RuntimeError(f"ollama ({model}): {e}") from None
    return {"text": text, "cost": 0.0, "seconds": round(time.time() - t0, 1)}


def _ask(frames, items, ctx, refs, scopes, env, cfg, strip_labels, timeout):
    """One Claude session, or the local model's looks, about `items`; returns (results with the caller's frame names, the call's result, the model used)."""
    session = session_root() / f"vision-{uuid.uuid4().hex[:8]}"
    session.mkdir(parents=True, exist_ok=True)
    try:
        meta = ctx.get("frames", {})
        names = {}                                                       # name the model sees -> the caller's frame name
        if "seam" in scopes:
            labels = strip_labels or [f"frame {i + 1}" for i in range(len(frames))]
            seam_strip(frames, session / "f01.png", labels)
            names["f01.png"] = "strip"
            sent_ctx = {**ctx, "frames": {"f01.png": {"scene": ctx.get("scene"), "shot": ctx.get("shot")}}}
        else:
            sent = {}
            for i, p in enumerate(frames):
                n = f"f{i + 1:02d}.png"
                m = meta.get(p.name) or {}
                make_frame(p, session / n, f"{m['t']:.1f} s" if isinstance(m.get("t"), (int, float)) else p.stem)
                names[n] = p.name
                sent[n] = m
            sent_ctx = {**ctx, "frames": sent}
        ref_names = []
        for i, r in enumerate(refs):
            r = Path(r)
            n = f"r{i + 1:02d}{r.suffix.lower() or '.jpg'}"
            Image.open(r).convert("RGB").resize(FRAME_SIZE, Image.LANCZOS).save(session / n)
            ref_names.append(n)
        prompt = build_prompt(items, list(names), ref_names, sent_ctx)
        claude, ids = claude_model(env, cfg), [it["id"] for it in items]
        if claude:                  # one look: each one is paid for. claude_cli holds the one-session-at-a-time lock
            label = f"vision {ctx.get('film', '')} {ctx.get('scene', '')} {','.join(ids)}"[:120]
            r = claude_cli.run(prompt, role="vision", cwd=session, tools=["Read"], timeout=timeout, env=env, cfg=cfg, label=label)
            results, used = parse_review(r["text"], list(names), ids), claude
        else:
            local = local_model(env)
            pics, runs, r = [session / n for n in ref_names + list(names)], [], {"cost": 0.0, "seconds": 0.0}
            for look in range(LOOKS):   # a failure stops the run
                one = _ollama(prompt, pics, local, env, timeout, seed=look + 1, keep=look < LOOKS - 1)   # loaded once for all looks, freed after the last
                runs.append(parse_review(one["text"], list(names), ids))
                r["seconds"] += one["seconds"]
            results, used = vote(runs), f"ollama:{local}"
    finally:
        shutil.rmtree(session, ignore_errors=True)
    ledger = {it["id"]: it["ledger"] for it in items}
    for x in results:
        caller = names[x["frame"]]
        m = meta.get(caller) or {}
        x["frame"] = caller
        x["t"] = m.get("t", ctx.get("t"))
        x["scene"] = m.get("scene", ctx.get("scene"))
        x["shot"] = m.get("shot", ctx.get("shot"))
        x["ledger"] = ledger[x["item"]]
    return results, r, used


def review(frames, item_ids, ctx, refs=(), env=None, cfg=None, out=None, strip_labels=None, timeout=900):
    """Shows the frames to the vision model (claude_model, else local_model) in one call and returns { film, items, frames, results, cost, seconds, model, models }.
    results: one per (frame, item) with verdict, note, region, fix, and t, scene, shot and ledger filled in for the fixes file."""
    all_items = load_items()
    items = select_items(all_items, item_ids)
    scopes = {it["scope"] for it in items}
    if "seam" in scopes and len(scopes) > 1:
        raise ValueError("a seam item is judged on a strip of 6 frames: ask for it in its own review")
    frames = [Path(f) for f in frames]
    cfg = cfg if cfg is not None else envcfg.load()
    env = {**(cfg.get("env") or {}), **(os.environ if env is None else env)}   # env.json's settings reach this process too, not only its children
    results, r, used = _ask(frames, items, ctx, refs, scopes, env, cfg, strip_labels, timeout)
    got = {(x["frame"], x["item"]): x for x in results}
    cost, seconds, models = r.get("cost") or 0, r.get("seconds") or 0, [used]
    order = [it["id"] for it in items]
    frame_order = list(dict.fromkeys(f for f, _ in got))
    results = [got[(f, i)] for f in frame_order for i in order if (f, i) in got]
    rv = {"film": ctx.get("film"), "items": order, "frames": [p.name for p in frames], "results": results,
          "cost": round(cost, 6) if cost else None, "seconds": round(seconds, 1), "model": used, "models": models}
    if out:
        Path(out).parent.mkdir(parents=True, exist_ok=True)
        Path(out).write_text(json.dumps(rv, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return rv


# ---------------------------------------------------------------- the per-film fixes file
def _fixes_paths(film_dir, film_id):
    d = Path(film_dir) / "review"
    return d, d / "fixes.json", d / f"FIXES-{film_id}.md"


def open_rows(film_dir):
    state = Path(film_dir) / "review" / "fixes.json"
    if not state.is_file():
        return []
    return [r for r in json.loads(state.read_text(encoding="utf-8"))["rows"] if r["status"] == "open"]


def update_fixes(film_dir, film_id, results):
    """Merges one review into <film dir>\\review\\FIXES-<film id>.md (the table) and fixes.json (the state it is made from).
    A fail adds an open row (or reopens a fixed one); a pass on the same item, scene and shot marks an open row fixed; unsure changes nothing.
    Rows keep their ids. Returns the rows."""
    d, state, md = _fixes_paths(film_dir, film_id)
    data = json.loads(state.read_text(encoding="utf-8")) if state.is_file() else {"film": film_id, "rows": []}
    rows = data["rows"]
    today = date.today().isoformat()
    touched = set()
    failing = {f"{x['item']}|{x.get('scene')}|{x.get('shot')}" for x in results if x["verdict"] == "fail"}     # one failing frame of a shot keeps its row open
    for x in results:
        key = f"{x['item']}|{x.get('scene')}|{x.get('shot')}"
        row = next((r for r in rows if r["key"] == key), None)
        if x["verdict"] == "fail":
            if row is None:
                rows.append({"id": f"F{len(rows) + 1:02d}", "key": key, "item": x["item"], "ledger": x.get("ledger", []), "scene": x.get("scene"), "shot": x.get("shot"),
                             "t": x.get("t"), "what": x.get("note", ""), "region": x.get("region", ""), "fix": x.get("fix", ""), "status": "open", "first_seen": today, "last_seen": today})
                touched.add(key)
            else:
                if key in touched:                                   # a second frame of the same shot in this review: keep the first note, the earliest time
                    ts = [v for v in (row.get("t"), x.get("t")) if isinstance(v, (int, float))]
                    row["t"] = min(ts) if ts else row.get("t")
                else:
                    if row["status"] == "fixed":
                        row["reopened"] = True
                    row.update(status="open", what=x.get("note", "") or row["what"], fix=x.get("fix", "") or row["fix"], t=x.get("t", row.get("t")), region=x.get("region", ""), last_seen=today)
            touched.add(key)
        elif x["verdict"] == "pass" and row is not None and row["status"] == "open" and key not in failing:
            row.update(status="fixed", fixed_on=today)
    data["rows"] = rows
    d.mkdir(parents=True, exist_ok=True)
    state.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    md.write_text(render_fixes(film_id, rows), encoding="utf-8")
    return rows


def render_fixes(film_id, rows):
    n_open = sum(1 for r in rows if r["status"] == "open")
    lines = [f"# Fixes for {film_id}", "",
             f"Made by the vision review for THIS film only (rules for every film live in the notes ledger). {n_open} open, {len(rows) - n_open} fixed.", ""]
    if not rows:
        lines += ["Nothing to fix: the vision review found nothing.", ""]
        return "\n".join(lines)
    if not n_open:
        lines += ["Nothing to fix: every finding is fixed.", ""]
    lines += ["| id | time | scene | shot | what is wrong | rule | fix to make | status |", "|---|---|---|---|---|---|---|---|"]
    order = sorted(rows, key=lambda r: (r["status"] != "open", r["id"]))
    for r in order:
        t = f"{r['t']:.1f} s" if isinstance(r.get("t"), (int, float)) else ""
        rule = ", ".join(filter(None, [*r.get("ledger", []), r["item"]]))
        cell = lambda s: str(s or "").replace("|", "/").replace("\n", " ")        # noqa: E731
        status = r["status"] + (" (came back)" if r.get("reopened") and r["status"] == "open" else "")
        lines.append(f"| {r['id']} | {t} | {cell(r.get('scene'))} | {cell(r.get('shot'))} | {cell(r['what'])} | {cell(rule)} | {cell(r['fix'])} | {status} |")
    lines.append("")
    return "\n".join(lines)


# ---------------------------------------------------------------- the command line
def main(argv=None, env=None, cfg=None):
    ap = argparse.ArgumentParser(description="Judge frames against the vision items.")
    ap.add_argument("--frames", nargs="+", required=True)
    ap.add_argument("--items", required=True, help="comma-separated item ids from agents/vision-items.json")
    ap.add_argument("--context", help="json file with the shot's context")
    ap.add_argument("--refs", nargs="*", default=[])
    ap.add_argument("--out", help="review.json to write")
    ap.add_argument("--film-dir")
    ap.add_argument("--film-id")
    ap.add_argument("--strict", action="store_true", help="exit 1 when any verdict is fail")
    a = ap.parse_args(argv)
    ctx = json.loads(Path(a.context).read_text(encoding="utf-8")) if a.context else {}
    if cfg is None:
        try:
            cfg = envcfg.load()
        except OSError:
            cfg = {}
    rv = review(a.frames, [i for i in a.items.split(",") if i], ctx, a.refs, env=env, cfg=cfg, out=a.out)
    if a.film_dir:
        update_fixes(a.film_dir, a.film_id or ctx.get("film") or "film", rv["results"])
    fails = [x for x in rv["results"] if x["verdict"] == "fail"]
    print(f"vision review: {len(rv['results'])} verdicts, {len(fails)} fail, {sum(1 for x in rv['results'] if x['verdict'] == 'unsure')} unsure, cost {rv['cost']}")
    return 1 if (a.strict and fails) else 0


if __name__ == "__main__":
    sys.exit(main())
