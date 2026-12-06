#!/usr/bin/env python3
"""Live progress page for the Install & start node. Prints one HTML page on stdout.

Reads (all in <pipeline>\\logs\\):
  start-services.status   state|started|step_started|step-text
  start-services.plan     key<TAB>bytes<TAB>label for every step this run will do
  start-services.steps    key<TAB>started<TAB>text for every step that has begun
  download.json           live bytes/speed of the model download in progress
  start-services.log      full output
Learns: step-history.json keeps average step durations and download speed from finished runs, so the
ETA improves every run. Defaults come from the first real run (2026-12-01, on Linux).
The page carries data-running="1" while work is in progress (it auto-refreshes until done)."""
import html, json, os, sys, time
from pathlib import Path

import vp_common as vp

L = vp.LOGS
LOG, STATUS, PLAN, STEPS, HIST, DL = (L / "start-services.log", L / "start-services.status", L / "start-services.plan",
                                      L / "start-services.steps", L / "step-history.json", L / "download.json")
now = int(time.time())
DEFAULT_SPEED = 15e6  # bytes/s for model downloads until a real speed has been measured

DEFAULTS = {"docker": 1, "rt_ml": 1, "rt_ml_build": 600, "rt_ml_cache": 15, "rt_ollama": 1, "rt_ollama_pull": 150,
            "rt_ollama_start": 8, "md_check": 1, "md_ollama": 240, "hf_image": 1, "hf_build": 326,
            "hf_cache": 10, "hf_start": 12, "hf_verify": 3}
LABELS = {"docker": "Checking Docker", "rt_ml": "Model runtimes: checking ML image",
          "rt_ml_build": "Model runtimes: building ML image", "rt_ml_cache": "Clearing Docker build cache",
          "rt_ollama": "Model runtimes: checking Ollama image", "rt_ollama_pull": "Model runtimes: downloading Ollama image",
          "rt_ollama_start": "Model runtimes: starting Ollama container", "md_check": "Models: checking the cache",
          "md_ollama": "Models: creating the Ollama model from the GGUF",
          "hf_image": "HyperFrames: checking image", "hf_build": "HyperFrames: building image",
          "hf_cache": "Clearing Docker build cache", "hf_start": "HyperFrames: starting container",
          "hf_verify": "HyperFrames: verifying CLI"}


def read_json(p, default):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return default


def dur(sec):
    sec = int(max(0, sec)); m, s = divmod(sec, 60); h, m = divmod(m, 60)
    return f"{h}h {m}m" if h else f"{m}m {s:02d}s" if m else f"{s}s"


def size(b):
    return f"{b / 1e9:.2f} GB" if b >= 1e9 else f"{b / 1e6:.0f} MB"


sys.stdout.reconfigure(encoding="utf-8")
state, started, step_started, step_text = "idle", now, now, "Not started yet: run the Video pipeline workflow"
if STATUS.exists():
    parts = STATUS.read_text(encoding="utf-8", errors="replace").strip().split("|", 3)
    if len(parts) == 4 and parts[1].isdigit() and parts[2].isdigit():
        state, started, step_started, step_text = parts[0], int(parts[1]), int(parts[2]), parts[3]
lines = LOG.read_text(encoding="utf-8", errors="replace").splitlines() if LOG.exists() else []
plan, plan_bytes, plan_label = [], {}, {}
for ln in (PLAN.read_text(encoding="utf-8").splitlines() if PLAN.exists() else []):
    f = ln.split("\t")
    if f and f[0]:
        plan.append(f[0])
        plan_bytes[f[0]] = int(f[1]) if len(f) > 1 and f[1].isdigit() else 0
        if len(f) > 2 and f[2]:
            plan_label[f[0]] = f[2]
begun = []
for ln in (STEPS.read_text(encoding="utf-8", errors="replace").splitlines() if STEPS.exists() else []):
    k, _, rest = ln.partition("\t"); ts, _, txt = rest.partition("\t")
    if ts.isdigit():
        begun.append((k, int(ts), txt))
running = state == "running"
if running and now - max(step_started, int(LOG.stat().st_mtime) if LOG.exists() else 0) > 2700:
    state, running = "stalled", False
end_ts = now if running else step_started

durations = {}
for i, (k, ts, _) in enumerate(begun):
    nxt = begun[i + 1][1] if i + 1 < len(begun) else (None if running else end_ts)
    if nxt is not None:
        durations[k] = durations.get(k, 0) + max(0, nxt - ts)

