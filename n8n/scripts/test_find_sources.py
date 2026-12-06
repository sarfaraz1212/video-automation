"""Tests for find_sources.py (pure parts). Run: python -I -X utf8 scripts/test_find_sources.py"""
import json, sys, tempfile, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import find_sources as fs


class Pure(unittest.TestCase):
    def test_html_to_text(self):
        h = "<html><head><style>x{}</style><script>var a=1</script></head><body><h1>Zorawar</h1><p>Born &amp; raised</p></body></html>"
        t = fs.html_to_text(h)
        self.assertIn("Zorawar", t); self.assertIn("Born & raised", t)
        self.assertNotIn("var a", t); self.assertNotIn("x{}", t)

    def test_parse_json_reply_plain_fenced_and_noisy(self):
        self.assertEqual(fs.parse_json_reply('{"a": 1}'), {"a": 1})
        self.assertEqual(fs.parse_json_reply('```json\n{"a": 1}\n```'), {"a": 1})
        self.assertEqual(fs.parse_json_reply('Sure! {"a": [1,2]} done'), {"a": [1, 2]})
        self.assertIsNone(fs.parse_json_reply("no json"))

    def test_dedupe_and_kind(self):
        rows = [{"url": "https://a.com/x/"}, {"url": "https://a.com/x"}, {"url": "https://b.com/y"}]
        self.assertEqual([r["url"] for r in fs.dedupe(rows)], ["https://a.com/x/", "https://b.com/y"])
        self.assertEqual(fs.kind_of("https://www.youtube.com/watch?v=1"), "youtube")
        self.assertEqual(fs.kind_of("https://youtu.be/1"), "youtube")
        self.assertEqual(fs.kind_of("https://en.wikipedia.org/wiki/X"), "page")

    def test_verdict_normalised(self):
        v = fs.normalise_verdict({"relevant": True, "credibility": "HIGH", "reason": "ok"})
        self.assertEqual(v, {"relevant": True, "credibility": "high", "reason": "ok"})
        self.assertEqual(fs.normalise_verdict(None)["relevant"], False)
        self.assertEqual(fs.normalise_verdict({"relevant": "yes", "credibility": "??"})["credibility"], "low")

    def test_accept_rule(self):
        self.assertTrue(fs.accepted({"reachable": True, "relevant": True, "credibility": "medium"}))
        self.assertFalse(fs.accepted({"reachable": True, "relevant": True, "credibility": "low"}))
        self.assertFalse(fs.accepted({"reachable": False, "relevant": True, "credibility": "high"}))

    def test_social_and_shorts_capped_to_low(self):
        v = {"relevant": True, "credibility": "medium", "reason": "r"}
        for url in ["https://www.facebook.com/x/posts/1", "https://www.reddit.com/r/a/b", "https://www.youtube.com/shorts/abc",
                    "https://x.com/a/status/1", "https://www.instagram.com/p/1", "https://www.sikhphilosophy.net/threads/a"]:
            self.assertEqual(fs.cap_credibility(url, v)["credibility"], "low", url)
        self.assertEqual(fs.cap_credibility("https://www.youtube.com/watch?v=1", v)["credibility"], "medium")
        self.assertEqual(fs.cap_credibility("https://en.wikipedia.org/wiki/X", {**v, "credibility": "high"})["credibility"], "high")

    def test_extra_queries_for_books_and_papers(self):
        qs = fs.extra_queries("Zorawar Singh")
        self.assertTrue(any("book" in q for q in qs)); self.assertTrue(any("journal" in q for q in qs))

    def test_clean_query_drops_mixed_script_word(self):
        self.assertEqual(fs.clean_query("जeneral ज़ोरावर सिंह"), "ज़ोरावर सिंह")

    def test_load_brief_by_run_id(self):
        with tempfile.TemporaryDirectory() as d:
            r = Path(d) / "runs" / "r1"; r.mkdir(parents=True)
            (r / "brief.json").write_text(json.dumps({"topic": "t"}), encoding="utf-8")
            folder, brief = fs.load_run("r1", Path(d))
            self.assertEqual(brief["topic"], "t"); self.assertEqual(folder, r)


if __name__ == "__main__":
    unittest.main()
