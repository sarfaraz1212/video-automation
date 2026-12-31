"""Tests for research_agent.py (pure parts). Run: python -I -X utf8 scripts/test_research_agent.py"""
import json, os, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

os.environ["VP_SCRIPT_ONLY"] = "0"   # env.json may have it on

sys.path.insert(0, str(Path(__file__).resolve().parent))
import research_agent as ra

VTT = """WEBVTT
Kind: captions
Language: en

00:00:01.000 --> 00:00:03.000 align:start position:0%
Zorawar Singh was born<00:00:02.000><c> in</c><00:00:02.500><c> Kahlur</c>

00:00:03.000 --> 00:00:03.010 align:start position:0%
Zorawar Singh was born in Kahlur

00:00:03.010 --> 00:00:06.000 align:start position:0%
Zorawar Singh was born in Kahlur
and joined the army

00:01:05.000 --> 00:01:07.000
In 1834 he entered Ladakh
"""


class DecodePage(unittest.TestCase):
    def test_a_utf16_page_reads_as_text_without_null_characters(self):
        self.assertEqual(ra.fs.decode_page("<p>ZORAWAR ज़ोरावर</p>".encode("utf-16")), "<p>ZORAWAR ज़ोरावर</p>")
        self.assertEqual(ra.fs.decode_page("ज़ोरावर\0".encode("utf-8")), "ज़ोरावर")


class Transcript(unittest.TestCase):
    def test_vtt_to_text_dedupes_rolling_captions_and_keeps_time(self):
        t = ra.vtt_to_text(VTT)
        lines = t.splitlines()
        self.assertEqual(lines[0], "[00:01] Zorawar Singh was born in Kahlur")
        self.assertIn("[00:03] and joined the army", lines)
        self.assertIn("[01:05] In 1834 he entered Ladakh", lines)
        self.assertEqual(sum("born in Kahlur" in l for l in lines), 1)
        self.assertNotIn("<c>", t)

    def test_stamp(self):
        self.assertEqual(ra.stamp(65.4), "01:05")
        self.assertEqual(ra.stamp(3725), "1:02:05")

    def test_whisper_segments_to_text(self):
        segs = [{"start": 0, "text": " नमस्ते "}, {"start": 61.2, "text": "दूसरी बात"}]
        self.assertEqual(ra.segments_to_text(segs), "[00:00] नमस्ते\n[01:01] दूसरी बात")

    def test_video_id(self):
        self.assertEqual(ra.video_id("https://www.youtube.com/watch?v=abc123&t=5"), "abc123")
        self.assertEqual(ra.video_id("https://youtu.be/xyz789?si=1"), "xyz789")
        self.assertEqual(ra.video_id("https://www.youtube.com/shorts/s1abcdefghi"), "s1abcdefghi")


class Pages(unittest.TestCase):
    def test_is_pdf(self):
        self.assertTrue(ra.is_pdf("https://x.org/a/b.pdf", ""))
        self.assertTrue(ra.is_pdf("https://x.org/download", "application/pdf"))
        self.assertFalse(ra.is_pdf("https://x.org/a", "text/html"))

    def test_pdf_text(self):
        import fitz
        d = fitz.open(); p = d.new_page(); p.insert_text((72, 72), "Toyo 1841"); data = d.tobytes()
        self.assertIn("Toyo 1841", ra.pdf_text(data))

    def test_clip(self):
        self.assertEqual(ra.clip("abcdef", 3), "abc\n[... cut: 3 more characters]")
        self.assertEqual(ra.clip("abc", 5), "abc")


class SaveText(unittest.TestCase):
    def test_save_text_names_file_and_returns_relative_path(self):
        with tempfile.TemporaryDirectory() as d:
            rel = ra.save_text(Path(d), "research/raw", 3, "Zorawar Singh - Wikipedia!", "# h", "body")
            self.assertEqual(rel, "research/raw/03-zorawar-singh-wikipedia.md")
            self.assertIn("body", (Path(d) / rel).read_text(encoding="utf-8"))
            rel = ra.save_text(Path(d), "research/raw", 4, "ज़ोरावर सिंह", "# h", "x")   # no Latin letters at all
            self.assertTrue(rel.startswith("research/raw/04-") and rel.endswith(".md"))


