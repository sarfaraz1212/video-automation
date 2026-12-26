"""Tests for blocks.py (cards and references for the kit's drawing blocks). Run from E:\\video automation: python -I -X utf8 scripts\\test_blocks.py"""
import json, os, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import blocks as B

MODULE = """export const OL = '#000';
export function jawan(id, x, y, k) { return `<g id="${id}"/>`; }
// a pennant on a pole
export const pennant = (id, x, y) => `<g id="${id}"/>`;
export function hidden(a) { return a; }
"""


def make_root(tmp, with_card=True, with_frame=True, with_sheet=True, helpers=("OL", "hidden"), second_module=False):
    root = Path(tmp)
    (root / "kit" / "blocks" / "sheets").mkdir(parents=True)
    (root / "prompts" / "refs" / "frames").mkdir(parents=True)
    (root / "kit" / "rig.mjs").write_text(MODULE, encoding="utf-8")
    (root / "kit" / "sfx-table.mjs").write_text("export const SFX = {\n};\n", encoding="utf-8")
    blocks = {}
    for name in ("jawan", "pennant"):
        blocks[name] = {"group": "people", "module": "kit/rig.mjs", "export": name, "signature": f"{name}(id, x, y)", "draws": "x",
                        "reference": {"film": "zorawar-v6", "source": "gen-v6/rig.mjs", "lines": [1, 2], "time": 12.0, "frame": f"prompts/refs/frames/zorawar-v6-{name}-0012.jpg"},
                        "status": "approved", "sheet": f"kit/blocks/sheets/{name}.jpg"}
        if with_frame:
            (root / "prompts" / "refs" / "frames" / f"zorawar-v6-{name}-0012.jpg").write_bytes(b"jpg")
        if with_sheet:
            (root / "kit" / "blocks" / "sheets" / f"{name}.jpg").write_bytes(b"jpg")
    data = {"version": 1, "modules": ["kit/rig.mjs"] + (["kit/gone.mjs"] if second_module else []), "helpers": list(helpers),
            "groups": {"people": {"title": "People", "card": "kit/blocks/people.md"}}, "blocks": blocks}
    (root / "kit" / "blocks.json").write_text(json.dumps(data), encoding="utf-8")
    if with_card:
        (root / "kit" / "blocks" / "people.md").write_text("# People\n\n## jawan\n\nx\n\n## pennant\n\ny\n", encoding="utf-8")
    return root


class Check(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="blocks-", dir=envcfg.load()["env"]["TMP"])

    def problems(self, **kw):
        return B.check(make_root(self.tmp, **kw))

    def test_a_complete_set_is_green(self):
        self.assertEqual(self.problems(), [])

    def test_an_export_with_no_card_fails(self):
        p = self.problems(helpers=("OL",))
        self.assertTrue(any("hidden" in x and "no card" in x for x in p), p)

    def test_a_block_with_no_card_section_fails(self):
        root = make_root(self.tmp)
        (root / "kit" / "blocks" / "people.md").write_text("# People\n\n## jawan\n\nx\n", encoding="utf-8")
        p = B.check(root)
        self.assertTrue(any("pennant" in x and "card" in x for x in p), p)

    def test_a_missing_card_file_fails(self):
        p = self.problems(with_card=False)
        self.assertTrue(any("people.md" in x for x in p), p)

    def test_a_card_with_no_reference_frame_fails(self):
        p = self.problems(with_frame=False)
        self.assertTrue(any("jawan" in x and "reference frame" in x for x in p), p)

    def test_a_block_with_no_sheet_fails(self):
        p = self.problems(with_sheet=False)
        self.assertTrue(any("jawan" in x and "sheet" in x for x in p), p)

    def test_a_missing_module_fails(self):
        p = self.problems(second_module=True)
        self.assertTrue(any("kit/gone.mjs" in x and "missing" in x for x in p), p)

    def test_a_block_whose_export_is_not_in_its_module_fails(self):
        root = make_root(self.tmp)
        d = json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))
        d["blocks"]["jawan"]["export"] = "soldier"
        (root / "kit" / "blocks.json").write_text(json.dumps(d), encoding="utf-8")
        p = B.check(root)
        self.assertTrue(any("jawan" in x and "soldier" in x for x in p), p)

    def test_a_bad_status_fails(self):
        root = make_root(self.tmp)
        d = json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))
        d["blocks"]["jawan"]["status"] = "maybe"
        (root / "kit" / "blocks.json").write_text(json.dumps(d), encoding="utf-8")
        self.assertTrue(any("status" in x for x in B.check(root)))

    def test_pending_approval_is_allowed(self):
        root = make_root(self.tmp)
        d = json.loads((root / "kit" / "blocks.json").read_text(encoding="utf-8"))
        d["blocks"]["jawan"]["status"] = "pending approval"
        (root / "kit" / "blocks.json").write_text(json.dumps(d), encoding="utf-8")
        self.assertEqual(B.check(root), [])


