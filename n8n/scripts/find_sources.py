#!/usr/bin/env python3
"""Find and vet sources for a saved brief, using SearXNG (search) and the local Qwen model (judging).

Usage: find_sources.py <run id>      (the folder pipeline/runs/<run id>/ made by save_brief.py)

1. Qwen writes a few search queries for the topic (English and Hindi).
2. SearXNG is asked only on thesikhencyclopedia.com and sikhiwiki.org; the links the user gave in the form come first and are not limited to those sites.
3. Each web page is fetched (reachable?) and Qwen judges it: relevant to the topic? credible?
   YouTube links are not fetched; they are kept as "youtube" for the transcript step.
4. Writes sources.json (accepted + rejected, with a reason each), sets status.json stage "sources found",
   and prints a short JSON summary.

Env: SEARXNG_URL (http://localhost:8080), OLLAMA_URL (http://localhost:11434), OLLAMA_MODEL (qwen3.5-9b:q4_k_m),
VP_PIPELINE_DIR, DRY_RUN=1 (no network, no model: writes only the references from the form).
"""
import datetime
import html as htmllib
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
import battle_plan
import vp_common as vp

SEARX = os.environ.get("SEARXNG_URL", "http://localhost:8080")
OLLAMA = os.environ.get("OLLAMA_URL", "http://localhost:11434")
MODEL = os.environ.get("OLLAMA_MODEL", "qwen3.5-9b:q4_k_m")
MAX_CANDIDATES = 14
PER_QUERY = 6
UA = "Mozilla/5.0 (video-pipeline source check)"


# ---------- pure helpers (tested) ----------
def html_to_text(h):
    h = re.sub(r"(?is)<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", h)
    h = re.sub(r"(?s)<[^>]+>", " ", h)
    return re.sub(r"\s+", " ", htmllib.unescape(h)).strip()


def parse_json_reply(text):
    """JSON object from a model reply: plain, in a code fence, or with chatter around it."""
    if not text:
        return None
    t = re.sub(r"```(?:json)?", "", text).strip()
    for cand in (t, t[t.find("{"): t.rfind("}") + 1] if "{" in t else ""):
        try:
            return json.loads(cand)
        except (ValueError, TypeError):
            continue
    return None


def dedupe(rows):
    seen, out = set(), []
    for r in rows:
        key = r["url"].rstrip("/").lower()
        if key not in seen:
            seen.add(key)
            out.append(r)
    return out


def kind_of(url):
    host = urllib.parse.urlparse(url).netloc.lower()
    return "youtube" if host.endswith("youtube.com") or host == "youtu.be" else "page"


def normalise_verdict(v):
    if not isinstance(v, dict):
        return {"relevant": False, "credibility": "low", "reason": "no usable answer from the model"}
    cred = str(v.get("credibility", "")).lower()
    return {"relevant": v.get("relevant") is True, "credibility": cred if cred in ("high", "medium", "low") else "low",
            "reason": str(v.get("reason", ""))[:300]}


LOW_HOSTS = ("facebook.com", "instagram.com", "reddit.com", "x.com", "twitter.com", "tiktok.com", "pinterest.com",
             "quora.com", "sikhphilosophy.net")   # social media and forums: never a fact source
SEARCH_HOSTS = ("thesikhencyclopedia.com", "sikhiwiki.org")   # the only sites web search may return


def allowed_search_url(url):
    host = urllib.parse.urlparse(url).netloc.lower().removeprefix("www.")
    return any(host == h or host.endswith("." + h) for h in SEARCH_HOSTS)


def cap_credibility(url, verdict):
    """Social media, forums and YouTube Shorts are never better than "low", whatever the model says."""
    u = urllib.parse.urlparse(url)
    host = u.netloc.lower()
    if any(host == h or host.endswith("." + h) for h in LOW_HOSTS) or (kind_of(url) == "youtube" and u.path.startswith("/shorts")):
        return {**verdict, "credibility": "low", "reason": ("social/forum/Shorts: " + verdict.get("reason", ""))[:300]}
    return verdict


