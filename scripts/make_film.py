"""The finish in one command: build, check, render, level the sound, verify the sync, make the contact sheets, write a RESULT draft.

    python -I -X utf8 scripts\\make_film.py <film dir> [--draft] [--skip-sync] [--ratio 16:9]

Stops on the first failing step and prints which. <film dir> is a kit film folder (film.json, narration/, voice/, scenes...).
Outputs: <film dir>/project (the HyperFrames project), work/<name>-raw.mp4 (the raw render), renders/<name>.mp4 (levelled),
review/sheet-1s-NN.jpg and sheet-2s-NN.jpg (time burned in), RESULT-draft.md, make-film.json (the step numbers).
<name> = <film id>[-draft][-scratch]; a scratch-voice render always ends in -scratch.mp4.
--ratio 16:9 makes the landscape film (1920x1080) instead of the portrait one: the portrait project is built and looked at first (its probe says where each
shot looks), then the landscape project is built from it into <film dir>/project-landscape and every later step runs on that. Its files end in -landscape.
"""
import json
import re
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import render_queue

ROOT = Path(__file__).resolve().parent.parent
TARGET_LUFS = -14.5
LUFS_WINDOW = 0.5
CEILING_DBTP = -1.0
SYNC_MIN_RATIO, SYNC_MAX_MEDIAN, SYNC_MAX_P95 = 0.7, 0.15, 1.0
STEPS = ["build", "check", "render", "loudness", "sync", "sheets", "result"]
FONT = "C\\:/Windows/Fonts/arialbd.ttf"       # a system font, read only


# ---------------- pure helpers (tested) ----------------
def at_list(bd, shot_offset=0.3):
    """Times (film seconds) for `hyperframes check --at`: every shot start + 0.3 s, every shot middle, every seam, every whip midpoint."""
    total = bd["total"]
    ts = set()
    for sc in bd["scenes"]:
        off = sc["off"]
        for sh in sc["shots"]:
            if sh["t1"] - sh["t0"] > shot_offset:
                ts.add(off + sh["t0"] + shot_offset)
            ts.add(off + (sh["t0"] + sh["t1"]) / 2)
        for tr in sc.get("transitions", []):
            if tr["kind"] == "whip":                 # the whip runs t-0.17 .. t+0.22: sample inside it on both sides of the hit
                ts.update([off + tr["t"] - 0.08, off + tr["t"] + 0.03, off + tr["t"] + 0.12])
            else:
                ts.add(off + tr["t"] + 0.2)
    for sm in bd["seams"]:
        ts.update([sm["t"], sm["t"] + 0.05])
    return sorted({round(t, 2) for t in ts if 0 < t < total - 0.05})


def thin(ts, n):
    """At most n of the times, evenly spread, always keeping the first and the last. None or 0: no limit."""
    if not n or len(ts) <= n:
        return list(ts)
    if n == 1:
        return [ts[0]]
    return [ts[round(i * (len(ts) - 1) / (n - 1))] for i in range(n)]


def parse_ebur128(text):
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", text)
    p = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", text)
    if not i or not p:
        raise ValueError("no ebur128 summary in the ffmpeg output")
    return float(i[-1]), float(p[-1])


def plan_gain(lufs, tp, target=TARGET_LUFS, ceiling=CEILING_DBTP):
    """The gain in dB that brings the film to the target, and whether the limiter is needed to keep the true peak under the ceiling."""
    gain = round(target - lufs, 2)
    return gain, (tp + gain) > ceiling


def loudness_ok(lufs, tp):
    return abs(lufs - TARGET_LUFS) <= LUFS_WINDOW and tp <= CEILING_DBTP


def budget_seconds(budget):
    """`--budget` value (ms as a number or digits, `90s`, `8m`) in seconds; HyperFrames refuses anything under 30 s."""
    s = str(budget).strip().lower()
    secs = float(s[:-1]) * 60 if s.endswith("m") else float(s[:-1]) if s.endswith("s") else float(s) / 1000
    if secs < 30:
        raise ValueError(f"check budget {budget} is under the 30 s HyperFrames allows")
    return secs


