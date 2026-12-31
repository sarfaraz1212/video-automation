#!/usr/bin/env python3
"""Research agent: collect all the raw material for one video into one folder for the script-writer agent.

Usage: research_agent.py <run id>      (the run folder pipeline/runs/<run id>/ made by save_brief.py)

What it does (everything lands in pipeline/runs/<id>/research/):
 0. A YouTube link in the form makes it "video" research: that video is transcribed first and Claude lists its story and claims.
    There is no web search: the video is the source, and only the other links the user gave are read. The script follows the video.
 1. Sources: the links given in the form, plus web search (SearXNG) limited to thesikhencyclopedia.com and
    sikhiwiki.org, with queries written by Claude (English + Hindi, plus book and journal queries).
    Claude judges every page: relevant? credible? Social media,
    forums and Shorts are never accepted. Links the user gave are always kept if they open.
 2. Pages and PDFs: the full text of every kept source is saved in raw/NN-<name>.md.
 3. Digest: Claude reads each page and lists facts (claim, date, people, place) and open questions. The open questions
    become one more round of searching.
 4. YouTube: for every video (given or found) it takes the captions (Hindi first, then English); with no captions it
    downloads the audio and transcribes it with Whisper large-v3. Saved in transcripts/NN-<id>.md with timestamps.
 5. Grading by rule: each source gets a tier (1 record or scholarship, 2 encyclopedia, 3 press, blog, video) and each fact a
    status (verified, one encyclopedia, lead only); each claim of the user's video is confirmed or only in the video.
 6. DOSSIER.md (the index the script writer reads first) and dossier.json (machine-readable); status.json
    stage "research done". Prints a short JSON summary.

Env: SEARXNG_URL, VP_CLAUDE_MODEL, VP_CLAUDE_EFFORT (see find_sources.py), VP_PIPELINE_DIR, DRY_RUN=1 (no network, no model),
WHISPER_MODEL (default large-v3). There is no video length limit.
"""
import datetime
import json
import math
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fact_picks
import find_sources as fs   # puts scripts/ on the path, for envcfg
import db
import envcfg

MAX_KEPT = 16
PER_ROUND = 14
MAX_RAW_CHARS = 120_000
WHISPER_MODEL = os.environ.get("WHISPER_MODEL", "large-v3")
SHORT_MAX_S = 120   # a video of up to 2 minutes gets short research; anything longer gets the full job


def research_profile(length_s, video=False):
    """How deep to dig. A video the user gave is the script's backbone and the only source: no web search, only the other links
    the user gave are read (the user's rule). Otherwise up to 2 min = short research, longer (or unknown) = full research."""
    if video:
        return {"mode": "video", "max_kept": 10, "per_round": 4, "queries": 0, "follow_up": False, "whisper": True}
    if length_s and 0 < length_s <= SHORT_MAX_S:
        return {"mode": "short", "max_kept": 6, "per_round": 12, "queries": 4, "follow_up": False, "whisper": False}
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
            else "(the user gave a video: its transcript is the source, no web search; only the other links the user gave are read)" if m.get("research_mode") == "video"
            else "(longer video: wide search, every source digested, a second round for open questions, Whisper for videos without captions)"), "",
         "Read this index first. Full text of every source is in the files named below (paths relative to this folder). "
         "Facts under each source are Claude's digest of that source; check them against the file before relying on them. "
         "Each fact is marked: [verified] a record or scholarship says it, or two independent sites do; [one encyclopedia] soften "
         "it or say where it comes from; [lead only] only a blog, press page or video says it: never state it as a fact.", ""]
    v = m.get("video")
    if v:
        L += ["## The user's video: the script follows it", "",
              "The user gave this video and wants most of the script from it: tell its story, in its order, with its key moments. "
              f"Read the transcript itself ({', '.join(v.get('files', [])) or 'no transcript'}); the story below is the local model's summary.", "",
              v.get("story") or "(no summary)", "", "Its claims (no web search: checked only against the other links the user gave):"]
        L += [f"- [{c.get('status', 'not checked')}" + (f": sources {', '.join(map(str, c['sources']))}" if c.get("sources") else "")
              + f"] {c['claim']}" for c in v.get("claims", [])]
        L += ["", "A claim only in the video may stay in the script when it is the video's story, said as the video's telling "
              "(कहते हैं for a tradition) and listed for Razz; where a written source says otherwise, the user's pick below decides.", ""]
    if m.get("conflicts"):
        L += [fact_picks.section(m["conflicts"]), ""]
    L += [f"Search queries used: {'; '.join(m.get('queries', [])) or '(none)'}", "", "## Sources", ""]
    for s in m["sources"]:
        L.append(f"### {s['n']}. {s.get('title') or s['url']}")
        tier = s.get("tier") or source_tier(s["url"], s.get("kind", "page"))
        L.append(f"- {s['kind']} | {TIER_NOTE[tier]} | credibility: {s.get('credibility')} | {s['url']}")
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
                L.append(f"  - " + (f"[{f['status']}] " if f.get("status") else "") + f"{f['claim']}" + (f"  ({tail})" if tail else ""))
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
        html = fs.decode_page(data)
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


