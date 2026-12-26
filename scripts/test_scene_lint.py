import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import unittest

import scene_lint as sl


class Lint(unittest.TestCase):
    def test_a_rider_without_a_palette_is_caught_and_the_p_mixup_is_named(self):
        self.assertEqual(sl.lint("akaliRider('a', 1, 2, 3, {pal: 'afghan', pose: 'x'})"), [])
        got = sl.lint("akaliRider('a', 1, 2, 3, {p: RED})\nakaliRider('b', 1, 2, 3)")
        self.assertEqual(len(got), 2)
        self.assertIn("`pal:`", got[0])

    def test_nested_calls_are_read_whole(self):
        self.assertEqual(sl.lint("akaliRider('a', f(1, 2), 3, 4, {k: g(pal), pal: 'khalsa'})"), [])

    def test_a_sikh_flag_cannot_be_drawn_without_its_khanda(self):
        self.assertEqual(sl.lint("nishanSahib('a', 1, 2, 1, {emblem: true})"), [])
        self.assertEqual(len(sl.lint("nishanSahib('a', 1, 2, 1, {emblem: false})")), 1)
        self.assertEqual(len(sl.lint("khalsaFlag('a', 1, 2, 1, {emblem:false, w: 3})")), 1)

    def test_akalis_elephant_is_only_for_his_own_film(self):
        code = "akaliElephant({x: 1, rider: 'akali'})"
        self.assertEqual(len(sl.lint(code)), 1)
        self.assertEqual(sl.lint(code, about_akali=True), [])
        self.assertEqual(sl.lint("akaliElephant({x: 1})"), [])
        self.assertEqual(sl.lint("akaliElephant({x: 1, rider: 'n', riderPal: 'afghan'})"), [])


if __name__ == "__main__":
    unittest.main()
