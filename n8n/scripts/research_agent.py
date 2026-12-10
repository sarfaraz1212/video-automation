#!/usr/bin/env python3
"""Research agent: collect all the raw material for one video into one folder for the script-writer agent.

Usage: research_agent.py <run id>      (the run folder pipeline/runs/<run id>/ made by save_brief.py)

What it does (everything lands in pipeline/runs/<id>/research/):
 1. Sources: the links given in the form, plus web search (SearXNG) with queries written by the local Qwen model
    (English + Hindi, plus book and journal queries). Qwen judges every page: relevant? credible? Social media,
    forums and Shorts are never accepted. Links the user gave are always kept if they open.
 2. Pages and PDFs: the full text of every kept source is saved in raw/NN-<name>.md.
 3. Digest: Qwen reads each page and lists facts (claim, date, people, place) and open questions. The open questions
    become one more round of searching.
 4. YouTube: for every video (given or found) it takes the captions (Hindi first, then English); with no captions it
    downloads the audio and transcribes it with Whisper large-v3. Saved in transcripts/NN-<id>.md with timestamps.
 5. DOSSIER.md (the index the script writer reads first) and dossier.json (machine-readable); status.json
    stage "research done". Prints a short JSON summary.

Env: SEARXNG_URL, OLLAMA_URL, OLLAMA_MODEL (see find_sources.py), VP_PIPELINE_DIR, DRY_RUN=1 (no network, no model),
WHISPER_MODEL (default large-v3). There is no video length limit.
"""
import datetime
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import find_sources as fs
import db

MAX_KEPT = 16
PER_ROUND = 14
MAX_RAW_CHARS = 120_000
WHISPER_MODEL = os.environ.get("WHISPER_MODEL", "large-v3")
SHORT_MAX_S = 120   # a video of up to 2 minutes gets short research; anything longer gets the full job


def research_profile(length_s):
    """How deep to dig, from the length asked: up to 2 min = short research, longer (or unknown) = full research."""
    if length_s and 0 < length_s <= SHORT_MAX_S:
        return {"mode": "short", "max_kept": 6, "per_round": 8, "queries": 2, "follow_up": False, "whisper": False}
    return {"mode": "full", "max_kept": MAX_KEPT, "per_round": PER_ROUND, "queries": None, "follow_up": True, "whisper": True}