def check_findings(report, waive=None):
    """(errors, warning count, waived) from a `hyperframes check --json` report.
    errors: every finding of severity error that no waiver covers, with its category and time. The contrast category is ledger L23 (text against its
    background, 3:1 or better, at every --at time including inside whips and crossfades): its errors stop the film like any other.
    waive: [{code, reason, text?}] from film.json check.waive. A waiver needs a code and a reason; with `text` it covers only the finding with that text."""
    waive = waive or []
    for w in waive:
        if not w.get("code") or not str(w.get("reason", "")).strip():
            raise ValueError(f"a check waiver needs a code and a reason: {json.dumps(w, ensure_ascii=False)}")
    errors, waived, warnings, seen_error = [], [], 0, False
    for cat, body in report.items():
        if not isinstance(body, dict) or "findings" not in body:
            continue
        for f in body["findings"]:
            if f.get("severity") == "error":
                seen_error = True
                item = {"category": cat, "code": f.get("code"), "message": f.get("message"), "time": f.get("time"), "text": f.get("text"), "selector": f.get("selector")}
                hit = next((w for w in waive if w["code"] == f.get("code") and ("text" not in w or w["text"] == f.get("text"))), None)
                if hit:
                    waived.append({**item, "reason": hit["reason"]})
                else:
                    errors.append(item)
            elif f.get("severity") == "warning":
                warnings += 1
    if report.get("ok") is False and not seen_error:
        errors.append({"category": "check", "code": "not_ok", "message": "the report says ok: false", "time": None})
    return errors, warnings, waived


def sync_ok(summary):
    n, m = summary.get("timed_words", 0), max(1, summary.get("script_words", 1))
    med, p95 = summary.get("median_abs_delta"), summary.get("p95_abs_delta")
    reasons = []
    if n / m < SYNC_MIN_RATIO:
        reasons.append(f"only {n}/{m} words timed (needs {SYNC_MIN_RATIO:.0%})")
    if med is None or med > SYNC_MAX_MEDIAN:
        reasons.append(f"median |delta| {med} s (needs <= {SYNC_MAX_MEDIAN})")
    if p95 is None or p95 > SYNC_MAX_P95:
        reasons.append(f"p95 |delta| {p95} s (needs <= {SYNC_MAX_P95})")
    return not reasons, reasons


