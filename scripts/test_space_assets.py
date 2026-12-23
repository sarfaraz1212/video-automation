"""Tests for space/assets.py (catalogue, licences, downloads, credits) and the committed numbers. Run from E:\\video automation: python -I -X utf8 scripts\\test_space_assets.py"""
import hashlib
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import assets

GOOD = b"\xff\xd8abc\xff\xd9"


def server(data, declared=None, calls=None):
    class Reply:
        headers = {"Content-Length": str(len(data) if declared is None else declared)}

        def __init__(self, *a, **k):
            if calls is not None:
                calls.append(a[0].full_url)

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def read(self):
            return data
    return Reply


def entry(data=GOOD, licence="CC BY 4.0", i="a"):
    return {"id": i, "files": {"map": f"{i}.jpg"}, "urls": {"map": f"http://x/{i}.jpg"}, "sha256": {"map": hashlib.sha256(data).hexdigest()},
            "licence": licence, "credit": "C", "source_page": "http://x"}


class Assets(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sp-"))

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def test_a_file_shorter_than_declared_is_refused_and_deleted(self):
        calls = []
        with self.assertRaises(OSError):
            assets.download("http://x/a.jpg", self.tmp / "a.jpg", opener=server(GOOD, declared=99, calls=calls))
        self.assertEqual((len(calls), list(self.tmp.iterdir())), (3, []))

    def test_a_jpeg_without_its_end_mark_is_refused(self):
        with self.assertRaises(OSError):
            assets.download("http://x/a.jpg", self.tmp / "a.jpg", opener=server(b"\xff\xd8abc"))
        self.assertEqual(list(self.tmp.iterdir()), [])

    def test_a_second_fetch_downloads_nothing_and_a_changed_file_again(self):
        calls, opener = [], None
        opener = server(GOOD, calls=calls)
        self.assertEqual(assets.fetch([entry()], self.tmp, opener, log=str), 1)
        self.assertEqual(assets.fetch([entry()], self.tmp, opener, log=str), 0)
        (self.tmp / "a.jpg").write_bytes(b"cut")
        self.assertEqual(assets.fetch([entry()], self.tmp, opener, log=str), 1)
        self.assertEqual(len(calls), 2)

    def test_a_file_that_is_not_the_catalogues_is_deleted(self):
        with self.assertRaises(ValueError):
            assets.fetch([entry(b"other")], self.tmp, server(GOOD), log=str)
        self.assertEqual(list(self.tmp.iterdir()), [])

    def test_a_licence_outside_the_list_is_refused(self):
        with self.assertRaises(ValueError):
            assets.fetch([entry(licence="CC BY-NC 4.0")], self.tmp, server(GOOD))
        (self.tmp / "c.json").write_text(json.dumps([entry(licence=None)]))
        with self.assertRaises(ValueError):
            assets.catalogue(self.tmp / "c.json")

    def test_credits_hold_one_line_per_asset_used(self):
        self.assertEqual(assets.credits([entry(), entry(i="b")]), "a: C (CC BY 4.0) http://x\nb: C (CC BY 4.0) http://x\n")


class Committed(unittest.TestCase):
    def test_every_catalogue_entry_is_complete(self):
        for i, e in assets.catalogue().items():
            self.assertEqual((set(e["files"]), e["id"]), (set(e["urls"]), i))
            self.assertEqual(set(e["files"]), set(e["sha256"]), i)
            self.assertTrue(e["credit"] and e["source_page"].startswith("https://") and e["what"], i)

    def test_the_known_numbers(self):
        b = json.loads((assets.HERE / "bodies.json").read_text(encoding="utf-8"))
        self.assertEqual((b["venus"]["radius_km"]["value"], b["venus"]["rotation_d"]["value"]), (6051.8, -243.018))
        self.assertEqual((b["earth"]["radius_km"]["value"], b["jupiter"]["radius_km"]["value"], b["moon"]["radius_km"]["value"]), (6371.0084, 69911, 1737.4))
        self.assertTrue(all(v["source"].startswith("https://") for body in b.values() for v in body.values()))


if __name__ == "__main__":
    unittest.main()