def extra_queries(topic, battle=False):
    army = [f"{topic} army strength commanders", f"{topic} order of battle casualties"] if battle else []
    return [f"{topic} book history author", f"{topic} journal article research", *army]


def clean_query(q):
    """Drop a word that mixes Latin and Devanagari letters (the model sometimes garbles one)."""
    def mixed(w):
        return bool(re.search(r"[A-Za-z]", w)) and bool(re.search(r"[ऀ-ॿ]", w))
    return " ".join(w for w in q.split() if not mixed(w))


def accepted(s):
    return bool(s.get("reachable") and s.get("relevant") and s.get("credibility") in ("high", "medium"))


def load_run(run_id, pipe=None):
    folder = Path(pipe or vp.PIPE) / "runs" / run_id
    return folder, json.loads((folder / "brief.json").read_text(encoding="utf-8"))


# ---------- network ----------
def _post_json(url, payload, timeout=1500):   # the first call may have to load the model (slow from a mounted folder)
    req = urllib.request.Request(url, json.dumps(payload).encode("utf-8"), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def ask_model(prompt):
    out = _post_json(f"{OLLAMA}/api/chat", {"model": MODEL, "stream": False, "think": False, "format": "json",
                                            "messages": [{"role": "user", "content": prompt}], "keep_alive": "10m",
                                            "options": {"temperature": 0.1, "num_ctx": 8192}})
    return parse_json_reply(out.get("message", {}).get("content", ""))


def make_queries(brief):
    """Search queries about the video's real subject. The topic is often a video title in Punjabi or Hindi with clickbait words;
    the model names the subject first (person, event, document, in English), and the book and journal queries use that name.
    A first search on the topic's own words grounds it: the small model guesses history wrong (it put the Panj Pyare under Guru Nanak)."""
    try:
        hits = search(" ".join(brief["topic"].split()[:8]))[:6]
    except Exception:
        hits = []
    found = "".join(f"- {h['title'][:100]}: {h['snippet'][:200]}\n" for h in hits)
    p = ("You help research a short history video. Topic, as the user wrote it (it may be a video title with clickbait words): "
         + brief["topic"] + "\n"
         + ("A web search for the topic's first words found these pages. Name the subject from them, not from memory:\n" + found if found else "")
         + "First name the subject in English: the person, event, place or document the video is about, and its angle, in at most "
         "12 words. Then write 4 web search queries about that subject that find reliable sources (encyclopedias, academic, museum, "
         "archive, reputable history sites). Name the specific event, document or person; never copy clickbait words. Mix English "
         "and Hindi. Web search looks only at The Sikh Encyclopedia and SikhiWiki, so write queries that would find a page there. "
         "Answer only JSON: {\"subject\": \"...\", \"queries\": [\"...\"]}")
    r = ask_model(p) or {}
    qs = [clean_query(q) for q in r.get("queries", []) if isinstance(q, str) and q.strip()][:4]
    qs = [q for q in qs if q] or [brief["topic"], brief["topic"] + " history"]
    subject = clean_query(str(r.get("subject") or "").strip()) or brief["topic"]
    return qs + extra_queries(subject[:80], battle_plan.battle_film(brief["topic"]))


def search(query):
    """One SearXNG search per allowed site. A hit on any other host is dropped. Raises only when every site search fails."""
    buckets, errors = [], []
    for host in SEARCH_HOSTS:
        url = f"{SEARX}/search?" + urllib.parse.urlencode({"q": f"site:{host} {query}", "format": "json"})
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
                res = json.loads(r.read().decode("utf-8")).get("results", [])
        except Exception as e:
            errors.append(e)
            buckets.append([])
            continue
        buckets.append([{"url": x["url"], "title": x.get("title", ""), "snippet": x.get("content", ""), "found_by": query}
                        for x in res if x.get("url") and allowed_search_url(x["url"])])
    if errors and len(errors) == len(SEARCH_HOSTS):
        raise errors[0]
    out = []
    for i in range(PER_QUERY):
        for rows in buckets:
            if i < len(rows):
                out.append(rows[i])
    return dedupe(out)[:PER_QUERY]


def fetch_text(url):
    """(reachable, text) for a web page."""
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=15) as r:
            if r.status >= 400:
                return False, ""
            raw = r.read(400_000).decode(r.headers.get_content_charset() or "utf-8", "replace")
        return True, html_to_text(raw)
    except Exception:
        return False, ""


