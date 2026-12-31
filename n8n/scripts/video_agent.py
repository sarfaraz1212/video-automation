#!/usr/bin/env python3
"""Video-make agent: turns an APPROVED script into a film for Razz to watch locally.

Usage: video_agent.py <run id> [--approve]      (--approve marks the script approved first; for tests only)

Everything lands in pipeline/runs/<id>/video/ (the film folder):
 1. Gate: the run's script must be approved (the findings page button). Nothing is built before that.
 2. Scratch voice (edge-tts, one clip per paragraph) timed with Whisper; Razz's own cut takes in <run>/voice/<line>.mp3
    are used when they exist. A scratch-voice film ends in -scratch.mp4 and is never published. Nothing is played aloud.
 3. Shot plan (scripts/storyboard.py). A plan that fails its check stops here, before any scene is paid for.
 4. Scenes written, built, looked at and fixed (scripts/scene_agent.py), then the whole film: checks, vision, draft render, self-review.
 5. ElevenLabs briefs: the one-take text is written to <run>/voice/ELEVENLABS-one-take.txt and the agent waits. When
    <run>/voice/take.mp3 is there, the next run cuts it into lines, times them, splices Razz's फ़तेह (only if Razz put takes\fateh.mp3 in the film) and renders the film.
Nothing is uploaded: delivery is scripts/deliver_film.py, only on Razz's go.

Stages: storyboard ready, scenes built, self-review passed | self-review: N open, waiting for voice, film ready.
Env: VP_CLAUDE_CMD (see scripts/claude_cli.py), VP_TTS_CMD (stand-in voice: <cmd> <text file> <out file>), VP_TTS_VOICE,
VP_TTS_WAIT, VP_PIPELINE_DIR, VP_VIDEO_STEPS (a python file whose class Steps stands in for the slow and paid steps).
"""
import hashlib
import importlib.util
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import time
import traceback
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(ROOT / "scripts"))
import claude_cli
import db
import draft_words as dw
import envcfg
import storyboard as st
import storyboard_check as sc
import vp_common as vp

CFG = envcfg.load()
STAGES = ("script approved", "voice ready", "storyboard ready", "scenes built", "assets ready", "waiting for voice", "film ready", "video drafted")
TTS_TRIES = 4
TTS_VOICE = os.environ.get("VP_TTS_VOICE", "hi-IN-MadhurNeural")
REDONE = ("storyboard.json", "storyboard-report.json", "draft-done.json", "cast.mjs", "kit.mjs", "narration/words.json",
          "scenes", "new", "work", "voice", "project", "review")                  # what a changed script makes stale (renders are kept)


# ---------- small parts (tested) ----------
def split_beats(narration):
    """One beat per paragraph of narration.txt: {"id": "n01", "text", "words"}; break tags and headings are dropped."""
    beats = []
    for para in re.split(r"\n\s*\n", narration.replace("\r", "")):
        lines = [l for l in para.split("\n") if not l.lstrip().startswith("#")]
        text = re.sub(r"\s+", " ", re.sub(r"<break[^>]*/>", "", " ".join(lines))).strip()
        if text:
            beats.append({"id": f"n{len(beats) + 1:02d}", "text": text, "words": len(text.split())})
    return beats


def beat_names(script_md, n):
    """[(line id, scene name)]: the ids of the script's beat table (n03_baghmar) when they match the paragraphs, else n01/s01."""
    ids = list(dict.fromkeys(re.findall(r"(?<![\w-])n\d+[a-z]?_[a-z0-9_]+", script_md or "")))
    if len(ids) != n:
        return [(f"n{i:02d}", f"s{i:02d}") for i in range(1, n + 1)]
    out, seen = [], {}
    for lid in ids:
        name = lid.split("_", 1)[1].replace("_", "-").strip("-") or "scene"
        name = name if name[0].isalpha() else f"s-{name}"
        seen[name] = seen.get(name, 0) + 1
        out.append((lid, name if seen[name] == 1 else f"{name}{seen[name]}"))
    return out


