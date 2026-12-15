"""Tests for storyboard.py (the shot-plan writer) and storyboard_eval.py (the consistency eval), with a stand-in for Claude.
Run from E:\\video automation: python -I -X utf8 scripts\\test_storyboard.py"""
import copy, json, os, shutil, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import storyboard as st
import storyboard_eval as ev

ROOT = Path(__file__).resolve().parent.parent
CFG = envcfg.load()
FIXTURE = ROOT / "kit" / "fixtures" / "zorawar"
BOARD = json.loads((ROOT / "agents" / "examples" / "storyboard-zorawar.json").read_text(encoding="utf-8"))

STANDIN = '''import sys, json, re, os
from pathlib import Path
prompt = sys.stdin.buffer.read().decode("utf-8")
home = Path(os.environ["SB_HOME"])
n = len(list(home.glob("prompt-*.txt"))) + 1
(home / f"prompt-{n}.txt").write_text(prompt, encoding="utf-8")
out = Path(re.search(r"Write `([^`]+storyboard\\.json)`|fix the storyboard at `([^`]+)`", prompt).group(0).split("`")[1])
src = home / f"answer-{n}.json"
if not src.exists():
    src = home / "answer-1.json"
out.write_text(src.read_text(encoding="utf-8"), encoding="utf-8")
if os.environ.get("SB_TOUCH"):
    Path(os.environ["SB_TOUCH"]).write_text("changed by the writer", encoding="utf-8")
print("DONE")
'''


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sbrun-", dir=CFG["env"]["TMP"]))
        self.film = self.tmp / "film"
        shutil.copytree(FIXTURE / "narration", self.film / "narration")
        shutil.copy2(FIXTURE / "film.json", self.film / "film.json")
        (self.tmp / "standin.py").write_text(STANDIN, encoding="utf-8")
        self.env = dict(os.environ, SB_HOME=str(self.tmp), VP_CLAUDE_CMD=f"\"{CFG['python']}\" -I -X utf8 \"{self.tmp / 'standin.py'}\"",
                        VP_CLAUDE_USAGE_LOG=str(self.tmp / "usage.jsonl"))

    def answer(self, sb, n=1):
        (self.tmp / f"answer-{n}.json").write_text(json.dumps(sb, ensure_ascii=False), encoding="utf-8")

    def prompts(self):
        return [p.read_text(encoding="utf-8") for p in sorted(self.tmp.glob("prompt-*.txt"))]


class Write(Base):
    def test_a_good_answer_takes_one_call(self):
        self.answer(BOARD)
        r = st.make(self.film, env=self.env)
        self.assertEqual(r["problems"], [])
        self.assertEqual(r["calls"], 1)
        self.assertTrue((self.film / "storyboard.json").is_file())

    def test_the_prompt_has_no_unfilled_placeholder_and_names_the_inputs(self):
        self.answer(BOARD)
        st.make(self.film, env=self.env, research=[FIXTURE / "film.json"])
        p = self.prompts()[0]
        self.assertNotIn("{{", p)
        self.assertIn("narration/words.json", p)
        self.assertIn("storyboard_check.py", p)
        self.assertIn("film.json", p)

    def test_the_users_notes_reach_the_planner_word_for_word(self):
        brief = self.film.parent / "brief.json"
        brief.write_text('{"topic": "show all 5 pyaare in the opening scene"}', encoding="utf-8")
        self.assertEqual(st.notes(brief), '"show all 5 pyaare in the opening scene"')
        self.assertEqual((st.notes(None), st.notes(self.film / "nope.json")), ("(none)", "(none)"))
        self.assertIn("show all 5 pyaare in the opening scene", st.build_prompt(self.film, self.film / "sb.json", brief=brief))

    def test_the_spec_leads_the_plan_prompt_only_when_there_is_one(self):
        self.assertNotIn("THE USER'S SPEC", st.build_prompt(self.film, self.film / "sb.json"))
        (self.film.parent / "docs").mkdir(exist_ok=True)
        (self.film.parent / "docs" / "SPEC.md").write_text("## Look\nThe Panj Pyare wear saffron.", encoding="utf-8")
        self.assertIn("The Panj Pyare wear saffron.", st.build_prompt(self.film, self.film / "sb.json"))

    def test_an_example_of_the_same_script_is_not_shown(self):
        self.answer(BOARD)
        st.make(self.film, env=self.env)
        p = self.prompts()[0]
        self.assertNotIn("storyboard-zorawar.json", p)
        self.assertIn("storyboard-akali.json", p)

    def test_problems_go_back_to_the_writer(self):
        bad = copy.deepcopy(BOARD)
        bad["scenes"][0]["shots"][0]["blocks"].append("laserCannon")
        self.answer(bad, 1)
        self.answer(BOARD, 2)
        r = st.make(self.film, env=self.env)
        self.assertEqual(r["calls"], 2)
        self.assertEqual(r["problems"], [])
        self.assertIn("laserCannon", self.prompts()[1])

    def test_after_the_last_round_the_problems_are_reported_not_hidden(self):
        bad = copy.deepcopy(BOARD)
        bad["scenes"][0]["shots"][0]["blocks"].append("laserCannon")
        self.answer(bad)
        r = st.make(self.film, env=self.env, rounds=2)
        self.assertEqual(r["calls"], 3)
        self.assertTrue(any("laserCannon" in x for x in r["problems"]))

    def test_a_film_with_no_timing_gets_a_draft_and_a_film_json(self):
        shutil.rmtree(self.film)
        (self.film / "narration").mkdir(parents=True)
        shutil.copy2(FIXTURE / "narration" / "lines.json", self.film / "narration" / "lines.json")
        sb = copy.deepcopy(BOARD)
        del sb["pauses"]
        self.answer(sb)
        r = st.make(self.film, env=self.env)
        words = json.loads((self.film / "narration" / "words.json").read_text(encoding="utf-8"))
        self.assertTrue(words["n01_hook"]["draft"])
        conf = json.loads((self.film / "film.json").read_text(encoding="utf-8"))
        self.assertEqual(conf["order"][0], "hook")
        self.assertTrue(conf["total"] > 100)
        self.assertEqual([p for p in r["problems"] if p.startswith("battle:")], [], "the pauses the battles need were fitted")

    def test_the_planner_gets_word_times_and_the_blocks_in_the_prompt(self):
        p = st.build_prompt(self.film, self.film / "sb.json")
        part = p[:p.index("# Output contract")]
        self.assertIn("- `n01_hook` (scene `hook`, starts at 0.00 s of the film", part)
        self.assertIn("भारत@0.06", part)
        self.assertIn("`denseRanks`", part)
        self.assertIn("Do not open `storyboard_check.py`", part)
        self.assertNotIn("{{", p)

    def test_with_no_word_times_yet_the_planner_is_sent_to_the_file(self):
        (self.film / "narration" / "words.json").unlink()
        self.assertEqual(st.words_table(self.film), "")
        self.assertIn("No word times yet: read input 3.", st.build_prompt(self.film, self.film / "sb.json"))


