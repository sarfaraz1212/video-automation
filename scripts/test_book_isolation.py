"""The Book Animation package must not depend on, or mention, any Sikh History material (spec: the two Workspaces share only the Render queue and the shell).
Run from E:\\video automation: python -I -X utf8 scripts\\test_book_isolation.py"""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BANNED = re.compile(r"sikh|khalsa|khanda|\bguru\b|gurbani|singh|scene_agent|storyboard|video_agent|cast-writer|scene-writer|\bkit[/\\.]|kit/|agents/|prompts?/|scenarios?", re.I)


class Isolation(unittest.TestCase):
    def test_no_file_under_book_names_sikh_material(self):
        files = sorted((ROOT / "book").rglob("*.py"))
        self.assertGreaterEqual(len(files), 5)
        # the one allowed mention: the shared admin database's own migration (an old runs table gets the workspace column, its old rows being the other Workspace's)
        shared = "ALTER TABLE runs ADD COLUMN workspace"
        hits = [f"{f.relative_to(ROOT)}:{n}: {line.strip()[:80]}" for f in files for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1) if BANNED.search(line) and shared not in line]
        self.assertEqual(hits, [])


if __name__ == "__main__":
    unittest.main()