class Dossier(unittest.TestCase):
    def test_follow_up_queries(self):
        digests = [{"open_questions": ["Who commanded at Toyo?", "", "Date of Taklakot?"]}, {"open_questions": ["Who commanded at Toyo?"]}]
        self.assertEqual(ra.open_questions(digests, limit=3), ["Who commanded at Toyo?", "Date of Taklakot?"])

    def test_dossier_md_lists_every_source_and_file(self):
        m = {"run_id": "r1", "topic": "Zorawar", "length_s": 120, "platform": "YouTube Shorts", "queries": ["q"],
             "sources": [{"n": 1, "kind": "page", "url": "https://a", "title": "A", "credibility": "high", "file": "raw/01-a.md",
                          "chars": 1000, "digest": {"facts": [{"claim": "Born in Kahlur", "date": "", "people": [], "place": "Kahlur"}]}},
                         {"n": 2, "kind": "youtube", "url": "https://y", "title": "Y", "credibility": "medium", "file": "transcripts/02-y.md",
                          "chars": 500, "digest": None}]}
        md = ra.dossier_md(m)
        for s in ("Zorawar", "raw/01-a.md", "transcripts/02-y.md", "Born in Kahlur", "https://y"):
            self.assertIn(s, md)


LOOSE = {"claim": None, "date": 1834, "people": "Zorawar Singh", "place": ["Leh", "Ladakh"]}


class LooseFacts(unittest.TestCase):
    def test_clean_fact_makes_plain_strings(self):
        f = ra.clean_fact(LOOSE)
        self.assertEqual(f, {"claim": "", "date": "1834", "people": ["Zorawar Singh"], "place": "Leh, Ladakh"})

    def test_clean_fact_other_shapes(self):
        f = ra.clean_fact({"claim": ["a", "b"], "date": None, "people": ["A", 7, None, ["B", "C"]], "place": 3.5})
        self.assertEqual(f, {"claim": "a, b", "date": "", "people": ["A", "7", "B", "C"], "place": "3.5"})
        self.assertEqual(ra.clean_fact({"people": None}), {"claim": "", "date": "", "people": [], "place": ""})
        self.assertEqual(ra.clean_fact("just a string")["claim"], "just a string")
        self.assertEqual(ra.clean_fact(None), {"claim": "", "date": "", "people": [], "place": ""})

    def test_clean_digest_survives_bad_shapes(self):
        d = ra.clean_digest({"facts": [LOOSE, "x", None], "open_questions": "Who?"})
        self.assertEqual(len(d["facts"]), 2)           # None dropped, bare string kept as a claim
        self.assertEqual(d["open_questions"], ["Who?"])
        self.assertEqual(ra.clean_digest({"facts": "oops", "open_questions": None}), {"facts": [], "open_questions": []})
        self.assertEqual(ra.clean_digest([1, 2]), {"facts": [], "open_questions": []})

    def test_digest_cleans_what_the_model_returns(self):
        old = ra.fs.ask_model
        ra.fs.ask_model = lambda p: {"facts": [LOOSE], "open_questions": ["Q?", 5]}
        try:
            d = ra.digest({"topic": "Zorawar"}, "text")
        finally:
            ra.fs.ask_model = old
        self.assertEqual(d["facts"][0]["place"], "Leh, Ladakh")
        self.assertEqual(d["facts"][0]["people"], ["Zorawar Singh"])
        self.assertEqual(d["open_questions"], ["Q?", "5"])
        json.dumps(d)

    def test_facts_about_the_page_itself_are_dropped_and_history_stays(self):
        """Taken from the Guru Gobind Singh run: a 9B model fills its quota of 12 with the details of a Scribd page."""
        page = ["The source document has 225 pages.", "The source document has 1K views.", "The source document is written in English.",
                "The source document is uploaded by Navnoor Singh.", "The item is a book containing 73 pages.", "The file size of the digital item is 77.8M.",
                "The book is out of copyright.", "The content source is www.DiscoverSikhism.com.", "The text was uploaded on June 27, 2014.",
                "The video topic is about Guru Gobind Singh Ji.", "The item is part of the 'Folkscanomy Religion' collection.",
                "The video/book is titled 'Guru Gobind Singh - His Life And Teachings'."]
        history = ["He founded the Sikh warrior community called Khalsa in 1699.", "The text states the children were taken back to a tower where their mother was waiting.",
                   "The video claims reading the Dasam Granth causes blood to boil.", "Guru Gobind Singh wrote the Zafarnamah after Chamkaur.",
                   "The Mughal source says the book of accounts was burned at Sirhind."]
        d = ra.drop_page_facts({"facts": [ra.clean_fact(c) for c in page + history], "open_questions": []})
        self.assertEqual([f["claim"] for f in d["facts"]], history)

    def test_the_dossier_leaves_page_facts_out_even_from_an_old_digest(self):
        m = {"topic": "t", "run_id": "r", "sources": [{"n": 1, "kind": "web", "url": "u", "title": "T", "credibility": "ok", "chars": 1,
                                                       "digest": {"facts": [{"claim": "The source document has 1K views."}, {"claim": "Born in Patna."}]}}]}
        md = ra.dossier_md(m)
        self.assertIn("Born in Patna.", md)
        self.assertNotIn("1K views", md)

    def test_open_questions_tolerates_loose_digest(self):
        self.assertEqual(ra.open_questions([{"open_questions": None}, {"open_questions": "Why?"}, None], 3), ["Why?"])

    def test_dossier_md_survives_loose_facts(self):
        m = {"run_id": "r1", "topic": "Z", "sources": [{"n": 1, "kind": "page", "url": "https://a", "digest": {"facts": [LOOSE]}}]}
        md = ra.dossier_md(m)
        self.assertIn("1834", md)
        self.assertIn("Zorawar Singh", md)
        self.assertIn("Leh, Ladakh", md)


