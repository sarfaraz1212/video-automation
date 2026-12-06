#!/usr/bin/env python3
"""Disk space check for the install step (runs as an n8n node before anything is downloaded).

Works out exactly what is still missing (Docker images to build or pull, model files to download, the
Ollama model to create from its GGUF), adds the build cache (kept: nothing is deleted) and a safety
margin, and compares that with free space on the drive of the Hugging Face cache and on the drive that
holds Docker Desktop's disk image.

Prints JSON: {"enough": bool, "need_gb", "free_gb", "items": [...], "page": "<html fragment>"} and
writes <pipeline>\\logs\\space-report.html (opened in Chrome when there is not enough space).
Item sizes are estimates."""
import html, json, shutil, subprocess, time

import vp_common as vp

GB = 1024 ** 3
BUILD_CACHE_GB = 8.0   # cache the two image builds leave behind; it is kept
MARGIN_GB = 3.0        # keep some room for renders, logs and the OS


def image_exists(name):
    return subprocess.run([vp.docker_exe() or "docker", "image", "inspect", name], capture_output=True,
                          stdin=subprocess.DEVNULL).returncode == 0


def free_gb(path):
    while not path.exists() and path != path.parent:
        path = path.parent
    return shutil.disk_usage(path).free / GB


def main():
    up, why = vp.docker_up()
    docker_disk = vp.docker_disk_dir()
    items, any_build = [], False
    for name, how, gb, label in vp.IMAGES:
        if not up or not image_exists(name):
            items.append({"kind": "image", "name": name, "how": how, "gb": gb, "label": label})
            any_build |= how == "build"
    for m in vp.MODELS:
        if vp.hf_state(m)[0] != "present":
            items.append({"kind": "model", "name": m["repo"], "how": "download", "gb": m["bytes"] / GB,
                          "label": m["label"]})
        if m["kind"] == "gguf" and not vp.ollama_manifest(m["ollama"]):
            items.append({"kind": "model", "name": m["ollama"], "how": "create from the GGUF (copy)",
                          "gb": m["bytes"] / GB, "label": m["label"] + " in Ollama"})

    need = sum(i["gb"] for i in items)
    img_need = sum(i["gb"] for i in items if i["kind"] == "image") + (BUILD_CACHE_GB if any_build else 0)
    mdl_need = sum(i["gb"] for i in items if i["kind"] == "model")
    peak = need + (BUILD_CACHE_GB if any_build else 0) + (MARGIN_GB if items else 0)
    free_models = free_gb(vp.HF_HOME)
    free_docker = free_gb(docker_disk) if docker_disk else free_models
    same_disk = not docker_disk or docker_disk.drive.upper() == vp.HF_HOME.drive.upper()
    if same_disk:
        free = free_models
        enough = free >= peak
    else:  # images and models land on different drives: check each on its own
        free = min(free_models, free_docker)
        enough = free_docker >= img_need + MARGIN_GB / 2 and free_models >= mdl_need + MARGIN_GB / 2
    problem = ""
    if not up:
        enough, problem = False, f"Docker Desktop is not running ({why[:120]})"
    elif docker_disk and str(docker_disk).upper().startswith(vp.SYSTEM_DRIVE):
        enough, problem = False, f"Docker's disk image is on the system drive ({docker_disk}): move it to {vp.DRIVE} first"

    report = {"enough": enough, "problem": problem, "nothing_to_install": not items, "need_gb": round(need, 1),
              "peak_gb": round(peak, 1), "free_gb": round(free, 1), "same_disk": same_disk,
              "free_models_disk_gb": round(free_models, 1), "free_docker_disk_gb": round(free_docker, 1),
              "docker_disk": str(docker_disk or ""), "models_dir": str(vp.HF_HOME),
              "short_by_gb": round(max(0, peak - free), 1) if same_disk and not enough and not problem else None,
              "items": items, "checked": time.strftime("%Y-%m-%d %H:%M")}
    page = render(report)
    vp.LOGS.mkdir(parents=True, exist_ok=True)
    (vp.LOGS / "space-report.html").write_text(
        f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" '
        f'content="width=device-width, initial-scale=1"><title>Disk space</title></head><body style="margin:0">{page}</body></html>',
        encoding="utf-8")
    report["page"] = page
    print(json.dumps(report, indent=2))