class Exports(unittest.TestCase):
    def test_finds_function_and_const_exports_and_ignores_the_rest(self):
        names = B.exports_of(MODULE + "const inner = 1;\nexport class Scene {}\nexport { a, b };\n")
        self.assertEqual(names, ["OL", "jawan", "pennant", "hidden", "Scene"])

    def test_line_range_of_a_function_and_of_a_const(self):
        self.assertEqual(B.span_of(MODULE, "jawan"), (2, 2))
        self.assertEqual(B.span_of(MODULE, "pennant"), (4, 4))

    def test_the_comment_above_is_the_description(self):
        self.assertEqual(B.comment_above(MODULE, "pennant"), "a pennant on a pole")
        self.assertEqual(B.comment_above(MODULE, "jawan"), "")


class SheetPlan(unittest.TestCase):
    def test_a_drawn_block_gets_a_side_by_side_and_the_rest_the_reference_alone(self):
        report = {"jawan": {"bbox": {"x": 1, "y": 2, "width": 3, "height": 4}, "problems": []},
                  "whip": {"bbox": None, "problems": [], "skipped": "takes a Scene or a function: not a static drawing"},
                  "bad": {"bbox": None, "problems": ["NaN"]}}
        plan = B.sheet_plan(["jawan", "whip", "bad", "nodraw"], report, pngs={"jawan"})
        self.assertEqual(plan, {"jawan": "drawn", "whip": "reference-only", "bad": "reference-only", "nodraw": "reference-only"})

    def test_a_drawing_with_no_ink_is_reference_only(self):
        """An animated-in block (an arrow) or one that draws nothing at rest is a blank panel: the reference alone says more."""
        box = {"x": 1, "y": 2, "width": 3, "height": 4}
        report = {"arrow": {"bbox": box, "problems": [], "ink": 0.0}, "jawan": {"bbox": box, "problems": [], "ink": 0.08},
                  "shadow": {"bbox": box, "problems": [], "ink": 0.004}}
        plan = B.sheet_plan(["arrow", "jawan", "shadow"], report, pngs={"arrow", "jawan", "shadow"})
        self.assertEqual(plan, {"arrow": "reference-only", "jawan": "drawn", "shadow": "drawn"})


class Scan(unittest.TestCase):
    """scan() builds blocks.json from the modules, the group table, the usage maps and the overrides."""
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="blocks-scan-", dir=envcfg.load()["env"]["TMP"])
        root = Path(self.tmp)
        (root / "kit" / "blocks").mkdir(parents=True)
        (root / "one-go").mkdir()
        (root / "kit" / "rig.mjs").write_text(MODULE, encoding="utf-8")
        (root / "kit" / "sfx-table.mjs").write_text("export const SFX = {\n};\n", encoding="utf-8")
        cast = ["// a man of the other film", "export const hari = (id, x, y) => `<g id=\"${id}\"/>`;", "export const note = (a) => a;", ""]
        (root / "kit" / "cast.mjs").write_text("\n".join(cast), encoding="utf-8")
        table = ["## Already in the kit", "| Group | Blocks |", "|---|---|", "| People and rig | `jawan`, `pennant` |", "", "## To port", ""]
        (root / "one-go" / "BLOCKS.md").write_text("\n".join(table), encoding="utf-8")
        (root / "kit" / "blocks" / "usage-a.json").write_text(json.dumps({"blocks": {"jawan": {"shots": ["x"], "first": {"film_t": 12.0, "scene": "s", "shot": "A"}, "args": []}}}), encoding="utf-8")
        cfg = {"modules": ["kit/rig.mjs", "kit/cast.mjs"], "usage": {"kit/blocks/usage-a.json": "film-a"}, "scene_sources": {},
               "films": {"film-a": {"file": "A.mp4", "source": "a/"}, "film-b": {"file": "B.mp4", "source": "b/gen.mjs"}},
               "extra_groups": {"hari": "People and rig"}}
        (root / "kit" / "blocks" / "scan-config.json").write_text(json.dumps(cfg), encoding="utf-8")
        self.root = root

    def scan(self, over):
        (self.root / "kit" / "blocks" / "overrides.json").write_text(json.dumps(over), encoding="utf-8")
        return B.scan(self.root)["blocks"]

    def test_a_block_from_another_film_takes_its_file_source_and_frame_from_the_config(self):
        b = self.scan({"hari": {"reference": {"film": "film-b", "time": 83.5, "scene": "baghmar", "shot": ""}}})
        ref = b["hari"]["reference"]
        self.assertEqual((ref["film"], ref["film_file"], ref["source"], ref["time"]), ("film-b", "B.mp4", "b/gen.mjs", 83.5))
        self.assertEqual(ref["frame"], "prompts/refs/frames/film-b-hari-0123.jpg")

    def test_a_block_with_a_usage_entry_still_gets_its_reference_from_the_usage(self):
        b = self.scan({})
        self.assertEqual(b["jawan"]["reference"]["film"], "film-a")
        self.assertEqual(b["jawan"]["reference"]["frame"], "prompts/refs/frames/film-a-jawan-0012.jpg")

    def test_a_ported_export_not_in_the_table_is_a_helper_and_a_listed_one_is_a_block(self):
        data = B.scan(self.root)
        self.assertIn("note", data["helpers"])
        self.assertIn("hari", data["blocks"])


if __name__ == "__main__":
    unittest.main()
