"""New-video form mapping, same rules as n8n/scripts/save_brief.py."""
from __future__ import annotations

import datetime
import re

PLATFORMS = {
    "YouTube Shorts": ("9:16", 1080, 1920),
    "Instagram Reel": ("9:16", 1080, 1920),
    "TikTok": ("9:16", 1080, 1920),
    "Instagram post": ("4:5", 1080, 1350),
    "Square": ("1:1", 1080, 1080),
    "YouTube landscape": ("16:9", 1920, 1080),
    "Instagram Story": ("9:16", 1080, 1920),
    "Facebook Reel": ("9:16", 1080, 1920),
    "Snapchat Spotlight": ("9:16", 1080, 1920),
    "X (Twitter)": ("16:9", 1920, 1080),
    "LinkedIn": ("16:9", 1920, 1080),
}
SHORTS_MAX_S = 179
# Length a platform starts at on the form. Anything not listed starts at 58 s.
DEFAULT_LENGTH_S = {"YouTube landscape": 300, "LinkedIn": 90, "X (Twitter)": 90}
FALLBACK_LENGTH_S = 58


def fmt_len(total):
    """Seconds as 0:58, 30:00 or 1:05:00. '?' when there is no length."""
    if not total:
        return "?"
    h, m, sec = total // 3600, total % 3600 // 60, total % 60
    return f"{h}:{m:02d}:{sec:02d}" if h else f"{m}:{sec:02d}"


def videos_for(run):
    """The videos a run makes: one per distinct length, longest first (the master). Platforms of one length share a video.
    Each video renders once per distinct picture shape (ratio): platforms with the same ratio share one render."""
    names = run.get("platforms") or ([run["platform"]] if run.get("platform") else [])
    lengths = run.get("platform_lengths") or {}
    default = run.get("length_s") or FALLBACK_LENGTH_S
    groups = {}
    for name in names:
        groups.setdefault(int(lengths.get(name) or default), []).append(name)
    if not groups:
        groups[int(default)] = []
    out = []
    for i, length in enumerate(sorted(groups, reverse=True)):
        renders = {}
        for name in groups[length]:
            ratio, width, height = PLATFORMS.get(name, ("", 0, 0))
            renders.setdefault(ratio, {"ratio": ratio, "width": width, "height": height, "platforms": []})["platforms"].append(name)
        out.append({"key": str(length), "length_s": length, "platforms": groups[length],
                    "role": "master" if i == 0 else "cut", "renders": list(renders.values())})
    return out


def make_summary(videos):
    """'This makes 2 videos: 30:00 (YouTube landscape) and 2:00 (Instagram Reel)'."""
    parts = [f"{fmt_len(v['length_s'])} ({', '.join(v['platforms'])})" if v["platforms"] else fmt_len(v["length_s"]) for v in videos]
    joined = parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]
    return f"This makes {len(videos)} video{'s' if len(videos) != 1 else ''}: {joined}"


def parse_length(v):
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


def slug(text, n=40):
    s = re.sub(r"[^a-z0-9]+", "-", str(text).lower()).strip("-")[:n].strip("-")
    return s or "video"


def _whole(v):
    try:
        return int(round(float(v))) if v is not None and str(v).strip() != "" else 0
    except (TypeError, ValueError):
        return 0


def length_from(hours=0, minutes=0, seconds=0, length_s=None):
    if hours or minutes or seconds:
        total = _whole(hours) * 3600 + _whole(minutes) * 60 + (parse_length(seconds) or 0)
        return total or None
    return parse_length(length_s)


def build_brief(*, topic, references, platform=None, platforms=None, platform_lengths=None, model="sonnet", effort="", voice=None, hours=0, minutes=0, seconds=0, length_s=None, run_id=None):
    warnings = []
    topic = (topic or "").strip()
    if isinstance(references, str):
        refs = [r.strip() for r in references.splitlines() if r.strip()]
    else:
        refs = [str(r).strip() for r in (references or []) if str(r).strip()]
    total = length_from(hours, minutes, seconds, length_s)
    choices = [str(c) for c in (platforms or []) if str(c).strip()] or [str(platform or "")]
    chosen: list[str] = []
    for choice in choices:
        hit = next((p for p in PLATFORMS if p.lower() == choice.lower() or p.lower() in choice.lower()), None)
        if hit is None:
            warnings.append(f"platform not recognised: {choice!r}")
        elif hit not in chosen:
            chosen.append(hit)
    matched = chosen[0] if chosen else None
    lengths: dict[str, int] = {}
    for name in chosen:
        own = length_from(length_s=(platform_lengths or {}).get(name))
        if own:
            lengths[name] = own
        elif total:
            lengths[name] = total
    if matched and matched in lengths:
        total = lengths[matched]
    ratio = width = height = None
    if matched:
        ratio, width, height = PLATFORMS[matched]
    vchoice = str(voice or "").lower()
    if "elevenlabs" in vchoice:
        voice_id = "elevenlabs"
    elif "voicestudio" in vchoice:
        voice_id = "voicestudio"
    elif "scratch" in vchoice or "omnivoice" in vchoice:
        voice_id = "scratch"
    else:
        voice_id = None
        warnings.append("no voice chosen")
    if voice_id == "voicestudio":
        warnings.append("the VoiceStudio voice is a local clone: for timing and comparing only, swap in the ElevenLabs take before you publish")
    if voice_id == "scratch":
        warnings.append("the scratch voice is for drafts and timing only: never publish a film that has it")
    if not topic:
        warnings.append("no topic given")
    if total is None:
        warnings.append("length missing or unreadable")
    if lengths.get("YouTube Shorts", 0) > SHORTS_MAX_S:
        warnings.append(f"YouTube Shorts must be {SHORTS_MAX_S} s (2:59) or less; this is {lengths['YouTube Shorts']} s")
    now = datetime.datetime.now().isoformat(timespec="seconds")
    rid = run_id or f"{datetime.datetime.now():%Y%m%d-%H%M%S}-{slug(topic)}"
    return {
        "id": rid,
        "created": now,
        "topic": topic,
        "references": refs,
        "length_s": total,
        "platform": matched,
        "platforms": chosen,
        "platform_lengths": lengths,
        "model": model if model in ("sonnet", "opus") else "sonnet",
        "effort": effort if effort in ("low", "medium", "high", "xhigh", "max") else "",
        "ratio": ratio,
        "width": width,
        "height": height,
        "voice": voice_id,
        "stage": "brief saved",
        "status": "ok",
        "folder": "",
        "warnings": warnings,
        "summary": make_summary(videos_for({"platforms": chosen, "platform_lengths": lengths, "length_s": total})),
    }
