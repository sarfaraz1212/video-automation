#!/usr/bin/env python3
"""Save the "new video" form answers as a run folder and print one JSON object.

Usage: save_brief.py <base64 of the form JSON>   (n8n passes {{ $json.toJsonString().base64Encode() }})

Writes  <pipeline>/runs/<run id>/brief.json  and  status.json  (stage "brief saved").
Form labels are matched by keyword (about, reference, length, platform), so the wording can change.
"""
import base64
import datetime
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import vp_common as vp
import db

# the choices shown in the form's list: name -> (ratio, width, height)
PLATFORMS = {
    "YouTube Shorts": ("9:16", 1080, 1920),
    "Instagram Reel": ("9:16", 1080, 1920),
    "TikTok": ("9:16", 1080, 1920),
    "Instagram post": ("4:5", 1080, 1350),
    "Square": ("1:1", 1080, 1080),
    "YouTube landscape": ("16:9", 1920, 1080),
}
VOICES = {"voicestudio": "VoiceStudio clone (local; timing and comparing only)", "elevenlabs": "ElevenLabs Maahir (made in the browser)", "scratch": "Scratch voice (edge-tts; drafts and timing only)"}
SHORTS_MAX_S = 179   # YouTube Shorts upload rule used for this channel: 2:59 at most


def parse_length(v):
    """Seconds from 178, "178", "2:58", "2m58s" ... None when empty or unreadable."""
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)):
        return int(round(v))
    s = str(v).strip().lower()
    m = re.fullmatch(r"(\d+):(\d{1,2})", s)
    if m:
        return int(m[1]) * 60 + int(m[2])
    m = re.fullmatch(r"(?:(\d+)\s*m(?:in)?)?\s*(?:(\d+)\s*s(?:ec)?)?", s)
    if m and (m[1] or m[2]):
        return int(m[1] or 0) * 60 + int(m[2] or 0)
    try:
        return int(round(float(s)))
    except ValueError:
        return None


MODELS = {"sonnet": "claude-sonnet-5-6", "opus": "claude-opus-5-6"}   # the admin panel's names -> Claude model ids
RUN_ID_OK = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$")


def slug(text, n=40):
    s = re.sub(r"[^a-z0-9]+", "-", str(text).lower()).strip("-")[:n].strip("-")
    return s or "video"


def _pick(fields, *keywords):
    for label, value in fields.items():
        if any(k in label.lower() for k in keywords):
            return value
    return None


def _whole(v):
    try:
        return int(round(float(v))) if v is not None and str(v).strip() != "" else 0
    except ValueError:
        return 0


def length_from(fields):
    """Total seconds from the hours / minutes / seconds fields (any may be empty), or from one "length" field."""
    h, m, s = (_pick(fields, k) for k in ("hour", "minute", "second"))
    if h is None and m is None and s is None:
        return parse_length(_pick(fields, "length"))
    total = _whole(h) * 3600 + _whole(m) * 60 + (parse_length(s) or 0)   # seconds may also arrive as "2:58" from an old form
    return total or None


def build_brief(fields):
    warnings = []
    topic = str(_pick(fields, "about", "who or what") or "").strip()
    refs_raw = _pick(fields, "reference") or ""
    references = [r.strip() for r in str(refs_raw).splitlines() if r.strip()]
    length_s = length_from(fields)
    choice = str(_pick(fields, "platform") or "")
    platform = next((p for p in PLATFORMS if p.lower() in choice.lower()), None)
    ratio = width = height = None
    if platform:
        ratio, width, height = PLATFORMS[platform]
    else:
        warnings.append(f"platform not recognised: {choice!r}")
    vchoice = str(_pick(fields, "voice") or "").lower()
    voice = "elevenlabs" if "elevenlabs" in vchoice else "voicestudio" if "voicestudio" in vchoice else "scratch" if "scratch" in vchoice or "omnivoice" in vchoice else None
    if voice is None:
        warnings.append("no voice chosen")
    if voice == "voicestudio":
        warnings.append("the VoiceStudio voice is a local clone: for timing and comparing only, swap in the ElevenLabs take before you publish")
    if voice == "scratch":
        warnings.append("the scratch voice is for drafts and timing only: never publish a film that has it")
    if not topic:
        warnings.append("no topic given")
    if length_s is None:
        warnings.append("length missing or unreadable")
    if platform == "YouTube Shorts" and length_s and length_s > SHORTS_MAX_S:
        warnings.append(f"YouTube Shorts must be {SHORTS_MAX_S} s (2:59) or less; this is {length_s} s")
    model = str(fields.get("model") or "").lower()
    model = model if model in MODELS else "sonnet"   # which Claude writes the script (the admin panel's choice)
    effort = str(fields.get("effort") or "").lower()
    effort = effort if effort in ("low", "medium", "high", "xhigh", "max") else ""
    return {"topic": topic, "references": references, "length_s": length_s, "platform": platform,
            "ratio": ratio, "width": width, "height": height, "voice": voice, "model": model, "effort": effort, "warnings": warnings}


def save(fields):
    brief = build_brief(fields)
    if not brief["topic"]:
        raise ValueError("no topic given: nothing to make a video about")   # a stray call must not start a run
    now = datetime.datetime.now()
    given = str(fields.get("run_id") or "")   # the admin panel names the run itself, so both sides use one id
    run_id = given if RUN_ID_OK.match(given) else f"{now:%Y%m%d-%H%M%S}-{slug(brief['topic'])}"
    folder = vp.PIPE / "runs" / run_id
    if given == run_id and fields.get("resume") and (folder / "brief.json").is_file():   # carry on a stopped run: same folder, same brief
        return json.loads((folder / "brief.json").read_text(encoding="utf-8"))
    folder.mkdir(parents=True, exist_ok=False)
    brief = {"run_id": run_id, "created": now.isoformat(timespec="seconds"), **brief, "folder": str(folder)}
    (folder / "brief.json").write_text(json.dumps(brief, ensure_ascii=False, indent=2), encoding="utf-8")
    status = {"run_id": run_id, "stage": "brief saved", "updated": brief["created"]}
    (folder / "status.json").write_text(json.dumps(status, ensure_ascii=False, indent=2), encoding="utf-8")
    try:
        con = db.connect()
        db.upsert_run(con, brief)
        con.close()
    except Exception as e:   # the files are saved either way; say so instead of failing the workflow
        brief["warnings"].append(f"database not updated: {type(e).__name__}: {e}")
    return brief


def main(argv):
    if len(argv) < 2:
        print("usage: save_brief.py <base64 form json>", file=sys.stderr)
        return 2
    fields = json.loads(base64.b64decode(argv[1]).decode("utf-8"))
    print(json.dumps(save(fields), ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