class _Fake429:
    """A fake yt_dlp where the caption download fails with HTTP 429 and the audio download works."""
    def __init__(self, work):
        import types
        self.calls = []
        mod = types.ModuleType("yt_dlp")
        mod.utils = types.SimpleNamespace(DownloadError=type("DownloadError", (Exception,), {}))
        outer = self

        class YDL:
            def __init__(self, opts):
                self.opts = opts
            def __enter__(self):
                return self
            def __exit__(self, *a):
                return False
            def extract_info(self, url, download=True):
                outer.calls.append(dict(self.opts, _download=download))
                if self.opts.get("writesubtitles"):
                    raise mod.utils.DownloadError("ERROR: Unable to download video subtitles for 'hi': HTTP Error 429: Too Many Requests")
                return {"id": "vid1", "title": "T", "duration": 60, "automatic_captions": {"hi": [{}]}, "subtitles": {}}
            def prepare_filename(self, info):
                (work / "vid1.webm").write_bytes(b"x")
                return str(work / "vid1.webm")
        mod.YoutubeDL = YDL
        wm = types.ModuleType("faster_whisper")

        class WhisperModel:
            def __init__(self, *a, **k):
                pass
            def transcribe(self, path, **k):
                seg = types.SimpleNamespace(start=1.0, text=" namaste ")
                return [seg], types.SimpleNamespace(language="hi")
        wm.WhisperModel = WhisperModel
        self.mods = {"yt_dlp": mod, "faster_whisper": wm}


class Captions429(unittest.TestCase):
    def test_429_on_captions_is_logged_and_falls_back_to_whisper(self):
        import contextlib, io
        with tempfile.TemporaryDirectory() as d:
            work = Path(d) / "work"; work.mkdir()
            fake = _Fake429(work)
            old = {k: sys.modules.get(k) for k in fake.mods}
            sys.modules.update(fake.mods)
            err = io.StringIO()
            real_whisper = ra.run_whisper
            ra.run_whisper = lambda audio, device="cuda", timeout_s=None: ([{"start": 1.0, "text": " namaste "}], "hi")   # Whisper itself runs in its own process
            try:
                with contextlib.redirect_stderr(err):
                    title, meta, text, method = ra.transcribe_video("https://youtu.be/vid1", work)
            finally:
                ra.run_whisper = real_whisper
                for k, v in old.items():
                    if v is None:
                        sys.modules.pop(k, None)
                    else:
                        sys.modules[k] = v
            self.assertIn("namaste", text)
            self.assertIn("Whisper", method)
            self.assertIn("429", err.getvalue())    # logged, not silent