# ---------------- running things ----------------
def run_cmd(cmd, cwd=None, env=None):
    r = subprocess.run([str(c) for c in cmd], cwd=cwd, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r.returncode, (r.stdout if r.returncode == 0 else (r.stdout or "") + (r.stderr or ""))


def measure_loudness(path, cfg=None):
    cfg = cfg or envcfg.load()
    r = subprocess.run([cfg["ffmpeg"], "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", env=envcfg.child_env(cfg))
    return parse_ebur128(r.stderr)


def make_film(film_dir, draft=False, runner=run_cmd, cfg=None, measure=None, skip_sync=False, log=print, clock=time.monotonic, ratio=None, suffix="", queue=None):
    """One film, start to finish, through the global Render queue: it takes a ticket, waits for its turn (one render at a time across every Workspace)
    and holds the lock for the whole call. A film that already has a ticket, or whose ticket was cancelled, is not made: failed is "queue".
    queue: the queue's SQLite file; None means the admin database. A film inside the TMP folder is scratch (a test's or a trial's) and takes no ticket."""
    cfg = cfg or envcfg.load()
    film = Path(film_dir).resolve()
    tmp = (cfg.get("env") or {}).get("TMP")
    if not queue and tmp and Path(tmp).resolve() in film.parents:
        return _make_film(film_dir, draft, runner, cfg, measure, skip_sync, log, clock, ratio, suffix)
    try:
        with render_queue.lock(str(film), "sikh", queue, log) as job:
            res = _make_film(film_dir, draft, runner, cfg, measure, skip_sync, log, clock, ratio, suffix)
            if res["failed"]:
                job["error"] = f"stopped at {res['failed']}"
            return res
    except (render_queue.AlreadyQueued, render_queue.Cancelled, render_queue.Interrupted) as e:
        res = {"film": None, "raw": None, "project": None, "failed": "queue", "steps": [{"name": "queue", "ok": False, "seconds": 0, "detail": {"error": str(e)}}]}
        log(f"[queue] FAILED: {e}")
        if not isinstance(e, render_queue.AlreadyQueued):    # a repeated request must not overwrite the record of the render that is queued or running
            (film / "make-film.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
        return res


def _make_film(film_dir, draft, runner, cfg, measure, skip_sync, log, clock, ratio, suffix):
    film = Path(film_dir).resolve()
    meta = json.loads((film / "film.json").read_text(encoding="utf-8"))
    env = envcfg.child_env(cfg)
    ratio = ratio or meta.get("ratio") or "9:16"                 # film.json may carry it: video_agent writes it from the brief
    if ratio not in ("9:16", "16:9"):
        raise ValueError(f"the film kit draws 9:16 and 16:9; not {ratio}")
    landscape = ratio == "16:9"
    portrait = film / "project"                               # always built: for 16:9 its probe is where each shot looks
    project = film / "project-landscape" if landscape else portrait
    name = meta["id"] + ("-draft" if draft else "") + ("-scratch" if meta.get("voice") == "scratch" else "") + ("-landscape" if landscape else "") + suffix   # suffix: an edit render, which must not overwrite the one that was watched
    raw, final = film / "work" / f"{name}-raw.mp4", film / "renders" / f"{name}.mp4"
    measure = measure or (lambda p: measure_loudness(p, cfg))
    res = {"film": str(final), "raw": str(raw), "project": str(project), "failed": None, "steps": []}
    node, cli = cfg["node"], cfg["hyperframes"]

    def step(sname, fn):
        t0 = time.time()
        log(f"[{sname}] ...")
        try:
            ok, detail = fn()
        except Exception as e:  # noqa: BLE001
            ok, detail = False, {"error": f"{type(e).__name__}: {e}"}
        res["steps"].append({"name": sname, "ok": ok, "seconds": round(time.time() - t0, 1), "detail": detail})
        log(f"[{sname}] {'OK' if ok else 'FAILED'} ({res['steps'][-1]['seconds']} s)" + ("" if ok else f": {json.dumps(detail, ensure_ascii=False)[:600]}"))
        if not ok:
            res["failed"] = sname
        return ok

    def build():
        def one(cmd, where):
            (where / "build-report.json").unlink(missing_ok=True)
            rc, out = runner(cmd, cwd=str(ROOT), env=env)
            try:
                return True, out, json.loads((where / "build-report.json").read_text(encoding="utf-8")).get("problems", [])
            except Exception:  # noqa: BLE001
                return False, out, []                            # no report: the build crashed
        # --probe: the scenes are looked at in headless Chrome and every kit check runs; their problems are reported, the film is made anyway (user, 2026-12-11)
        built, out, problems = one([node, ROOT / "kit" / "build.mjs", film, "--out", portrait, "--probe"], portrait)
        if landscape and built:
            rc, out = runner([node, ROOT / "kit" / "framing.mjs", portrait], cwd=str(ROOT), env=env)
            built = rc == 0
            if built:
                built, out, more = one([node, ROOT / "kit" / "build.mjs", film, "--out", project, "--probe", "--frame", "landscape", "--framing", portrait / "framing.json"], project)
                problems += more
        if problems:
            res["build_problems"] = problems
        return built, {"problems": problems, "output": out[-400:]}

    def check():
        # Timed on the 178 s Zorawar fixture: ~190 s to open the page plus ~2.5 s a sample (293 samples = 12.5 min); the craft pass pushed it past 11 min with 171 samples.
        # So: no craft pass and no tween-boundary sampling by default (at_list already covers shot starts, middles, seams and whips); film.json "check" can turn them on.
        cfg_check = meta.get("check", {})
        budget = cfg_check.get("budget", "25m")
        budget_seconds(budget)                                  # a bad budget is an error before the browser starts
        bd = json.loads((project / "build-data.json").read_text(encoding="utf-8"))
        at = thin(at_list(bd), cfg_check.get("maxSamples"))
        cmd = [node, cli, "check", project, "--json", f"--at={','.join(str(t) for t in at)}", f"--budget={budget}"]
        if not cfg_check.get("craft", False):
            cmd.append("--no-craft")
        if cfg_check.get("atTransitions", False):
            cmd.append("--at-transitions")
        t0 = clock()
        rc, out = runner(cmd, cwd=str(project), env=env)
        took = clock() - t0
        try:
            report, _ = json.JSONDecoder().raw_decode(out[out.index("{"):])      # with errors hyperframes exits 1 and stderr progress lines follow the JSON
        except Exception:  # noqa: BLE001
            return False, {"error": "the check printed no JSON", "output": out[-400:]}
        errors, warnings, waived = check_findings(report, cfg_check.get("waive"))
        res["waived"] = waived
        (film / "work").mkdir(exist_ok=True)
        (film / "work" / "check-report.json").write_text(json.dumps(report, ensure_ascii=False)[:5_000_000], encoding="utf-8")
        detail = {"samples": len(at), "errors": errors, "warnings": warnings, "waived": waived, "seconds": round(took, 1)}
        if took >= budget_seconds(budget):
            detail["errors"] = errors + [{"category": "check", "code": "budget_used_up", "message": f"the check used its whole time budget ({budget}), so what it covered is unknown: raise film.json check.budget or lower the samples", "time": None}]
            return False, detail
        return not errors and (rc == 0 or bool(waived)), detail

    def render():
        raw.parent.mkdir(parents=True, exist_ok=True)
        rc, out = runner([node, cli, "render", project, "-q", "draft" if draft else "delivery", "-o", raw, "--quiet"], cwd=str(project), env=env)
        return rc == 0 and raw.exists(), {"output": out[-300:]}

    def loudness():
        before = measure(raw)
        gain, limit = plan_gain(*before)
        final.parent.mkdir(parents=True, exist_ok=True)
        af = f"volume={gain}dB" + (",alimiter=limit=0.891:level=disabled" if limit else "")
        rc, out = runner([cfg["ffmpeg"], "-hide_banner", "-y", "-i", raw, "-af", af, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", meta["total"], final], cwd=str(film), env=env)
        if rc != 0:
            return False, {"error": out[-400:]}
        after = measure(final)
        rc2, dur = runner([cfg["ffprobe"], "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", final], cwd=str(film), env=env)
        length = float(dur.strip()) if rc2 == 0 and dur.strip() else None
        res["loudness"] = {"before": list(before), "gain_db": gain, "after": list(after)}
        res["length"] = length
        ok = loudness_ok(*after) and (length is None or abs(length - meta["total"]) < 0.1)
        return ok, {"before": list(before), "gain_db": gain, "limiter": limit, "after": list(after), "length": length, "want": f"{TARGET_LUFS} +/-{LUFS_WINDOW} LUFS, true peak <= {CEILING_DBTP}, length {meta['total']} s"}

    def sync():
        if skip_sync:
            return True, {"skipped": True}
        out_json = film / "work" / f"{name}-sync.json"
        rc, out = runner([cfg["python"], "-I", "-X", "utf8", ROOT / "kit" / "tools" / "verify_sync.py", film, final, out_json], cwd=str(ROOT), env=env)
        if rc != 0 or not out_json.exists():
            return False, {"error": out[-400:]}
        summary = json.loads(out_json.read_text(encoding="utf-8"))
        ok, reasons = sync_ok(summary)
        res["sync"] = {k: summary.get(k) for k in ("timed_words", "script_words", "median_abs_delta", "p95_abs_delta")}
        return ok, {**res["sync"], "misses": len(summary.get("misses", [])), "reasons": reasons}

    def sheets():
        review = film / "review"
        review.mkdir(exist_ok=True)
        made = []
        for every in (1, 2):
            vf = (f"fps=1/{every},scale=270:480,drawtext=fontfile='{FONT}':text='%{{pts\\:hms}}':x=6:y=6:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.6,tile=7x4")
            pattern = review / f"sheet-{every}s-%02d.jpg"
            rc, out = runner([cfg["ffmpeg"], "-hide_banner", "-y", "-i", final, "-vf", vf, "-q:v", "3", pattern], cwd=str(film), env=env)
            if rc != 0:
                return False, {"error": out[-400:]}
            made += sorted(str(p) for p in review.glob(f"sheet-{every}s-*.jpg"))
        res["sheets"] = made
        return bool(made), {"files": len(made)}

    def result():
        lines = [f"# RESULT (draft) {meta['id']}", "", f"- film: `{final}`", f"- raw render: `{raw}`", f"- quality: {'draft' if draft else 'delivery'}"]
        c = next((s for s in res["steps"] if s["name"] == "check"), None)
        if c:
            lines.append(f"- check: {c['detail'].get('samples')} samples, {len(c['detail'].get('errors', []))} errors, {c['detail'].get('warnings')} warnings, {len(c['detail'].get('waived', []))} waived")
            for w in c["detail"].get("waived", []):
                lines.append(f"  - waived {w['category']}/{w['code']} at {w.get('time')} s ({w.get('text') or w.get('selector')}): {w['reason']}")
        if "loudness" in res:
            L = res["loudness"]
            lines.append(f"- loudness: {L['before'][0]} LUFS / {L['before'][1]} dBTP, gain {L['gain_db']} dB, now {L['after'][0]} LUFS / {L['after'][1]} dBTP; length {res.get('length')} s")
        if "sync" in res:
            lines.append(f"- sync: {res['sync']['timed_words']}/{res['sync']['script_words']} words timed, median {res['sync']['median_abs_delta']} s, p95 {res['sync']['p95_abs_delta']} s")
        lines.append(f"- sheets: {len(res.get('sheets', []))} in `{film / 'review'}`")
        lines.append("")
        lines.append("| step | ok | seconds |\n|---|---|---|")
        lines += [f"| {s['name']} | {'yes' if s['ok'] else 'NO'} | {s['seconds']} |" for s in res["steps"]]
        (film / "RESULT-draft.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
        return True, {"file": str(film / "RESULT-draft.md")}

    for sname, fn in zip(STEPS, [build, check, render, loudness, sync, sheets, result]):
        if not step(sname, fn):
            break
    (film / "make-film.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    return res


if __name__ == "__main__":
    ratio = sys.argv[sys.argv.index("--ratio") + 1] if "--ratio" in sys.argv else None
    args = [a for i, a in enumerate(sys.argv[1:]) if not a.startswith("--") and not (a == ratio and sys.argv[i] == "--ratio")]
    if len(args) != 1:
        sys.exit(__doc__)
    out = make_film(args[0], draft="--draft" in sys.argv, skip_sync="--skip-sync" in sys.argv, ratio=ratio)
    print("FILM READY: " + out["film"] if not out["failed"] else f"STOPPED at {out['failed']}")
    sys.exit(0 if not out["failed"] else 1)