def render(r):
    rows = "".join(f'<tr><td>{html.escape(i["label"])}<div class="m">{html.escape(i["name"])}</div></td>'
                   f'<td>{i["how"]}</td><td class="n">{i["gb"]:.1f} GB</td></tr>' for i in r["items"])
    pct = min(100, int(100 * r["peak_gb"] / r["free_gb"])) if r["free_gb"] else 100
    verdict = ("✓ Enough space" if r["enough"] else "✕ " + html.escape(r["problem"]) if r.get("problem")
               else f'✕ Not enough space · free up about {r["short_by_gb"] or "?"} GB')
    return f"""<style>
.sp{{--bg:#f6f7f9;--card:#fff;--ink:#16181d;--muted:#5d6470;--line:#e3e6eb;--chip:#eef0f3;--ok:#1f8a4c;--ok-bg:#e6f4ec;--bad:#c4322b;--bad-bg:#fbe9e8;
background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,"Segoe UI",sans-serif;padding:24px 16px;min-height:100vh;box-sizing:border-box}}
@media (prefers-color-scheme:dark){{.sp{{--bg:#0f1115;--card:#171a20;--ink:#e8eaee;--muted:#9aa3af;--line:#262a32;--chip:#20242c;
--ok:#4cc282;--ok-bg:#12291d;--bad:#ff6b63;--bad-bg:#311614}}}}
.sp .w{{max-width:820px;margin:0 auto}}.sp h1{{font-size:20px;margin:0 0 4px}}.sp .sub{{color:var(--muted);font-size:12.5px}}
.sp .v{{display:inline-block;margin:14px 0;font-weight:700;padding:7px 14px;border-radius:999px;
background:var({'--ok-bg' if r['enough'] else '--bad-bg'});color:var({'--ok' if r['enough'] else '--bad'})}}
.sp .cards{{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:16px}}
.sp .c{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px}}
.sp .c b{{display:block;font-size:22px}}.sp .c span{{color:var(--muted);font-size:12.5px}}
.sp .bar{{height:12px;background:var(--chip);border-radius:99px;overflow:hidden;margin:4px 0 18px}}
.sp .bar i{{display:block;height:100%;width:{pct}%;background:var({'--ok' if r['enough'] else '--bad'})}}
.sp table{{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}}
.sp td,.sp th{{padding:9px 12px;border-top:1px solid var(--line);text-align:left;vertical-align:top}}.sp th{{border-top:0;color:var(--muted);font-size:12px}}
.sp .n{{text-align:right;white-space:nowrap}}.sp .m{{color:var(--muted);font-size:12px;overflow-wrap:anywhere}}
</style><div class="sp"><div class="w"><h1>Disk space check</h1><div class="sub">checked {r['checked']}</div>
<div class="v">{verdict}</div>
<div class="cards"><div class="c"><b>{r['free_gb']} GB</b><span>free now</span></div>
<div class="c"><b>{r['need_gb']} GB</b><span>to download / build</span></div>
<div class="c"><b>{r['peak_gb']} GB</b><span>needed at the peak (incl. build cache, kept, + 3 GB margin)</span></div></div>
<div class="sub">Peak need vs free space</div><div class="bar"><i></i></div>
{'<table><tr><th>Still to install</th><th>How</th><th class="n">Size</th></tr>' + rows + '</table>' if rows else '<p>Everything is already installed: nothing to download.</p>'}
</div></div>"""


if __name__ == "__main__":
    main()