# learn from finished runs: step durations, and download speed from model steps
hist = read_json(HIST, {"avg": {}, "runs": [], "speed": None})
if state in ("done", "failed") and started not in hist.get("runs", []):
    for k, d in durations.items():
        if plan_bytes.get(k):
            if d > 5:
                sp = plan_bytes[k] / d
                hist["speed"] = round(sp if not hist.get("speed") else 0.6 * hist["speed"] + 0.4 * sp)
        else:
            old = hist["avg"].get(k)
            hist["avg"][k] = round(d if old is None else 0.6 * old + 0.4 * d, 1)
    hist["runs"] = (hist.get("runs", []) + [started])[-50:]
    try:
        HIST.write_text(json.dumps(hist, indent=1), encoding="utf-8")
    except OSError:
        pass
speed_hist = hist.get("speed") or DEFAULT_SPEED
dl = read_json(DL, None) if running else None
cur = begun[-1][0] if (running and begun) else None
if dl and (dl.get("key") != cur or now - dl.get("ts", 0) > 30):
    dl = None
live_speed = dl.get("speed") if dl and dl.get("speed", 0) > 1e5 else None


def expect(k):
    if plan_bytes.get(k):
        return plan_bytes[k] / (live_speed or speed_hist)
    return {**DEFAULTS, **hist.get("avg", {})}.get(k, 5)


cur_elapsed = (now - begun[-1][1]) if cur else 0
keys_begun = [k for k, _, _ in begun]
remaining = [k for k in plan if k not in keys_begun]
total = sum(expect(k) for k in plan) or 1
done_w = sum(min(expect(k), durations.get(k, expect(k))) for k in keys_begun if k != cur and k in plan)
if cur and dl and dl.get("total"):
    cur_frac = min(1.0, dl["done"] / dl["total"])
    cur_w, cur_left = expect(cur) * cur_frac, (dl["total"] - dl["done"]) / (live_speed or speed_hist)
else:
    cur_w = min(cur_elapsed, expect(cur) * 0.95) if cur in plan else 0
    cur_left = max(0, expect(cur) - cur_elapsed) if cur else 0
pct = 100 if state == "done" else int(min(99, 100 * (done_w + cur_w) / total)) if plan else 0
eta = sum(expect(k) for k in remaining) + cur_left
over = cur and not dl and cur_elapsed > expect(cur) * 1.2

badge = {"running": ("Running", "run"), "done": ("Done ✓", "ok"), "failed": ("Failed ✕", "bad"),
         "stalled": ("Stalled? (no activity for 45 min)", "bad"), "idle": ("Idle", "idle")}.get(state, (state, "idle"))
if running and plan:
    eta_txt = (f"about {dur(eta)} left · done around {time.strftime('%H:%M', time.localtime(now + eta))}"
               + (" · this step is taking longer than usual" if over else ""))
elif state == "done":
    eta_txt = f"finished in {dur(end_ts - started)}"
elif state in ("failed", "stalled"):
    eta_txt = f"stopped after {dur(end_ts - started)}"
else:
    eta_txt = "no estimate yet"

dl_html = ""
if dl and dl.get("total"):
    p = int(100 * min(1, dl["done"] / dl["total"]))
    sp = f"{dl['speed'] / 1e6:.1f} MB/s" if dl.get("speed") else "starting…"
    left = dur((dl["total"] - dl["done"]) / live_speed) if live_speed else "…"
    dl_html = (f'<div class="dl"><div class="dlh"><b>{html.escape(dl.get("name", ""))}</b>'
               f'<span>{size(dl["done"])} of {size(dl["total"])} · {sp} · {left} left</span></div>'
               f'<div class="bar small"><i style="width:{p}%"></i></div><div class="dlp">{p}%</div></div>')

items = []
for i, (k, ts, txt) in enumerate(begun):
    last = i == len(begun) - 1
    cls = "cur" if (last and running) else ("bad" if (last and state in ("failed", "stalled")) else "ok")
    icon = {"cur": '<span class="spin"></span>', "bad": "✕", "ok": "✓"}[cls]
    took = dur(now - ts) if cls == "cur" else dur(durations.get(k, 0)) if k in durations else ""
    items.append(f'<li class="{cls}"><span class="i">{icon}</span><span class="t">{html.escape(txt)}</span>'
                 f'<span class="d">{took}</span></li>')
if running:
    for k in remaining:
        lbl = plan_label.get(k) or LABELS.get(k, k)
        extra = f" · {size(plan_bytes[k])}" if plan_bytes.get(k) else ""
        items.append(f'<li class="todo"><span class="i">○</span><span class="t">{html.escape(lbl)}</span>'
                     f'<span class="d">~{dur(expect(k))}{extra}</span></li>')