class Depth(unittest.TestCase):
    def test_profile_by_length(self):
        for n in (1, 30, 59, 120):
            self.assertEqual(ra.research_profile(n)["mode"], "short", n)
        for n in (121, 150, 178, 600):
            self.assertEqual(ra.research_profile(n)["mode"], "full", n)
        self.assertEqual(ra.research_profile(None)["mode"], "full")     # unknown length: do the full job
        self.assertEqual(ra.research_profile(0)["mode"], "full")

    def test_short_is_lighter_in_every_way(self):
        s, f = ra.research_profile(30), ra.research_profile(300)
        self.assertLess(s["max_kept"], f["max_kept"]); self.assertLess(s["per_round"], f["per_round"])
        self.assertFalse(s["follow_up"]); self.assertTrue(f["follow_up"])
        self.assertFalse(s["whisper"]); self.assertTrue(f["whisper"])
        self.assertEqual(s["queries"], 2); self.assertIsNone(f["queries"])
        self.assertEqual(f["max_kept"], ra.MAX_KEPT)

    def test_gather_keeps_only_as_many_sources_as_the_profile_allows(self):
        cands = [{"url": f"https://site{i}.org/a", "title": "", "snippet": "", "found_by": "search"} for i in range(30)]
        short, full = [], []
        ra.gather({"topic": "x"}, cands, set(), short, Path("."), True, ra.research_profile(30))
        ra.gather({"topic": "x"}, cands, set(), full, Path("."), True, ra.research_profile(300))
        self.assertEqual(len(short), ra.research_profile(30)["max_kept"])
        self.assertEqual(len(full), ra.PER_ROUND)        # one round looks at PER_ROUND candidates

    def test_every_link_the_user_gives_is_read_whatever_the_caps(self):
        mine = [{"url": f"https://www.sikhiwiki.org/index.php/P{i}", "title": "", "snippet": "", "found_by": "form"} for i in range(8)]
        found = [{"url": f"https://site{i}.org/a", "title": "", "snippet": "", "found_by": "search"} for i in range(30)]
        got = []
        prof = ra.research_profile(170, video=True)
        ra.gather({"topic": "x"}, found + mine, set(), got, Path("."), True, prof)
        self.assertEqual([s["url"] for s in got[:8]], [c["url"] for c in mine])   # the user's 8 first, though a round looks at 4
        self.assertLessEqual(len(got) - 8, prof["per_round"])

    def test_short_research_skips_whisper_when_a_video_has_no_captions(self):
        import types
        with tempfile.TemporaryDirectory() as d:
            work = Path(d) / "work"; work.mkdir()
            fake = _Fake429(work)
            old = {k: sys.modules.get(k) for k in fake.mods}
            sys.modules.update(fake.mods)
            try:
                with self.assertRaises(RuntimeError) as cm:
                    ra.transcribe_video("https://youtu.be/vid1", work, whisper=False)
            finally:
                for k, v in old.items():
                    if v is None: sys.modules.pop(k, None)
                    else: sys.modules[k] = v
            self.assertIn("short", str(cm.exception).lower())
            self.assertFalse(any(c.get("format") == "bestaudio" for c in fake.calls))   # nothing was downloaded for Whisper

    def test_dossier_says_which_depth_was_used(self):
        m = {"run_id": "r1", "topic": "Z", "research_mode": "short", "length_s": 30, "sources": []}
        self.assertIn("short research", ra.dossier_md(m).lower())
        m["research_mode"] = "full"
        self.assertIn("full research", ra.dossier_md(m).lower())

    def test_dry_runs_record_the_mode(self):
        import base64, os, subprocess
        for length, mode in ((60, "short"), (300, "full")):
            with tempfile.TemporaryDirectory() as d:
                env = {**os.environ, "VP_PIPELINE_DIR": d, "DRY_RUN": "1"}
                here = Path(__file__).resolve().parent
                fields = {"about": "Zorawar Singh", "references": "https://en.wikipedia.org/wiki/Zorawar_Singh_Kahluria", "length": length,
                          "platform": "Square - 1:1 (1080x1080)", "voice": "OmniVoice"}
                arg = base64.b64encode(json.dumps(fields).encode()).decode()
                r = subprocess.run([sys.executable, "-X", "utf8", str(here / "save_brief.py"), arg], capture_output=True, env=env, encoding="utf-8")
                run_id = json.loads(r.stdout)["run_id"]
                r = subprocess.run([sys.executable, "-X", "utf8", str(here / "research_agent.py"), run_id], capture_output=True, env=env, encoding="utf-8")
                self.assertEqual(r.returncode, 0, r.stderr)
                self.assertEqual(json.loads(r.stdout)["mode"], mode)
                m = json.loads((Path(d) / "runs" / run_id / "research" / "dossier.json").read_text(encoding="utf-8"))
                self.assertEqual(m["research_mode"], mode)