class Plan(Base):
    def test_every_plain_cut_inside_a_scene_is_listed_for_the_kit(self):
        st.apply_plan(self.film, copy.deepcopy(BOARD))
        cuts = json.loads((self.film / "film.json").read_text(encoding="utf-8"))["kitChecks"]["hardCuts"]
        planned = [(sc["id"], s["id"]) for sc in BOARD["scenes"] for s in sc["shots"][1:] if s["transition"]["kind"] == "cut"]
        self.assertEqual([(c["scene"], c["to"]) for c in cuts], planned)
        self.assertTrue(all(c["reason"] for c in cuts))


class Guard(Base):
    def test_a_writer_that_changes_shared_files_is_reported(self):
        shared = self.tmp / "shared"
        shared.mkdir()
        (shared / "rule.md").write_text("as it was", encoding="utf-8")
        self.env["SB_TOUCH"] = str(shared / "rule.md")
        self.answer(BOARD)
        r = st.make(self.film, env=self.env, protect=[shared])
        self.assertTrue(any("rule.md" in p and p.startswith("guard:") for p in r["problems"]), r["problems"])

    def test_the_prompt_forbids_other_plans(self):
        self.answer(BOARD)
        st.make(self.film, env=self.env)
        self.assertIn("Open no other storyboard", self.prompts()[0])


class Eval(Base):
    def test_two_equal_plans_agree(self):
        r = ev.compare(BOARD, copy.deepcopy(BOARD))
        self.assertEqual(r["kinds_share"], 1.0)
        self.assertTrue(r["modes_match"] and r["transitions_ok"] and r["pass"])

    def test_different_kinds_on_three_of_ten_lines_fails(self):
        b = copy.deepcopy(BOARD)
        for scene in b["scenes"][:3]:
            for s in scene["shots"]:
                s["kind"] = "board"
        r = ev.compare(BOARD, b)
        self.assertAlmostEqual(r["kinds_share"], 0.7, places=2)
        self.assertFalse(r["pass"])

    def test_a_battle_fought_another_way_fails(self):
        b = copy.deepcopy(BOARD)
        next(x for x in b["battles"] if x["id"] == "chushul")["mode"] = "ground"
        r = ev.compare(BOARD, b)
        self.assertFalse(r["modes_match"])
        self.assertIn("legacy", " ".join(r["differences"]))

    def test_a_missing_transition_fails(self):
        b = copy.deepcopy(BOARD)
        del b["scenes"][1]["shots"][2]["transition"]
        self.assertFalse(ev.compare(BOARD, b)["transitions_ok"])

    def test_the_run_writes_a_report(self):
        self.answer(BOARD)
        r = ev.run(self.film, self.tmp / "eval", env=self.env)
        self.assertTrue(r["pass"], r)
        report = (self.tmp / "eval" / "CONSISTENCY.md").read_text(encoding="utf-8")
        self.assertIn("PASS", report)


if __name__ == "__main__":
    unittest.main(verbosity=1)
