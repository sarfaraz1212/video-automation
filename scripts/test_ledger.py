"""Tests for ledger.py (every note of Razz's as a rule with its enforcement and proof). Run from E:\\video automation: python -I -X utf8 scripts\\test_ledger.py"""
import json, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import ledger as L

ENTRY = {"id": "L07", "said": "Tilted figures (Zorawar v4 note 1)", "date": "2026-12-05", "film": "zorawar-v3",
         "rule": "Standing figures are upright when not moving.", "scope": "every film",
         "enforce": ["default", "check"], "where": {"default": "kit/rig.mjs#jog", "check": "kit/checks/rest-tilt.mjs"},
         "proof": "frame: v3 at 18.0. Mutant: jog() without the reset.", "prompts_file": "people/soldiers.md"}


def make_root(tmp, entries=None, with_prompts=True, with_targets=True):
    root = Path(tmp)
    (root / "prompts" / "people").mkdir(parents=True, exist_ok=True)
    (root / "kit" / "checks").mkdir(parents=True, exist_ok=True)
    (root / "agents").mkdir(exist_ok=True)
    (root / "prompts" / "notes-ledger.json").write_text(json.dumps({"version": 1, "entries": entries if entries is not None else [ENTRY]}), encoding="utf-8")
    if with_prompts:
        (root / "prompts" / "people" / "soldiers.md").write_text("# Soldiers\n\n## Rules\n- **L07** Standing figures are upright (0 degrees) when they do not move; they lean only while walking.\n", encoding="utf-8")
    if with_targets:
        (root / "kit" / "rig.mjs").write_text("export function jog() {}\n", encoding="utf-8")
        (root / "kit" / "checks" / "rest-tilt.mjs").write_text("export default {}\n", encoding="utf-8")
    (root / "agents" / "vision-items.json").write_text(json.dumps({"items": [{"id": "on-the-map"}]}), encoding="utf-8")
    return root


class Check(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="ledger-", dir=envcfg.load()["env"]["TMP"])

    def entry(self, **kw):
        e = json.loads(json.dumps(ENTRY)); e.update(kw); return e

    def problems(self, entries=None, strict=True, **kw):
        return L.check(make_root(self.tmp, entries, **kw), strict=strict)

    def test_a_complete_ledger_is_green(self):
        self.assertEqual(self.problems(), [])

    def test_an_entry_without_a_proof_fails(self):
        for bad in ("", "—", "-", "  "):
            p = self.problems([self.entry(proof=bad)])
            self.assertTrue(any("L07" in x and "proof" in x for x in p), (bad, p))

    def test_an_entry_with_no_enforcement_or_an_unknown_one_fails(self):
        self.assertTrue(any("enforce" in x for x in self.problems([self.entry(enforce=[], where={})])))
        self.assertTrue(any("enforce" in x for x in self.problems([self.entry(enforce=["wish"], where={})])))

    def test_an_open_entry_may_have_no_proof_yet(self):
        e = self.entry(enforce=["open"], where={}, proof="none yet: no way to measure this from a frame")
        self.assertEqual(self.problems([e]), [])

    def test_a_check_entry_must_say_where_the_check_lives(self):
        p = self.problems([self.entry(where={"default": "kit/rig.mjs#jog"})])
        self.assertTrue(any("L07" in x and "check" in x and "where" in x for x in p), p)

    def test_a_check_that_does_not_exist_fails_when_strict_and_is_only_planned_when_not(self):
        e = self.entry(where={"default": "kit/rig.mjs#jog", "check": "kit/checks/nothing.mjs"})
        self.assertTrue(any("nothing.mjs" in x for x in self.problems([e])))
        self.assertEqual(self.problems([e], strict=False), [])
        self.assertEqual(L.planned(make_root(self.tmp, [e])), [("L07", "check", "kit/checks/nothing.mjs")])

    def test_a_symbol_that_is_not_in_the_file_fails_when_strict(self):
        p = self.problems([self.entry(where={"default": "kit/rig.mjs#walk", "check": "kit/checks/rest-tilt.mjs"})])
        self.assertTrue(any("walk" in x for x in p), p)

    def test_a_vision_entry_must_name_an_item_that_exists(self):
        ok = self.entry(enforce=["vision"], where={"vision": "on-the-map"})
        self.assertEqual(self.problems([ok]), [])
        bad = self.entry(enforce=["vision"], where={"vision": "no-such-item"})
        self.assertTrue(any("no-such-item" in x for x in self.problems([bad])))

    def test_the_rule_must_appear_in_its_prompts_file_by_its_id(self):
        p = self.problems(with_prompts=False)
        self.assertTrue(any("L07" in x and "soldiers.md" in x for x in p), p)
        root = make_root(self.tmp)
        (root / "prompts" / "people" / "soldiers.md").write_text("# Soldiers\n\nnothing\n", encoding="utf-8")
        self.assertTrue(any("L07" in x and "soldiers.md" in x for x in L.check(root)))

    def test_ids_are_unique(self):
        p = self.problems([ENTRY, ENTRY])
        self.assertTrue(any("duplicate" in x and "L07" in x for x in p), p)

    def test_a_missing_field_is_named(self):
        e = dict(ENTRY); del e["rule"]
        self.assertTrue(any("L07" in x and "rule" in x for x in self.problems([e])))


