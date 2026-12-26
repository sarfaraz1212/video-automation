"""The only code that starts Claude. Every agent step (the script writer, the scene writer, the vision model) goes through run().

    import claude_cli
    r = claude_cli.run(prompt, role="vision", cwd=run_dir, tools=["Read"], add_dirs=[frames_dir], label="shot A")
    r["text"], r["cost"], r["usage"]

It sets --model, --effort, --output-format json, the allowed tools and the add-dirs, and logs the usage and cost of every call to logs\\claude-usage.jsonl.
Settings come from env.json (claude, claude_model, vision_model, claude_effort) and can be overridden with VP_CLAUDE_MODEL (the writer, the old CLAUDE_MODEL
still works), VP_VISION_MODEL and VP_CLAUDE_EFFORT. VP_CLAUDE_CMD is the test stand-in: a program that gets the prompt on stdin and no Claude flags.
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
import envcfg

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_MODEL = "claude-sonnet-5-6"
DEFAULT_VISION_MODEL = "claude-sonnet-5-6"
DEFAULT_EFFORT = "high"
MODEL_IDS = {"sonnet": "claude-sonnet-5-6", "opus": "claude-opus-5-6"}   # the admin panel's names -> Claude model ids
EFFORTS = ("low", "medium", "high", "xhigh", "max")


def use_brief(run_dir, env=None):
    """The brief's model and thinking choice, for this process and its children. A variable the operator set still wins."""
    env = os.environ if env is None else env
    try:
        brief = json.loads((Path(run_dir) / "brief.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return                                  # the step itself reports a missing or broken brief
    if brief.get("model") in MODEL_IDS:
        env.setdefault("VP_CLAUDE_MODEL", MODEL_IDS[brief["model"]])
    if brief.get("effort") in EFFORTS:          # "" leaves each step its own level
        env.setdefault("VP_CLAUDE_EFFORT", brief["effort"])


class LimitReached(RuntimeError):
    """Claude said the plan's usage limit is reached. Every later call fails the same way, so the run must stop here, not carry on."""


def _limit(text):
    """LimitReached for a Claude answer that says the usage limit is reached, else None."""
    text = text or ""
    if "usage_limit_reached" not in text and "You've hit your" not in text:
        return None
    said = re.search(r"You've hit your[^\"\\]*", text)
    return LimitReached(f"Claude usage limit reached: {said.group(0) if said else 'wait for it to reset, then continue'}")


def model_for(role, env=None, cfg=None, model=None):
    """The model of one call. `model` is what the caller asks for this call (an item that needs a stronger model): it beats env.json, but not the environment."""
    env = os.environ if env is None else env
    cfg = cfg if cfg is not None else {}
    if role == "vision":
        return env.get("VP_VISION_MODEL") or model or cfg.get("vision_model") or DEFAULT_VISION_MODEL
    return env.get("VP_CLAUDE_MODEL") or env.get("CLAUDE_MODEL") or model or cfg.get("claude_model") or DEFAULT_MODEL


def effort_for(env=None, cfg=None, effort=None):
    """`effort` is what the caller asks for this one call (the storyboard asks for high): it beats env.json, but not the environment."""
    env = os.environ if env is None else env
    cfg = cfg if cfg is not None else {}
    return env.get("VP_CLAUDE_EFFORT") or effort or cfg.get("claude_effort") or DEFAULT_EFFORT


def _exe(cfg, which=shutil.which, home=None):
    named = cfg.get("claude")
    if named and Path(named).exists():
        return named
    found = which("claude")
    if found:
        return found
    home = Path(home) if home is not None else Path.home()
    local = next((str(p) for p in (home / ".local" / "bin").glob("claude*") if p.suffix in ("", ".exe", ".cmd")), None) if (home / ".local" / "bin").is_dir() else None
    if local:
        return local
    if named:
        return named
    raise RuntimeError("the Claude CLI was not found: set claude in env.json or VP_CLAUDE_CMD")


def command(prompt, *, role="writer", tools=("Read",), add_dirs=(), permission_mode=None, env=None, cfg=None, which=shutil.which, home=None, model=None, resume=None, effort=None):
    """(args, stdin). The stand-in (VP_CLAUDE_CMD) gets the prompt on stdin and no flags; the real CLI gets the prompt with -p (on stdin when it is long)."""
    env = os.environ if env is None else env
    cfg = cfg if cfg is not None else {}
    if env.get("VP_CLAUDE_CMD"):
        return [t.strip('"') for t in shlex.split(env["VP_CLAUDE_CMD"], posix=False)], prompt
    long = len(prompt) > 8000                                 # Windows caps a command line near 32k characters (WinError 206): a long prompt goes on stdin
    args = [_exe(cfg, which, home), "-p", *([] if long else [prompt]), "--model", model_for(role, env, cfg, model), "--effort", effort_for(env, cfg, effort),
            "--output-format", "json", "--allowedTools", ",".join(tools), "--strict-mcp-config",   # no connectors: ~29k tokens a request
            "--setting-sources", "project"]          # not the operator's own settings: their plugins and hooks (a style skill, say) would ride along in every session
    names = list(dict.fromkeys(re.match(r"\s*(\w+)", x).group(1) for x in re.split(r",(?![^(]*\))", ",".join(tools)) if x.strip()))
    if permission_mode == "acceptEdits":                      # that mode lets the session edit files whether or not the list names it
        names += [n for n in ("Write", "Edit") if n not in names]
    args += ["--tools", ",".join(names)]                      # only these tools are described to the model: the full set is ~21k tokens a request
    if "Skill" not in names:
        args.append("--disable-slash-commands")
    if permission_mode:
        args += ["--permission-mode", permission_mode]
    for d in add_dirs:
        args += ["--add-dir", str(d)]
    if resume:                                                # carry on an earlier session: its whole conversation, read from the cache
        args += ["--resume", resume]
    return args, (prompt if long else None)


def parse(stdout):
    """{text, cost, usage, session_id} from the CLI's json output; plain text is returned as it is. An error result raises."""
    try:
        data = json.loads(stdout)
    except (ValueError, TypeError):
        return {"text": stdout, "cost": None, "usage": None, "session_id": None}
    if isinstance(data, list):                       # a stream: take its result item
        data = next((x for x in reversed(data) if isinstance(x, dict) and x.get("type") == "result"), {})
    if not isinstance(data, dict) or "result" not in data:
        return {"text": stdout, "cost": None, "usage": None, "session_id": None}
    if data.get("is_error"):
        raise RuntimeError(f"claude reported an error: {str(data.get('result'))[:400]}")
    return {"text": data.get("result") or "", "cost": data.get("total_cost_usd"), "usage": data.get("usage"), "session_id": data.get("session_id")}


def usage_log_path(env=None):
    env = os.environ if env is None else env
    return Path(env["VP_CLAUDE_USAGE_LOG"]) if env.get("VP_CLAUDE_USAGE_LOG") else ROOT / "logs" / "claude-usage.jsonl"


def _log(path, entry):
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("a", encoding="utf-8") as f:
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    except OSError:
        pass


def _grab(f):
    """True when this open file now holds the lock (one byte, across processes and threads)."""
    f.seek(0)
    try:
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return True
    except OSError:
        return False


def _one_at_a_time(lock_path, cwd, label):
    """Waits until no other Claude session runs on this PC, then holds the lock; returns the open file (closing it frees the lock).
    The user's rule: one Claude session at a time, never in parallel, so runs and agents share the usage limit in turn.
    While it waits it rewrites waiting-for-claude.txt in its working folder each minute: the run folder changes, so the watchdog does not call it stuck."""
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    f = open(lock_path, "a+b")
    note = Path(cwd) / "waiting-for-claude.txt" if cwd else None
    since, last = time.strftime("%H:%M:%S"), 0.0
    while not _grab(f):
        if note and time.time() - last >= 60:
            try:
                note.write_text(f"{label or 'a Claude call'} waits for the Claude session that is running (one at a time), since {since}; checked {time.strftime('%H:%M:%S')}\n", encoding="utf-8")
            except OSError:
                pass
            last = time.time()
        time.sleep(float(os.environ.get("VP_CLAUDE_WAIT_S", "5")))
    if note:
        note.unlink(missing_ok=True)
    return f


def _cost_so_far(log, session_id):
    """What the last logged call of this session reported as its total: `claude --resume` reports the whole session's cost so far,
    not this call's, so the next call logs only the difference. None when the session has no logged call."""
    if not session_id or not log or not log.is_file():
        return None
    for line in reversed(log.read_text(encoding="utf-8", errors="replace").splitlines()):
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if e.get("session_id") == session_id and e.get("ok"):
            return e.get("session_cost_usd", e.get("total_cost_usd"))
    return None


def run(prompt, *, role="writer", cwd=None, tools=("Read",), add_dirs=(), permission_mode=None, timeout=1800, label="", env=None, cfg=None, usage_log=None, model=None, effort=None,
        resume=None):
    """Runs one Claude session and returns {text, raw, cost, usage, session_id, seconds}. `resume` (a session_id) carries on that session. Raises RuntimeError on a non-zero exit, a timeout or an error result."""
    env = os.environ if env is None else env
    if cfg is None:
        try:
            cfg = envcfg.load()
        except OSError:
            cfg = {}
    args, stdin = command(prompt, role=role, tools=tools, add_dirs=add_dirs, permission_mode=permission_mode, env=env, cfg=cfg, model=model, resume=resume, effort=effort)
    log = Path(usage_log) if usage_log else usage_log_path(env)
    held = _one_at_a_time(log.with_suffix(".lock"), cwd, label)    # never two Claude sessions at once (the lock sits by the usage log)
    if env.get("VP_CLAUDE_CMD") and not usage_log and not env.get("VP_CLAUDE_USAGE_LOG"):
        log = None    # a test's stand-in with no log of its own: its fake rows must not reach the real log (watch_pipeline reads its last line)
    entry = {"ts": time.strftime("%Y-%m-%dT%H:%M:%S"), "label": label, "role": role, "model": model_for(role, env, cfg, model), "effort": effort_for(env, cfg, effort), "ok": False}
    t0 = time.time()
    try:
        child_env = {**os.environ, **{k: v for k, v in env.items() if isinstance(v, str)}} if env is not os.environ else None
        try:
            r = subprocess.run(args, cwd=str(cwd) if cwd else None, capture_output=True, text=True, encoding="utf-8", errors="replace",
                               timeout=timeout, input=stdin, env=child_env, stdin=None if stdin is not None else subprocess.DEVNULL)
        except subprocess.TimeoutExpired:
            raise RuntimeError(f"claude timed out after {timeout} s ({label or role})") from None
        if r.returncode != 0:
            raise _limit(r.stdout + r.stderr) or RuntimeError(f"claude exited {r.returncode}: {(r.stderr or r.stdout)[-400:]}")
        try:
            p = parse(r.stdout)
        except RuntimeError as e:
            raise _limit(str(e)) or e
        before = _cost_so_far(log, resume) if resume else None
        cost = round(p["cost"] - before, 6) if p["cost"] is not None and before is not None and p["cost"] >= before else p["cost"]
        entry.update(ok=True, total_cost_usd=cost, session_cost_usd=p["cost"], session_id=p["session_id"], usage=p["usage"])
        return {**p, "cost": cost, "raw": r.stdout, "seconds": round(time.time() - t0, 1)}
    except RuntimeError as e:
        entry["error"] = str(e)[:300]
        raise
    finally:
        entry["seconds"] = round(time.time() - t0, 1)
        if log:
            _log(log, entry)
        _release(held)


def _release(f):
    f.seek(0)
    try:
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(f.fileno(), msvcrt.LK_UNLCK, 1)
        else:
            import fcntl
            fcntl.flock(f, fcntl.LOCK_UN)
    except OSError:
        pass
    f.close()


def total_cost(path=None, label_prefix=None):
    """The sum of total_cost_usd in the usage log, optionally only the calls whose label starts with label_prefix."""
    path = Path(path) if path else usage_log_path()
    if not path.is_file():
        return 0.0
    total = 0.0
    for line in path.read_text(encoding="utf-8").splitlines():
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if label_prefix is not None and not str(e.get("label", "")).startswith(label_prefix):
            continue
        total += e.get("total_cost_usd") or 0.0
    return total


if __name__ == "__main__":
    print(f"writer model {model_for('writer', cfg=envcfg.load())}, vision model {model_for('vision', cfg=envcfg.load())}, effort {effort_for(cfg=envcfg.load())}; log {usage_log_path()}")
