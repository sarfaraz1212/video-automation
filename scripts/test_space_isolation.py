"""The Space package does not depend on, or mention, any material of the Sikh History Workspace (PLAN.md reference B).
Run from E:\\video automation: python -I -X utf8 scripts\\test_space_isolation.py"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from test_book_isolation import BANNED

SPACE = ROOT / "space"


class Isolation(unittest.TestCase):
    def test_no_file_under_space_names_sikh_material(self):
        skip = ("node_modules", "files", "__pycache__")
        files = [f for f in SPACE.rglob("*") if f.suffix in (".py", ".js", ".mjs", ".json") or f.name == "API.md"]
        files = [f for f in files if not set(skip) & set(f.relative_to(SPACE).parts) and f.name != "package-lock.json"]
        self.assertGreaterEqual(len(files), 15)
        hits = [f"{f.relative_to(ROOT)}:{n}: {line.strip()[:80]}" for f in files for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1) if BANNED.search(line)]
        self.assertEqual(hits, [])


if __name__ == "__main__":
    unittest.main()