# ---------- grading: source tiers and fact status, by rule and not by the model ----------
# From shorts-kit's fact ledger: tier 1 is the record or scholarship itself, tier 2 an encyclopedia (a map to sources), tier 3
# press, blogs and videos (leads). Two tier-3 sources agreeing are still tier 3.
TIER1_HOSTS = ("learnpunjabi.org", "archive.org", "jstor.org", "books.google.", "gutenberg.org", "sikhri.org", "searchgurbani.com",
               "panjabdigilib.org", "britishmuseum.org", "vam.ac.uk", "metmuseum.org", "loc.gov", "bl.uk", "persee.fr", "cambridge.org",
               "oup.com", "springer.com", "tandfonline.com")
TIER2_HOSTS = ("wikipedia.org", "wikiwand.com", "sikhiwiki.org", "thesikhencyclopedia.com", "britannica.com",
               "newworldencyclopedia.org", "encyclopedia.com", "worldhistory.org")
TIER_NOTE = {1: "tier 1 (the record or scholarship itself)", 2: "tier 2 (encyclopedia: a map to sources)",
             3: "tier 3 (press, blog or video: a lead, not a fact)"}
STATUS_NOTE = {"verified": "verified", "one encyclopedia": "one encyclopedia only: soften the wording or say where it comes from",
               "lead only": "lead only: no record or encyclopedia says it; never state it as fact"}
_STOP = set("the a an of in on at to and with for from by his her its their was were is are be been he she they it as that this "
            "which who whom after before into over when then there also had has have not but".split())


def source_tier(url, kind="page"):
    """1, 2 or 3 for a source, from its address."""
    host = urllib.parse.urlparse(url).netloc.lower()
    if kind == "youtube" or any(host == h or host.endswith("." + h) for h in fs.LOW_HOSTS):
        return 3
    if any(h in host for h in TIER1_HOSTS) or re.search(r"\.(gov|edu|nic\.in|gov\.[a-z]{2}|edu\.[a-z]{2}|ac\.[a-z]{2})$", host):
        return 1
    if any(h in host for h in TIER2_HOSTS):
        return 2
    return 3


def _content(text):
    return {w for w in re.findall(r"[a-z0-9]+", str(text).lower()) if (len(w) > 3 or w.isdigit()) and w not in _STOP}


def _weights(texts):
    """A word's weight: rare words count, words every fact shares (the hero's name) hardly do."""
    docs = [_content(t) for t in texts]
    df = {}
    for d in docs:
        for w in d:
            df[w] = df.get(w, 0) + 1
    n = len(docs) or 1
    return lambda w: math.log((n + 1) / (df.get(w, 0) + 0.5))


def same_claim(a, b, weight, at_least=0.5):
    """True when two claims share most of their weighted words: "born at Patna in 1666" matches "his birth at Patna, 1666"."""
    x, y = _content(a), _content(b)
    if not x or not y:
        return False
    return sum(weight(w) for w in x & y) >= at_least * min(sum(map(weight, x)), sum(map(weight, y)))


