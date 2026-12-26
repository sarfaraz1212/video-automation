"""The satisfying package does not depend on, or mention, any material of the Sikh History Workspace.
Run from E:\\video automation: python -I -X utf8 scripts\\test_satisfying_isolation.py"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from test_book_isolation import BANNED

PACKAGE = ROOT / "satisfying"


class Isolation(unittest.TestCase):
    def test_no_file_under_satisfying_names_sikh_material(self):
        files = [f for f in PACKAGE.rglob("*") if f.suffix in (".py", ".js", ".mjs", ".json")]
        self.assertGreaterEqual(len(files), 10)
        hits = [f"{f.relative_to(ROOT)}:{n}: {line.strip()[:80]}" for f in files for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1) if BANNED.search(line)]
        self.assertEqual(hits, [])


if __name__ == "__main__":
    unittest.main()
