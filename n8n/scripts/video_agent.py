#!/usr/bin/env python3
"""Video-make agent: turns an APPROVED script into a draft video for Razz to watch locally.

Usage: video_agent.py <run id> [--approve]      (--approve marks the script approved first; for tests only)

Steps (everything lands in pipeline/runs/<id>/video/):
 1. Gate: the run's stage must be "script approved" (the findings page button). Nothing is built before that.
 2. Voice: one clip per paragraph of script/narration.txt. Razz's own cut takes in <run>/voice/nNN.mp3 are used when
    they exist; otherwise the scratch voice (edge-tts hi-IN-MadhurNeural) is made, and the video is named -scratch
    (never publish a scratch voice). Nothing is ever played aloud.
 3. Timeline: each scene lasts its voice clip plus a short lead and tail; index.html places scenes and voice.
 4. Scenes: a Claude session (the Claude CLI) writes compositions/nNN.html for each beat, reading the rule files in
    prompts\\ (style, motion, text-and-framing, characters, ...) and the research. This program checks every scene
    file, runs `hyperframes check`, and gives Claude one more try with the problems named.
 5. Snapshots (a few frames to look at) and a draft render (hyperframes render -q draft). Stage "video drafted".
Nothing is uploaded. The film is local until Razz says go.

Env: VP_CLAUDE_CMD / CLAUDE_MODEL (see script_agent.py), VP_TTS_CMD (stand-in voice: <cmd> <text file> <out file>),
VP_TTS_VOICE (default hi-IN-MadhurNeural), VP_HYPERFRAMES_CMD (default: node + the HyperFrames CLI installed with the
Hari Singh Nalwa project), VP_RENDER_QUALITY (default draft), VP_PIPELINE_DIR, VP_PROMPTS_DIR, VP_FILM_NOTES_DIR.
"""
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))      # scripts/claude_cli.py: the only code that starts Claude
import claude_cli
import db
import library
import script_agent as sa
import vp_common as vp

LEAD = 0.3          # silence before a line starts, inside its scene
PAD = 0.6           # silence after a line, inside its scene
STAGES = ["script approved", "video drafted"]
TTS_TRIES = 4
TTS_VOICE = os.environ.get("VP_TTS_VOICE", "hi-IN-MadhurNeural")
HF_CLI = Path(os.environ.get("VP_HF_CLI") or "E:/coding/shorts-github/hari-singh-nalwa/node_modules/hyperframes/dist/cli.js")
FONTS = Path(os.environ.get("VP_FONTS_DIR") or "E:/coding/shorts-github/hari-singh-nalwa/assets/fonts")


# ---------- pure helpers (tested) ----------
def split_beats(narration):
    """One beat per paragraph of narration.txt: {"id": "n01", "text", "words"}; break tags and headings are dropped."""
    beats = []
    for para in re.split(r"\n\s*\n", narration.replace("\r", "")):
        lines = [l for l in para.split("\n") if not l.lstrip().startswith("#")]
        text = re.sub(r"\s+", " ", re.sub(r"<break[^>]*/>", "", " ".join(lines))).strip()
        if text:
            beats.append({"id": f"n{len(beats) + 1:02d}", "text": text, "words": len(text.split())})
    return beats


def plan_timeline(durations):
    """[(id, voice seconds)] -> scenes in order, back to back: start, duration, voice_start."""
    plan, t = [], 0.0
    for bid, sec in durations:
        d = sec + LEAD + PAD
        plan.append({"id": bid, "start": round(t, 3), "duration": round(d, 3), "voice": round(sec, 3), "voice_start": round(t + LEAD, 3)})
        t += d
    return plan


def total_seconds(plan):
    return round(sum(p["duration"] for p in plan), 3)