def grade(sources, claims=()):
    """Mark every fact with its status and every video claim with whether a written source confirms it.
    verified: from a tier-1 source, or a tier-1/2 source on another site says the same. one encyclopedia: only a tier-2 source.
    lead only: only tier-3 sources."""
    for s in sources:
        s["tier"] = source_tier(s["url"], s.get("kind", "page"))
        if s.get("digest") is not None:
            s["digest"] = drop_page_facts(clean_digest(s["digest"]))
    pool = [(s, f) for s in sources for f in (s.get("digest") or {}).get("facts", [])]
    weight = _weights([f["claim"] for _, f in pool] + [c["claim"] for c in claims])
    host = lambda s: urllib.parse.urlparse(s["url"]).netloc.lower().removeprefix("www.")
    for s, f in pool:
        backed = any(o is not s and o["tier"] <= 2 and host(o) != host(s) and same_claim(f["claim"], g["claim"], weight) for o, g in pool)
        f["status"] = "verified" if s["tier"] == 1 or backed else "one encyclopedia" if s["tier"] == 2 else "lead only"
    for c in claims:
        hits = [s["n"] for s, f in pool if s["tier"] <= 2 and same_claim(c["claim"], f["claim"], weight)]
        c["status"], c["sources"] = ("confirmed", sorted(set(hits))) if hits else ("only in the video", [])
    return sources, list(claims)


def video_claims(brief, transcript):
    """The story and checkable claims of the user's video, each with a search query, written by Claude."""
    p = ("The user wants a new history video whose script follows this video. Topic and notes from the user: " + brief["topic"] + "\n\n"
         "Transcript of the video:\n" + transcript[:12000] + "\n\n"
         "1. story: the video's story in at most 6 sentences, in English, in the order it is told.\n"
         "2. claims: the checkable claims it makes (a person, event, date, number, place, document or quote), at most 12, in English, "
         "in the order told.\n3. For each claim a short English web search query that would find a written source for it.\n"
         "Answer only JSON: {\"story\": \"...\", \"claims\": [{\"claim\": \"...\", \"query\": \"...\"}]}")
    r = fs.ask_model(p) or {}
    claims = [{"claim": str(c.get("claim", "")).strip(), "query": fs.clean_query(str(c.get("query", "")).strip())}
              for c in (r.get("claims") or []) if isinstance(c, dict) and str(c.get("claim", "")).strip()][:12]
    return {"story": str(r.get("story") or "").strip(), "claims": claims}


def conflicts(claims, sources):
    """Where the user's video and a written source cannot both be right about the same point (a name, place, date, number, order).
    The model names the clash, and a second question must agree the two cannot both be true: a small model calls a source
    with more detail a disagreement. The user picks the side to keep in the panel (fact_picks)."""
    facts = [(s["n"], f["claim"]) for s in sources if s.get("kind") != "youtube" for f in (s.get("digest") or {}).get("facts", [])]
    listed = "\n".join(f"[{n}] {c}" for n, c in facts)[:9000]
    numbers = {s["n"] for s in sources}
    out = []
    for c in claims if facts else ():
        r = fs.ask_model("A history video says:\n" + c["claim"] + "\n\nWritten sources say ([n] is the source number):\n" + listed + "\n\n"
                         "Does one written fact CONTRADICT the video, so that both cannot be true (another year, town, name, number, or "
                         "another person doing it, or another order)? A fact that adds detail, is more exact, agrees, or is about something "
                         "else does NOT contradict. Answer only JSON: {\"contradicts\": true|false, \"source\": <source number>, "
                         "\"says\": \"that fact, copied\", \"difference\": \"the exact clash, like 1698 vs 1699\"}") or {}
        says, diff = str(r.get("says") or "").strip(), str(r.get("difference") or "").strip()
        if r.get("contradicts") is not True or not says or not diff or says.lower() == c["claim"].lower():
            continue
        both = fs.ask_model("Statement A: " + c["claim"] + "\nStatement B: " + says + "\n"
                            "Can A and B both be true at the same time? Extra detail in one of them is fine; only a real clash (" + diff
                            + ") makes them unable to both be true. Answer only JSON: {\"both_true\": true|false}") or {}
        if both.get("both_true") is False:
            n = r.get("source") if r.get("source") in numbers else None
            out.append({"id": f"c{len(out) + 1}", "video": c["claim"], "source": says, "source_n": n, "difference": diff, "pick": None})
    return out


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
    if envcfg.script_only(envcfg.load()):
        raise RuntimeError("no usable captions, and local Whisper is off (env.json script_only)")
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
    mine = [c for c in cands if c["found_by"] == "form"]   # every link the user gave is read; the caps are for search results
    for c in mine + [c for c in cands if c["found_by"] != "form"][:prof["per_round"]]:
        if (len(sources) >= prof["max_kept"] and c["found_by"] != "form") or c["url"].rstrip("/").lower() in seen:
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


