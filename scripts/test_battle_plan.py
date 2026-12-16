"""Tests for battle_plan.py (the order of battle). Run from E:\\video automation: python -I -X utf8 scripts\\test_battle_plan.py"""
import copy, json, re, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import battle_plan as bp

ROOT = Path(__file__).resolve().parent.parent
RESEARCH = "The first side had 9,000 riders. It lost 2,000 men. They formed up at dawn. The second side charged. The first side broke."
GOOD = {"version": 1, "battles": [
    {"id": "one-fight", "name": "One fight", "hi": "एक लड़ाई", "date": "1700", "detail": "detailed", "why": "the climax",
     "sides": [{"key": "a", "hi": "पहले", "role": "hero", "leader": None, "total": {"n": 9000, "say": "9,000", "quote": "had 9,000 riders"},
                "units": [{"key": "a1", "kind": "cavalry", "hi": "घुड़सवार", "n": 9000, "quote": "had 9,000 riders", "place": "left"}]},
               {"key": "b", "hi": "दूसरे", "role": "enemy", "leader": None, "total": None,
                "units": [{"key": "b1", "kind": "infantry", "hi": "पैदल", "place": "centre"}]}],
     "terrain": [],
     "phases": [{"key": "p0", "what": "the lineup", "units": [], "contact": None, "losses": None, "quote": "formed up at dawn", "tradition": False},
                {"key": "p1", "what": "the charge", "units": ["b1", "a1"], "contact": {"atk": ["b1"], "def": ["a1"]},
                 "losses": {"a": {"lost": 2000, "quote": "lost 2,000 men"}}, "quote": "The second side charged", "tradition": False},
                {"key": "p2", "what": "the collapse", "units": ["a1"], "contact": None, "losses": None, "tradition": True}]},
    {"id": "other-fight", "name": "Other", "hi": "दूसरी", "date": "1701", "detail": "brief"}]}


def good():
    return copy.deepcopy(GOOD)


def storyboard():
    return {"battles": [{"id": "one-fight", "mode": "detailed", "field": {
        "sides": [{"key": "a", "total": {"n": 9000}}, {"key": "b", "total": None}],
        "units": [{"key": "a1", "side": "a", "n": 9000}, {"key": "b1", "side": "b"}],
        "phases": [{"key": "p0"}, {"key": "p1"}, {"key": "p2"}]}}]}


class Words(unittest.TestCase):
    def test_battle_topics_in_four_scripts(self):
        for t in ("The Battle of the river", "a 40 day siege", "नदी का युद्ध", "क़िले की लड़ाई", "ਨਦੀ ਦੀ ਜੰਗ", "nadi ki ladai", "pehla yudh"):
            self.assertTrue(bp.battle_film(t), t)

    def test_other_topics(self):
        for t in ("A road trip to the mountains", "The life of a poet", "वाहेगुरु जी की फ़तेह", "warm winter software"):
            self.assertFalse(bp.battle_film(t), t)

    def test_budget(self):
        self.assertEqual(bp.budget(179)["phases"], 6)
        self.assertEqual(bp.budget(60)["phases"], 3)
        self.assertEqual(bp.budget(600), {"phases": 10, "share": 0.4, "detailed_max": 3})
        self.assertEqual(bp.budget(None), bp.budget(180))


