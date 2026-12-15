"""Tests for book/extract.py (a book PDF to stored Chapters). Run from E:\\video automation with the python of env.json (PyMuPDF): python -I -X utf8 scripts\\test_book_extract.py"""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg
from book import extract

LAWS = Path(r"C:\Users\admin\Downloads\The 48 Laws Of Power ( PDFDrive.com ).pdf")


def make_pdf(path, pages, toc=None, blank=()):
    """A PDF whose page i says 'page i text ...'. blank: page numbers drawn as a picture only (no text layer)."""
    d = fitz.open()
    for i in range(1, pages + 1):
        p = d.new_page()
        if i in blank:
            p.draw_rect(fitz.Rect(50, 50, 300, 300), fill=(0.5, 0.5, 0.5))
        else:
            p.insert_text((72, 100), f"Page {i} text. " + "The author explains a point about power and patience. " * 6, fontsize=10)
    if toc:
        d.set_toc(toc)
    d.save(str(path))
    d.close()
    return path


def seg(n, a, b, kind="chapter", text="x"):
    return {"n": n, "title": f"t{n}", "page_from": a, "page_to": b, "kind": kind, "text": text}


class Validate(unittest.TestCase):
    def test_a_complete_ordered_split_has_no_errors(self):
        self.assertEqual(extract.validate([seg(1, 1, 3, "front"), seg(2, 4, 9), seg(3, 10, 12, "back")], 12), [])

    def test_a_page_in_no_chapter_is_a_gap(self):
        errs = extract.validate([seg(1, 1, 3), seg(2, 5, 9)], 9)
        self.assertTrue(any("page 4" in e for e in errs), errs)

    def test_a_page_in_two_chapters_is_an_overlap(self):
        errs = extract.validate([seg(1, 1, 5), seg(2, 5, 9)], 9)
        self.assertTrue(any("overlap" in e and "page 5" in e for e in errs), errs)

    def test_pages_after_the_last_chapter_are_a_gap(self):
        self.assertTrue(any("page 10" in e for e in extract.validate([seg(1, 1, 9)], 12)))

    def test_an_empty_chapter_is_an_error(self):
        self.assertTrue(any("empty" in e for e in extract.validate([seg(1, 1, 3), seg(2, 4, 3), seg(3, 4, 9)], 9)))
        self.assertTrue(any("empty" in e for e in extract.validate([seg(1, 1, 9, text="  ")], 9)))
        self.assertEqual(extract.validate([seg(1, 1, 9, "front", text="")], 9), [])     # a cover may have no text

    def test_chapters_out_of_order_are_an_error(self):
        self.assertTrue(any("order" in e for e in extract.validate([seg(1, 5, 9), seg(2, 1, 4)], 9)))


class FromToc(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="bx-", dir=envcfg.load()["env"]["TMP"]))

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_the_table_of_contents_gives_chapters_that_cover_every_page(self):
        pdf = make_pdf(self.tmp / "a.pdf", 12, toc=[[1, "Preface", 2], [1, "Law 1 - Never Outshine", 4], [1, "Law 2 - Conceal", 8], [1, "Index", 12]])
        called = []
        r = extract.extract(pdf, ask=lambda p: called.append(p) or "{}")
        self.assertTrue(r["ok"], r)
        self.assertEqual(r["method"], "toc")
        self.assertEqual(called, [])                                   # the model is only the fallback
        self.assertEqual([(c["n"], c["kind"], c["page_from"], c["page_to"]) for c in r["chapters"]],
                         [(1, "front", 1, 1), (2, "intro", 2, 3), (3, "chapter", 4, 7), (4, "chapter", 8, 11), (5, "back", 12, 12)])
        self.assertEqual((r["chapters"][2]["title"], r["chapters"][2]["subtitle"]), ("Law 1", "Never Outshine"))
        self.assertIn("Page 5 text", r["chapters"][2]["text"])
        self.assertNotIn("Page 8 text", r["chapters"][2]["text"])
        self.assertEqual(r["pages"], 12)

    def test_a_scanned_pdf_is_rejected_because_ocr_is_not_installed(self):
        pdf = make_pdf(self.tmp / "s.pdf", 6, blank=range(1, 7))
        r = extract.extract(pdf, ask=lambda p: "{}")
        self.assertFalse(r["ok"])
        self.assertIn("OCR is not installed", r["errors"][0])

    def test_a_toc_that_fails_validation_falls_back_to_the_model_which_only_returns_boundaries(self):
        pdf = make_pdf(self.tmp / "b.pdf", 10, toc=[[1, "One", 2], [1, "Two", 2], [1, "Three", 6]])      # two entries on page 2: an empty chapter
        prompts = []
        reply = json.dumps({"chapters": [{"title": "Alpha", "start_page": 1}, {"title": "Beta", "start_page": 5, "uncertain": True}]})
        r = extract.extract(pdf, ask=lambda p: prompts.append(p) or reply)
        self.assertTrue(r["ok"], r)
        self.assertEqual(r["method"], "model")
        self.assertEqual(len(prompts), 1)
        self.assertEqual([(c["title"], c["page_from"], c["page_to"], c["status"]) for c in r["chapters"]], [("Alpha", 1, 4, "ok"), ("Beta", 5, 10, "uncertain")])

    def test_no_toc_uses_the_model_and_a_bad_reply_is_retried_a_bounded_number_of_times(self):
        pdf = make_pdf(self.tmp / "n.pdf", 8)
        replies = iter(["not json", json.dumps({"chapters": [{"title": "A", "start_page": 3}]}), "never reached"])
        n = []
        r = extract.extract(pdf, ask=lambda p: n.append(p) or next(replies), tries=2)
        self.assertEqual(len(n), 2)
        self.assertTrue(r["ok"], r)         # the second reply starts at page 3: pages 1-2 become front matter
        self.assertEqual([(c["kind"], c["page_from"], c["page_to"]) for c in r["chapters"]], [("front", 1, 2), ("chapter", 3, 8)])

    def test_a_model_that_keeps_failing_fails_the_book_with_a_clear_message(self):
        pdf = make_pdf(self.tmp / "f.pdf", 8)
        r = extract.extract(pdf, ask=lambda p: "nonsense", tries=2)
        self.assertFalse(r["ok"])
        self.assertIn("no table of contents", " ".join(r["errors"]))

    def test_the_model_being_unreachable_is_a_clear_error_not_a_crash(self):
        def down(prompt):
            raise ConnectionError("refused")
        r = extract.extract(make_pdf(self.tmp / "d.pdf", 8), ask=down, tries=2)
        self.assertFalse(r["ok"])
        self.assertIn("refused", " ".join(r["errors"]))


@unittest.skipUnless(LAWS.exists(), "the 48 Laws PDF is not on this machine")
class Laws(unittest.TestCase):
    def test_the_48_laws_split_into_48_laws_and_the_matter_around_them(self):
        r = extract.extract(LAWS, ask=lambda p: self.fail("the table of contents is enough"))
        self.assertTrue(r["ok"], r["errors"])
        self.assertEqual(r["pages"], 476)
        laws = [c for c in r["chapters"] if c["kind"] == "chapter"]
        self.assertEqual(len(laws), 48)
        self.assertEqual([c["title"] for c in laws][:2], ["Law 1", "Law 2"])
        self.assertEqual((laws[0]["page_from"], laws[-1]["page_to"]), (24, 453))
        self.assertEqual(sum(c["page_to"] - c["page_from"] + 1 for c in r["chapters"]), 476)
        self.assertTrue(all(len(c["text"]) > 2000 for c in laws))


if __name__ == "__main__":
    unittest.main()
