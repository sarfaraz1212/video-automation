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
            srv = gs.make_server(root, port=0); port = srv.server_address[1]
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


if __name__ == "__main__":
    unittest.main()