class SyncPrompts(unittest.TestCase):
    """The rules of every entry are written into their prompts file between two markers, so the ledger and the prompts cannot drift."""
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="ledger-sync-", dir=envcfg.load()["env"]["TMP"])

    def root(self, text="# Soldiers\n\nintro\n\nSeen in: Zorawar v4 notes.\n", entries=None):
        root = make_root(self.tmp, entries)
        (root / "prompts" / "people" / "soldiers.md").write_text(text, encoding="utf-8")
        return root

    def test_the_block_is_added_before_the_seen_in_line_with_each_rule_under_its_id(self):
        root = self.root()
        changed = L.sync_prompts(root)
        self.assertEqual(changed, ["people/soldiers.md"])
        t = (root / "prompts" / "people" / "soldiers.md").read_text(encoding="utf-8")
        self.assertIn("## Rules (ledger)", t)
        self.assertIn("- **L07** Standing figures are upright when not moving.", t)
        self.assertLess(t.index("## Rules (ledger)"), t.index("Seen in: Zorawar v4 notes."))
        self.assertTrue(t.startswith("# Soldiers\n\nintro"))

    def test_running_it_twice_changes_nothing_and_an_edited_rule_is_replaced_not_duplicated(self):
        root = self.root()
        L.sync_prompts(root)
        self.assertEqual(L.sync_prompts(root), [])
        d = json.loads((root / "prompts" / "notes-ledger.json").read_text(encoding="utf-8"))
        d["entries"][0]["rule"] = "Standing figures are upright (0 degrees) at rest."
        (root / "prompts" / "notes-ledger.json").write_text(json.dumps(d), encoding="utf-8")
        self.assertEqual(L.sync_prompts(root), ["people/soldiers.md"])
        t = (root / "prompts" / "people" / "soldiers.md").read_text(encoding="utf-8")
        self.assertEqual(t.count("## Rules (ledger)"), 1)
        self.assertEqual(t.count("**L07**"), 1)
        self.assertIn("at rest.", t)

    def test_a_file_without_a_seen_in_line_gets_the_block_at_the_end(self):
        root = self.root("# Soldiers\n\nintro\n")
        L.sync_prompts(root)
        t = (root / "prompts" / "people" / "soldiers.md").read_text(encoding="utf-8")
        self.assertTrue(t.rstrip().endswith("<!-- ledger:end -->"))

    def test_the_how_to_enforce_line_names_the_checks(self):
        root = self.root()
        L.sync_prompts(root)
        t = (root / "prompts" / "people" / "soldiers.md").read_text(encoding="utf-8")
        self.assertIn("enforced by: default, check", t)

    def test_a_synced_ledger_passes_the_rule_in_prompts_check(self):
        root = self.root("# Soldiers\n")
        self.assertTrue(any("L07" in p for p in L.check(root)))
        L.sync_prompts(root)
        self.assertEqual(L.check(root), [])


class Report(unittest.TestCase):
    def test_counts_per_enforcement(self):
        a = dict(ENTRY, id="L01", enforce=["default", "check", "vision"])
        b = dict(ENTRY, id="L02", enforce=["check"])
        c = dict(ENTRY, id="L03", enforce=["open"])
        r = L.report([a, b, c])
        self.assertEqual(r["entries"], 3)
        self.assertEqual(r["by_enforce"], {"default": 1, "check": 2, "vision": 1, "open": 1})
        self.assertEqual(r["strongest"], {"default": 1, "check": 1, "open": 1})   # the strongest enforcement of each entry


class NextId(unittest.TestCase):
    def test_the_next_id_of_a_series(self):
        es = [{"id": "L01"}, {"id": "L09"}, {"id": "C03"}, {"id": "P2"}]
        self.assertEqual(L.next_id(es, "L"), "L10")
        self.assertEqual(L.next_id(es, "C"), "C04")
        self.assertEqual(L.next_id(es, "N"), "N01")


if __name__ == "__main__":
    unittest.main()