# ---------- pure helpers (tested) ----------
def stamp(sec):
    sec = int(sec)
    h, rem = divmod(sec, 3600)
    m, s = divmod(rem, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"


def vtt_to_text(vtt):
    """Clean transcript lines "[mm:ss] text" from a WebVTT file; rolling auto-caption repeats are dropped."""
    out, last = [], ""
    for block in re.split(r"\n\s*\n", vtt.replace("\r", "")):
        lines = block.strip().split("\n")
        idx = next((i for i, l in enumerate(lines) if "-->" in l), None)
        if idx is None:
            continue
        m = re.match(r"(?:(\d+):)?(\d+):(\d+)[.,]\d+", lines[idx].strip())
        if not m:
            continue
        start = int(m[1] or 0) * 3600 + int(m[2]) * 60 + int(m[3])
        for raw in lines[idx + 1:]:
            line = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", raw)).strip()
            if line and line != last:
                out.append(f"[{stamp(start)}] {line}")
                last = line
    return "\n".join(out)


def segments_to_text(segs):
    return "\n".join(f"[{stamp(s['start'])}] {s['text'].strip()}" for s in segs if s["text"].strip())


def video_id(url):
    m = re.search(r"(?:v=|youtu\.be/|/shorts/|/embed/)([A-Za-z0-9_-]{3,})", url)
    return m[1] if m else re.sub(r"\W+", "", url)[-11:]


def is_pdf(url, ctype):
    return "pdf" in (ctype or "").lower() or url.lower().split("?")[0].endswith(".pdf")


def pdf_text(data, max_pages=250):
    import fitz
    with fitz.open(stream=data, filetype="pdf") as d:
        return "\n\n".join(p.get_text() for _, p in zip(range(max_pages), d)).strip()


def clip(text, n):
    return text if len(text) <= n else text[:n] + f"\n[... cut: {len(text) - n} more characters]"


clean_fact = db.clean_fact       # the model's loose types -> plain strings (see db.py)
clean_digest = db.clean_digest


def open_questions(digests, limit=3):
    seen, out = set(), []
    for d in digests:
        for q in clean_digest(d)["open_questions"]:
            if q and q.lower() not in seen:
                seen.add(q.lower())
                out.append(q)
    return out[:limit]


def dossier_md(m):
    L = [f"# Research dossier: {m['topic']}", "",
         f"Run: {m['run_id']} | target length: {m.get('length_s')} s | platform: {m.get('platform')}",
         f"Research depth: {m.get('research_mode', 'full')} research "
         + ("(video of 2 minutes or less: a few good sources, captions only, no second round)" if m.get("research_mode") == "short"
            else "(longer video: wide search, every source digested, a second round for open questions, Whisper for videos without captions)"), "",
         "Read this index first. Full text of every source is in the files named below (paths relative to this folder). "
         "Facts under each source are Qwen's digest of that source; check them against the file before relying on them.", "",
         f"Search queries used: {'; '.join(m.get('queries', [])) or '(none)'}", "", "## Sources", ""]
    for s in m["sources"]:
        L.append(f"### {s['n']}. {s.get('title') or s['url']}")
        L.append(f"- {s['kind']} | credibility: {s.get('credibility')} | {s['url']}")
        if s.get("file"):
            L.append(f"- file: {s['file']} ({s.get('chars', 0)} characters)")
        if s.get("error"):
            L.append(f"- problem: {s['error']}")
        if s.get("user_reference"):
            L.append("- given by the user in the form")
        d = drop_page_facts(clean_digest(s.get("digest")))   # safe even if the digest was never cleaned
        if d["facts"]:
            L.append("- facts:")
            for f in d["facts"]:
                bits = [f["date"], ", ".join(f["people"]), f["place"]]
                tail = " | ".join(b for b in bits if b)
                L.append(f"  - {f['claim']}" + (f"  ({tail})" if tail else ""))
        L.append("")
    return "\n".join(L)


# ---------- fetching ----------
def fetch_any(url):
    """(ok, title, text, error) for a web page or PDF."""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": fs.UA})
        with urllib.request.urlopen(req, timeout=30) as r:
            ctype = r.headers.get("Content-Type", "")
            data = r.read(40_000_000 if is_pdf(url, ctype) else 3_000_000)
        if is_pdf(url, ctype):
            return True, "", pdf_text(data), ""
        html = data.decode("utf-8", "replace")
        t = re.search(r"(?is)<title[^>]*>(.*?)</title>", html)
        title = re.sub(r"\s+", " ", fs.htmllib.unescape(t[1])).strip() if t else ""
        return True, title, fs.html_to_text(html), ""
    except Exception as e:
        return False, "", "", f"could not be opened ({type(e).__name__})"


PAGE_SUBJECT = re.compile(r"^\s*(the|this)\s+(source|item|text|book|video|document|file|page|web\s?site|content|digital|uploaded)\b", re.I)
PAGE_WORDS = re.compile(r"\b(titled?|language|copyright|classif\w*|scanned|digiti[sz]ed|upload\w*|collection|views?|reviews?|votes?|favou?rites?|pages?|file|size|formats?|licen[cs]e|source|mentions?|written in|available|part of|topic|content|digital|internet archive|scribd)\b", re.I)


def drop_page_facts(d):
    """The digest without facts about the page itself (its size, views, uploader, licence, language), which a small model lists to fill its quota."""
    kept = [f for f in d["facts"] if not (PAGE_SUBJECT.search(f["claim"]) and PAGE_WORDS.search(f["claim"]))]
    return {**d, "facts": kept}


def digest(brief, text):
    p = ("Topic of a history video: " + brief["topic"] + "\n\nSource text:\n" + text[:12000] + "\n\n"
         "List the facts in this text that matter for the video (at most 12; fewer, or none, when the text has little). "
         "Facts about the history only: never about the page or file itself (its title, size, pages, views, uploader, licence or language). "
         "Also say what is still unclear. "
         "Answer only JSON: {\"facts\": [{\"claim\": \"...\", \"date\": \"\", \"people\": [], \"place\": \"\"}], "
         "\"open_questions\": [\"at most 3 questions this text raises but does not answer\"]}")
    r = fs.ask_model(p)
    return drop_page_facts(clean_digest(r))   # the model's types are loose: make them plain before they reach the dossier or the database


# ---------- YouTube ----------
WHISPER_CODE = """
import sys, json
from faster_whisper import WhisperModel
audio, model, device = sys.argv[1:4]
m = WhisperModel(model, device=device, compute_type="float16" if device == "cuda" else "int8")
segs, det = m.transcribe(audio, vad_filter=True)
print(json.dumps({"segs": [{"start": x.start, "text": x.text} for x in segs], "lang": det.language}))
"""


def cuda_libs():
    """The folder with the CUDA 12 and cuDNN 9 DLLs Whisper's GPU engine needs (pip install --target <HF_HOME>/cuda-libs nvidia-cublas-cu12 nvidia-cudnn-cu12)."""
    root = Path(os.environ.get("VP_CUDA_LIBS") or Path(os.environ.get("HF_HOME") or Path(__file__).resolve().anchor + "hf-cache") / "cuda-libs")
    return [str(root / "nvidia" / "cublas" / "bin"), str(root / "nvidia" / "cudnn" / "bin")]


def whisper_cmd(audio, device):
    return [sys.executable, "-X", "utf8", "-c", WHISPER_CODE, str(audio), WHISPER_MODEL, device]


def run_whisper(audio, device="cuda", timeout_s=None):
    """Whisper large-v3 on the GPU, in its own process so it finds the CUDA libraries. No CPU fallback: it is far too slow."""
    import subprocess
    env = {**os.environ, "PATH": os.pathsep.join(cuda_libs() + [os.environ.get("PATH", "")])}
    try:
        r = subprocess.run(whisper_cmd(audio, device), capture_output=True, text=True, encoding="utf-8", errors="replace",
                           timeout=timeout_s, stdin=subprocess.DEVNULL, env=env)
    except subprocess.TimeoutExpired:
        raise TimeoutError(f"Whisper on the {device} did not finish in {int(timeout_s)} s")
    if r.returncode != 0:
        raise RuntimeError("Whisper on the GPU failed: " + (r.stderr or "no message").strip()[-300:])
    out = json.loads(r.stdout.strip().splitlines()[-1])
    return out["segs"], out["lang"]


def transcribe_video(url, work, whisper=True):
    """(title, info, text, method) for a YouTube link: captions first, Whisper when there are none (not in short research)."""
    import yt_dlp
    work.mkdir(parents=True, exist_ok=True)
    base = {"quiet": True, "no_warnings": True, "outtmpl": str(work / "%(id)s.%(ext)s"), "noplaylist": True,
            "retries": 3, "sleep_interval_subtitles": 2}
    with yt_dlp.YoutubeDL({**base, "skip_download": True}) as y:
        info = y.extract_info(url, download=False)
    have = set(info.get("subtitles") or {}) | set(info.get("automatic_captions") or {})
    langs = [l for l in ("hi", "en") if l in have][:1]   # one language only: fewer requests, fewer 429 errors
    if langs:
        try:
            with yt_dlp.YoutubeDL({**base, "skip_download": True, "writesubtitles": True, "writeautomaticsub": True,
                                   "subtitleslangs": langs, "subtitlesformat": "vtt"}) as y:
                y.extract_info(url, download=True)
        except Exception as e:   # captions refused (for example HTTP 429) is not fatal: log it, fall through to Whisper
            print(f"captions not downloaded for {url} ({type(e).__name__}: {str(e)[:200]}); using Whisper", file=sys.stderr)
    meta = {"channel": info.get("channel") or info.get("uploader"), "duration_s": info.get("duration"),
            "upload_date": info.get("upload_date"), "description": (info.get("description") or "")[:1500]}
    vid = info["id"]
    for lang in ("hi", "en"):
        f = work / f"{vid}.{lang}.vtt"
        if f.exists():
            text = vtt_to_text(f.read_text(encoding="utf-8", errors="replace"))
            if text:
                return info.get("title", ""), meta, text, f"captions ({lang})"
    if not whisper:
        raise RuntimeError("no usable captions, and short research does not run Whisper")
    with yt_dlp.YoutubeDL({**base, "format": "bestaudio"}) as y:
        audio = Path(y.prepare_filename(y.extract_info(url, download=True)))
    segs, lang = run_whisper(audio, "cuda")
    where = "GPU"
    audio.unlink(missing_ok=True)
    return info.get("title", ""), meta, segments_to_text(segs), f"Whisper {WHISPER_MODEL} on {where} ({lang})"


# ---------- the agent ----------
def slug(text, n=30):
    s = re.sub(r"[^a-z0-9]+", "-", str(text).lower()).strip("-")[:n].strip("-")
    return s or "source"


def save_text(folder, sub, n, name, header, body, limit=MAX_RAW_CHARS):
    d = folder / sub
    d.mkdir(parents=True, exist_ok=True)
    f = d / f"{n:02d}-{slug(name, 30)}.md"
    f.write_text(header + "\n\n" + (clip(body, limit) if limit else body) + "\n", encoding="utf-8")
    return f.relative_to(folder).as_posix()


def gather(brief, cands, seen, sources, folder, dry, prof=None):
    prof = prof or research_profile(None)
    for c in cands[:prof["per_round"]]:
        if len(sources) >= prof["max_kept"] or c["url"].rstrip("/").lower() in seen:
            continue
        seen.add(c["url"].rstrip("/").lower())
        kind = fs.kind_of(c["url"])
        user_ref = c["found_by"] == "form"
        n = len(sources) + 1
        src = {"n": n, "kind": kind, "url": c["url"], "title": c.get("title", ""), "found_by": c["found_by"],
               "user_reference": user_ref}
        if dry:
            src.update(credibility="medium", reason="dry run")
            sources.append(src)
            continue
        if kind == "youtube":
            v = fs.judge(brief, c, "")
            src.update(credibility=v["credibility"], reason=v["reason"])
            if user_ref or fs.accepted({"reachable": True, **v}):
                sources.append(src)
            continue
        ok, title, text, err = fetch_any(c["url"])
        if not ok:
            if user_ref:
                src.update(credibility="unknown", error=err)
                sources.append(src)
            continue
        v = fs.judge(brief, c, text)
        src.update(title=title or src["title"], credibility=v["credibility"], reason=v["reason"])
        if user_ref or fs.accepted({"reachable": True, **v}):
            header = f"# {src['title'] or c['url']}\n\nURL: {c['url']}\nCredibility: {v['credibility']} ({v['reason']})\nFetched: {datetime.date.today()}"
            src["file"] = save_text(folder, "research/raw", n, src["title"] or c["url"], header, text)
            src["chars"] = len(text)
            src["_text"] = text
            sources.append(src)


def research_is_done(folder):
    """A run that already has its dossier is not researched again (it is resumed after a stop); VP_FORCE=1 researches anyway."""
    try:
        stage = json.loads((folder / "status.json").read_text(encoding="utf-8")).get("stage")
    except (OSError, ValueError):
        return False
    return stage not in (None, "brief saved") and (folder / "research" / "dossier.json").exists() and os.environ.get("VP_FORCE") != "1"


def run(run_id):
    folder, brief = fs.load_run(run_id)
    if research_is_done(folder):
        return {"run_id": run_id, "status": "already researched", "dossier": str(folder / "research" / "DOSSIER.md")}
    res = folder / "research"
    res.mkdir(exist_ok=True)
    dry = os.environ.get("DRY_RUN") == "1"
    sources, seen, queries = [], set(), []
    prof = research_profile(brief.get("length_s"))

    def discover(qs):
        found = []
        for q in qs:
            try:
                found += fs.search(q)
            except Exception as e:
                print(f"search failed for {q!r}: {e}", file=sys.stderr)
        return fs.dedupe(found)

    cands = [{"url": u, "title": "", "snippet": "", "found_by": "form"} for u in brief.get("references", [])]
    if not dry:
        queries = fs.make_queries(brief)
        if prof["queries"]:
            queries = queries[:prof["queries"]]    # short research: only the first model-written queries, no book/journal extras
        cands += discover(queries)
    gather(brief, fs.dedupe(cands), seen, sources, folder, dry, prof)

    if not dry:   # digest each page, then one more round for what is still open
        for s in sources:
            if s.get("_text"):
                s["digest"] = digest(brief, s["_text"])
        more = open_questions([s.get("digest") for s in sources], 3) if prof["follow_up"] else []
        if more:
            queries += more
            before = len(sources)
            gather(brief, discover(more), seen, sources, folder, dry, prof)
            for s in sources[before:]:
                if s.get("_text"):
                    s["digest"] = digest(brief, s["_text"])
        try:   # free the GPU for Whisper (the container frees it by design after each request)
            fs._post_json(f"{fs.OLLAMA}/api/chat", {"model": fs.MODEL, "messages": [], "keep_alive": 0}, timeout=60)
        except Exception:
            pass

    for s in sources:
        if s["kind"] == "youtube" and not dry:
            try:
                title, meta, text, method = transcribe_video(s["url"], res / "work", whisper=prof["whisper"])
                header = (f"# {title}\n\nURL: {s['url']}\nChannel: {meta['channel']} | duration: {meta['duration_s']} s | "
                          f"uploaded: {meta['upload_date']}\nTranscript: {method}\n\nDescription: {meta['description']}")
                s["title"] = title
                s["file"] = save_text(folder, "research/transcripts", s["n"], video_id(s["url"]), header, text, limit=None)
                s["chars"] = len(text)
                s["method"] = method
            except Exception as e:
                s["error"] = f"transcript failed: {type(e).__name__}: {str(e)[:160]}"

    for s in sources:
        s.pop("_text", None)
        if s.get("file"):
            s["file"] = s["file"].removeprefix("research/")   # paths in the dossier are relative to research/
    manifest = {"run_id": run_id, "topic": brief["topic"], "length_s": brief.get("length_s"), "platform": brief.get("platform"),
                "research_mode": prof["mode"], "queries": queries, "sources": sources, "created": datetime.datetime.now().isoformat(timespec="seconds")}
    (res / "dossier.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    (res / "DOSSIER.md").write_text(dossier_md(manifest), encoding="utf-8")
    st = {"run_id": run_id, "stage": "research done", "updated": manifest["created"]}
    (folder / "status.json").write_text(json.dumps(st, ensure_ascii=False, indent=2), encoding="utf-8")
    db_note = ""
    try:
        con = db.connect()
        db.upsert_run(con, {**brief, "run_id": run_id})   # in case the form step never wrote the record
        db.save_sources(con, run_id, sources)
        db.add_artifact(con, run_id, "dossier", "research/DOSSIER.md")
        db.set_stage(con, run_id, "research done", "ok", f"{len(sources)} sources")
        con.close()
    except Exception as e:
        db_note = f"database not updated: {type(e).__name__}: {e}"
    return {"run_id": run_id, "mode": prof["mode"], "sources": len(sources),
            "pages": sum(s["kind"] == "page" and bool(s.get("file")) for s in sources),
            "videos": sum(s["kind"] == "youtube" for s in sources),
            "transcripts": sum(s["kind"] == "youtube" and bool(s.get("file")) for s in sources),
            "problems": [f"{s['url']}: {s['error']}" for s in sources if s.get("error")] + ([db_note] if db_note else []),
            "dossier": str(res / "DOSSIER.md")}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("usage: research_agent.py <run id>", file=sys.stderr)
        sys.exit(2)
    print(json.dumps(run(sys.argv[1]), ensure_ascii=False))
