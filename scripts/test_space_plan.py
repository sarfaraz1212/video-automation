"""Tests for space/plan.py: the fixture passes, and each rule of the film plan has an example that breaks it.
Run from E:\\video automation: python -I -X utf8 scripts\\test_space_plan.py"""
import copy
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from space import plan

FIXTURE = json.loads((ROOT / "space" / "fixtures" / "plan.json").read_text(encoding="utf-8"))
REQUEST = {"seconds": 30, "language": "English"}


def broken(change):
    p = copy.deepcopy(FIXTURE)
    change(p)
    return " | ".join(plan.check_plan(p, REQUEST))


def at(p, scene, sentence):
    return p["scenes"][scene]["sentences"][sentence]


def add_scene(p, number):
    s = copy.deepcopy(p["scenes"][1])
    s["scene"] = number
    for i, x in enumerate(s["sentences"]):
        x["beat"] += f" again {number} {i}"
    p["scenes"].append(s)
    return s


def middle(p):
    """A third Scene between the two, with one sentence that cites nothing."""
    s = copy.deepcopy(p["scenes"][0])
    s["purpose"], s["sentences"] = "point", [{"text": "Look at it now.", "facts": [], "beat": "The camera circles the planet once very slowly."}]
    p["scenes"].insert(1, s)
    for i, x in enumerate(p["scenes"], 1):
        x["scene"] = i


# (the change, words of the fault)
RULES = [
    (lambda p: p.update(title="x" * 61), "60 characters"),
    (lambda p: p.pop("questions"), "questions is missing"),
    (lambda p: p["look"].update(stars=2), "look.stars"),
    (lambda p: p["look"].update(bloom=0.9), "look.bloom"),
    (lambda p: p["scenes"].pop(), "2 to 20 are wanted"),
    (lambda p: p["scenes"][1].update(scene=5), "numbered 1, 2, 3"),
    (lambda p: at(p, 0, 0).update(text="Why, " * 40 + "why?"), "seconds"),
    (lambda p: p["scenes"][0]["sentences"].append(dict(at(p, 0, 0), beat="one more beat that is long enough")), "scene 1: 1 to 3 sentences"),
    (lambda p: at(p, 0, 1).update(text="It is big. Very big."), "scene 1, sentence 2: text must be exactly one sentence"),
    (lambda p: at(p, 0, 1).update(text="word " * 23 + "end."), "at most 22"),
    (lambda p: at(p, 0, 0).update(text="word " * 15 + "end?"), "at most 14"),
    (lambda p: p["scenes"][0].update(purpose="point"), "the first Scene is the hook"),
    (lambda p: p["scenes"][1].update(purpose="point"), "the last Scene is the conclusion"),
    (lambda p: at(p, 0, 0).update(beat="Mars turns."), "at least 6 words"),
    (lambda p: at(p, 0, 1).update(beat=at(p, 0, 0)["beat"]), "same as another"),
    (lambda p: p["scenes"][0].update(set=" "), "set is empty"),
    (lambda p: p["scenes"][0].update(camera=""), "camera is empty"),
    (lambda p: p["scenes"][0].update(subject="earth"), "is not one of the Scene's bodies"),
    (lambda p: p["scenes"][0]["bodies"].append("vulcan"), "not in the film's bodies"),
    (lambda p: p["bodies"].append({"id": "vulcan", "source": "known"}), "no known body"),
    (lambda p: p["bodies"].append({"id": "ring", "source": "builder", "builder": "torus"}), "builder must be"),
    (lambda p: p["bodies"].append({"id": "ship", "source": "custom"}), "needs a build text"),
    (lambda p: p["bodies"].append({"id": "../x", "source": "custom", "build": "b"}), "lower-case"),
    (lambda p: p["scenes"][1].update(scale="single"), "scale must be sizes, true or none"),
    (lambda p: p["scenes"][1].update(scale="true"), "distances entry"),
    (lambda p: at(p, 0, 1).update(facts=["f99"]), "f99 is used but not listed"),
    (lambda p: p["facts"].append(dict(p["facts"][0], id="f7")), "f7 is listed but never used"),
    (middle, "scene 2, sentence 1: a sentence between the hook and the conclusion"),
    (lambda p: at(p, 0, 2).update(facts=[]), "scene 1, sentence 3: a sentence with a number"),
    (lambda p: at(p, 0, 2)["label"].update(text="one two three four five six"), "at most 5 words"),
    (lambda p: at(p, 1, 2)["label"].update(text="500,000 km"), "must equal the value"),
    (lambda p: p["facts"][4].update(formula=None), "needs a formula"),
    (lambda p: p["facts"][0].update(sources=[]), "at least one source"),
    (lambda p: p["facts"][5].update(kind="what-if", formula="f3 * 60"), "what_if true"),
]


class Plan(unittest.TestCase):
    def test_the_fixture_passes(self):
        self.assertEqual(plan.check_plan(FIXTURE, REQUEST), [])

    def test_each_rule_has_an_example_that_breaks_it(self):
        for change, words in RULES:
            with self.subTest(words):
                self.assertIn(words, broken(change))

    def test_a_ship_beside_a_planet_is_marked_none(self):
        def ship(p):
            p["bodies"].append({"id": "ship", "source": "custom", "build": "a cone on a tube", "size_km": None})
            p["scenes"][0]["bodies"].append("ship")
        self.assertEqual(broken(ship), "")      # an imagined ship has no size: single is allowed
        self.assertIn("scale must be", broken(lambda p: (ship(p), p["bodies"][-1].update(size_km=0.1))))

    def test_labels_read_million_billion_and_percent(self):
        self.assertEqual(plan._label_numbers("4.5 billion km"), [4.5e9])
        self.assertEqual(plan._label_numbers("1,200 moons"), [1200.0])

    def test_a_shapeless_reply_is_a_fault_and_not_a_crash(self):
        for reply in ([], {"scenes": "x"}, {**FIXTURE, "scenes": [{"sentences": "x"}]}):
            self.assertTrue(plan.check_plan(reply, REQUEST))

    def test_a_revised_plan_keeps_the_id_of_an_unchanged_scene(self):
        old = plan.assign_ids(copy.deepcopy(FIXTURE))
        new = copy.deepcopy(FIXTURE)
        new["scenes"][1]["sentences"][0]["text"] = "Now Earth."
        plan.assign_ids(new, old)
        self.assertEqual(new["scenes"][0]["scene_id"], old["scenes"][0]["scene_id"])
        self.assertNotEqual(new["scenes"][1]["scene_id"], old["scenes"][1]["scene_id"])
        self.assertRegex(new["scenes"][1]["scene_id"], r"^sc-[0-9a-f]{8}$")


if __name__ == "__main__":
    unittest.main()