def is_approved(stage):
    return bool(stage) and (stage in STAGES or stage.startswith("self-review"))


def one_take(lines):
    """The text to paste into ElevenLabs: Eleven v4 ignores break tags, a blank line is the pause (prompts/audio/voice.md)."""
    return "\n\n".join(l["text"] for l in lines) + "\n"


def own_fateh(film):
    """Razz's own word take, only when Razz put one in the film's takes folder: the voice comes from Razz's take alone (user, 2026-12-23)."""
    return (film / "takes" / "fateh.mp3").is_file()


def ends_in_fateh(text):
    words = [w for w in re.split(r"[\s.,;:!?\"'()\-–—…।]+", unicodedata.normalize("NFC", text)) if w]
    return bool(words) and words[-1] in {unicodedata.normalize("NFC", x) for x in ("फ़तेह", "फ़तह", "फतेह", "फतह")}


def lock(run_dir):
    """An open file that holds the video's lock, or None when another agent holds it. Closing it (or dying) frees it."""
    f = open(Path(run_dir) / "video-agent.lock", "a+b")
    f.seek(0)
    try:
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        f.close()
        return None
    return f


def _json(path, default=None):
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else default


def _write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def tts_cmd(text_file, out):
    if os.environ.get("VP_TTS_CMD"):
        return [t.strip('"') for t in shlex.split(os.environ["VP_TTS_CMD"], posix=False)] + [str(text_file), str(out)]
    return [sys.executable, "-X", "utf8", "-m", "edge_tts", "--voice", TTS_VOICE, "--file", str(text_file), "--write-media", str(out)]