def save_transcript(folder, s, title, meta, text, method):
    header = (f"# {title}\n\nURL: {s['url']}\nChannel: {meta['channel']} | duration: {meta['duration_s']} s | "
              f"uploaded: {meta['upload_date']}\nTranscript: {method}\n\nDescription: {meta['description']}")
    s.update(title=title, file=save_text(folder, "research/transcripts", s["n"], video_id(s["url"]), header, text, limit=None),
             chars=len(text), method=method)
    return text


def read_backbone(brief, videos, folder, sources, seen, transcribe=None):
    """Transcribe the user's videos first (Whisper when there are no captions) and have Claude list their story and
    claims. The videos become sources 1..n; {"story", "claims", "files"} is what the script follows."""
    transcribe = transcribe or transcribe_video
    texts, files = [], []
    for url in videos:
        seen.add(url.rstrip("/").lower())
        s = {"n": len(sources) + 1, "kind": "youtube", "url": url, "title": "", "found_by": "form", "user_reference": True,
             "credibility": "medium", "reason": "the user's video: the script follows it"}
        try:
            texts.append(save_transcript(folder, s, *transcribe(url, folder / "research" / "work", whisper=True)))
            files.append(s["file"].removeprefix("research/"))
        except Exception as e:
            s["error"] = f"transcript failed: {type(e).__name__}: {str(e)[:160]}"
        sources.append(s)
    if not texts and envcfg.script_only(envcfg.load()):   # the script follows the video: without its words there is nothing to write from
        raise RuntimeError("; ".join(s["error"] for s in sources if s.get("error")))
    out = video_claims(brief, "\n\n".join(texts)) if texts else {"story": "", "claims": []}
    return {**out, "files": files}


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
    videos = [u for u in brief.get("references", []) if fs.kind_of(u) == "youtube"]
    prof = research_profile(brief.get("length_s"), video=bool(videos) and not dry)
    backbone = None

    def discover(qs):
        found = []
        for q in qs:
            try:
                found += fs.search(q)
            except Exception as e:
                print(f"search failed for {q!r}: {e}", file=sys.stderr)
        return fs.dedupe(found)

    cands = [{"url": u, "title": "", "snippet": "", "found_by": "form"} for u in brief.get("references", [])]
    if prof["mode"] == "video":   # the user's video is the source: its transcript is the backbone, and there is no web search
        backbone = read_backbone(brief, videos, folder, sources, seen)
        gather(brief, fs.dedupe(cands), seen, sources, folder, dry, prof)   # the other links the user gave
    else:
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

    for s in sources:
        if s["kind"] == "youtube" and not dry and not s.get("file") and not s.get("error"):
            try:
                save_transcript(folder, s, *transcribe_video(s["url"], folder / "research" / "work", whisper=prof["whisper"]))
            except Exception as e:
                s["error"] = f"transcript failed: {type(e).__name__}: {str(e)[:160]}"

    grade(sources, backbone["claims"] if backbone else ())
    for s in sources:
        s.pop("_text", None)
        if s.get("file"):
            s["file"] = s["file"].removeprefix("research/")   # paths in the dossier are relative to research/
    manifest = {"run_id": run_id, "topic": brief["topic"], "length_s": brief.get("length_s"), "platform": brief.get("platform"),
                "research_mode": prof["mode"], "queries": queries, "sources": sources, "created": datetime.datetime.now().isoformat(timespec="seconds")}
    if backbone:
        manifest["video"] = backbone
        if not dry:
            manifest["conflicts"] = conflicts(backbone["claims"], sources)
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
    try:
        print(json.dumps(run(sys.argv[1]), ensure_ascii=False))
    except Exception as e:                       # a Claude usage limit, say: the panel shows why it stopped
        db.mark_stopped(sys.argv[1], f"research: {e}")
        raise
