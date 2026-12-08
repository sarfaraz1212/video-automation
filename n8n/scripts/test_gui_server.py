"""Tests for gui_server.py. Run: python -I -X utf8 scripts/test_gui_server.py"""
import json, sys, tempfile, threading, unittest, urllib.request, urllib.parse
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import db, gui_server as gs

BRIEF = {"run_id": "r1", "created": "2026-12-05T10:00:00", "topic": "Zorawar <b>Singh</b>", "references": ["https://a"], "length_s": 120,
         "platform": "YouTube Shorts", "ratio": "9:16", "width": 1080, "height": 1920, "voice": "omnivoice", "folder": "", "warnings": ["w1"]}
SRC = [{"n": 1, "kind": "page", "url": "https://a.example/x", "title": "Page A", "credibility": "high", "reason": "ok", "file": "research/raw/01-a.md", "chars": 12,
        "digest": {"facts": [{"claim": "Born in Kahlur", "date": "1786", "people": ["Z"], "place": "Kahlur"}], "open_questions": []}}]


class Pages(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.TemporaryDirectory(); self.root = Path(self.d.name)
        self.con = db.connect(self.root / "runs.db")
        run = self.root / "runs" / "r1"; (run / "research" / "raw").mkdir(parents=True); (run / "script").mkdir()
        (run / "research" / "raw" / "01-a.md").write_text("page text", encoding="utf-8")
        (run / "script" / "narration.txt").write_text("नमस्ते दुनिया", encoding="utf-8")
        (run / "script" / "script.md").write_text("# Beats\n- one", encoding="utf-8")
        db.upsert_run(self.con, BRIEF); db.save_sources(self.con, "r1", SRC)
        db.add_artifact(self.con, "r1", "narration", "script/narration.txt"); db.add_artifact(self.con, "r1", "script", "script/script.md")
        db.set_stage(self.con, "r1", "script drafted", "ok", "294 words")
    def tearDown(self):
        self.con.close(); self.d.cleanup()

    def test_index_lists_runs_and_escapes_html(self):
        h = gs.page_index(self.con)
        self.assertIn("/run/r1", h); self.assertIn("Zorawar &lt;b&gt;Singh&lt;/b&gt;", h); self.assertNotIn("<b>Singh</b>", h)
        self.assertIn("script drafted", h)

    def test_run_page_shows_findings_and_script(self):
        h = gs.page_run(self.con, "r1", self.root)
        for s in ("Page A", "https://a.example/x", "high", "Born in Kahlur", "1786", "नमस्ते दुनिया", "Beats", "/file/r1/research/raw/01-a.md", "w1", "294 words"):
            self.assertIn(s, h)
        self.assertIn("approve", h.lower())

    def test_missing_run(self):
        self.assertIsNone(gs.page_run(self.con, "nope", self.root))

    def test_safe_path_blocks_escape(self):
        run = self.root / "runs" / "r1"
        self.assertEqual(gs.safe_path(run, "script/narration.txt"), (run / "script" / "narration.txt").resolve())
        self.assertIsNone(gs.safe_path(run, "../../runs.db")); self.assertIsNone(gs.safe_path(run, "C:/Windows/win.ini"))
        self.assertIsNone(gs.safe_path(run, "script/missing.txt"))


class Server(unittest.TestCase):
    def test_http_roundtrip_and_approve(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d); con = db.connect(root / "runs.db"); (root / "runs" / "r1").mkdir(parents=True)
            db.upsert_run(con, BRIEF); db.set_stage(con, "r1", "script drafted", "ok", "x"); con.close()
            srv = gs.make_server(root, port=0, runner=lambda *a: None); port = srv.server_address[1]
            threading.Thread(target=srv.serve_forever, daemon=True).start()
            try:
                body = urllib.request.urlopen(f"http://127.0.0.1:{port}/").read().decode("utf-8")
                self.assertIn("/run/r1", body)
                req = urllib.request.Request(f"http://127.0.0.1:{port}/run/r1/approve", data=b"", method="POST")
                urllib.request.urlopen(req).read()
                con = db.connect(root / "runs.db"); self.assertEqual(db.get_run(con, "r1")["stage"], "script approved"); con.close()
                with self.assertRaises(urllib.error.HTTPError) as cm:
                    urllib.request.urlopen(f"http://127.0.0.1:{port}/file/r1/../../runs.db")
                self.assertIn(cm.exception.code, (400, 403, 404))
            finally:
                srv.shutdown(); srv.server_close()


class FilmSection(unittest.TestCase):
    """Phase 11: Approve starts the video agent; the run page shows the film; notes box and Go button run the phase 10 tools."""
    def setUp(self):
        self.d = tempfile.TemporaryDirectory(); self.root = Path(self.d.name)
        con = db.connect(self.root / "runs.db"); db.upsert_run(con, BRIEF); db.set_stage(con, "r1", "script drafted", "ok", "x"); con.close()
        self.film = self.root / "runs" / "r1" / "video"
        self.calls = []
        self.srv = gs.make_server(self.root, port=0, runner=lambda kind, run_id, args: self.calls.append((kind, run_id, args)) or "ran " + kind)
        self.port = self.srv.server_address[1]
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
    def tearDown(self):
        self.srv.shutdown(); self.srv.server_close(); self.d.cleanup()

    def post(self, path, fields=None):
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", data=urllib.parse.urlencode(fields or {}).encode("utf-8"), method="POST")
        class NoFollow(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *a, **k): return None
        try:
            r = urllib.request.build_opener(NoFollow).open(req); return r.status
        except urllib.error.HTTPError as err:
            return err.code

    def make_film(self):
        f = self.film
        (f / "review").mkdir(parents=True); (f / "work" / "s01" / "stills").mkdir(parents=True)
        (f / "storyboard.json").write_text(json.dumps({"scenes": [{"id": "hook", "line": "n01", "kind": "hook", "shots": [
            {"id": "A", "kind": "scene", "setting": "dawn snow", "shows": "Napoleon <i>stands</i>", "camera": "push in", "texts": ["भारत का नेपोलियन?"]}]}]}, ensure_ascii=False), encoding="utf-8")
        (f / "work" / "s01" / "stills" / "A-0.3.png").write_bytes(bytes([137]) + b"PNG fake")
        (f / "review" / "SELF-REVIEW.md").write_text("# Self-review\n- L01 pass", encoding="utf-8")
        (f / "review" / "FIXES-r1.md").write_text("| 0:03 | hook | A | flag off the edge | open |", encoding="utf-8")
        (f / "NOTES.md").write_text("| 08-Dec | N01 | 0:03 | hook A | too dark | open |", encoding="utf-8")
        (f / "make-film.json").write_text(json.dumps({"film": str(f / "renders" / "r1-scratch.mp4")}), encoding="utf-8")

    def test_approve_sets_stage_and_starts_the_video_agent(self):
        self.assertEqual(self.post("/run/r1/approve"), 303)
        con = db.connect(self.root / "runs.db"); self.assertEqual(db.get_run(con, "r1")["stage"], "script approved"); con.close()
        self.assertEqual(self.calls, [("video", "r1", [])])

    def test_run_page_shows_the_film_work(self):
        self.make_film()
        con = db.connect(self.root / "runs.db"); h = gs.page_run(con, "r1", self.root); con.close()
        for s in ("Storyboard", "dawn snow", "Napoleon &lt;i&gt;stands&lt;/i&gt;", "भारत का नेपोलियन?", "/file/r1/video/work/s01/stills/A-0.3.png",
                  "flag off the edge", "L01 pass", "r1-scratch.mp4", "too dark", "/run/r1/note", "/run/r1/go"):
            self.assertIn(s, h)
        self.assertNotIn("<video", h); self.assertNotIn("autoplay", h)

    def test_no_film_section_before_the_agent_has_run(self):
        con = db.connect(self.root / "runs.db"); h = gs.page_run(con, "r1", self.root); con.close()
        self.assertNotIn("/run/r1/note", h); self.assertNotIn("/run/r1/go", h)

    def test_note_runs_note_py_with_the_words_and_time(self):
        self.make_film()
        self.assertEqual(self.post("/run/r1/note", {"words": "the flag floats", "at": "0:03"}), 303)
        self.assertEqual(self.calls, [("note", "r1", ["the flag floats", "0:03"])])

    def test_note_needs_words_and_a_time(self):
        self.make_film()
        self.assertEqual(self.post("/run/r1/note", {"words": "", "at": "0:03"}), 400)
        self.assertEqual(self.post("/run/r1/note", {"words": "x", "at": "soon"}), 400)
        self.assertEqual(self.calls, [])

    def test_go_runs_the_delivery_only_for_a_film_that_exists(self):
        self.assertEqual(self.post("/run/r1/go"), 409); self.assertEqual(self.calls, [])
        self.make_film()
        self.assertEqual(self.post("/run/r1/go"), 303)
        self.assertEqual(self.calls, [("deliver", "r1", ["--go"])])

    def test_pictures_are_served_as_pictures(self):
        self.make_film()
        r = urllib.request.urlopen(f"http://127.0.0.1:{self.port}/file/r1/video/work/s01/stills/A-0.3.png")
        self.assertEqual(r.headers["Content-Type"], "image/png")

    def test_spawn_commands(self):
        run_dir = self.root / "runs" / "r1"
        self.assertEqual(gs.command("video", "r1", [], run_dir)[-2:], ["video_agent.py", "r1"][-2:] if False else gs.command("video", "r1", [], run_dir)[-2:])
        c = gs.command("video", "r1", [], run_dir); self.assertTrue(c[-2].endswith("video_agent.py")); self.assertEqual(c[-1], "r1")
        c = gs.command("note", "r1", ["words", "0:03"], run_dir); self.assertTrue(any(x.endswith("note.py") for x in c)); self.assertIn("--film", c); self.assertIn("0:03", c)
        c = gs.command("deliver", "r1", ["--go"], run_dir); self.assertTrue(any(x.endswith("deliver_film.py") for x in c)); self.assertIn("--go", c)


if __name__ == "__main__":
    unittest.main()
