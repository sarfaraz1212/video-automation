"""Tests for interview_agent.py with a fake Claude. Run: python -I -X utf8 n8n/scripts/test_interview_agent.py"""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import interview_agent as ia


class FakeClaude:
    """Writes what the interviewer would: round files, then the spec. `plan` says how many question rounds it asks."""

    def __init__(self, plan=2):
        self.plan, self.calls = plan, []

    def __call__(self, prompt, *, cwd, resume=None, **kw):
        self.calls.append({"prompt": prompt, "resume": resume, "model": kw.get("model"), "effort": kw.get("effort")})
        d = Path(cwd) / "docs" / "interview"
        d.mkdir(parents=True, exist_ok=True)
        if prompt.startswith("Razz confirmed"):
            (Path(cwd) / "docs" / "SPEC.md").write_text("## The film\nZorawar crosses the passes.\n", encoding="utf-8")
            return {"session_id": resume}
        n = len(list(d.glob("round-[0-9][0-9].json"))) + 1
        body = {"questions": [], "done": True} if n > self.plan else \
            {"questions": [{"n": 1, "title": "Hook", "question": "Open on the snow?", "recommended": "Yes, the snow"}], "done": False}
        (d / f"round-{n:02d}.json").write_text(json.dumps(body), encoding="utf-8")
        return {"session_id": resume or "sess-1"}


class Interview(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.run_dir = Path(self.tmp.name) / "runs" / "r1"
        (self.run_dir / "research").mkdir(parents=True)
        (self.run_dir / "brief.json").write_text(json.dumps({"run_id": "r1", "topic": "Zorawar Singh", "length_s": 120}), encoding="utf-8")
        (self.run_dir / "research" / "dossier.json").write_text(json.dumps({"conflicts": []}), encoding="utf-8")
        self.patches = [mock.patch.object(ia.vp, "PIPE", Path(self.tmp.name)),
                        mock.patch.dict(os.environ, {"VP_DB": str(Path(self.tmp.name) / "runs.db")})]
        for p in self.patches:
            p.start()
        self.fake = FakeClaude()
        self.claude = mock.patch.object(ia.claude_cli, "run", self.fake)
        self.claude.start()

    def tearDown(self):
        self.claude.stop()
        for p in self.patches:
            p.stop()
        self.tmp.cleanup()

    def answer(self, n, answers):
        (ia.folder(self.run_dir) / f"round-{n:02d}.answers.json").write_text(json.dumps({"answers": answers}), encoding="utf-8")

    def test_rounds_wait_for_answers_then_the_spec_is_written(self):
        with self.assertRaises(ia.Waiting):
            ia.run("r1")                                 # round 1 asked, then the run waits
        self.assertTrue(ia.waiting_for_answers(self.run_dir))
        self.assertEqual(self.fake.calls[0]["model"], "claude-opus-5-6")
        self.assertEqual(self.fake.calls[0]["effort"], "high")
        self.assertIsNone(self.fake.calls[0]["resume"])
        self.assertIn("Zorawar Singh", self.fake.calls[0]["prompt"])
        self.assertNotIn("{{", self.fake.calls[0]["prompt"])
        with self.assertRaises(ia.Waiting):
            ia.run("r1")                                 # no answers yet: no Claude call
        self.assertEqual(len(self.fake.calls), 1)
        self.answer(1, {"1": ""})
        with self.assertRaises(ia.Waiting):
            ia.run("r1")                                 # round 2 asked
        self.assertEqual(self.fake.calls[1]["resume"], "sess-1")
        self.assertIn("Q1: yes (accepted: Yes, the snow)", self.fake.calls[1]["prompt"])
        self.answer(2, {"1": "No, open on the fort"})
        got = ia.run("r1")                               # done round, then the spec in the same session
        self.assertEqual(got["status"], "spec written")
        self.assertIn("Q1: No, open on the fort", self.fake.calls[2]["prompt"])
        self.assertIn("write the spec now", self.fake.calls[3]["prompt"])
        self.assertEqual(self.fake.calls[3]["resume"], "sess-1")
        self.assertFalse(ia.waiting_for_answers(self.run_dir))
        self.assertEqual(ia.run("r1")["status"], "already written")
        self.assertEqual(len(self.fake.calls), 4)

    def test_unpicked_facts_come_first_and_cost_no_claude_call(self):
        (self.run_dir / "research" / "dossier.json").write_text(json.dumps({"conflicts": [{"id": "c1", "video": "a", "source": "b"}]}), encoding="utf-8")
        with self.assertRaises(ia.Waiting):
            ia.run("r1")
        self.assertEqual(self.fake.calls, [])

    def test_a_run_whose_script_exists_skips_the_interview(self):
        (self.run_dir / "script").mkdir()
        (self.run_dir / "script" / "narration.txt").write_text("x", encoding="utf-8")
        self.assertIn("skipped", ia.run("r1")["status"])
        self.assertEqual(self.fake.calls, [])

    def test_a_round_claude_did_not_write_stops_the_run(self):
        self.claude.stop()
        with mock.patch.object(ia.claude_cli, "run", lambda *a, **k: {"session_id": "s"}), self.assertRaises(RuntimeError):
            ia.run("r1")
        self.claude.start()


if __name__ == "__main__":
    unittest.main()
