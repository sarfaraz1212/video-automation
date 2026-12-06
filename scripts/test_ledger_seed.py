"""Tests for ledger_seed.py (one-go\\LEDGER-SEED.md -> prompts\\notes-ledger.json). Run from E:\\video automation: python -I -X utf8 scripts\\test_ledger_seed.py"""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import ledger_seed as S

SEED = """# seed

## Battles and maps
| id | Razz said (film, date) | Rule for every film | Enforce | Proof |
|---|---|---|---|---|
| L01 | "fight only on map" (Zorawar v6, 06-Dec) | A battle in mode `map` is fought on the map:<br>- 10+ soldiers a side, 4+ falls;<br>- it lasts 2.0 s or more.<br>Defaults to mode `map`. | default (storyboard mode) + check (`mapfight`) + vision ("the fight is on the map") | mutant: remove `t-mf`. Frames: v6-round1 at 83.0. |
| L07 | Tilted figures (Zorawar v4 note 1, on v3 at 0:18) | Standing figures are upright (0°). | default (`jog()` resets the lean) + check (probe) | frame: v3 at 18.0. |

## Process (not checks; the pipeline does them)
| id | Razz said | Rule | Enforce |
|---|---|---|---|
| P1 | "Show film locally before R2" | Razz watches the local render first. | default (`deliver_film.py` needs `--go`) |
"""


class Parse(unittest.TestCase):
    def setUp(self):
        self.rows = {r["id"]: r for r in S.parse_seed(SEED)}

    def test_every_table_row_is_read(self):
        self.assertEqual(sorted(self.rows), ["L01", "L07", "P1"])

    def test_the_rule_is_one_line_with_the_bullets_joined(self):
        r = self.rows["L01"]["rule"]
        self.assertNotIn("<br>", r)
        self.assertNotIn("\n", r)
        self.assertIn("fought on the map: 10+ soldiers a side, 4+ falls; it lasts 2.0 s or more", r)
        self.assertTrue(r.endswith("Defaults to mode `map`."))

    def test_the_enforcement_kinds_are_the_words_default_check_vision(self):
        self.assertEqual(self.rows["L01"]["enforce"], ["default", "check", "vision"])
        self.assertEqual(self.rows["L07"]["enforce"], ["default", "check"])
        self.assertEqual(self.rows["P1"]["enforce"], ["default"])

    def test_film_and_date_come_from_the_said_cell(self):
        self.assertEqual((self.rows["L01"]["film"], self.rows["L01"]["date"]), ("zorawar-v6", "2026-12-06"))
        self.assertEqual(self.rows["L07"]["film"], "zorawar-v4")
        self.assertEqual(self.rows["P1"]["film"], "all")

    def test_proof_is_kept_and_a_process_row_has_none(self):
        self.assertTrue(self.rows["L01"]["proof"].startswith("mutant: remove `t-mf`"))
        self.assertEqual(self.rows["P1"]["proof"], "")

    def test_the_said_text_is_kept_without_the_film_bracket(self):
        self.assertEqual(self.rows["L07"]["said"], "Tilted figures (Zorawar v4 note 1, on v3 at 0:18)")


if __name__ == "__main__":
    unittest.main()