class EndToEndDry(unittest.TestCase):
    def test_dry_run_writes_dossier_and_database(self):
        import base64, os, subprocess
        with tempfile.TemporaryDirectory() as d:
            env = {**os.environ, "VP_PIPELINE_DIR": d, "DRY_RUN": "1"}
            here = Path(__file__).resolve().parent
            fields = {"about": "Zorawar Singh", "references": "https://en.wikipedia.org/wiki/Zorawar_Singh_Kahluria", "length": 60,
                      "platform": "Square - 1:1 (1080x1080)", "voice": "OmniVoice"}
            arg = base64.b64encode(json.dumps(fields).encode()).decode()
            r = subprocess.run([sys.executable, "-X", "utf8", str(here / "save_brief.py"), arg], capture_output=True, env=env, encoding="utf-8")
            run_id = json.loads(r.stdout)["run_id"]
            r = subprocess.run([sys.executable, "-X", "utf8", str(here / "research_agent.py"), run_id], capture_output=True, env=env, encoding="utf-8")
            self.assertEqual(r.returncode, 0, r.stderr)
            out = json.loads(r.stdout)
            self.assertEqual(out["sources"], 1)
            self.assertTrue((Path(d) / "runs" / run_id / "research" / "DOSSIER.md").exists())
            import db
            con = db.connect(Path(d) / "runs.db")
            self.assertEqual(db.get_run(con, run_id)["stage"], "research done")
            self.assertEqual(len(db.get_sources(con, run_id)), 1)
            self.assertEqual([a["kind"] for a in db.get_artifacts(con, run_id)], ["dossier"])
            con.close()


class WhisperOnGpu(unittest.TestCase):
    def test_the_answer_is_read_from_the_last_line(self):
        old = ra.whisper_cmd
        ra.whisper_cmd = lambda audio, device: [sys.executable, "-c", "import json; print('noise'); print(json.dumps({'segs': [{'start': 0.0, 'text': 'hi'}], 'lang': 'hi'}))"]
        try:
            self.assertEqual(ra.run_whisper("x.webm"), ([{"start": 0.0, "text": "hi"}], "hi"))
        finally:
            ra.whisper_cmd = old

    def test_it_asks_for_the_gpu_and_has_no_cpu_fallback(self):
        asked = []
        old = ra.run_whisper
        def boom(audio, device="cuda", timeout_s=None):
            asked.append(device)
            raise RuntimeError("Whisper on the GPU failed: no cuda")
        ra.run_whisper = boom
        try:
            import types
            mod = types.ModuleType("yt_dlp")
            self.assertEqual(ra.whisper_cmd("a.webm", "cuda")[-1], "cuda")
            with self.assertRaises(RuntimeError):
                ra.run_whisper("a.webm", "cuda")
        finally:
            ra.run_whisper = old
        self.assertEqual(asked, ["cuda"])

    def test_the_cuda_libraries_are_put_on_the_path_of_the_whisper_process(self):
        seen = {}
        import subprocess
        real = subprocess.run
        def fake(cmd, **kw):
            seen["path"] = kw["env"]["PATH"]
            return subprocess.CompletedProcess(cmd, 0, stdout='{"segs": [], "lang": "hi"}', stderr="")
        subprocess.run = fake
        try:
            ra.run_whisper("a.webm")
        finally:
            subprocess.run = real
        self.assertIn("cublas", seen["path"].split(";")[0] if ";" in seen["path"] else seen["path"])
        self.assertIn("cudnn", seen["path"])


def _src(n, url, facts, kind="page"):
    return {"n": n, "kind": kind, "url": url, "digest": {"facts": [{"claim": c} for c in facts], "open_questions": []}}