def audio_seconds(path):
    r = subprocess.run([CFG["ffprobe"], "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True)
    try:
        return round(float(r.stdout.strip()), 3)
    except ValueError:
        return None


# ---------- the slow and paid steps ----------
class Steps:
    def __init__(self, run_dir):
        self.run_dir = Path(run_dir)

    def _tool(self, *args):
        """A kit tool, with the pipeline's Python (it has Whisper) and everything on E:."""
        r = subprocess.run([CFG["python"], "-I", "-X", "utf8", *[str(a) for a in args]], capture_output=True, text=True, encoding="utf-8",
                           errors="replace", env=envcfg.child_env(CFG), stdin=subprocess.DEVNULL)
        if r.returncode:
            raise RuntimeError(f"{Path(str(args[0])).name} failed: {(r.stderr or r.stdout).strip()[-600:]}")
        return r.stdout

    def sync(self):
        """Copy this run and runs.db to the R2 bucket (scripts/r2_sync.py). Only with VP_R2_SYNC=1 and r2_bucket in env.json.
        Best effort: a bucket that cannot be reached is said in the returned text, never raised, so it cannot stop a film."""
        if os.environ.get("VP_R2_SYNC") != "1" or not CFG.get("r2_bucket"):
            return ""
        said = []
        for args in (("push-run", self.run_dir), ("push-db",)):
            try:
                r = subprocess.run([CFG["python"], "-I", "-X", "utf8", str(ROOT / "scripts" / "r2_sync.py"), *[str(a) for a in args]],
                                   capture_output=True, text=True, encoding="utf-8", errors="replace", env=envcfg.child_env(CFG),
                                   stdin=subprocess.DEVNULL, timeout=600)
                if r.returncode:
                    said.append(f"R2 sync failed ({args[0]}): {(r.stderr or r.stdout).strip()[-200:]}")
            except Exception as e:
                said.append(f"R2 sync failed ({args[0]}): {e}")
        return "; ".join(said)

    def scratch_voice(self, film, lines):
        """voice/<line>.mp3 for every line: Razz's own cut take when there is one, else the scratch voice (marked .scratch)."""
        (film / "voice").mkdir(parents=True, exist_ok=True)
        for line in lines:
            lid = line["id"]
            out, mark, own = film / "voice" / f"{lid}.mp3", film / "voice" / f"{lid}.scratch", self.run_dir / "voice" / f"{lid}.mp3"
            if own.is_file():
                shutil.copyfile(own, out)
                mark.unlink(missing_ok=True)
                continue
            if out.is_file():
                continue
            txt = film / "voice" / f"{lid}.txt"
            txt.write_text(line["text"], encoding="utf-8")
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
                raise RuntimeError(f"voice for {lid} failed after {TTS_TRIES} tries: {(r.stderr or r.stdout).strip()[-200:]}")
            mark.write_text("scratch voice (edge-tts): for timing only, never publish\n", encoding="utf-8")

    def time_words(self, film):
        self._tool(ROOT / "kit" / "tools" / "film_words.py", film)

    def plan(self, film, brief, script, research, voice):
        return st.make(film, brief=brief, script=script if script.is_file() else None, research=research, voice=voice)

    def pauses(self, film):
        if _json(film / "film.json", {}).get("pauses"):
            self._tool(ROOT / "kit" / "tools" / "pauses.py", film, "--all")
        dw.fit_total(film)

    def refit(self, film):
        """The battle pauses of the plan, worked out again for the real voice."""
        sb = _json(film / "storyboard.json")
        sb.pop("pauses", None)
        sc.fit_pauses(sb, sc.load_film(film))
        _write(film / "storyboard.json", sb)
        st.apply_plan(film, sb, "elevenlabs")

    def scenes(self, film):
        import scene_agent
        return scene_agent.scenes(film, keep=True, log=lambda m: print(m, file=sys.stderr))

    def drift(self, film):
        import scene_agent
        return scene_agent.drift(film)

    def fit(self, film, before):
        """A take reads at its own pace (user, 2026-12-11: frame lengths may change): build, find the shots that no longer start on their
        word or a last shot that no longer ends with its scene (and were right before), and give each such scene one session to fit its
        code to the new words and length. Returns {scene: [what was off]}."""
        import scene_agent
        scene_agent.build_film(film, CFG)
        off = {}
        for sid, shots in scene_agent.drift(film).items():
            new = [m for k, m in shots.items() if k not in before.get(sid, {})]
            if new:
                off[sid] = new
        for sid, said in off.items():
            scene_agent._session(scene_agent.fix_prompt(film, sid, said, [], CFG), film, sid, os.environ, CFG)
        return off

    def frames(self, film, out):
        import scene_agent
        return scene_agent.review_frames(film, out, CFG)

    def feedback(self, film, notes):
        import scene_agent
        return scene_agent.apply_feedback(film, notes, os.environ, CFG)

    def finish(self, film, final):
        import scene_agent
        if any((film / "voice").glob("*.draft")):      # a silent film: there is no voice to level, and raising soft effects to a voice's loudness would make them loud
            import make_film
            import self_review
            from edit_agent import no_check
            problems = scene_agent.build_film(film, CFG)
            made = make_film.make_film(film, draft=not final, runner=no_check, cfg=CFG, skip_sync=True, log=lambda m: print(m, file=sys.stderr),
                                       measure=lambda p: (make_film.TARGET_LUFS, -20.0))
            return {"problems": problems, "fails": [], "film": made.get("film"), "failed_step": made.get("failed"), "self_review": self_review.write(film)}
        return scene_agent.whole(film, draft=not final, log=lambda m: print(m, file=sys.stderr))

    def cut(self, film, take):
        import cut_take
        return cut_take.cut(film, take)

    def splice(self, film, line_id):
        self._tool(ROOT / "kit" / "tools" / "splice_fateh.py", film, line_id)


def load_steps(run_dir):
    path = os.environ.get("VP_VIDEO_STEPS")
    if not path:
        return Steps(run_dir)
    spec = importlib.util.spec_from_file_location("vp_video_steps", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.Steps(run_dir)


# ---------- the film folder ----------
def prepare(run_dir, run_id, narration):
    """The film folder for this script: lines, film.json, the फ़तेह take. A changed script clears what was made from the old one."""
    film = run_dir / "video"
    film.mkdir(exist_ok=True)
    digest = hashlib.sha1(narration.encode("utf-8")).hexdigest()
    mark = film / "script.sha1"
    if not mark.is_file() or mark.read_text(encoding="utf-8").strip() != digest:
        for name in REDONE:
            old = film / name
            if old.is_dir():
                shutil.rmtree(old)
            else:
                old.unlink(missing_ok=True)
        (film / "film.json").unlink(missing_ok=True)
        beats = split_beats(narration)
        script = run_dir / "script" / "script.md"
        names = beat_names(script.read_text(encoding="utf-8") if script.is_file() else "", len(beats))
        _write(film / "narration" / "lines.json", {"lines": [{"id": lid, "scene": scene, "text": b["text"]} for (lid, scene), b in zip(names, beats)]})
        _write(film / "film.json", {"id": run_id, "voice": "scratch"})
        mark.write_text(digest + "\n", encoding="utf-8")
    return film


RATIOS = ("9:16", "16:9")      # what the film kit draws; make_film.py reads the ratio from film.json


def _set_ratio(film, ratio):
    conf = _json(film / "film.json", {})
    if conf.get("ratio") != ratio:
        conf["ratio"] = ratio
        _write(film / "film.json", conf)


def _set_voice(film, voice):
    conf = _json(film / "film.json", {})
    conf["voice"] = voice
    _write(film / "film.json", conf)


def _needs_timing(film):
    words = _json(film / "narration" / "words.json")
    return not words or any(w.get("draft") for w in words.values())


def _voiced(film, lines):
    """True when every line has its voice clip and its real word times: nothing local is needed to go on."""
    words = _json(film / "narration" / "words.json", {})
    return not _needs_timing(film) and all(l["id"] in words and (film / "voice" / f"{l['id']}.mp3").is_file() for l in lines)


def _cited(run_dir):
    """Source pages of earlier runs the script cites (the script writer reads them when this run's research falls short)."""
    script = run_dir / "script" / "script.md"
    text = script.read_text(encoding="utf-8") if script.is_file() else ""
    found = dict.fromkeys(vp.PIPE / "runs" / rid / "research" / "raw" / name
                          for rid, name in re.findall(r"(\d{8}-\d{6}-[\w-]+)/research/raw/([\w.-]+\.md)", text) if rid != run_dir.name)
    return list(found)


def _planned(film):
    report = _json(film / "storyboard-report.json", {}) or {}
    return (film / "storyboard.json").is_file() and (report.get("problems") == [] or report.get("accepted") is True)   # accepted: the user pressed Continue on a plan that stopped for review


class Log:
    def __init__(self, run_id, after=None):
        self.run_id = run_id
        self.after = after                      # called after every stage is written (the R2 copy); whatever it does, the stage stands

    def __call__(self, stage, ok, message=""):
        con = db.connect()
        try:
            db.set_stage(con, self.run_id, stage, "ok" if ok else "check", message[:600])
        finally:
            con.close()
        if self.after:
            try:
                said = self.after()
                if said:
                    print(said, file=sys.stderr, flush=True)
            except Exception as e:
                print(f"after-stage step failed: {e}", file=sys.stderr, flush=True)


def _collect(done):
    """(problems, the film's path or "", open self-review findings) from scene_agent.whole()."""
    problems = list(done.get("problems") or [])
    if done.get("failed_step"):
        problems.append(f"render: stopped at {done['failed_step']} (video/make-film.json)")
    video = done.get("film") or ""
    made = done.get("failed_step") not in ("build", "check", "render", "queue")   # a loudness or sync miss keeps the film (user, 2026-12-11); a failed render may leave an old file
    video = video if video and made and Path(video).is_file() else ""
    open_count = (done.get("self_review") or {}).get("fails", 0)
    if open_count:
        problems.append(f"self-review: {open_count} open (video/review/SELF-REVIEW.md)")
    return problems, video, open_count


def _review_stage(stage, open_count, video):
    if not video:                                # "built in" rules pass on paper; with no film nothing was looked at, so nothing passed
        stage("self-review: no film to check", False, "the film was not built or rendered: nothing was reviewed")
        return
    stage("self-review passed" if not open_count else f"self-review: {open_count} open", not open_count, "video/review/SELF-REVIEW.md")


# ---------- the agent ----------
def _draft(run_dir, film, lines, steps, stage, eleven):
    """Scratch voice, plan, scenes, draft film. Returns (problems, video, stopped_at_the_plan)."""
    steps.scratch_voice(film, lines)
    _set_voice(film, "scratch" if any((film / "voice").glob("*.scratch")) else "elevenlabs")
    st.setup(film, voice="scratch")
    if _needs_timing(film):
        steps.time_words(film)
        dw.fit_total(film)
    if not _planned(film):
        research = [p for p in [run_dir / "research" / "DOSSIER.md", *sorted((run_dir / "research" / "raw").glob("*.md")), *_cited(run_dir)] if p.is_file()]
        r = steps.plan(film, run_dir / "brief.json", run_dir / "script" / "script.md", research, "elevenlabs" if eleven else "scratch")
        board = _json(film / "storyboard.json", {"scenes": []})
        shots = sum(len(s.get("shots", [])) for s in board["scenes"])
        stage("storyboard ready", not r["problems"], f"{shots} shots in {len(board['scenes'])} scenes, {r.get('cost', 0)} USD" + "".join(f"; {p}" for p in r["problems"][:5]))
        if r["problems"]:
            return [f"storyboard: {p}" for p in r["problems"]], "", True
    steps.pauses(film)
    made = steps.scenes(film)
    stage("scenes built", not made["problems"], "; ".join(made["problems"][:5]) or "every scene built and looked at")
    problems, video, open_count = _collect(steps.finish(film, final=False))
    problems = list(dict.fromkeys(made["problems"] + problems))
    _review_stage(stage, open_count, video)
    _write(film / "draft-done.json", {"video": video, "problems": problems})
    return problems, video, False


def _final(film, lines, take, steps, stage):
    """The take is in: cut, time, splice, fit the scenes to its pace, rebuild, render. Returns (status, problems, video)."""
    before = steps.drift(film)                   # what is off the plan already was meant (an edit moved it): only the take's own drift is fitted
    cut = steps.cut(film, take)
    if cut["problems"]:
        stage("waiting for voice", False, "the take could not be cut: " + "; ".join(cut["problems"]))
        return "needs review", [f"take: {p}" for p in cut["problems"]], ""
    _set_voice(film, "elevenlabs")
    steps.time_words(film)
    dw.fit_total(film)
    for line in lines:
        if ends_in_fateh(line["text"]) and own_fateh(film):
            steps.splice(film, line["id"])
    steps.refit(film)
    steps.pauses(film)
    fitted = steps.fit(film, before)
    if fitted:
        print("fitted to the take's pace: " + "; ".join(f"{sid}: {', '.join(m)}" for sid, m in fitted.items()), file=sys.stderr, flush=True)
    done = steps.finish(film, final=True)
    if done.get("problems"):                     # the real timing broke something in a scene: let the loop fix it, once
        steps.scenes(film)
        done = steps.finish(film, final=True)
    problems, video, open_count = _collect(done)
    _review_stage(stage, open_count, video)
    if video:
        stage("film ready", not problems, f"video/renders/{Path(video).name}; check by ear every फ़तेह and the names")
    return ("film ready" if video and not problems else "needs review"), problems, video


def _voicestudio_take(run_dir, lines):
    import local_take
    text = run_dir / "voice" / local_take.TEXT_NAME
    text.parent.mkdir(exist_ok=True)
    text.write_text(one_take(lines), encoding="utf-8")
    local_take.make_take(run_dir, local_take.voicestudio_synth(CFG), local_take.SAMPLE_RATE, local_take.ffmpeg_mp3(CFG))


def _assets_gate(film, steps, stage):
    """True while the render must wait. video/frames/frames.json holds one still per shot; the panel writes video/frames/approved.json
    ({approved, feedback: {frame id: note}}). Notes go to the scene writers, then the frames are shown again; the render starts on approval."""
    out = film / "frames"
    ok = _json(out / "approved.json", {})
    notes = {k: v for k, v in (ok.get("feedback") or {}).items() if str(v).strip() and k not in (ok.get("done") or [])}
    left = []
    if notes:
        stage("assets ready", True, f"redrawing {len(notes)} frame(s) from your notes")
        left = steps.feedback(film, notes)
        ok["done"] = sorted(set(ok.get("done") or []) | set(notes))
        ok["approved"] = False                   # what was redrawn is looked at again
        _write(out / "approved.json", ok)
    if ok.get("approved"):
        return False
    shown = steps.frames(film, out)
    stage("assets ready", not left, f"{len(shown)} frames: look at them in the panel, write a note under any that is wrong, then approve" + "".join(f"; {p}" for p in left[:3]))
    return True


def _voice_first(run_dir, film, lines, take, steps, stage):
    """Voice, then plan, scenes and film, all timed by the real take. Returns (status, problems, video).
    No take yet: the run waits here, before a single Claude call has been paid for."""
    if envcfg.script_only(CFG):                  # _make let it in: the voice is cut and timed already, and is kept
        return _after_voice(run_dir, film, steps, stage)
    if not take.is_file():
        text = run_dir / "voice" / "ELEVENLABS-one-take.txt"
        text.parent.mkdir(exist_ok=True)
        text.write_text(one_take(lines), encoding="utf-8")
        stage("waiting for voice", True, "paste voice/ELEVENLABS-one-take.txt into ElevenLabs (Maahir), save the take as voice/take.mp3, run again")
        return "waiting for voice", [], ""
    st.setup(film, voice="elevenlabs")
    cut = steps.cut(film, take)
    if cut["problems"]:
        stage("waiting for voice", False, "the take could not be cut: " + "; ".join(cut["problems"]))
        return "needs review", [f"take: {p}" for p in cut["problems"]], ""
    _set_voice(film, "elevenlabs")
    steps.time_words(film)
    dw.fit_total(film)
    for line in lines:
        if ends_in_fateh(line["text"]) and own_fateh(film):
            steps.splice(film, line["id"])
    stage("voice ready", True, f"{len(lines)} lines cut from the take and timed")
    return _after_voice(run_dir, film, steps, stage)


def _silent(run_dir, film, lines, steps, stage):
    """A film without a voice (brief.json "silent"): timed from the script at the voice's usual pace, with silent clips. The user speaks over it."""
    st.setup(film, voice="elevenlabs")
    _set_voice(film, "elevenlabs")
    if not _voiced(film, lines) and _needs_timing(film):
        dw.write(film, "elevenlabs", silence=True)
        stage("voice ready", True, f"no voice: {len(lines)} lines timed from the script")
    if (run_dir / "pictures").is_dir():          # real pictures for this film: a drawing module the scene writers import like any film-only drawing
        shutil.copytree(run_dir / "pictures", film / "new", dirs_exist_ok=True)
    done = _after_voice(run_dir, film, steps, stage)
    words, conf = _json(film / "narration" / "words.json", {}), _json(film / "film.json", {})
    if conf.get("order") and conf.get("total") and words:
        at = dw.scene_times(conf, words)
        clock = lambda s: f"{int(s) // 60}:{int(s) % 60:02d}"
        text = "\n\n".join(f"[{clock(at[l['scene']][0] + conf.get('lead', dw.LEAD))} - {clock(sum(at[l['scene']]))}]\n{l['text']}" for l in lines)
        (run_dir / "script" / "SCRIPT-with-times.txt").write_text(text + "\n", encoding="utf-8")
    return done


def _after_voice(run_dir, film, steps, stage):
    """Plan, scenes, the frames gate and the film, for a voice that is cut and timed. Returns (status, problems, video)."""
    if not _planned(film):
        research = [p for p in [run_dir / "research" / "DOSSIER.md", *sorted((run_dir / "research" / "raw").glob("*.md")), *_cited(run_dir)] if p.is_file()]
        r = steps.plan(film, run_dir / "brief.json", run_dir / "script" / "script.md", research, "elevenlabs")
        board = _json(film / "storyboard.json", {"scenes": []})
        shots = sum(len(s.get("shots", [])) for s in board["scenes"])
        stage("storyboard ready", not r["problems"], f"{shots} shots in {len(board['scenes'])} scenes, {r.get('cost', 0)} USD" + "".join(f"; {p}" for p in r["problems"][:5]))
        if r["problems"]:
            return "needs review", [f"storyboard: {p}" for p in r["problems"]], ""
    steps.refit(film)
    if not any((film / "voice").glob("*.draft")):  # refit wrote a silent film's pauses into its times already
        steps.pauses(film)
    silent = any((film / "voice").glob("*.draft"))
    ok = _json(film / "frames" / "approved.json", {})
    looked = silent and ok.get("approved")       # the frames of a silent film are approved: another pass of the scene writers would change what was approved (2026-12-31)
    made = {"problems": []} if looked else steps.scenes(film)
    stage("scenes built", not made["problems"], "; ".join(made["problems"][:5]) or "every scene built and looked at")
    held = _assets_gate(film, steps, stage)      # the user looks at every frame before the render, and may write a note under any
    if held:
        return "assets ready", [], ""
    done = steps.finish(film, final=True)
    if done.get("problems") and not looked:      # something in a scene broke on the real timing: let the loop fix it, once
        steps.scenes(film)
        done = steps.finish(film, final=True)
    problems, video, open_count = _collect(done)
    problems = list(dict.fromkeys(made["problems"] + problems))
    _review_stage(stage, open_count, video)
    if video:
        stage("film ready", not problems, f"video/renders/{Path(video).name}; check by ear every फ़तेह and the names")
    return ("film ready" if video and not problems else "needs review"), problems, video


def _make(run_id, run_dir, brief, narration, steps):
    stage = Log(run_id, getattr(steps, "sync", None))
    film = prepare(run_dir, run_id, narration)
    _set_ratio(film, brief.get("ratio") or "9:16")
    lines = _json(film / "narration" / "lines.json")["lines"]
    take = run_dir / "voice" / "take.mp3"
    if brief.get("silent") and not take.is_file():
        status, problems, video = _silent(run_dir, film, lines, steps, stage)
        return _result(run_id, film, brief, status, problems, video)
    if envcfg.script_only(CFG) and (brief.get("voice") == "scratch" or not _voiced(film, lines)):   # no local voice and no Whisper: the script is the result
        text = run_dir / "voice" / "ELEVENLABS-one-take.txt"
        text.parent.mkdir(exist_ok=True)
        text.write_text(one_take(lines), encoding="utf-8")
        stage("waiting for voice", True, "the script is ready; voice and film are off (env.json script_only)")
        return _result(run_id, film, brief, "waiting for voice", [], "")
    if CFG.get("voicestudio_profile") and os.environ.get("VP_VOICESTUDIO") != "0" and (brief.get("voice") == "voicestudio" or _json(run_dir / "voice" / "choice.json", {}).get("choice") == "local") and not take.is_file():   # the user picked the local voice (in the form or on the voice step); an ElevenLabs take uploaded later replaces it
        try:
            _voicestudio_take(run_dir, lines)
        except (OSError, RuntimeError, ValueError) as e:
            print(f"voicestudio take not made: {e}", file=sys.stderr)    # fall through: the run waits for a take as before
    if brief.get("voice") != "scratch":          # the voice comes first: no shot is planned and no scene drawn before there is a take to time them by
        status, problems, video = _voice_first(run_dir, film, lines, take, steps, stage)
        return _result(run_id, film, brief, status, problems, video)
    eleven = take.is_file()                      # a take the user uploaded turns a scratch-voice film into the real one
    done = _json(film / "draft-done.json")
    if eleven and done:                          # the draft is there and only the take is missing: nothing is paid for again
        problems, video, stopped = done["problems"], done["video"], False
    else:
        problems, video, stopped = _draft(run_dir, film, lines, steps, stage, eleven)
    if stopped:
        status = "needs review"
    elif not eleven:
        if video:
            stage("film ready", not problems, f"video/renders/{Path(video).name}; scratch voice, for timing only: never publish it")
        status = "draft ready" if video and not problems else "needs review"
    elif take.is_file():
        status, problems, video = _final(film, lines, take, steps, stage)
    else:
        text = run_dir / "voice" / "ELEVENLABS-one-take.txt"
        text.parent.mkdir(exist_ok=True)
        text.write_text(one_take(lines), encoding="utf-8")
        stage("waiting for voice", True, "paste voice/ELEVENLABS-one-take.txt into ElevenLabs (Maahir), save the take as voice/take.mp3, run again")
        status = "needs review" if problems else "waiting for voice"
    return _result(run_id, film, brief, status, problems, video, stopped)


def _result(run_id, film, brief, status, problems, video, stopped=False):
    if status == "needs review" and not video and not stopped and problems:   # nothing was made: say why on the panel, never leave the film looking busy
        db.mark_stopped(run_id, "no film was made: " + "; ".join(p.splitlines()[0] for p in problems[:3]))
    conf = _json(film / "film.json", {})
    if video:
        con = db.connect()
        try:
            db.add_artifact(con, run_id, "video", f"video/renders/{Path(video).name}")
        finally:
            con.close()
    return {"run_id": run_id, "status": status, "scenes": len(conf.get("order", [])), "seconds": conf.get("total"),
            "measured_seconds": audio_seconds(video) if video else None, "target_seconds": brief.get("length_s"),
            "voice": "scratch" if conf.get("voice") == "scratch" else "eleven", "problems": problems, "video": video,
            "snapshots": str(film / "review")}


def run(run_id, approve=False, steps=None):
    run_dir = vp.PIPE / "runs" / run_id
    brief = json.loads((run_dir / "brief.json").read_text(encoding="utf-8"))
    brief["run_id"] = run_id
    con = db.connect()
    try:
        row = db.get_run(con, run_id)
        if approve and not (row and is_approved(row["stage"])):   # a resumed run keeps the stage it had reached
            db.set_stage(con, run_id, "script approved", "ok", "approved by video_agent --approve")
        elif not row or not is_approved(row["stage"]):
            raise PermissionError(f"the script is not approved yet (stage: {row['stage'] if row else 'unknown'}); approve it on the findings page first")
        db.clear_stopped(con, run_id)
    finally:
        con.close()
    narration = run_dir / "script" / "narration.txt"
    if not narration.exists():
        raise FileNotFoundError("script/narration.txt is missing; run the script agent first")
    text = narration.read_text(encoding="utf-8")
    if not split_beats(text):
        raise ValueError("script/narration.txt has no text")
    if (brief.get("ratio") or "9:16") not in RATIOS:
        raise ValueError(f"the film kit draws {' and '.join(RATIOS)}; this brief asks for {brief.get('ratio')}")
    held = lock(run_dir)
    if not held:
        raise RuntimeError("a video agent is already working on this video")
    try:
        return _make(run_id, run_dir, brief, text, steps or load_steps(run_dir))
    finally:
        held.close()


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        print("usage: video_agent.py <run id> [--approve]", file=sys.stderr)
        sys.exit(2)
    claude_cli.use_brief(vp.PIPE / "runs" / args[0])
    try:
        print(json.dumps(run(args[0], approve="--approve" in sys.argv), ensure_ascii=False))
    except Exception as e:                       # whatever happens, the last line of output says what stopped it
        plain = isinstance(e, (PermissionError, FileNotFoundError, ValueError, RuntimeError))
        why = str(e) if plain else f"{type(e).__name__}: {e}"
        print(json.dumps({"run_id": args[0], "status": "stopped", "problems": [why]}, ensure_ascii=False))
        if not plain:
            traceback.print_exc()
        if "already working" not in why:         # a second copy refused by the lock must not mark the working one stopped
            db.mark_stopped(args[0], why)
        print(f"video agent stopped: {why}", file=sys.stderr)
        sys.exit(1)