def judge(brief, c, text):
    p = ("Topic of a history video: " + brief["topic"] + "\n\nCandidate source:\n"
         f"URL: {c['url']}\nTitle: {c['title']}\nText start: {(text or c['snippet'])[:2500]}\n\n"
         "Relevant means the page is mainly about the topic's own subject (the people or event the topic names); a page mainly "
         "about another person, festival or teaching that only shares a word with the topic is NOT relevant: few on-topic "
         "sources beat many loose ones. "
         "Is this source about the topic (relevant) and trustworthy for facts (credibility: high = encyclopedia, "
         "academic, museum, archive, established publisher; medium = decent history site or documentary; low = "
         "blog, forum, content farm, fiction)? Answer only JSON: "
         "{\"relevant\": true|false, \"credibility\": \"high|medium|low\", \"reason\": \"one short sentence\"}")
    return cap_credibility(c["url"], normalise_verdict(ask_model(p)))


def run(run_id):
    folder, brief = load_run(run_id)
    dry = os.environ.get("DRY_RUN") == "1"
    cands = [{"url": u, "title": "", "snippet": "", "found_by": "form"} for u in brief.get("references", [])]
    queries = []
    if not dry:
        queries = make_queries(brief)
        for q in queries:
            try:
                cands += search(q)
            except Exception as e:
                print(f"search failed for {q!r}: {e}", file=sys.stderr)
    cands = dedupe(cands)[:MAX_CANDIDATES]
    results = []
    for c in cands:
        kind = kind_of(c["url"])
        if dry:
            s = {"reachable": True, "relevant": True, "credibility": "medium", "reason": "dry run"}
        elif kind == "youtube":
            s = {"reachable": True, **judge(brief, c, "")}
        else:
            ok, text = fetch_text(c["url"])
            s = {"reachable": ok, **(judge(brief, c, text) if ok else
                                      {"relevant": False, "credibility": "low", "reason": "page could not be opened"})}
        results.append({"url": c["url"], "title": c["title"], "kind": kind, "found_by": c["found_by"], **s})
    acc = [r for r in results if accepted(r)]
    rej = [r for r in results if not accepted(r)]
    out = {"run_id": run_id, "topic": brief["topic"], "queries": queries, "accepted": acc, "rejected": rej,
           "needs_transcript": [r["url"] for r in acc if r["kind"] == "youtube"]}
    (folder / "sources.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    st = {"run_id": run_id, "stage": "sources found", "updated": datetime.datetime.now().isoformat(timespec="seconds")}
    (folder / "status.json").write_text(json.dumps(st, ensure_ascii=False, indent=2), encoding="utf-8")
    if not dry:   # the container frees the GPU after each request by design; do the same once this step is done
        try:
            _post_json(f"{OLLAMA}/api/chat", {"model": MODEL, "messages": [], "keep_alive": 0}, timeout=60)
        except Exception:
            pass
    return {"run_id": run_id, "accepted": len(acc), "rejected": len(rej), "youtube": len(out["needs_transcript"]),
            "queries": queries, "top": [{"url": r["url"], "title": r["title"], "credibility": r["credibility"]} for r in acc[:8]],
            "file": str(folder / "sources.json")}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("usage: find_sources.py <run id>", file=sys.stderr)
        sys.exit(2)
    print(json.dumps(run(sys.argv[1]), ensure_ascii=False))