class Grading(unittest.TestCase):
    def test_tiers_by_address(self):
        self.assertEqual(ra.source_tier("https://eos.learnpunjabi.org/x"), 1)
        self.assertEqual(ra.source_tier("https://archive.org/details/x"), 1)
        self.assertEqual(ra.source_tier("https://history.someuni.edu/a"), 1)
        self.assertEqual(ra.source_tier("https://en.wikipedia.org/wiki/X"), 2)
        self.assertEqual(ra.source_tier("https://www.sikhiwiki.org/index.php/X"), 2)
        self.assertEqual(ra.source_tier("https://www.thesikhencyclopedia.com/nalwa/"), 2)
        self.assertEqual(ra.source_tier("https://someblog.com/x"), 3)
        self.assertEqual(ra.source_tier("https://www.youtube.com/watch?v=x", "youtube"), 3)
        self.assertEqual(ra.source_tier("https://www.reddit.com/r/x"), 3)

    def test_a_shared_name_is_not_the_same_claim(self):
        claims = ["Guru Gobind Singh was born at Patna in 1666", "Guru Gobind Singh died at Nanded in 1708",
                  "Guru Gobind Singh founded the Khalsa in 1699", "Guru Gobind Singh wrote the Zafarnama to Aurangzeb"]
        w = ra._weights(claims + ["His birth was at Patna, 1666"])
        self.assertTrue(ra.same_claim(claims[0], "His birth was at Patna, 1666", w))
        self.assertFalse(ra.same_claim(claims[0], claims[1], w))
        self.assertFalse(ra.same_claim(claims[2], claims[3], w))

    def test_fact_status(self):
        sources = [_src(1, "https://en.wikipedia.org/wiki/G", ["Guru Gobind Singh founded the Khalsa in 1699",
                                                                "He composed the anthem Deh Shiva"]),
                   _src(2, "https://www.sikhiwiki.org/G", ["The Khalsa was founded by Guru Gobind Singh in 1699"]),
                   _src(3, "https://eos.learnpunjabi.org/G", ["The siege of Anandpur lasted months"]),
                   _src(4, "https://someblog.com/g", ["The Guru shot golden-tipped arrows"])]
        ra.grade(sources)
        status = {f["claim"]: f["status"] for s in sources for f in s["digest"]["facts"]}
        self.assertEqual(status["Guru Gobind Singh founded the Khalsa in 1699"], "verified")        # two encyclopedias, two sites
        self.assertEqual(status["He composed the anthem Deh Shiva"], "one encyclopedia")
        self.assertEqual(status["The siege of Anandpur lasted months"], "verified")                 # tier 1
        self.assertEqual(status["The Guru shot golden-tipped arrows"], "lead only")
        self.assertEqual([s["tier"] for s in sources], [2, 2, 1, 3])

    def test_video_claims_are_confirmed_or_only_in_the_video(self):
        sources = [_src(1, "https://www.youtube.com/watch?v=a", [], "youtube"),
                   _src(2, "https://en.wikipedia.org/wiki/G", ["Guru Gobind Singh wrote the Zafarnama to Aurangzeb in Persian"]),
                   _src(3, "https://someblog.com/g", ["The Guru wrote a letter at Machhiwara called Jangnama"])]
        claims = [{"claim": "The Guru wrote the Zafarnama, a Persian letter, to Aurangzeb", "query": "q1"},
                  {"claim": "Before the Zafarnama the Guru wrote the Jangnama at Machhiwara", "query": "q2"}]
        ra.grade(sources, claims)
        self.assertEqual((claims[0]["status"], claims[0]["sources"]), ("confirmed", [2]))
        self.assertEqual(claims[1]["status"], "only in the video")      # a blog alone does not confirm it

    def test_a_status_survives_the_database(self):
        import db
        self.assertEqual(db.clean_fact({"claim": "x", "status": "verified"})["status"], "verified")
        self.assertNotIn("status", db.clean_fact({"claim": "x"}))