class Validate(unittest.TestCase):
    def assert_fails(self, plan, *words, **kw):
        got = bp.validate(plan, **kw)
        self.assertTrue(got and all(p.startswith("battles.json: ") for p in got), got)
        self.assertTrue(any(all(w in p for w in words) for p in got), f"wanted {words}, got {got}")

    def detailed(self, plan):
        return plan["battles"][0]

    def test_a_good_plan_passes(self):
        self.assertEqual(bp.validate(good(), research=RESEARCH, topic="the battle", length_s=180), [])
        self.assertEqual(bp.validate({"version": 1, "battles": []}, topic="a poet"), [])

    def test_the_shape(self):
        for bad in (None, [], {"battles": []}, {"version": 1, "battles": {}}, {"version": 1, "battles": ["x"]}):
            self.assert_fails(bad, "version")
        p = good(); del p["battles"][1]["date"]
        self.assert_fails(p, "other-fight", "date")
        p = good(); p["battles"][1]["detail"] = "long"
        self.assert_fails(p, "other-fight", "detailed")
        p = good(); p["battles"][1]["id"] = "one-fight"
        self.assert_fails(p, "twice")

    def test_a_battle_film_needs_a_detailed_battle(self):
        self.assert_fails({"version": 1, "battles": []}, "this is a battle film", topic="the siege")

    def test_too_many_detailed_battles(self):
        p = good()
        p["battles"].append(dict(copy.deepcopy(p["battles"][0]), id="third"))
        self.assert_fails(p, "at most 1", length_s=180)

    def test_sides_and_units(self):
        p = good(); self.detailed(p)["sides"].pop()
        self.assert_fails(p, "2 sides")
        p = good(); self.detailed(p)["sides"][1]["role"] = "hero"
        self.assert_fails(p, "hero")
        for key, value in (("kind", "camels"), ("place", "middle"), ("hi", "")):
            p = good(); self.detailed(p)["sides"][0]["units"][0][key] = value
            self.assert_fails(p, "a1", key)
        p = good(); self.detailed(p)["sides"][1]["units"][0]["key"] = "a1"
        self.assert_fails(p, "a1", "twice")

    def test_too_few_and_too_many_phases(self):
        p = good(); self.detailed(p)["phases"].pop()
        self.assert_fails(p, "at least 3")
        p = good(); self.detailed(p)["phases"] += [{"key": f"q{i}", "tradition": True} for i in range(2)]
        self.assert_fails(p, "at most 3", length_s=60)

    def test_p0_is_the_lineup(self):
        p = good(); self.detailed(p)["phases"][0]["contact"] = {"atk": ["b1"], "def": ["a1"]}
        self.assert_fails(p, "p0", "lineup")

    def test_an_unknown_unit_in_a_contact(self):
        p = good(); self.detailed(p)["phases"][1]["contact"]["def"] = ["z9"]
        self.assert_fails(p, "p1", "z9")

    def test_an_unknown_side_in_the_losses(self):
        p = good(); self.detailed(p)["phases"][1]["losses"] = {"c": {"lost": 1, "quote": "lost 2,000 men"}}
        self.assert_fails(p, "p1", "side c")

    def test_a_number_with_no_quote(self):
        p = good(); del self.detailed(p)["sides"][0]["units"][0]["quote"]
        self.assert_fails(p, "a1", "no quote")
        p = good(); del self.detailed(p)["phases"][1]["losses"]["a"]["quote"]
        self.assert_fails(p, "p1", "no quote")
        p = good(); self.detailed(p)["sides"][0]["total"] = {"n": 5}
        self.assert_fails(p, "side a", "no quote")

    def test_a_phase_with_no_source(self):
        p = good(); self.detailed(p)["phases"][2]["tradition"] = False
        self.assert_fails(p, "p2", "tradition")

    def test_a_quote_that_is_not_in_the_research(self):
        p = good(); self.detailed(p)["phases"][1]["quote"] = "the sky turned red"
        self.assert_fails(p, "not in the research", research=RESEARCH)
        p = good(); self.detailed(p)["phases"][1]["quote"] = "the  SECOND side\ncharged"
        self.assertEqual(bp.validate(p, research=RESEARCH), [])

    def test_wrong_types_are_problems_not_crashes(self):
        p = good(); self.detailed(p).update(sides="two", phases={"p0": 1})
        self.assert_fails(p, "2 sides")
        p = good(); self.detailed(p)["phases"][1].update(contact=["b1"], losses=[1], units="a1")
        self.assertTrue(bp.validate(p))


class CheckFile(unittest.TestCase):
    def test_reads_the_run_folder(self):
        with tempfile.TemporaryDirectory() as d:
            run = Path(d)
            brief = {"topic": "a battle", "length_s": 180}
            self.assertIn("missing", bp.check_file(run, brief)[0])
            (run / "script").mkdir()
            (run / "script" / "battles.json").write_text("{nope", encoding="utf-8")
            self.assertIn("not JSON", bp.check_file(run, brief)[0])
            (run / "script" / "battles.json").write_text(json.dumps(good()), encoding="utf-8")
            (run / "research" / "raw").mkdir(parents=True)
            (run / "research" / "raw" / "page.md").write_text(RESEARCH, encoding="utf-8")
            self.assertEqual(bp.check_file(run, brief), [])


class Match(unittest.TestCase):
    def test_equal_data_passes(self):
        self.assertEqual(bp.match(good(), storyboard()), [])

    def test_a_different_unit_number(self):
        sb = storyboard()
        sb["battles"][0]["field"]["units"][0]["n"] = 8000
        got = bp.match(good(), sb)
        self.assertTrue(got and got[0].startswith("battle: one-fight:") and "unit" in got[0], got)

    def test_totals_and_phases(self):
        for key, value in (("sides", [{"key": "a", "total": None}, {"key": "b"}]), ("phases", [{"key": "p0"}, {"key": "p2"}, {"key": "p1"}])):
            sb = storyboard()
            sb["battles"][0]["field"][key] = value
            self.assertTrue(bp.match(good(), sb), key)

    def test_the_mode_follows_the_plan(self):
        sb = storyboard()
        sb["battles"][0]["mode"] = "map"
        self.assertIn("detailed", bp.match(good(), sb)[0])
        self.assertIn("detailed", bp.match(good(), {"battles": []})[0])
        self.assertIn("detailed", bp.match({"version": 1, "battles": []}, storyboard())[0])


class Generic(unittest.TestCase):
    def test_no_real_battle_is_named_in_code_or_prompts(self):
        names = re.compile("Sirhind|सरहिंद|Chappar|Zama|Hannibal|Scipio|Wazir Khan|Banda", re.I)
        for f in ("scripts/battle_plan.py", "kit/battle.mjs", "agents/storyboard.md", "agents/scene-writer.md",
                  "prompts/battles/maps-and-battles.md", "prompts/story/script.md"):
            if (ROOT / f).is_file():
                self.assertIsNone(names.search((ROOT / f).read_text(encoding="utf-8")), f)


if __name__ == "__main__":
    unittest.main()