def index_html(plan, width, height):
    total = total_seconds(plan)
    scenes = "\n".join(
        f'      <div id="{p["id"]}" data-composition-id="{p["id"]}" data-composition-src="compositions/{p["id"]}.html" data-start="{p["start"]}" '
        f'data-duration="{p["duration"]}" data-track-index="1" data-track-kind="graphics" data-width="{width}" data-height="{height}"></div>' for p in plan)
    voice = "\n".join(
        f'      <audio id="v-{p["id"]}" class="clip" src="assets/voice/{p["id"]}.mp3" data-start="{p["voice_start"]}" data-duration="{p["voice"]}" '
        f'data-media-start="0" data-volume="1" data-track-index="2"></audio>' for p in plan)
    return f"""<!doctype html>
<html lang="hi" data-resolution="{'portrait' if height > width else 'landscape'}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={width}, height={height}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: {width}px; height: {height}px; overflow: hidden; background: #0b0816; }}
      #root {{ width: 100%; height: 100%; position: relative; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total:.3f}" data-width="{width}" data-height="{height}">
{scenes}
{voice}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""


def scene_problems(html, entry):
    """What is wrong with one scene file (empty list = fine)."""
    i, problems = entry["id"], []
    if "<template" not in html:
        problems.append("not wrapped in <template>")
    if not re.search(rf'data-composition-id="{i}"', html):
        problems.append(f'the root element must have data-composition-id="{i}"')
    if not re.search(rf'__timelines\[\s*["\']{i}["\']\s*\]\s*=', html):
        problems.append(f'no window.__timelines["{i}"] = <paused gsap timeline>')
    m = re.search(r'data-composition-id="%s"[^>]*?data-duration="([\d.]+)"' % i, html) or re.search(r'data-duration="([\d.]+)"', html)
    if m and abs(float(m.group(1)) - entry["duration"]) > 0.05:
        problems.append(f"data-duration must be {entry['duration']} (found {m.group(1)})")
    elif not m and "<template" in html:
        problems.append(f"no data-duration={entry['duration']} on the root element")
    if "svgOrigin" in html:
        problems.append("svgOrigin is forbidden (use attribute transforms)")
    return problems


def is_approved(stage):
    return stage in STAGES


def build_scene_prompt(brief, beats, plan, prompts):
    p = prompts.as_posix()
    w, h = brief.get("width") or 1080, brief.get("height") or 1920
    rows = "\n".join(f"- {b['id']}  starts {e['start']} s, lasts {e['duration']} s (voice {e['voice']} s)\n    narration: {b['text']}\n    write: compositions/{b['id']}.html"
                     for b, e in zip(beats, plan))
    listing = "\n".join(f"   - {p}/{f}" for f in sa.prompt_files(prompts)) or "   (the folder could not be listed)"
    films = sa.film_notes_dir()
    example = films.parent / "hari-singh-nalwa" / "compositions" / "hook.html"
    lib_dir = library.library_dir(prompts)
    said = " ".join([brief.get("topic") or ""] + [b["text"] for b in beats])
    cards = library.prompt_block(library.match(said, library.load(lib_dir)), lib_dir)
    cards = (f"This film mentions these entries. Read each card and look at its frames before drawing:\n{cards}" if cards
             else "No entry matches this film's words. Still check LIBRARY.md for anyone or anything you draw.")
    return f"""You are the video builder for a short Hindi history video ({brief.get('topic')}). The script is approved and the voice is recorded.
Build the SCENES. You are working in the HyperFrames project folder (index.html is already written: it places each scene and its voice).
Read the HyperFrames skill first (invoke /hyperframes) for the composition contract.

THE FILM: {w}x{h}, {total_seconds(plan)} s in {len(beats)} scenes. Write ONE file per scene:
{rows}