class VideoMode(unittest.TestCase):
    ANSWER = {"story": "The Guru leaves Anandpur and writes to Aurangzeb.",
              "claims": [{"claim": "The siege of Anandpur ended with a broken oath", "query": "Anandpur siege broken oath"},
                         {"claim": "The Guru wrote the Zafarnama to Aurangzeb", "query": "Zafarnama letter Aurangzeb"},
                         {"query": "no claim here"}]}

    def setUp(self):
        from unittest import mock
        self.mock = mock
        self.prompts = []

    def ask(self, prompt):
        self.prompts.append(prompt)
        if "Transcript of the video" in prompt:
            return self.ANSWER
        if "List the facts" in prompt:
            return {"facts": [{"claim": "Guru Gobind Singh wrote the Zafarnama to Aurangzeb in Persian"}], "open_questions": []}
        if "trustworthy" in prompt:
            return {"relevant": True, "credibility": "high", "reason": "encyclopedia"}
        return {}

    def test_profile(self):
        p = ra.research_profile(179, video=True)
        self.assertEqual((p["mode"], p["follow_up"], p["whisper"], p["queries"]), ("video", False, True, 0))

    def test_the_backbone_is_transcribed_first_and_its_claims_listed(self):
        with tempfile.TemporaryDirectory() as d, self.mock.patch.object(ra.fs, "ask_model", self.ask):
            sources, seen = [], set()
            fake = lambda url, work, whisper=True: ("Title", {"channel": "c", "duration_s": 60, "upload_date": "2026", "description": ""},
                                                    "the transcript text", "captions (hi)")
            b = ra.read_backbone({"topic": "Zafarnama, from this video"}, ["https://www.youtube.com/watch?v=abc"], Path(d), sources, seen, fake)
            self.assertEqual([c["claim"] for c in b["claims"]], [c["claim"] for c in self.ANSWER["claims"][:2]])
            self.assertEqual(b["files"], ["transcripts/01-abc.md"])
            self.assertEqual((sources[0]["user_reference"], sources[0]["chars"]), (True, len("the transcript text")))
            self.assertIn("the transcript text", self.prompts[0])
            self.assertIn("Zafarnama, from this video", self.prompts[0])     # the user's notes go to the model

    def test_a_run_with_a_video_does_no_web_search_and_writes_its_claims_in_the_dossier(self):
        import db
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d) / "runs" / "r1"
            folder.mkdir(parents=True)
            brief = {"topic": "Zafarnama", "references": ["https://www.youtube.com/watch?v=abc", "https://en.wikipedia.org/wiki/Zafarnama"], "length_s": 179}
            searched = []
            search = lambda q: searched.append(q) or [{"url": f"https://en.wikipedia.org/wiki/{len(searched)}", "title": "", "snippet": "", "found_by": q}]
            page = lambda url: (True, "Zafarnama - Wikipedia", "Guru Gobind Singh wrote the Zafarnama to Aurangzeb in Persian.", "")
            fake = lambda url, work, whisper=True: ("Video", {"channel": "c", "duration_s": 60, "upload_date": "2026", "description": ""},
                                                    "transcript", "captions (hi)")
            con_path = Path(d) / "runs.db"
            p = self.mock.patch.object
            with p(ra.fs, "ask_model", self.ask), p(ra.fs, "search", search), p(ra.fs, "load_run", lambda rid: (folder, brief)), \
                    p(ra.fs, "make_queries", lambda b: self.fail("video research must not search the topic")), \
                    p(ra, "fetch_any", page), p(ra, "transcribe_video", fake), \
                    p(ra.db, "connect", lambda path=None, real=db.connect: real(con_path)):
                out = ra.run("r1")
            self.assertEqual(out["mode"], "video")
            self.assertEqual(searched, [])                                    # the user's rule: a video means no web search
            m = json.loads((folder / "research" / "dossier.json").read_text(encoding="utf-8"))
            self.assertEqual(m["queries"], [])
            self.assertEqual([c["status"] for c in m["video"]["claims"]], ["only in the video", "confirmed"])   # the link they gave still counts
            md = (folder / "research" / "DOSSIER.md").read_text(encoding="utf-8")
            self.assertIn("The user's video: the script follows it", md)
            self.assertIn("[one encyclopedia] Guru Gobind Singh wrote the Zafarnama", md)
            self.assertIn("tier 2 (encyclopedia", md)


class NoLocalModel(unittest.TestCase):
    def test_research_asks_opus_at_medium_effort_without_tools(self):
        with mock.patch.object(ra.fs.claude_cli, "run", return_value={"text": '```json\n{"a": 1}\n```'}) as run:
            self.assertEqual(ra.fs.ask_model("p"), {"a": 1})
        k = run.call_args.kwargs
        self.assertEqual((k["model"], k["effort"], k["tools"]), ("claude-opus-5-6", "medium", ()))

    def test_script_only_stops_when_the_users_video_has_no_words(self):
        def no_captions(url, work, whisper=True):
            raise RuntimeError("no usable captions")
        with tempfile.TemporaryDirectory() as d, mock.patch.dict(os.environ, {"VP_SCRIPT_ONLY": "1"}):
            with self.assertRaisesRegex(RuntimeError, "no usable captions"):
                ra.read_backbone({"topic": "t"}, ["https://www.youtube.com/watch?v=abc"], Path(d), [], set(), no_captions)


