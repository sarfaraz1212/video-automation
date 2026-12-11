"""Tests for script_agent.py (pure parts + a fake Claude). Run: python -I -X utf8 scripts/test_script_agent.py"""
import json, os, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import script_agent as sa

BRIEF = {"run_id": "r1", "topic": "Zorawar Singh", "references": ["https://a"], "length_s": 120, "platform": "YouTube Shorts",
         "ratio": "9:16", "voice": "omnivoice", "warnings": []}


FAKE = "\n".join([
    "import pathlib",
    "p = pathlib.Path('script'); p.mkdir(exist_ok=True)",
    "para = ' '.join([chr(0x936) + chr(0x92c) + chr(0x94d) + chr(0x926)] * 84)   # 252 words: 120 s at the scratch voice's 2.1 words a second",
    "br = chr(60) + 'break time=' + chr(34) + '1.5s' + chr(34) + ' /' + chr(62)",
    "nl = chr(10)",
    "(p / 'narration.txt').write_text(para + ' ' + br + nl + nl + para + ' ' + br + nl + nl + para, encoding='utf-8')",
    "(p / 'script.md').write_text('# script', encoding='utf-8')",
    "print('{}')",
])


class Pure(unittest.TestCase):
    def test_target_words(self):
        self.assertEqual(sa.target_words(120), 294)
        self.assertEqual(sa.target_words(None), 0)

    def test_prompt_has_what_the_agent_needs(self):
        p = sa.build_prompt(BRIEF, Path("E:/x/run"), Path("E:/prompts"))
        for s in ("Zorawar Singh", "120", "294", "research/DOSSIER.md", "script/narration.txt", "script/script.md",
                  "story/script.md", "story/respect.md", "audio/voice.md", "कहते हैं", "break time"):
            self.assertIn(s, p)

    def test_the_spec_from_the_interview_reaches_the_writer(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertNotIn("THE USER'S SPEC", sa.build_prompt(BRIEF, Path(d), Path("E:/prompts")))
            (Path(d) / "docs").mkdir()
            (Path(d) / "docs" / "SPEC.md").write_text("## Moments, in order\n1. The snow pass at dawn.", encoding="utf-8")
            self.assertIn("1. The snow pass at dawn.", sa.build_prompt(BRIEF, Path(d), Path("E:/prompts")))

    def test_prompt_lists_every_md_file_in_the_prompts_folder(self):
        with tempfile.TemporaryDirectory() as d:
            pr = Path(d) / "prompts"
            for rel in ("INDEX.md", "story/script.md", "animals/animals.md", "weapons/weapons.md", "process/licensing.md"):
                (pr / rel).parent.mkdir(parents=True, exist_ok=True); (pr / rel).write_text("x", encoding="utf-8")
            p = sa.build_prompt(BRIEF, Path("E:/x/run"), pr)
            for rel in ("INDEX.md", "animals/animals.md", "weapons/weapons.md", "process/licensing.md"):
                self.assertIn(rel, p)
            self.assertIn("INDEX.md", p.split("story/script.md")[0])   # the index is read first

    def test_prompt_uses_the_nalwa_and_akali_script_rules(self):
        with tempfile.TemporaryDirectory() as d:
            films = Path(d)
            (films / "hari-singh-nalwa").mkdir(); (films / "hari-singh-nalwa" / "hari-singh-nalwa-SCRIPT.md").write_text("x", encoding="utf-8")
            (films / "akali-phula-singh").mkdir(); (films / "akali-phula-singh" / "SCRIPT-akali-v8-approved.md").write_text("x", encoding="utf-8")
            old = os.environ.get("VP_FILM_NOTES_DIR"); os.environ["VP_FILM_NOTES_DIR"] = str(films)
            try:
                p = sa.build_prompt(BRIEF, Path("E:/x/run"), Path("E:/prompts"))
            finally:
                if old is None: os.environ.pop("VP_FILM_NOTES_DIR", None)
                else: os.environ["VP_FILM_NOTES_DIR"] = old
        for s in ("three hook", "⚠", "Hinglish", "Devanagari", "nNN_beat", "conquered Afghanistan", "hari-singh-nalwa-SCRIPT.md",
                  "SCRIPT-akali-v8-approved.md"):
            self.assertIn(s, p)

    def test_example_scripts_are_named_by_full_path_and_readable(self):
        with tempfile.TemporaryDirectory() as d:
            films = Path(d)
            (films / "hari-singh-nalwa").mkdir(); (films / "hari-singh-nalwa" / "hari-singh-nalwa-SCRIPT.md").write_text("x", encoding="utf-8")
            (films / "akali-phula-singh").mkdir(); (films / "akali-phula-singh" / "SCRIPT-akali-v8-approved.md").write_text("x", encoding="utf-8")
            old = os.environ.get("VP_FILM_NOTES_DIR"); os.environ["VP_FILM_NOTES_DIR"] = str(films)
            try:
                p = sa.build_prompt(BRIEF, Path("E:/x/run"), Path("E:/prompts"))
                self.assertIn((films / "hari-singh-nalwa" / "hari-singh-nalwa-SCRIPT.md").as_posix(), p)
                self.assertIn((films / "akali-phula-singh" / "SCRIPT-akali-v8-approved.md").as_posix(), p)
                self.assertEqual(sa.read_dirs(Path("E:/prompts")), [Path("E:/prompts"), films])   # the agent may read both
                os.environ["VP_FILM_NOTES_DIR"] = str(films / "missing")
                self.assertEqual(sa.read_dirs(Path("E:/prompts")), [Path("E:/prompts")])         # a missing folder is skipped, no crash
                sa.build_prompt(BRIEF, Path("E:/x/run"), Path("E:/prompts"))
            finally:
                if old is None: os.environ.pop("VP_FILM_NOTES_DIR", None)
                else: os.environ["VP_FILM_NOTES_DIR"] = old

    def test_prompt_gives_the_writer_the_database_tool(self):
        p = sa.build_prompt(BRIEF, Path("E:/x/run"), Path("E:/prompts"))
        tool = sa.db_tool_command()
        self.assertIn(tool, p)
        for s in ("research_db.py", "sources r1", "facts r1", "search"):
            self.assertIn(s, p)

    def test_writer_may_run_only_the_database_tool_besides_read_write(self):
        tools = sa.allowed_tools()
        self.assertIn("Read", tools); self.assertIn("Write", tools)
        self.assertIn(f"Bash({sa.db_tool_command()}:*)", tools)
        self.assertNotIn("Bash,", tools + ","); self.assertNotIn("Bash(python:*)", tools)

    def test_validate_ok(self):
        para = " ".join(["शब्द"] * 98)
        text = f'{para} <break time="1.5s" />\n\n{para} <break time="1.5s" />\n\n{para}'
        ok, problems, words = sa.validate_narration(text, 120)
        self.assertTrue(ok, problems); self.assertEqual(words, 294)

    def test_validate_catches_problems(self):
        ok, problems, _ = sa.validate_narration("hello world only english", 120)
        self.assertFalse(ok); self.assertTrue(any("Devanagari" in p for p in problems)); self.assertTrue(any("words" in p for p in problems))
        ok, problems, _ = sa.validate_narration("", 120)
        self.assertFalse(ok)

    def test_clean_for_voice_removes_tags_and_headings(self):
        t = sa.plain_text('# शीर्षक\n\nनमस्ते दुनिया <break time="1.5s" />\n\nदूसरा')
        self.assertEqual(t, "नमस्ते दुनिया\n\nदूसरा")


class WithFakeClaude(unittest.TestCase):
    def test_run_writes_files_and_database(self):
        import base64, subprocess
        with tempfile.TemporaryDirectory() as d:
            here = Path(__file__).resolve().parent
            env = {**os.environ, "VP_PIPELINE_DIR": d}
            fields = {"about": "Zorawar Singh", "length": 120, "platform": "Square - 1:1 (1080x1080)", "voice": "OmniVoice"}
            r = subprocess.run([sys.executable, "-X", "utf8", str(here / "save_brief.py"), base64.b64encode(json.dumps(fields).encode()).decode()],
                               capture_output=True, env=env, encoding="utf-8")
            run_id = json.loads(r.stdout)["run_id"]
            (Path(d) / "runs" / run_id / "research").mkdir()
            (Path(d) / "runs" / run_id / "research" / "DOSSIER.md").write_text("# dossier", encoding="utf-8")
            fake = Path(d) / "fakeclaude.py"   # stands in for the Claude CLI: writes the two files it was asked for
            fake.write_text(FAKE, encoding="utf-8")
            env2 = {**env, "VP_CLAUDE_CMD": f'"{sys.executable}" "{fake}"'}
            r = subprocess.run([sys.executable, "-X", "utf8", str(here / "script_agent.py"), run_id], capture_output=True, env=env2, encoding="utf-8")
            self.assertEqual(r.returncode, 0, r.stderr)
            out = json.loads(r.stdout)
            self.assertEqual(out["status"], "draft ready"); self.assertEqual(out["words"], 252)
            import db
            con = db.connect(Path(d) / "runs.db")
            self.assertEqual(db.get_run(con, run_id)["stage"], "script drafted")
            self.assertEqual(sorted(a["kind"] for a in db.get_artifacts(con, run_id)), ["narration", "script"])
            con.close()

    def test_facts_that_disagree_stop_the_run_until_the_user_picks(self):
        import base64, subprocess
        import fact_picks
        with tempfile.TemporaryDirectory() as d:
            here = Path(__file__).resolve().parent
            env = {**os.environ, "VP_PIPELINE_DIR": d}
            fields = {"about": "Panj Pyare", "length": 170, "platform": "YouTube Shorts", "voice": "OmniVoice"}
            r = subprocess.run([sys.executable, "-X", "utf8", str(here / "save_brief.py"), base64.b64encode(json.dumps(fields).encode()).decode()],
                               capture_output=True, env=env, encoding="utf-8")
            run_id = json.loads(r.stdout)["run_id"]
            research = Path(d) / "runs" / run_id / "research"
            research.mkdir()
            (research / "DOSSIER.md").write_text("# dossier", encoding="utf-8")
            (research / "dossier.json").write_text(json.dumps({"conflicts": [{"id": "c1", "video": "a", "source": "b", "pick": None}]}), encoding="utf-8")
            fake = Path(d) / "fakeclaude.py"
            fake.write_text(FAKE, encoding="utf-8")
            env2 = {**env, "VP_CLAUDE_CMD": f'"{sys.executable}" "{fake}"'}
            go = lambda: subprocess.run([sys.executable, "-X", "utf8", str(here / "script_agent.py"), run_id], capture_output=True, env=env2, encoding="utf-8")
            r = go()
            self.assertEqual((r.returncode, json.loads(r.stdout)["status"]), (3, "waiting for fact picks"))   # n8n stops: the video agent never approves
            self.assertFalse((Path(d) / "runs" / run_id / "script" / "narration.txt").exists())
            fact_picks.pick(Path(d) / "runs" / run_id, {"c1": "source"})
            r = go()
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertIn("- USE: b\n  - NOT: a", (research / "DOSSIER.md").read_text(encoding="utf-8"))


class ShortsRules(unittest.TestCase):
    def test_the_target_depends_on_the_voice(self):
        self.assertEqual(sa.target_words(120, "elevenlabs"), 294)
        self.assertEqual(sa.target_words(120, "scratch"), 252)
        self.assertIn("2.1 words a second", sa.build_prompt({**BRIEF, "voice": "scratch"}, Path("E:/x/run"), Path("E:/prompts")))

    def test_the_length_is_a_ceiling_shorter_is_fine(self):
        text = lambda n: " ".join(["शब्द"] * n)
        self.assertTrue(sa.validate_narration(text(294), 120)[0])          # exactly the ceiling
        self.assertTrue(sa.validate_narration(text(150), 120)[0])          # half of it is still fine
        self.assertFalse(sa.validate_narration(text(146), 120)[0])         # under half is too thin
        ok, problems, _ = sa.validate_narration(text(295), 120)
        self.assertFalse(ok); self.assertIn("at most 294", problems[0])     # one word over the ceiling is refused
        self.assertIn("at most 120 seconds", sa.build_prompt(BRIEF, Path("E:/x/run"), Path("E:/prompts")))
        self.assertFalse(sa.validate_narration(text(294), 120, "scratch")[0])   # the draft that ran 202 s instead of 179

    def test_warnings_from_the_tension_rules(self):
        hook = "जिसका क़िला छूट गया, उसने बादशाह को कैसा ख़त लिखा?"
        body = ["आनंदपुर साहिब गुरु जी का गढ़ था।", "सरसा नदी के किनारे हमला हो गया।"]
        good = "\n\n".join([hook] + body + ["वो ख़त आज भी पढ़ा जाता है।"])
        self.assertEqual(sa.script_warnings(good, "## 7. Promise and payoff\n..."), [])
        flat = "\n\n".join(["आनंदपुर साहिब गुरु जी का गढ़ था।"] + body)
        self.assertTrue(any("question" in w for w in sa.script_warnings(flat)))
        recap = "\n\n".join([hook] + body + ["आनंदपुर साहिब गुरु जी का गढ़ था और सरसा नदी के किनारे हमला हो गया।"])
        self.assertTrue(any("recap" in w for w in sa.script_warnings(recap)))
        self.assertTrue(any("Promise" in w for w in sa.script_warnings(good, "# script")))

    def test_the_users_video_is_the_backbone_of_the_prompt(self):
        with tempfile.TemporaryDirectory() as d:
            run = Path(d)
            self.assertNotIn("BACKBONE", sa.build_prompt(BRIEF, run, Path("E:/prompts")))
            (run / "research").mkdir()
            (run / "research" / "dossier.json").write_text(json.dumps({"video": {"files": ["transcripts/01-abc.md"], "claims": [
                {"claim": "a", "status": "confirmed"}, {"claim": "b", "status": "only in the video"}]}}), encoding="utf-8")
            p = sa.build_prompt(BRIEF, run, Path("E:/prompts"))
            self.assertIn("THE USER'S VIDEO IS THE BACKBONE", p)
            self.assertIn("research/transcripts/01-abc.md", p)
            self.assertIn("only in the video (1 of them)", p)


if __name__ == "__main__":
    unittest.main()