THE CONTRACT FOR EACH compositions/<id>.html (the checker enforces it)
- Wrap everything in <template>. Root element: <div id="root" data-composition-id="<id>" data-start="0" data-duration="<scene seconds>" data-width="{w}" data-height="{h}">.
- Register a paused GSAP timeline: window.__timelines = window.__timelines || {{}}; window.__timelines["<id>"] = tl;  (gsap is loaded by index.html)
- Duration in the root element must equal the scene length above. Animate for the whole scene; never leave a still stretch longer than 2 seconds.
- Never use GSAP svgOrigin, or transformOrigin with scale, on SVG groups; ids unique inside the scene; no external images or fonts. The Devanagari font is
  already in assets/fonts/Mukta-Deva.woff2 (declare it with @font-face as in the example). Do not touch index.html, assets/ or other scenes.
- One Devanagari keyword per scene, top centre about 196 px from the top (safe zones for the Shorts UI), dark on bright or white on dark.
- Do not generate audio. Keep the flat 2D puppet look with dark outlines. Soft transitions at scene edges (fade or bloom), no hard cuts.
- People, animals, buildings and maps that have a library entry are drawn exactly as their card says: copy the palette and drawing functions the
  card names from its source file, unchanged in look, and compare your drawing with the card's frames. Their look is approved; keep it.
  For someone with no entry, follow {p}/people/characters.md.

THE LIBRARY: {lib_dir.as_posix()}/LIBRARY.md (read it first)
{cards}

READ FIRST (all paths are readable)
0. {p}/INDEX.md and these rule files (the full list; open the ones that matter, style and process always):
{listing}
1. {p}/style/style.md, {p}/style/motion.md, {p}/style/text-and-framing.md : the look, motion and text rules. {p}/process/review-checklist.md : past mistakes.
2. research/DOSSIER.md is at ../research/DOSSIER.md and the script at ../script/script.md (beats, what each scene should show). Use them so the pictures match the facts.
   The database tool is allowed too: {sa.db_tool_command()} facts {brief['run_id']}
3. A finished scene to copy the technique from (read only the top and the last 60 lines): {example.as_posix()}