class Queries(unittest.TestCase):
    def test_the_video_and_a_written_source_that_disagree_are_listed_for_the_user_to_pick(self):
        from unittest import mock
        import research_agent as ra
        sources = [{"n": 1, "kind": "youtube", "url": "https://youtu.be/x", "digest": None},
                   {"n": 2, "kind": "page", "url": "https://www.sikhiwiki.org/index.php/Bhai_Sahib_Singh",
                    "digest": {"facts": [{"claim": "Sahib Chand was a barber from Bidar"}]}}]
        claims = [{"claim": "Sahib Chand came from Bidar"}, {"claim": "Sahib Chand was a weaver"}, {"claim": "Sahib Chand was a barber"}, {"claim": "x"}]
        barber = {"contradicts": True, "source": 2, "says": "Sahib Chand was a barber from Bidar", "difference": "weaver vs barber"}
        answers = iter([{"contradicts": False},                                       # agrees: no second question
                        barber, {"both_true": False},                                 # a real clash: listed
                        {**barber, "difference": "Bidar is extra detail"}, {"both_true": True},   # only more detail: dropped
                        {"contradicts": True, "source": 9, "says": "y", "difference": ""}])     # names no clash: dropped
        prompts = []
        with mock.patch.object(ra.fs, "ask_model", lambda p: prompts.append(p) or next(answers)):
            got = ra.conflicts(claims, sources)
        self.assertEqual(got, [{"id": "c1", "video": "Sahib Chand was a weaver", "source": "Sahib Chand was a barber from Bidar", "source_n": 2,
                                "difference": "weaver vs barber", "pick": None}])
        self.assertIn("[2] Sahib Chand was a barber from Bidar", prompts[0])
        self.assertEqual(len(prompts), 6)
        md = ra.dossier_md({"run_id": "r", "topic": "t", "queries": [], "sources": [], "conflicts": got})
        self.assertIn("not picked yet. Video: Sahib Chand was a weaver | source 2: Sahib Chand was a barber from Bidar", md)
        self.assertEqual(ra.conflicts(claims, sources[:1]), [])   # no written facts: nothing to disagree with, and no model call


    def test_the_extra_queries_use_the_subject_not_the_clickbait_title(self):
        from unittest import mock
        import find_sources as fs
        answer = {"subject": "Guru Gobind Singh's letters to Aurangzeb", "queries": ["Zafarnama Guru Gobind Singh"]}
        with mock.patch.object(fs, "ask_model", lambda p: answer), mock.patch.object(fs, "search", lambda q: []):
            qs = fs.make_queries({"topic": "ਜ਼ਫ਼ਰਨਾਮੇ ਤੋਂ ਵੀ ਤਕੜਾ ਖ਼ਤ | Guru Gobind Singh Ji"})
        self.assertEqual(qs[0], "Zafarnama Guru Gobind Singh")
        self.assertTrue(all("ਖ਼ਤ" not in q for q in qs))
        self.assertIn("Guru Gobind Singh's letters to Aurangzeb book history author", qs)

    def test_the_model_names_the_subject_from_a_search_on_the_topic_not_from_memory(self):
        from unittest import mock
        import find_sources as fs
        prompts, searched = [], []
        hit = {"url": "https://x.example", "title": "Panj Pyare: The 5 Beloved of Sikh History, 1699 CE", "snippet": "initiated by Guru Gobind Singh"}
        with mock.patch.object(fs, "ask_model", lambda p: prompts.append(p) or {"subject": "Panj Pyare", "queries": ["Panj Pyare 1699"]}), \
             mock.patch.object(fs, "search", lambda q: searched.append(q) or [hit]):
            fs.make_queries({"topic": "5 pyaare who were they history of each start the video like show all 5"})
        self.assertEqual(searched, ["5 pyaare who were they history of each"])
        self.assertIn("Panj Pyare: The 5 Beloved of Sikh History, 1699 CE: initiated by Guru Gobind Singh", prompts[0])
        with mock.patch.object(fs, "ask_model", lambda p: prompts.append(p) or {}), mock.patch.object(fs, "search", mock.Mock(side_effect=OSError)):
            self.assertTrue(fs.make_queries({"topic": "Panj Pyare"}))   # SearXNG down: the model still writes the queries


if __name__ == "__main__":
    unittest.main()
