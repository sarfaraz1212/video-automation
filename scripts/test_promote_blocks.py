"""Tests for promote_blocks.py. Run from E:\\video automation: python -I -X utf8 scripts\\test_promote_blocks.py"""
import json, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import blocks as B
import promote_blocks as P
from test_blocks import make_root, MODULE

PASS = "import { test } from 'node:test'; test('ok', () => {});\n"
FAIL = "import { test } from 'node:test'; test('no', () => { throw new Error('x'); });\n"
S1 = """import { jawan } from '../kit.mjs';
// a flag on a pole
// new: searched flag, pennant: nothing fits
export const flag = (id, x) => jawan(id, x, 0, 1);
export const OTHER = 1;
export function mudWall(id) { return `<g id="${id}"/>`; }
"""
SCENE1 = "const A = mk('A', 0, 1, {});\n  flag('a', 1); mudWall('w');\n"


def png(path):
    from PIL import Image
    Image.new("RGB", (1080, 1920), (40, 60, 90)).save(path)


class Promote(unittest.TestCase):
    def setUp(self):
        self.cfg = envcfg.load()
        self.tmp = Path(tempfile.mkdtemp(prefix="promote-", dir=self.cfg["env"]["TMP"]))
        self.root = make_root(self.tmp / "root")
        (self.root / "one-go").mkdir()
        (self.root / "one-go" / "BLOCKS.md").write_text("## Already in the kit\n\n| Group | Blocks |\n|---|---|\n| People | `jawan`, `pennant` |\n\n## To port\n", encoding="utf-8")
        (self.root / "kit" / "blocks" / "scan-config.json").write_text(json.dumps(
            {"modules": ["kit/rig.mjs"], "usage": {}, "scene_sources": {}, "films": {"zorawar-v6": {"file": "", "source": "x"}}, "extra_groups": {}}), encoding="utf-8")
        (self.root / "kit" / "blocks" / "overrides.json").write_text(json.dumps(
            {n: {"reference": {"film": "zorawar-v6", "time": 12.0}} for n in ("jawan", "pennant")}), encoding="utf-8")
        self.film = self.tmp / "film"
        self.add_scene("s1", S1, SCENE1)
        (self.film / "film.json").write_text(json.dumps({"id": "t"}), encoding="utf-8")
        (self.film / "storyboard.json").write_text(json.dumps({"scenes": [{"id": "s1"}, {"id": "s2"}]}), encoding="utf-8")

    def add_scene(self, sid, src, scene_src, test=PASS, clean=True, stem=None):
        stem = stem or sid
        for d in ("new", "scenes", f"work/{sid}/stills"):
            (self.film / d).mkdir(parents=True, exist_ok=True)
        (self.film / "new" / f"{stem}.mjs").write_text(src, encoding="utf-8")
        if test is not None:
            (self.film / "new" / f"{stem}.test.mjs").write_text(test, encoding="utf-8")
        (self.film / "scenes" / f"{sid}.mjs").write_text(scene_src, encoding="utf-8")
        (self.film / "work" / sid / "report.json").write_text(json.dumps({"problems": [] if clean else ["x"], "fails": []}), encoding="utf-8")
        (self.film / "work" / sid / "stills" / "stills.json").write_text(json.dumps([{"file": f"{sid}-A-m.png", "scene": sid, "shot": "A", "why": "middle", "t": 1.5}]), encoding="utf-8")
        png(self.film / "work" / sid / "stills" / f"{sid}-A-m.png")

    def why(self, name, **kw):
        c = next(c for c in P.candidates(self.film) if c["name"] == name)
        return P.gate(self.film, c, self.root, cfg=self.cfg, **kw)

    # ---- candidates and gate
    def test_a_passing_drawing_and_what_candidates_reads(self):
        c = {c["name"]: c for c in P.candidates(self.film)}
        self.assertEqual(self.why("flag"), [])
        self.assertEqual((c["flag"]["kind"], c["OTHER"]["kind"], c["flag"]["scene"]), ("drawing", "constant", "s1"))
        self.assertEqual(c["flag"]["searched"], "flag, pennant: nothing fits")
        self.assertIn("a flag on a pole", c["flag"]["comment"])
        self.assertNotIn("s1.test", " ".join(x["file"] for x in c.values()))

    def test_a_dirty_scene_report_blocks(self):
        self.add_scene("s1", S1, SCENE1, clean=False)
        self.assertEqual(self.why("flag"), ["scene not clean"])

    def test_a_failing_test_and_a_missing_test_block(self):
        self.add_scene("s1", S1, SCENE1, test=FAIL)
        self.assertEqual(self.why("flag"), ["test fails"])
        (self.film / "new" / "s1.test.mjs").unlink()
        self.assertEqual(self.why("flag"), ["no test"])

    def test_an_unused_name_blocks(self):
        self.add_scene("s1", S1, "mudWall('w');\n")
        self.assertEqual(self.why("flag"), ["not used"])

    def test_an_all_caps_constant_is_not_a_drawing(self):
        self.assertEqual(self.why("OTHER"), ["not used", "not a drawing"])

    def test_the_film_cast_blocks_the_whole_file(self):
        self.add_scene("s1", "import { cast } from '../cast.mjs';\n" + S1, SCENE1)
        self.assertEqual(self.why("flag"), ["uses the film cast"])

    def test_a_clash_with_the_same_body_and_with_a_different_body(self):
        same = "export function jawan(id, x, y, k) { return `<g id=\"${id}\"/>`; }\n"
        self.add_scene("s1", S1 + same, SCENE1 + "jawan(1);")
        self.assertEqual(self.why("jawan"), ["clash, same body"])
        self.add_scene("s1", S1 + "export function jawan(a) { return a; }\n", SCENE1 + "jawan(1);")
        self.assertEqual(self.why("jawan"), ["clash, different body: merge by hand"])

    def test_a_part_file_belongs_to_the_scene_before_g(self):
        self.add_scene("s2", "export const flag2 = (id) => id;\n", "flag2('a');\n", stem="s2-g2")
        c = next(c for c in P.candidates(self.film) if c["name"] == "flag2")
        self.assertEqual(c["scene"], "s2")
        self.assertEqual(self.why("flag2"), [])

    def test_kit_exports_follows_the_shims_rule(self):
        self.assertEqual(P.kit_exports(self.root), {"jawan": "kit/rig.mjs", "pennant": "kit/rig.mjs", "OL": "kit/rig.mjs", "hidden": "kit/rig.mjs"})

    def test_the_report_lists_repeats_and_is_written_under_pipeline_tmp(self):
        self.add_scene("s2", "export function mudWall(id) { return 1; }\n", "mudWall('a');\n")
        text = P.report(self.film, self.root, self.cfg)
        self.assertIn("- mudWall: s1, s2", text)
        self.assertIn("Totals: 4 candidates, 3 drawings", text)
        self.assertEqual((self.root / "pipeline" / "tmp" / "promote-report-t.md").read_text(encoding="utf-8"), text)

    # ---- apply
    def apply(self, **kw):
        return P.apply(self.film, root=self.root, cfg=self.cfg, today="2026-12-10", **kw)

    def test_apply_copies_with_a_header_and_rewrites_the_import_to_the_module(self):
        s = self.apply()
        dest = self.root / "kit" / "lib" / "promoted" / "t-s1.mjs"
        text = dest.read_text(encoding="utf-8")
        self.assertTrue(text.startswith("// Promoted from t new/s1.mjs on 2026-12-10 by scripts/promote_blocks.py; pending approval"))
        self.assertIn("import { jawan } from '../../rig.mjs';", text)
        self.assertNotIn("kit.mjs", text)
        self.assertEqual(sorted(s["blocks"]), ["flag", "mudWall"])
        self.assertEqual(B.check(self.root), [])

    def test_a_foreign_import_and_an_unresolvable_name_block_the_file(self):
        self.add_scene("s1", S1.replace("'../kit.mjs'", "'./other.mjs'"), SCENE1)
        self.assertEqual(self.apply()["skipped"], [("new/s1.mjs", "imports ./other.mjs")])
        self.add_scene("s1", S1.replace("{ jawan }", "{ nothing }"), SCENE1)
        self.assertEqual(self.apply()["skipped"], [("new/s1.mjs", "cannot resolve nothing")])
        self.assertFalse((self.root / "kit" / "lib").exists())

    def test_a_name_another_file_already_exports_is_unexported_and_the_first_keeps_it(self):
        self.add_scene("s2", "export function mudWall(id) { return 2; }\nexport const bird = (id) => id;\n", "mudWall('a'); bird('b');\n")
        s = self.apply()
        first = (self.root / "kit" / "lib" / "promoted" / "t-s1.mjs").read_text(encoding="utf-8")
        second = (self.root / "kit" / "lib" / "promoted" / "t-s2.mjs").read_text(encoding="utf-8")
        self.assertIn("export function mudWall", first)
        self.assertIn("\nfunction mudWall", second)
        self.assertIn("export const bird", second)
        self.assertIn(("mudWall", "kit/lib/promoted/t-s2.mjs"), s["unexported"])
        self.assertEqual(B.check(self.root), [])

    def test_a_name_the_kit_already_exports_is_unexported(self):
        self.add_scene("s1", S1 + "export function jawan(a) { return a; }\n", SCENE1 + "jawan(1);")
        self.apply()
        text = (self.root / "kit" / "lib" / "promoted" / "t-s1.mjs").read_text(encoding="utf-8")
        self.assertIn("\nfunction jawan(a)", text)
        self.assertEqual(json.loads((self.root / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"]["jawan"]["module"], "kit/rig.mjs")

    def test_groups_by_words_and_by_group_of(self):
        self.apply(group_of={"flag": "Skies and land"})
        ex = json.loads((self.root / "kit" / "blocks" / "scan-config.json").read_text(encoding="utf-8"))["extra_groups"]
        self.assertEqual(ex["flag"], "Skies and land")
        self.assertEqual(ex["mudWall"], "Forts and ground")
        self.assertEqual(P._group_for("thing", "", None), "Flags and small things")
        self.assertEqual(P._group_for("garhiTop", "", None), "Forts and ground")
        self.assertEqual(P._group_for("x", "a lone soldier", None), "People and rig")

    def test_the_override_the_reference_jpeg_and_the_sheet(self):
        self.apply()
        o = json.loads((self.root / "kit" / "blocks" / "overrides.json").read_text(encoding="utf-8"))["flag"]
        self.assertEqual(o["status"], "pending approval")
        self.assertEqual(o["draws"], "a flag on a pole new: searched flag, pennant: nothing fits (flag, pennant: nothing fits)")
        self.assertTrue(o["usage"].startswith("flag('a', 1)"))
        self.assertEqual((o["reference"]["scene"], o["reference"]["shot"], o["reference"]["time"]), ("s1", "A", 1.5))
        frame = self.root / o["reference"]["frame"]
        self.assertEqual(frame.name, "t-flag-0001.jpg")
        from PIL import Image
        with Image.open(frame) as im:
            self.assertEqual(im.width, 540)
        self.assertTrue((self.root / "kit" / "blocks" / "sheets" / "flag.jpg").is_file())

    def test_a_drawing_with_no_still_is_not_promoted(self):
        (self.film / "work" / "s1" / "stills" / "stills.json").unlink()
        s = self.apply()
        self.assertEqual(s["blocks"], [])
        self.assertIn("no still", [w for _, w in s["skipped"]])

    def test_apply_twice_changes_nothing_the_second_time(self):
        def snap():
            return {str(p.relative_to(self.root)): p.read_bytes() for p in self.root.rglob("*") if p.is_file()}
        self.apply()
        a = snap()
        self.assertEqual(self.apply()["files"], ["kit/lib/promoted/t-s1.mjs"])
        self.assertEqual(snap(), a)

    def test_only_and_scenes_limit_what_is_promoted(self):
        self.assertEqual(self.apply(only={"flag"})["blocks"], ["flag"])
        self.assertIn("\nfunction mudWall", (self.root / "kit" / "lib" / "promoted" / "t-s1.mjs").read_text(encoding="utf-8"))
        self.assertEqual(self.apply(scenes=["s2"])["files"], [])

    def test_approve_flips_the_status(self):
        self.apply()
        self.assertEqual(P.approve("flag", self.root), [])
        self.assertEqual(json.loads((self.root / "kit" / "blocks.json").read_text(encoding="utf-8"))["blocks"]["flag"]["status"], "approved")


if __name__ == "__main__":
    unittest.main()
