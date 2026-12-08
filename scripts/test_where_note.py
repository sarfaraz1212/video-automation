"""Tests for where.py and note.py.  Run from E:\\video automation: python -I -X utf8 scripts\\test_where_note.py

The first-round v6 build was not kept (the folder holds the final one), so the round-1 shot times below are rebuilt from Razz's note
and the v6 test tools/test-zorawar-mapfights-v6.mjs: the ground fights F1 (Gartok, 1:21-1:27) and B2 (Chushul, 2:31-2:35).
"""
import json, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import ledger
import note
import where

ROOT = Path(__file__).resolve().parent.parent
CFG = envcfg.load()
OFF = {"tibet": 69.767, "legacy": 146.4}


def shot(name, a, b, scene, kind="shot"):
    return {"name": name, "sid": f"{'t' if scene == 'tibet' else 'g'}-{name}", "t0": round(a - OFF[scene], 3), "t1": round(b - OFF[scene], 3), "kind": kind}


ROUND1 = {"scenes": [
    {"id": "tibet", "off": OFF["tibet"], "mapFights": [], "shots": [shot("A", 69.8, 74.4, "tibet"), shot("B", 74.4, 79.0, "tibet"), shot("C", 79.0, 81.0, "tibet"),
                                                              shot("F1", 81.0, 87.4, "tibet", "fight"), shot("D", 87.4, 90.3, "tibet")]},
    {"id": "legacy", "off": OFF["legacy"], "mapFights": [], "shots": [shot("A", 146.4, 149.7, "legacy"), shot("B", 149.7, 151.0, "legacy"),
                                                                 shot("B2", 151.0, 155.1, "legacy", "fight"), shot("C", 155.1, 156.8, "legacy")]},
]}
HTML = '<svg><g id="t-F1" opacity="0"><g id="t-F1-tr"><g id="t-F1-cam"><g id="t-F1-L0">old fight</g></g></g></g></svg>'


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="wn-", dir=CFG["env"]["TMP"]))
        self.film = self.tmp / "film"
        (self.film / "project" / "compositions").mkdir(parents=True)
        (self.film / "project" / "build-data.json").write_text(json.dumps(ROUND1), encoding="utf-8")
        (self.film / "project" / "timing.json").write_text(json.dumps({"WORDS": [{"scene": "tibet", "w": "गारतोक", "t": 82.0, "e": 82.5}], "TEXTS": []}, ensure_ascii=False), encoding="utf-8")
        (self.film / "project" / "compositions" / "tibet.html").write_text(HTML, encoding="utf-8")
        shutil.copy2(ROOT / "kit" / "fixtures" / "zorawar" / "film.json", self.film / "film.json")
        shutil.copy2(ROOT / "kit" / "fixtures" / "zorawar" / "scenes.mjs", self.film / "scenes.mjs")
        shutil.copy2(ROOT / "agents" / "examples" / "storyboard-zorawar.json", self.film / "storyboard.json")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)


class Where(Base):
    def test_times_read_as_razz_writes_them(self):
        self.assertEqual(where.window("1:21-1:27"), (81.0, 87.0))
        self.assertEqual(where.window("01:21 to 1:27"), (81.0, 87.0))
        self.assertEqual(where.window("2:31"), (151.0, 152.0))
        with self.assertRaises(ValueError):
            where.window("1:27-1:21")

    def test_the_two_v6_notes_land_on_their_fight_shots(self):
        a = where.look(self.film, "1:21-1:27")["hits"][0]
        b = where.look(self.film, "2:31-2:35")["hits"][0]
        self.assertEqual((a["scene"], a["shot"]), ("tibet", "F1"))
        self.assertEqual((b["scene"], b["shot"]), ("legacy", "B2"))
        self.assertIn("गारतोक", a["words"])

    def test_a_shot_that_a_later_one_covers_is_not_on_screen(self):
        data = json.loads(json.dumps(ROUND1))
        data["scenes"][0]["shots"][1]["t1"] = round(87.4 - OFF["tibet"], 3)      # v6 leaves B running under C and F1
        (self.film / "project" / "build-data.json").write_text(json.dumps(data), encoding="utf-8")
        self.assertEqual([(h["shot"], h["t1"]) for h in where.look(self.film, "1:21-1:27")["hits"] if h["scene"] == "tibet"], [("F1", 87.4)])

    def test_code_that_cannot_be_found_is_said_so(self):
        (self.film / "scenes.mjs").write_text('export * from "somewhere";\n', encoding="utf-8")
        run = subprocess.run([sys.executable, "-I", "-X", "utf8", str(ROOT / "scripts" / "where.py"), str(self.film), "1:15"], capture_output=True, text=True, encoding="utf-8")
        self.assertIn("scenes.mjs (the shot's line was not found)", run.stdout)

    def test_it_names_the_code_of_the_shot(self):
        h = where.look(self.film, "1:15-1:16")["hits"][0]
        self.assertEqual(h["shot"], "B")
        self.assertTrue(h["file"].endswith("scenes.mjs") and h["lines"], h)


class Note(Base):
    def setUp(self):
        super().setUp()
        self.root = self.tmp / "root"
        shutil.copytree(ROOT / "prompts", self.root / "prompts", ignore=shutil.ignore_patterns("refs"))

    def test_a_note_makes_a_ledger_entry_a_rule_a_red_test_and_a_row(self):
        r = note.make(self.film, "all fights on the map, nothing outside of it", "1:21-1:27", root=self.root, today="2026-12-08")
        entry = ledger.load(self.root)[-1]
        self.assertEqual((entry["id"], entry["prompts_file"], entry["enforce"]), (r["id"], "battles/maps-and-battles.md", ["open"]))
        self.assertIn(f"**{r['id']}**", (self.root / "prompts" / "battles" / "maps-and-battles.md").read_text(encoding="utf-8"))
        self.assertIn("tibet F1", (self.film / "NOTES.md").read_text(encoding="utf-8"))
        run = subprocess.run([CFG["node"], r["test"]], capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
        (self.film / "project" / "compositions" / "tibet.html").write_text(HTML.replace("old fight", "on the map"), encoding="utf-8")
        run = subprocess.run([CFG["node"], r["test"]], capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)

    def test_the_second_note_gets_the_next_id_and_the_ledger_still_checks(self):
        a = note.make(self.film, "the title is too low", "1:15", root=self.root)
        b = note.make(self.film, "the drum is too loud", "1:15", root=self.root)
        self.assertEqual((a["prompts_file"], b["prompts_file"]), ("style/text-and-framing.md", "audio/sound.md"))
        self.assertEqual(int(b["id"][1:]), int(a["id"][1:]) + 1)
        self.assertEqual([p for p in ledger.check(self.root) if p.startswith("N")], [])


if __name__ == "__main__":
    unittest.main(verbosity=1)
