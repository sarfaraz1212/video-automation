"""Tests for library.py: the approved cast and assets (prompts/library) that every film reuses.
Run: python -I -X utf8 scripts/test_library.py"""
import json, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import library as lib

REAL = lib.library_dir()


def entry(id, names, kind="cast", card=None, refs=()):
    return {"id": id, "kind": kind, "title": id.title(), "names": list(names), "card": card or f"cast/{id}.md",
            "approved_in": "Film v1", "refs": list(refs), "source": [{"file": "tools/x.mjs", "symbol": "PAL." + id, "lines": "1-2"}],
            "kit": "port needed"}


class Fixture(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.TemporaryDirectory()
        self.lib = Path(self.d.name) / "library"
        (self.lib / "cast").mkdir(parents=True)
        (self.lib / "refs").mkdir()
        self.entries = [entry("nalwa", ["Hari Singh Nalwa", "Nalua", "हरि सिंह नलुआ"], refs=["refs/n.jpg"]),
                        entry("ranjit", ["Ranjit Singh", "रणजीत सिंह"]),
                        entry("maps", ["map", "नक्शा"], kind="asset", card="assets/maps.md")]
        self.write(self.entries)

    def tearDown(self):
        self.d.cleanup()

    def write(self, entries, files=True):
        (self.lib / "library.json").write_text(json.dumps({"version": 1, "entries": entries}, ensure_ascii=False), encoding="utf-8")
        if files:
            for e in entries:
                (self.lib / e["card"]).parent.mkdir(parents=True, exist_ok=True)
                (self.lib / e["card"]).write_text("# card", encoding="utf-8")
                for r in e["refs"]:
                    (self.lib / r).write_bytes(b"jpg")

    def test_load_reads_the_entries_and_a_missing_folder_gives_none(self):
        self.assertEqual([e["id"] for e in lib.load(self.lib)], ["nalwa", "ranjit", "maps"])
        self.assertEqual(lib.load(Path(self.d.name) / "nowhere"), [])

    def test_match_finds_english_names_whatever_the_case(self):
        got = lib.match("the life of hari singh nalwa", lib.load(self.lib))
        self.assertEqual([e["id"] for e in got], ["nalwa"])

    def test_match_finds_devanagari_names_inside_a_sentence(self):
        got = lib.match("तब हरि सिंह नलुआ ने किला बनाया", lib.load(self.lib))
        self.assertEqual([e["id"] for e in got], ["nalwa"])

    def test_match_keeps_first_mention_order_without_repeats(self):
        got = lib.match("Ranjit Singh sent Nalua; रणजीत सिंह was pleased", lib.load(self.lib))
        self.assertEqual([e["id"] for e in got], ["ranjit", "nalwa"])

    def test_match_needs_whole_english_words(self):
        es = lib.load(self.lib)
        self.assertEqual([e["id"] for e in lib.match("a map of the Punjab", es)], ["maps"])
        self.assertEqual(lib.match("the route was mapped", es), [])

    def test_prompt_block_names_card_frames_and_film(self):
        es = lib.load(self.lib)
        block = lib.prompt_block(es[:1], self.lib)
        for s in ("Hari Singh Nalwa", "nalwa", f"{self.lib.as_posix()}/cast/nalwa.md", f"{self.lib.as_posix()}/refs/n.jpg", "Film v1"):
            self.assertIn(s, block)
        self.assertEqual(lib.prompt_block([], self.lib), "")

    def test_source_root_is_the_films_folder_when_it_exists(self):
        self.assertIsNone(lib.source_root(self.lib))                        # the fixture names none
        data = json.loads((self.lib / "library.json").read_text(encoding="utf-8"))
        (self.lib / "library.json").write_text(json.dumps({**data, "source_root": self.d.name}), encoding="utf-8")
        self.assertEqual(lib.source_root(self.lib), Path(self.d.name))
        (self.lib / "library.json").write_text(json.dumps({**data, "source_root": self.d.name + "/gone"}), encoding="utf-8")
        self.assertIsNone(lib.source_root(self.lib))

    def test_problems_is_empty_for_a_good_library(self):
        self.assertEqual(lib.problems(self.lib), [])

    def test_problems_names_a_missing_card_a_missing_frame_and_a_shared_name(self):
        bad = self.entries + [entry("phula", ["Nalua"], refs=["refs/missing.jpg"])]
        self.write(bad[:3]); self.write(bad, files=False)
        p = " | ".join(lib.problems(self.lib))
        self.assertIn("phula", p); self.assertIn("card", p); self.assertIn("missing.jpg", p); self.assertIn("nalua", p.lower())

    def test_problems_names_missing_fields_and_duplicate_ids(self):
        self.write([{"id": "x", "names": ["X"]}, entry("ranjit", ["R1"]), entry("ranjit", ["R2"])], files=False)
        p = " | ".join(lib.problems(self.lib))
        self.assertIn("x: missing", p); self.assertIn("duplicate id ranjit", p)


@unittest.skipUnless((REAL / "library.json").exists(), "the real library is not on this machine")
class RealLibrary(unittest.TestCase):
    def setUp(self):
        self.entries = lib.load(REAL)
        self.by = {e["id"]: e for e in self.entries}

    def test_it_is_consistent(self):
        self.assertEqual(lib.problems(REAL), [])

    def test_the_four_heroes_and_the_shared_assets_are_there(self):
        for i in ("nalwa", "phula", "ranjit", "zorawar", "elephant", "forts", "maps", "horses"):
            self.assertIn(i, self.by)

    def test_hari_singh_is_the_nalwa_v5_look(self):          # Razz, 05-Dec-2026: "for hari singh use v5"
        e = self.by["nalwa"]
        self.assertIn("Nalwa v5", e["approved_in"])
        self.assertTrue(e["refs"])
        self.assertTrue(all("v5" in r for r in e["refs"]), e["refs"])
        self.assertTrue(any(s["file"] == "tools/nalwa-generator.mjs" for s in e["source"]))

    def test_names_from_the_films_find_their_cards(self):
        cases = {"हरि सिंह नलुआ": "nalwa", "Akali Phula Singh": "phula", "महाराजा रणजीत सिंह": "ranjit", "General Zorawar Singh": "zorawar",
                 "हाथी पर सवार": "elephant", "जमरूद का किला": "forts"}
        for text, want in cases.items():
            self.assertIn(want, [e["id"] for e in lib.match(text, self.entries)], text)

    @unittest.skipUnless(Path("E:/coding/shorts-github/tools").is_dir(), "the films folder is not on this machine")
    def test_every_source_file_exists(self):
        root = Path(json.loads((REAL / "library.json").read_text(encoding="utf-8"))["source_root"])
        missing = [f"{e['id']}: {s['file']}" for e in self.entries for s in e["source"] if not (root / s["file"]).exists()]
        self.assertEqual(missing, [])


if __name__ == "__main__":
    unittest.main()