bar_color = 'var(--ok)' if state == 'done' else 'var(--bad)' if state in ('failed', 'stalled') else 'var(--run)'
print(f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{'<meta http-equiv="refresh" content="3">' if running else ''}
<title>{f'{pct}% · ' if running else ''}Install &amp; start progress</title>
<style>
:root{{--bg:#f6f7f9;--card:#fff;--ink:#16181d;--muted:#5d6470;--line:#e3e6eb;--chip:#eef0f3;--ok:#1f8a4c;--ok-bg:#e6f4ec;
--bad:#c4322b;--bad-bg:#fbe9e8;--run:#2b59c3;--run-bg:#e8eefc}}
@media (prefers-color-scheme:dark){{:root{{--bg:#0f1115;--card:#171a20;--ink:#e8eaee;--muted:#9aa3af;--line:#262a32;--chip:#0b0d10;
--ok:#4cc282;--ok-bg:#12291d;--bad:#ff6b63;--bad-bg:#311614;--run:#7aa2ff;--run-bg:#172038}}}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,"Segoe UI",sans-serif}}
.wrap{{max-width:1000px;margin:0 auto;padding:24px 16px 48px}}
header{{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:16px}}
h1{{font-size:20px;margin:0}}.sub{{color:var(--muted);font-size:12.5px}}
.badge{{font-weight:700;padding:7px 14px;border-radius:999px}}.badge.run{{background:var(--run-bg);color:var(--run)}}
.badge.ok{{background:var(--ok-bg);color:var(--ok)}}.badge.bad{{background:var(--bad-bg);color:var(--bad)}}
.badge.idle{{background:var(--chip);color:var(--muted)}}
.now{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-bottom:16px}}
.now b{{font-size:17px;display:block;margin:2px 0}}.now span{{color:var(--muted);font-size:12.5px}}
.prow{{display:flex;align-items:center;gap:12px;margin-top:12px}}
.bar{{flex:1;height:12px;background:var(--chip);border-radius:99px;overflow:hidden}}.bar.small{{height:8px}}
.bar i{{display:block;height:100%;background:{bar_color};border-radius:99px}}.prow .bar i{{width:{pct}%}}
.pct{{font-weight:700;font-size:18px;min-width:48px;text-align:right}}
.eta{{margin-top:6px;color:var(--muted);font-size:13px}}
.dl{{margin-top:12px;padding:10px 12px;background:var(--run-bg);border-radius:10px;display:grid;grid-template-columns:1fr auto;gap:6px 12px;align-items:center}}
.dlh{{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px}}.dlh b{{font-size:13px}}
.dlh span{{font-variant-numeric:tabular-nums}}.dlp{{font-weight:700;font-variant-numeric:tabular-nums}}
.grid{{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:16px}}
@media (max-width:760px){{.grid{{grid-template-columns:1fr}}}}
ol{{list-style:none;margin:0;padding:8px;background:var(--card);border:1px solid var(--line);border-radius:12px}}
li{{display:flex;gap:8px;align-items:flex-start;padding:6px 8px;border-radius:8px}}li.cur{{background:var(--run-bg);font-weight:600}}
li.todo{{color:var(--muted)}}.t{{flex:1}}.d{{color:var(--muted);font-size:12px;white-space:nowrap;font-variant-numeric:tabular-nums}}
.i{{width:18px;flex:none;text-align:center}}li.ok .i{{color:var(--ok)}}li.bad .i{{color:var(--bad)}}
.spin{{display:inline-block;width:12px;height:12px;border:2px solid var(--run);border-right-color:transparent;border-radius:50%;
animation:r .8s linear infinite}}@keyframes r{{to{{transform:rotate(360deg)}}}}
.logbox{{display:flex;flex-direction:column-reverse;max-height:65vh;overflow:auto;background:var(--chip);border:1px solid var(--line);
border-radius:12px}}pre{{margin:0;padding:12px;font:12px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere}}
h2{{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:0 0 8px}}
footer{{color:var(--muted);font-size:12px;margin-top:16px}}
</style></head><body data-running="{1 if running else 0}"><div class="wrap">
<header><div><h1>Install &amp; start progress</h1><div class="sub">model runtimes · models · HyperFrames · started {time.strftime('%H:%M:%S', time.localtime(started))}</div></div>
<div class="badge {badge[1]}">{html.escape(badge[0])}</div></header>
<div class="now"><span>{'Now' if running else 'Last step'}</span><b>{html.escape(step_text)}</b>
<span>this step {dur(end_ts - step_started)} · total {dur(end_ts - started)}</span>
<div class="prow"><div class="bar"><i></i></div><div class="pct">{pct}%</div></div>
<div class="eta">{html.escape(eta_txt)}</div>{dl_html}</div>
<div class="grid"><div><h2>Steps</h2><ol>{''.join(items) or '<li class="ok"><span class="i">·</span>No steps yet</li>'}</ol></div>
<div><h2>Live output (last 150 lines)</h2><div class="logbox"><pre>{html.escape(chr(10).join(lines[-150:])) or 'No output yet.'}</pre></div></div></div>
<footer>{'Updates every few seconds while running. Estimates improve after each run.' if running else 'Finished. The full log is in the pipeline folder: logs/start-services.log'}</footer>
</div></body></html>""")

