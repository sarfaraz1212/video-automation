"""Tests for space/facts.py on fake pages: one case for every row of the status table. Run from E:\\video automation: python -I -X utf8 scripts\\test_space_facts.py"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import facts

NUMBERS = {"earth": {"radius_km": {"value": 6371.0, "source": "jpl"}}}
PAGES = {
    "https://science.nasa.gov/a": "<html><script>var x = 'Moon 384,400'</script><p>The <b>Moon</b> is 384,400&nbsp;km away.</p></html>",
    "https://one.example/a": "Moon 384400",
    "https://two.example/a": "Moon: 384400",
    "https://science.nasa.gov/far": "Moon " + "x " * 400 + "384400",
}


def fetch(url):
    return PAGES[url]      # a KeyError is a page that refuses


def fact(i, value=None, sources=(), **more):
    return {"id": i, "claim": f"claim {i}", "value": value, "sources": [{"url": u, "printed": "384,400", "near": "Moon"} for u in sources], **more}


def run(*the_facts, accepted=(), questions=()):
    plan = {"facts": list(the_facts), "questions": list(questions), "scenes": [{"scene": 1, "sentences": [{"facts": [f["id"] for f in the_facts]}]}]}
    out = facts.verify(plan, accepted, NUMBERS, fetch)
    return [f["status"] for f in out["facts"]], out


class Status(unittest.TestCase):
    def test_accepted_by_the_user(self):
        self.assertEqual(run(fact("f1", 1), accepted=["claim f1"])[0], ["accepted"])

    def test_known_numbers_within_one_percent_and_absolute(self):
        near = dict(body="earth", field="radius_km")
        self.assertEqual(run(fact("f1", -6400, **near), fact("f2", 7000, **near))[0], ["verified", "conflict"])
        self.assertIn("7000", run(fact("f2", 7000, **near))[1]["facts"][0]["detail"])

    def test_formulas(self):
        base = fact("f1", 6371, body="earth", field="radius_km")
        self.assertEqual(run(base, fact("f2", 12742, formula="f1 * 2"))[0], ["verified", "verified"])
        self.assertEqual(run(base, fact("f2", 5, formula="f1 * 2"))[0][1], "conflict")
        self.assertEqual(run(fact("f1", 3), fact("f2", 6, formula="f1 * 2"))[0], ["unverified", "unverified"])
        for bad in ("__import__('os')", "f9 + 1", "f1 if 1 else 2", "1 / 0", "(-8) ** 0.5"):
            self.assertEqual(run(base, fact("f2", 1, formula=bad))[0][1], "unverified", bad)
        self.assertEqual(run(fact("f1", 1, formula="f2"), fact("f2", 1, formula="f1"))[0], ["unverified", "unverified"])      # a circle ends

    def test_sources(self):
        self.assertEqual(run(fact("f1", sources=["https://science.nasa.gov/a"]))[0], ["verified"])
        self.assertEqual(run(fact("f1", sources=["https://one.example/a"]))[0], ["unverified"])
        self.assertEqual(run(fact("f1", sources=["https://one.example/a", "https://two.example/a"]))[0], ["verified"])
        for url in ("https://science.nasa.gov/far", "https://science.nasa.gov/gone", "file:///C:/x", "https://fakenasa.gov.example/a"):
            self.assertEqual(run(fact("f1", sources=[url]))[0], ["unverified"], url)

    def test_scripts_and_longer_numbers_do_not_count(self):
        self.assertFalse(facts.found(facts.page_text("<script>Moon 243</script>"), "243", "Moon"))
        self.assertFalse(facts.found("moon 1243", "243", "moon"))
        self.assertTrue(facts.found("moon 243.018", "243", "moon"))

    def test_an_open_question_for_each_conflict_or_unverified_fact(self):
        out = run(fact("f1", sources=["https://science.nasa.gov/a"]), fact("f2"), questions=[{"id": "q1", "question": "?"}])[1]
        self.assertEqual([q["id"] for q in out["open"]], ["q1", "fact-f2"])
        self.assertEqual(out["open"][1]["options"], facts.OPTIONS)
        self.assertEqual(out["open"][1]["scenes"], [1])


if __name__ == "__main__":
    unittest.main()