When all {len(beats)} files are written, reply with the single word DONE."""


# ---------- tools ----------
def find_tool(name):
    exe = shutil.which(name)
    if exe:
        return exe
    for d in sorted((Path(os.environ.get("LOCALAPPDATA", "")) / "hermes" / "tools").glob("ffmpeg*/bin")):
        for cand in (d / f"{name}.exe", d / name):
            if cand.exists():
                return str(cand)
    raise RuntimeError(f"{name} was not found; put ffmpeg on PATH")


def audio_seconds(path):
    r = subprocess.run([find_tool("ffprobe"), "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        raise RuntimeError(f"cannot read the length of {path}: {r.stderr.strip()[:200]}")


def tts_cmd(text_file, out):
    if os.environ.get("VP_TTS_CMD"):
        return [t.strip('"') for t in shlex.split(os.environ["VP_TTS_CMD"], posix=False)] + [str(text_file), str(out)]
    return [sys.executable, "-X", "utf8", "-m", "edge_tts", "--voice", TTS_VOICE, "--file", str(text_file), "--write-media", str(out)]


def make_voice(run_dir, vdir, beats):
    """Fills assets/voice/nNN.mp3 for every beat. Returns ("eleven" | "scratch", [(id, seconds)])."""
    (vdir / "assets" / "voice").mkdir(parents=True, exist_ok=True)
    own = run_dir / "voice"
    kinds, durs = set(), []
    for b in beats:
        out = vdir / "assets" / "voice" / f"{b['id']}.mp3"
        if (own / f"{b['id']}.mp3").exists():
            shutil.copyfile(own / f"{b['id']}.mp3", out); kinds.add("eleven")
        else:
            txt = vdir / "assets" / "voice" / f"{b['id']}.txt"
            txt.write_text(b["text"], encoding="utf-8")
            r = None
            for attempt in range(1, TTS_TRIES + 1):   # the free voice service sometimes answers "no audio" for text that works a moment later
                r = subprocess.run(tts_cmd(txt, out), capture_output=True, text=True, encoding="utf-8", timeout=300, stdin=subprocess.DEVNULL)
                if r.returncode == 0 and out.exists() and out.stat().st_size > 0:
                    break
                out.unlink(missing_ok=True)
                if attempt < TTS_TRIES:
                    time.sleep(float(os.environ.get("VP_TTS_WAIT", "3")) * attempt)
            txt.unlink(missing_ok=True)
            if not out.exists():
                raise RuntimeError(f"voice for {b['id']} failed after {TTS_TRIES} tries: {(r.stderr or r.stdout).strip()[-200:]}")
            kinds.add("scratch")
        durs.append((b["id"], audio_seconds(out)))
    return ("scratch" if "scratch" in kinds else "eleven"), durs


def hf(vdir, *args, timeout=3600):
    """Run the HyperFrames CLI in the video folder (temp files go to the pipeline folder, on E:)."""
    if os.environ.get("VP_HYPERFRAMES_CMD"):
        base = [t.strip('"') for t in shlex.split(os.environ["VP_HYPERFRAMES_CMD"], posix=False)]
    else:
        node = shutil.which("node")
        if not node or not HF_CLI.exists():
            raise RuntimeError(f"HyperFrames CLI not found ({HF_CLI}); set VP_HF_CLI")
        base = [node, str(HF_CLI)]
    tmp = vp.PIPE / "tmp"
    tmp.mkdir(parents=True, exist_ok=True)
    env = {**os.environ, "TMP": str(tmp), "TEMP": str(tmp)}
    ff = None
    try:
        ff = str(Path(find_tool("ffprobe")).parent)
    except RuntimeError:
        pass
    if ff:
        env["PATH"] = ff + os.pathsep + env.get("PATH", "")
    return subprocess.run(base + list(args), cwd=vdir, capture_output=True, text=True, encoding="utf-8", errors="replace",
                          timeout=timeout, env=env, stdin=subprocess.DEVNULL)


def call_claude(prompt, vdir, run_dir, prompts):
    """The video writer: a Claude session in the video folder with the prompts, the run folder and the finished films readable (see scripts/claude_cli.py)."""
    films = library.source_root(library.library_dir(prompts))      # the cards' source code (the finished films)
    dirs = sa.read_dirs(prompts) + [run_dir] + ([films] if films else [])
    r = claude_cli.run(prompt, role="writer", cwd=vdir, tools=[f"Read,Write,Edit,Glob,Grep,Skill,Bash({sa.db_tool_command()}:*)"], add_dirs=dirs,
                       permission_mode="acceptEdits", timeout=3600, label=f"video {Path(vdir).name}")
    return r["raw"]


# ---------- the agent ----------
def all_scene_problems(vdir, plan):
    out = []
    for e in plan:
        f = vdir / "compositions" / f"{e['id']}.html"
        if not f.exists():
            out.append(f"compositions/{e['id']}.html was not written")
        else:
            out += [f"{e['id']}: {p}" for p in scene_problems(f.read_text(encoding="utf-8"), e)]
    return out


def run(run_id, approve=False):
    run_dir = vp.PIPE / "runs" / run_id
    brief = json.loads((run_dir / "brief.json").read_text(encoding="utf-8"))
    brief["run_id"] = run_id
    con = db.connect()
    try:
        row = db.get_run(con, run_id)
        if approve:
            db.set_stage(con, run_id, "script approved", "ok", "approved by video_agent --approve")
        elif not row or not is_approved(row["stage"]):
            raise PermissionError(f"the script is not approved yet (stage: {row['stage'] if row else 'unknown'}); approve it on the findings page first")
    finally:
        con.close()
    narration = run_dir / "script" / "narration.txt"
    if not narration.exists():
        raise FileNotFoundError("script/narration.txt is missing; run the script agent first")
    beats = split_beats(narration.read_text(encoding="utf-8"))
    if not beats:
        raise ValueError("script/narration.txt has no text")
    width, height = brief.get("width") or 1080, brief.get("height") or 1920
    vdir = run_dir / "video"
    vdir.mkdir(exist_ok=True)

    kind, durs = make_voice(run_dir, vdir, beats)
    plan = plan_timeline(durs)
    (vdir / "beats.json").write_text(json.dumps({"voice": kind, "beats": [{**b, **e} for b, e in zip(beats, plan)]}, ensure_ascii=False, indent=2), encoding="utf-8")
    (vdir / "index.html").write_text(index_html(plan, width, height), encoding="utf-8")
    (vdir / "hyperframes.json").write_text(json.dumps({
        "$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
        "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}}, indent=2), encoding="utf-8")
    (vdir / "compositions").mkdir(exist_ok=True)
    if FONTS.is_dir():
        (vdir / "assets" / "fonts").mkdir(parents=True, exist_ok=True)
        for f in FONTS.glob("*.woff2"):
            shutil.copyfile(f, vdir / "assets" / "fonts" / f.name)

    prompts = sa.prompts_dir()
    prompt = build_scene_prompt(brief, beats, plan, prompts)
    problems = []
    for attempt in (1, 2):
        call_claude(prompt if attempt == 1 else prompt + "\n\nYOUR LAST ATTEMPT FAILED THESE CHECKS, FIX THEM (rewrite only the files named): " + "; ".join(problems),
                    vdir, run_dir, prompts)
        problems = all_scene_problems(vdir, plan)
        if not problems:
            r = hf(vdir, "check")
            if r.returncode != 0:
                problems = ["hyperframes check failed: " + (r.stdout + r.stderr).strip()[-600:]]
        if not problems:
            break

    video, measured = "", None
    if not any("was not written" in p for p in problems):
        hf(vdir, "snapshot", "--at", ",".join(f"{e['start'] + e['duration'] / 2:.2f}" for e in plan), "--no-end", "-o", str(vdir / "snapshots"), timeout=900)
        out = vdir / "renders" / (f"{run_id}-scratch.mp4" if kind == "scratch" else f"{run_id}.mp4")
        out.parent.mkdir(exist_ok=True)
        r = hf(vdir, "render", "-q", os.environ.get("VP_RENDER_QUALITY", "draft"), "-o", str(out))
        if r.returncode != 0 or not out.exists():
            problems.append("render failed: " + (r.stdout + r.stderr).strip()[-400:])
        else:
            video = str(out)
            try:
                measured = round(audio_seconds(out), 3)
            except RuntimeError:
                pass

    status = "draft ready" if not problems and video else "needs review"
    con = db.connect()
    try:
        if video:
            db.add_artifact(con, run_id, "video", f"video/renders/{Path(video).name}")
        db.set_stage(con, run_id, "video drafted", "ok" if status == "draft ready" else "check",
                     f"{len(plan)} scenes, {total_seconds(plan)} s, {kind} voice" + ("" if not problems else "; " + "; ".join(problems)[:500]))
    finally:
        con.close()
    return {"run_id": run_id, "status": status, "scenes": len(plan), "seconds": total_seconds(plan), "measured_seconds": measured,
            "target_seconds": brief.get("length_s"), "voice": kind, "problems": problems, "video": video,
            "snapshots": str(vdir / "snapshots")}


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print("usage: video_agent.py <run id> [--approve]", file=sys.stderr)
        sys.exit(2)
    try:
        print(json.dumps(run(args[0], approve="--approve" in sys.argv), ensure_ascii=False))
    except (PermissionError, FileNotFoundError, ValueError, RuntimeError) as e:
        print(json.dumps({"run_id": args[0], "status": "stopped", "problems": [str(e)]}, ensure_ascii=False))
        print(f"video agent stopped: {e}", file=sys.stderr)
        sys.exit(1)
