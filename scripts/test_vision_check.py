import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import unittest
from unittest import mock

import vision_check as vc

SHOT = {"id": "B", "kind": "scene", "shows": "Nadir on his throne", "cast": ["nadir"]}


class Check(unittest.TestCase):
    def test_a_map_is_not_asked_about_floating_and_silhouettes_asked_for_are_not_a_fault(self):
        self.assertNotIn("floating", vc.questions({**SHOT, "kind": "map"}))
        self.assertNotIn("silhouette", vc.questions({**SHOT, "shows": "silhouettes against fire"}))
        self.assertIn("silhouette", vc.questions(SHOT))

    def test_a_yes_is_a_fail_with_its_fix(self):
        got = {"empty": "no", "floating": "Yes", "sees": "a ridge"}
        with mock.patch.object(vc, "_ask", return_value=got), mock.patch.object(vc, "_png", return_value=""):
            fails = vc.check_shot("x.png", SHOT, {})
        self.assertEqual([(f["shot"], f["item"]) for f in fails], [("B", "floating")])
        self.assertTrue(fails[0]["fix"])

    def test_without_ollama_nothing_fails(self):
        with mock.patch.object(vc, "_ask", side_effect=OSError("down")), mock.patch.object(vc, "_png", return_value=""):
            self.assertEqual(vc.check_shot("x.png", SHOT, {}), [])


if __name__ == "__main__":
    unittest.main()
