"""Tests for claude_cli.py, the only code that starts Claude. Run from E:\\video automation: python -I -X utf8 scripts\\test_claude_cli.py"""
import json
import os
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import claude_cli as cc

CFG = {"claude": "C:/tools/claude.exe", "claude_model": "claude-sonnet-5-5", "vision_model": "claude-sonnet-5-5", "claude_effort": "high"}


class Settings(unittest.TestCase):
    def test_one_call_can_ask_for_its_own_effort_but_the_environment_wins(self):
        self.assertEqual(cc.effort_for(env={}, cfg=CFG, effort="max"), "max")
        self.assertEqual(cc.effort_for(env={"VP_CLAUDE_EFFORT": "low"}, cfg=CFG, effort="max"), "low")

    def test_models_and_effort_come_from_env_json(self):
        self.assertEqual(cc.model_for("writer", env={}, cfg=CFG), "claude-sonnet-5-5")
        self.assertEqual(cc.model_for("vision", env={}, cfg=CFG), "claude-sonnet-5-5")
        self.assertEqual(cc.effort_for(env={}, cfg=CFG), "high")

    def test_the_environment_overrides_env_json(self):
        env = {"VP_CLAUDE_MODEL": "claude-opus-5-5", "VP_VISION_MODEL": "claude-opus-5-5", "VP_CLAUDE_EFFORT": "max"}
        self.assertEqual(cc.model_for("writer", env=env, cfg=CFG), "claude-opus-5-5")
        self.assertEqual(cc.model_for("vision", env=env, cfg=CFG), "claude-opus-5-5")
        self.assertEqual(cc.effort_for(env=env, cfg=CFG), "max")
        self.assertEqual(cc.model_for("vision", env={"VP_CLAUDE_MODEL": "x"}, cfg=CFG), "claude-sonnet-5-5", "the writer's override does not move the vision model")

    def test_the_old_claude_model_variable_still_sets_the_writer(self):
        self.assertEqual(cc.model_for("writer", env={"CLAUDE_MODEL": "opus"}, cfg=CFG), "opus")

    def test_a_model_asked_for_one_call_beats_env_json_but_not_the_environment(self):
        self.assertEqual(cc.model_for("vision", env={}, cfg=CFG, model="claude-opus-5-5"), "claude-opus-5-5")
        self.assertEqual(cc.model_for("vision", env={"VP_VISION_MODEL": "claude-haiku-5-5"}, cfg=CFG, model="claude-opus-5-5"), "claude-haiku-5-5", "VP_VISION_MODEL is the operator's last word")
        args, _ = cc.command("x", role="vision", model="claude-opus-5-5", env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertEqual(args[args.index("--model") + 1], "claude-opus-5-5")

    def test_a_missing_model_falls_back_to_the_default(self):
        self.assertEqual(cc.model_for("vision", env={}, cfg={}), cc.DEFAULT_VISION_MODEL)
        self.assertEqual(cc.effort_for(env={}, cfg={}), cc.DEFAULT_EFFORT)


class Command(unittest.TestCase):
    def test_a_long_prompt_goes_on_stdin_not_on_the_command_line(self):
        big = "x" * 40000    # Windows: WinError 206 above ~32k characters
        args, stdin = cc.command(big, env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertEqual(stdin, big)
        self.assertNotIn(big, args)
        self.assertEqual(args[args.index("-p") + 1], "--model")

    def test_the_real_command_sets_model_effort_json_tools_and_dirs(self):
        args, stdin = cc.command("look at it", role="vision", tools=["Read"], add_dirs=["E:/a", "E:/b"], env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertEqual(args[0], "C:/tools/claude.exe")
        self.assertIsNone(stdin)
        self.assertEqual(args[args.index("-p") + 1], "look at it")
        self.assertEqual(args[args.index("--model") + 1], "claude-sonnet-5-5")
        self.assertEqual(args[args.index("--effort") + 1], "high")
        self.assertEqual(args[args.index("--output-format") + 1], "json")
        self.assertEqual(args[args.index("--allowedTools") + 1], "Read")
        self.assertEqual([args[i + 1] for i, a in enumerate(args) if a == "--add-dir"], ["E:/a", "E:/b"])
        self.assertNotIn("--permission-mode", args)

    def test_a_writer_may_edit_when_asked(self):
        args, _ = cc.command("write", role="writer", tools=["Read", "Write", "Edit"], permission_mode="acceptEdits", env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertEqual(args[args.index("--allowedTools") + 1], "Read,Write,Edit")
        self.assertEqual(args[args.index("--permission-mode") + 1], "acceptEdits")

    def test_no_session_pays_for_connectors_it_never_uses(self):
        args, _ = cc.command("write", role="writer", tools=["Read", "Write"], env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertIn("--strict-mcp-config", args)
        self.assertNotIn("--mcp-config", args)
        self.assertIn("--disable-slash-commands", args)

    def test_only_the_tools_a_session_may_use_are_described_to_it(self):
        args, _ = cc.command("x", role="vision", tools=["Read"], env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertEqual(args[args.index("--tools") + 1], "Read")
        self.assertEqual(args[args.index("--setting-sources") + 1], "project")     # the operator's plugins and hooks stay out
        args, _ = cc.command("x", role="writer", tools=["Read", "Grep", 'Bash("C:/n.exe" "E:/a,b/build.mjs":*)', "Bash(node --test:*)"], env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertEqual(args[args.index("--tools") + 1], "Read,Grep,Bash")
        args, _ = cc.command("x", role="writer", tools=["Read,Write,Glob,Bash(py db.py:*)"], permission_mode="acceptEdits", env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertEqual(args[args.index("--tools") + 1], "Read,Write,Glob,Bash,Edit")

    def test_a_session_that_asks_for_a_skill_keeps_the_skills(self):
        args, _ = cc.command("write", role="writer", tools=["Read,Skill,Write"], env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertNotIn("--disable-slash-commands", args)
        self.assertIn("--strict-mcp-config", args)

    def test_the_stand_in_gets_the_prompt_on_stdin_and_no_flags(self):
        args, stdin = cc.command("hello", role="vision", tools=["Read"], env={"VP_CLAUDE_CMD": '"C:/py/python.exe" "E:/fake claude.py"'}, cfg=CFG)
        self.assertEqual(args, ["C:/py/python.exe", "E:/fake claude.py"])
        self.assertEqual(stdin, "hello")

    def test_the_cli_is_found_on_path_when_env_json_does_not_name_it(self):
        with self.assertRaises(RuntimeError):
            cc.command("x", role="writer", tools=["Read"], env={"PATH": ""}, cfg={}, which=lambda n: None, home=Path("Z:/nowhere"))


class Parse(unittest.TestCase):
    def test_the_json_result_gives_text_usage_and_cost(self):
        out = json.dumps({"type": "result", "is_error": False, "result": "pass", "total_cost_usd": 0.0421, "usage": {"input_tokens": 1200, "output_tokens": 80}})
        p = cc.parse(out)
        self.assertEqual(p["text"], "pass")
        self.assertEqual(p["cost"], 0.0421)
        self.assertEqual(p["usage"]["output_tokens"], 80)

    def test_a_resumed_session_carries_on_and_its_id_comes_back(self):
        args, _ = cc.command("answers", resume="sess-1", env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertEqual(args[args.index("--resume") + 1], "sess-1")
        fresh, _ = cc.command("first", env={}, cfg=CFG, which=lambda n: None, home=Path("Z:/nowhere"))
        self.assertNotIn("--resume", fresh)
        self.assertEqual(cc.parse(json.dumps({"type": "result", "result": "ok", "session_id": "sess-2"}))["session_id"], "sess-2")
        self.assertIsNone(cc.parse("plain")["session_id"])

    def test_plain_text_is_the_text(self):
        p = cc.parse("just words\n")
        self.assertEqual(p["text"], "just words\n")
        self.assertIsNone(p["cost"])

    def test_an_error_result_raises(self):
        with self.assertRaises(RuntimeError) as e:
            cc.parse(json.dumps({"type": "result", "is_error": True, "result": "rate limited"}))
        self.assertIn("rate limited", str(e.exception))

    def test_the_usage_limit_is_its_own_error_and_says_when_it_resets(self):
        out = '{"api_error_status":429,"api_error":"usage_limit_reached","result":"You\'ve hit your 5-hour limit · resets 6:20pm (Asia/Kolkata)","type":"result"}'
        e = cc._limit(out)
        self.assertIsInstance(e, cc.LimitReached)
        self.assertIsInstance(e, RuntimeError)
        self.assertIn("usage limit reached: You've hit your 5-hour limit · resets 6:20pm (Asia/Kolkata)", str(e))
        self.assertIsNone(cc._limit("claude exited 1: something else broke"))


class Run(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp(prefix="cc-"))
        self.log = self.d / "logs" / "claude-usage.jsonl"

    def tearDown(self):
        shutil.rmtree(self.d, ignore_errors=True)

    def fake(self, body):
        p = self.d / "fake_claude.py"
        p.write_text(body, encoding="utf-8")
        return {"VP_CLAUDE_CMD": f'"{sys.executable}" "{p}"'}

    def test_a_run_returns_the_text_and_logs_one_usage_line(self):
        env = self.fake("import sys, json\nprompt = sys.stdin.read()\nprint(json.dumps({'type': 'result', 'is_error': False, 'result': 'echo:' + prompt, 'total_cost_usd': 0.5, 'usage': {'input_tokens': 10, 'output_tokens': 2}}))\n")
        r = cc.run("ping", role="vision", cwd=self.d, env=env, cfg=CFG, usage_log=self.log, label="shot 4")
        self.assertEqual(r["text"], "echo:ping")
        self.assertEqual(r["cost"], 0.5)
        lines = [json.loads(x) for x in self.log.read_text(encoding="utf-8").splitlines()]
        self.assertEqual(len(lines), 1)
        self.assertEqual((lines[0]["role"], lines[0]["label"], lines[0]["model"], lines[0]["effort"]), ("vision", "shot 4", "claude-sonnet-5-5", "high"))
        self.assertEqual(lines[0]["total_cost_usd"], 0.5)
        self.assertEqual(lines[0]["usage"]["input_tokens"], 10)
        self.assertTrue(lines[0]["ok"])

    def test_only_one_claude_session_runs_at_a_time_the_next_waits(self):
        import threading
        spans = self.d / "spans.txt"
        env = self.fake(f"import json, time\nt0 = time.time(); time.sleep(1.0)\nopen({str(spans)!r}, 'a').write(f'{{t0}} {{time.time()}}\\n')\n"
                        "print(json.dumps({'type': 'result', 'is_error': False, 'result': 'ok', 'total_cost_usd': 0, 'usage': {}}))\n")
        os.environ["VP_CLAUDE_WAIT_S"] = "0.1"
        try:
            calls = [threading.Thread(target=cc.run, args=("x",), kwargs=dict(cwd=self.d, env=env, cfg=CFG, usage_log=self.log)) for _ in range(3)]
            for t in calls:
                t.start()
            for t in calls:
                t.join()
        finally:
            os.environ.pop("VP_CLAUDE_WAIT_S")
        runs = sorted(tuple(map(float, ln.split())) for ln in spans.read_text().splitlines())
        self.assertEqual(len(runs), 3)
        for (_, end), (start, _) in zip(runs, runs[1:]):
            self.assertGreaterEqual(start, end, "a session started while another was running")
        self.assertFalse((self.d / "waiting-for-claude.txt").exists(), "the waiting note goes once the session starts")

    def test_the_model_of_a_call_is_what_the_usage_log_records(self):
        env = self.fake("import json\nprint(json.dumps({'type': 'result', 'is_error': False, 'result': 'ok', 'total_cost_usd': 0.1, 'usage': {}}))\n")
        cc.run("ping", role="vision", cwd=self.d, env=env, cfg=CFG, usage_log=self.log, model="claude-opus-5-5")
        self.assertEqual(json.loads(self.log.read_text(encoding="utf-8").splitlines()[0])["model"], "claude-opus-5-5")

    def test_a_failing_run_raises_and_is_logged_too(self):
        env = self.fake("import sys\nsys.stderr.write('boom')\nsys.exit(3)\n")
        with self.assertRaises(RuntimeError) as e:
            cc.run("x", role="writer", cwd=self.d, env=env, cfg=CFG, usage_log=self.log)
        self.assertIn("boom", str(e.exception))
        self.assertFalse(json.loads(self.log.read_text(encoding="utf-8").splitlines()[-1])["ok"])

    def test_a_run_that_takes_too_long_raises(self):
        env = self.fake("import time\ntime.sleep(5)\n")
        with self.assertRaises(RuntimeError) as e:
            cc.run("x", role="writer", cwd=self.d, env=env, cfg=CFG, usage_log=self.log, timeout=1)
        self.assertIn("timed out", str(e.exception))

    def test_the_usage_log_goes_to_logs_under_the_project_by_default(self):
        self.assertEqual(cc.usage_log_path({}), cc.ROOT / "logs" / "claude-usage.jsonl")
        self.assertEqual(cc.usage_log_path({"VP_CLAUDE_USAGE_LOG": "E:/x/u.jsonl"}), Path("E:/x/u.jsonl"))

    def test_total_cost_adds_up_the_log(self):
        self.log.parent.mkdir(parents=True)
        self.log.write_text('{"label": "a", "total_cost_usd": 0.1}\n{"label": "b", "total_cost_usd": 0.25}\n{"label": "a", "total_cost_usd": 0.05}\n', encoding="utf-8")
        self.assertAlmostEqual(cc.total_cost(self.log), 0.4)
        self.assertAlmostEqual(cc.total_cost(self.log, label_prefix="a"), 0.15)

    def test_a_resumed_session_logs_only_what_this_round_cost(self):
        n = self.d / "n.txt"
        env = self.fake(f"import json, pathlib\np = pathlib.Path({str(n)!r}); k = int(p.read_text()) + 1 if p.exists() else 1; p.write_text(str(k))\n"
                        "print(json.dumps({'type': 'result', 'is_error': False, 'result': 'ok', 'session_id': 's1', 'total_cost_usd': [0.64, 0.94][k - 1], 'usage': {}}))\n")
        first = cc.run("round 1", cwd=self.d, env=env, cfg=CFG, usage_log=self.log)
        second = cc.run("round 2", cwd=self.d, env=env, cfg=CFG, usage_log=self.log, resume="s1")
        self.assertEqual(first["cost"], 0.64)
        self.assertAlmostEqual(second["cost"], 0.30)
        rows = [json.loads(x) for x in self.log.read_text(encoding="utf-8").splitlines()]
        self.assertAlmostEqual(rows[1]["total_cost_usd"], 0.30)
        self.assertEqual((rows[1]["session_cost_usd"], rows[1]["session_id"]), (0.94, "s1"))
        self.assertAlmostEqual(cc.total_cost(self.log), 0.94, msg="the log adds up to what the session really cost")

    def test_a_stand_in_with_no_log_of_its_own_writes_nothing(self):
        env = self.fake("import json\nprint(json.dumps({'type': 'result', 'is_error': False, 'result': 'ok', 'total_cost_usd': 0, 'usage': {}}))\n")
        old = cc.usage_log_path
        cc.usage_log_path = lambda env=None: self.log      # where the real log would be
        try:
            cc.run("x", cwd=self.d, env=env, cfg=CFG)
        finally:
            cc.usage_log_path = old
        self.assertFalse(self.log.exists(), "a test's stand-in call reached the real usage log")


if __name__ == "__main__":
    unittest.main()
