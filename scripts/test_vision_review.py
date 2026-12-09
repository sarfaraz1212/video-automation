"""Tests for vision_review.py with a stand-in for Claude (no real call). Run from E:\\video automation: python -I -X utf8 scripts\\test_vision_review.py"""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import vision_review as vr

ROOT = Path(__file__).resolve().parent.parent
CFG = {"claude": "C:/none/claude.exe", "claude_model": "claude-sonnet-5-5", "vision_model": "claude-sonnet-5-5", "claude_effort": "high"}

# A stand-in for the Claude CLI: reads the prompt on stdin, lists the frames and items it names, and answers with the verdicts the test asks for in FAKE_VERDICTS
# ("item=fail,other=unsure"; everything else passes). It records the prompt it saw in FAKE_PROMPT_OUT.
FAKE = r'''
import json, os, re, sys
prompt = sys.stdin.read()
if os.environ.get("FAKE_PROMPT_OUT"):
    open(os.environ["FAKE_PROMPT_OUT"], "w", encoding="utf-8").write(prompt)
frames = re.findall(r"^FRAME (\S+)", prompt, re.M)
items = re.findall(r"^ITEM (\S+)", prompt, re.M)
want = dict(x.split("=") for x in os.environ.get("FAKE_VERDICTS", "").split(",") if "=" in x)
res = [{"frame": f, "item": i, "verdict": want.get(i, "pass"), "note": "stand-in note for " + i, "region": "10,20,100,200" if want.get(i) == "fail" else "", "fix": "stand-in fix for " + i if want.get(i) == "fail" else ""} for f in frames for i in items]
text = os.environ.get("FAKE_RAW") or ("Here is my review.\n```json\n" + json.dumps({"results": res}, ensure_ascii=False) + "\n```\n")
print(json.dumps({"type": "result", "is_error": False, "result": text, "total_cost_usd": 0.07, "usage": {"input_tokens": 100, "output_tokens": 50}}))
'''


class Base(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp(prefix="vr-"))
        (self.d / "fake_claude.py").write_text(FAKE, encoding="utf-8")
        self.env = {"VP_CLAUDE_CMD": f'"{sys.executable}" "{self.d / "fake_claude.py"}"', "VP_CLAUDE_USAGE_LOG": str(self.d / "usage.jsonl")}
        self.frames = []
        for i, col in enumerate(["#204060", "#806040"]):
            p = self.d / f"shot{i}.png"
            Image.new("RGB", (1080, 1920), col).save(p)
            self.frames.append(p)
        self.ref = self.d / "ref.jpg"
        Image.new("RGB", (540, 960), "#c0a080").save(self.ref)
        self.ctx = {"film": "t-v1", "scene": "tibet", "shot": "C", "year": 1841, "kind": "campaign battle", "mode": "map",
                    "line_hi": "फिर लेह में ज़ोरावर सिंह", "line_en": "Then in Leh, Zorawar Singh", "plan": "the map stays up while the armies clash",
                    "frames": {"shot0.png": {"t": 83.5, "scene": "tibet", "shot": "C"}, "shot1.png": {"t": 85.0, "scene": "tibet", "shot": "C"}}}

    def tearDown(self):
        shutil.rmtree(self.d, ignore_errors=True)


class Items(unittest.TestCase):
    def test_every_item_has_its_parts_and_the_level_item_exists(self):
        items = vr.load_items()
        self.assertIn("level", items)
        self.assertIn("transition-smooth", items)
        for i, it in items.items():
            for k in ("question", "pass", "fail", "scope", "ledger"):
                self.assertIn(k, it, f"{i} has no {k}")
            self.assertIn(it["scope"], ("frame", "seam", "first"), i)

    def test_the_prop_item_is_asked_of_opus_because_sonnet_missed_the_flipped_blade_on_06_dec(self):
        items = vr.load_items()
        self.assertEqual(items["prop-reads-real"].get("model"), "claude-opus-5-5")
        self.assertEqual([i for i, it in items.items() if it.get("model")], ["prop-reads-real"], "only the item Sonnet missed gets its own model")

    def test_every_ledger_vision_entry_has_an_item_and_every_item_names_real_rules(self):
        items = vr.load_items()
        ledger = json.loads((ROOT / "prompts" / "notes-ledger.json").read_text(encoding="utf-8"))["entries"]
        ids = {e["id"] for e in ledger}
        for e in ledger:
            if "vision" in e["enforce"]:
                self.assertIn(e["where"]["vision"], items, f"{e['id']} names a vision item that does not exist")
        for i, it in items.items():
            for lid in it["ledger"]:
                self.assertIn(lid, ids, f"{i} names {lid}")

    def test_an_unknown_item_is_refused(self):
        with self.assertRaises(ValueError):
            vr.select_items(vr.load_items(), ["level", "no-such-item"])


class Prompt(Base):
    def test_the_prompt_names_the_frames_items_line_plan_and_references(self):
        items = vr.select_items(vr.load_items(), ["level", "on-the-map"])
        ctx = {**self.ctx, "frames": {"f01.png": {"t": 83.5, "scene": "tibet", "shot": "C"}, "f02.png": {"t": 85.0, "scene": "tibet", "shot": "C"}}}
        text = vr.build_prompt(items, ["f01.png", "f02.png"], ["r01.jpg"], ctx)
        for want in ("FRAME f01.png", "FRAME f02.png", "REFERENCE r01.jpg", "ITEM level", "ITEM on-the-map", "फिर लेह में ज़ोरावर सिंह", "Then in Leh, Zorawar Singh",
                     "the map stays up while the armies clash", "campaign battle", "1841", "83.5"):
            self.assertIn(want, text)
        self.assertNotRegex(text, r"\{[A-Z_]+\}", "no placeholder is left unfilled")

    def test_the_prompt_tells_the_model_it_never_sees_code_and_what_to_answer(self):
        text = vr.build_prompt(vr.select_items(vr.load_items(), ["level"]), ["f01.png"], [], {})
        self.assertIn("pass", text)
        self.assertIn("unsure", text)
        self.assertIn("JSON", text)


class Parse(unittest.TestCase):
    ITEMS = ["level", "on-the-map"]
    FRAMES = ["f01.png"]

    def results(self, raw):
        return vr.parse_review(raw, self.FRAMES, self.ITEMS)

    def test_fenced_json_inside_prose_is_read(self):
        raw = 'Sure.\n```json\n{"results": [{"frame": "f01.png", "item": "level", "verdict": "fail", "note": "flat", "region": "0,0,540,960", "fix": "add layers"}, {"frame": "f01.png", "item": "on-the-map", "verdict": "pass", "note": "", "region": "", "fix": ""}]}\n```'
        r = self.results(raw)
        self.assertEqual([(x["item"], x["verdict"]) for x in r], [("level", "fail"), ("on-the-map", "pass")])
        self.assertEqual(r[0]["fix"], "add layers")

    def test_a_missing_pair_is_unsure_not_silently_passed(self):
        raw = json.dumps({"results": [{"frame": "f01.png", "item": "level", "verdict": "pass", "note": "", "region": "", "fix": ""}]})
        r = self.results(raw)
        self.assertEqual(r[1]["verdict"], "unsure")
        self.assertIn("no answer", r[1]["note"])

    def test_a_wrong_verdict_word_is_unsure(self):
        raw = json.dumps({"results": [{"frame": "f01.png", "item": "level", "verdict": "maybe", "note": "x"}, {"frame": "f01.png", "item": "on-the-map", "verdict": "FAIL", "note": "y"}]})
        r = self.results(raw)
        self.assertEqual((r[0]["verdict"], r[1]["verdict"]), ("unsure", "fail"))

    def test_text_that_is_not_json_gives_unsure_for_every_pair(self):
        r = self.results("I cannot tell.")
        self.assertEqual({x["verdict"] for x in r}, {"unsure"})
        self.assertEqual(len(r), 2)

    def test_an_answer_about_a_frame_or_item_that_was_not_asked_is_dropped(self):
        raw = json.dumps({"results": [{"frame": "zzz.png", "item": "level", "verdict": "fail"}, {"frame": "f01.png", "item": "cannon-crew", "verdict": "fail"}]})
        self.assertEqual({x["verdict"] for x in self.results(raw)}, {"unsure"})


class Frames(Base):
    def test_make_frame_is_540_by_960_with_the_time_burned_in(self):
        out = self.d / "out.png"
        vr.make_frame(self.frames[0], out, "83.5 s")
        with Image.open(out) as im:
            im.load()
        self.assertEqual(im.size, (540, 960))
        plain = Image.new("RGB", (540, 960), "#204060")
        self.assertNotEqual(im.crop((0, 0, 200, 50)).tobytes(), plain.crop((0, 0, 200, 50)).tobytes(), "a label box is drawn")
        self.assertEqual(im.getpixel((300, 600)), plain.getpixel((300, 600)))

    def test_a_seam_strip_tiles_six_frames_three_by_two(self):
        six = [self.frames[i % 2] for i in range(6)]
        out = self.d / "strip.png"
        vr.seam_strip(six, out, [f"{t:.2f} s" for t in (1, 2, 3, 4, 5, 6)])
        with Image.open(out) as im:
            self.assertEqual(im.size, (1080, 1280))

    def test_a_seam_strip_needs_six_frames(self):
        with self.assertRaises(ValueError):
            vr.seam_strip(self.frames, self.d / "x.png", ["a", "b"])


class Review(Base):
    def run_review(self, verdicts="", **kw):
        env = {**self.env, "FAKE_VERDICTS": verdicts, "FAKE_PROMPT_OUT": str(self.d / "prompt.txt")}
        return vr.review(self.frames, ["level", "on-the-map"], self.ctx, [self.ref], env=env, cfg=CFG, out=self.d / "review.json", **kw)

    def test_a_review_returns_a_verdict_per_frame_and_item_with_cost(self):
        rv = self.run_review("level=fail")
        self.assertEqual(len(rv["results"]), 4)
        fails = [(x["frame"], x["item"]) for x in rv["results"] if x["verdict"] == "fail"]
        self.assertEqual(fails, [("shot0.png", "level"), ("shot1.png", "level")], "the model's frame names are mapped back to the caller's files")
        self.assertEqual(rv["cost"], 0.07)
        self.assertEqual(rv["items"], ["level", "on-the-map"])
        self.assertEqual(json.loads((self.d / "review.json").read_text(encoding="utf-8"))["results"], rv["results"])

    def used_models(self):
        return [json.loads(x)["model"] for x in (self.d / "usage.jsonl").read_text(encoding="utf-8").splitlines()]

    def test_items_without_their_own_model_share_one_call(self):
        self.run_review()
        self.assertEqual(self.used_models(), ["claude-sonnet-5-5"])

    def test_an_item_that_names_a_model_is_asked_in_its_own_call_and_the_rest_in_the_default_one(self):
        env = {**self.env, "FAKE_VERDICTS": "prop-reads-real=fail"}
        rv = vr.review(self.frames, ["level", "prop-reads-real"], self.ctx, [self.ref], env=env, cfg=CFG, out=self.d / "review.json")
        self.assertEqual(sorted(self.used_models()), ["claude-opus-5-5", "claude-sonnet-5-5"])
        self.assertEqual([(x["frame"], x["item"], x["verdict"]) for x in rv["results"]],
                         [("shot0.png", "level", "pass"), ("shot0.png", "prop-reads-real", "fail"), ("shot1.png", "level", "pass"), ("shot1.png", "prop-reads-real", "fail")],
                         "one list, frames then items, whichever call answered")
        self.assertAlmostEqual(rv["cost"], 0.14)
        self.assertEqual(rv["models"], ["claude-sonnet-5-5", "claude-opus-5-5"])

    def test_a_local_ollama_model_judges_when_asked_and_costs_nothing(self):
        import io
        sent = {}

        class Resp(io.BytesIO):
            __enter__ = lambda s: s
            __exit__ = lambda s, *a: None

        def fake(req, timeout=None):
            sent.update(json.loads(req.data), url=req.full_url)
            names = re.findall(r"FRAME (f\d+\.png)", sent["messages"][0]["content"])
            return Resp(json.dumps({"message": {"content": json.dumps({"results": [{"frame": n, "item": "level", "verdict": "fail", "note": "flat", "region": "", "fix": ""} for n in names]})}}).encode())
        old = vr.urllib.request.urlopen
        vr.urllib.request.urlopen = fake
        try:
            rv = vr.review(self.frames, ["level"], self.ctx, [self.ref], env={**self.env, "VP_VISION_OLLAMA": "qwen3-vl:8b"}, cfg=CFG)
        finally:
            vr.urllib.request.urlopen = old
        self.assertEqual((sent["model"], sent["url"]), ("qwen3-vl:8b", "http://localhost:11435/api/chat"))
        self.assertEqual(len(sent["messages"][0]["images"]), 3)          # the reference first, then the two frames
        self.assertEqual(([x["verdict"] for x in rv["results"]], rv["models"], rv["cost"]), (["fail", "fail"], ["ollama:qwen3-vl:8b"], None))

    def test_the_local_switch_means_the_research_model(self):
        self.assertIsNone(vr.local_model({}))
        self.assertIsNone(vr.local_model({"VP_VISION_OLLAMA": "0"}))
        self.assertEqual(vr.local_model({"VP_VISION_OLLAMA": "1"}), "qwen3.5-9b:q4_k_m")
        self.assertEqual(vr.local_model({"VP_VISION_OLLAMA": "1", "OLLAMA_MODEL": "gemma4:e2b"}), "gemma4:e2b")
        self.assertEqual(vr.local_model({"VP_VISION_OLLAMA": "qwen3-vl:8b"}), "qwen3-vl:8b")

    def test_the_operators_vision_model_beats_an_items_own_model(self):
        env = {**self.env, "VP_VISION_MODEL": "claude-haiku-5-5"}
        vr.review(self.frames, ["level", "prop-reads-real"], self.ctx, [self.ref], env=env, cfg=CFG)
        self.assertEqual(set(self.used_models()), {"claude-haiku-5-5"})

    def test_the_model_saw_the_frames_at_540_by_960_and_the_reference(self):
        self.run_review()
        prompt = (self.d / "prompt.txt").read_text(encoding="utf-8")
        self.assertIn("FRAME f01.png", prompt)
        self.assertIn("REFERENCE r01.jpg", prompt)
        self.assertIn("83.5 s", prompt)

    def test_the_session_folder_is_cleaned_up(self):
        before = set(p.name for p in Path(vr.session_root()).glob("vision-*")) if Path(vr.session_root()).exists() else set()
        self.run_review()
        after = set(p.name for p in Path(vr.session_root()).glob("vision-*"))
        self.assertEqual(after - before, set())

    def test_a_seam_item_gets_a_strip_not_single_frames(self):
        six = [self.frames[i % 2] for i in range(6)]
        env = {**self.env, "FAKE_PROMPT_OUT": str(self.d / "prompt.txt")}
        rv = vr.review(six, ["transition-smooth"], {**self.ctx, "frames": {}}, [], env=env, cfg=CFG, out=self.d / "seam.json", strip_labels=[f"{i} s" for i in range(6)])
        prompt = (self.d / "prompt.txt").read_text(encoding="utf-8")
        self.assertEqual(len(re.findall(r"^FRAME ", prompt, re.M)), 1)
        self.assertEqual(len(rv["results"]), 1)

    def test_a_failure_of_claude_is_an_error_not_a_pass(self):
        bad = {"VP_CLAUDE_CMD": f'"{sys.executable}" -c "import sys; sys.exit(2)"', "VP_CLAUDE_USAGE_LOG": str(self.d / "usage.jsonl")}
        with self.assertRaises(RuntimeError):
            vr.review(self.frames, ["level"], self.ctx, [], env=bad, cfg=CFG)


import re  # noqa: E402  (used by the seam test)


class Fixes(Base):
    def film(self):
        f = self.d / "film"
        f.mkdir()
        return f

    def row(self, item, verdict, scene="tibet", shot="C", t=83.5, note="flat background", fix="add two layers", ledger=None):
        return {"item": item, "verdict": verdict, "scene": scene, "shot": shot, "t": t, "note": note, "fix": fix, "ledger": ledger or ["L19"], "region": ""}

    def test_a_fail_makes_an_open_row_in_the_films_own_file(self):
        f = self.film()
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "fail")])
        md = (f / "review" / "FIXES-t-v1.md").read_text(encoding="utf-8")
        self.assertIn("1 open", md)
        for want in ("83.5", "tibet", "C", "flat background", "add two layers", "L19", "background-depth", "open"):
            self.assertIn(want, md)

    def test_passes_only_file_says_nothing_is_open(self):
        f = self.film()
        vr.update_fixes(f, "t-v1", [self.row("level", "pass")])
        md = (f / "review" / "FIXES-t-v1.md").read_text(encoding="utf-8")
        self.assertIn("0 open", md)
        self.assertIn("nothing to fix", md.lower())

    def test_a_later_pass_marks_the_row_fixed_and_it_stays_in_the_file(self):
        f = self.film()
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "fail")])
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "pass")])
        rows = json.loads((f / "review" / "fixes.json").read_text(encoding="utf-8"))["rows"]
        self.assertEqual([r["status"] for r in rows], ["fixed"])
        md = (f / "review" / "FIXES-t-v1.md").read_text(encoding="utf-8")
        self.assertIn("0 open", md)
        self.assertIn("fixed", md)

    def test_a_new_fail_is_added_and_the_old_ids_do_not_change(self):
        f = self.film()
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "fail")])
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "fail"), self.row("level", "fail", shot="D", ledger=[])])
        rows = json.loads((f / "review" / "fixes.json").read_text(encoding="utf-8"))["rows"]
        self.assertEqual([(r["id"], r["status"]) for r in rows], [("F01", "open"), ("F02", "open")])

    def test_a_fixed_row_that_fails_again_is_reopened(self):
        f = self.film()
        for v in ("fail", "pass", "fail"):
            vr.update_fixes(f, "t-v1", [self.row("background-depth", v)])
        rows = json.loads((f / "review" / "fixes.json").read_text(encoding="utf-8"))["rows"]
        self.assertEqual([(r["id"], r["status"]) for r in rows], [("F01", "open")])
        self.assertTrue(rows[0].get("reopened"))

    def test_one_failing_frame_of_a_shot_keeps_its_row_open_even_if_another_frame_passes(self):
        f = self.film()
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "fail", t=83.5), self.row("background-depth", "pass", t=85.0)])
        self.assertEqual([r["status"] for r in vr.open_rows(f)], ["open"])
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "pass", t=83.5), self.row("background-depth", "fail", t=85.0)])
        self.assertEqual(len(vr.open_rows(f)), 1)

    def test_unsure_changes_nothing(self):
        f = self.film()
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "fail")])
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "unsure")])
        rows = json.loads((f / "review" / "fixes.json").read_text(encoding="utf-8"))["rows"]
        self.assertEqual(rows[0]["status"], "open")

    def test_open_rows_come_first_in_the_table(self):
        f = self.film()
        vr.update_fixes(f, "t-v1", [self.row("level", "fail", shot="A", ledger=[])])
        vr.update_fixes(f, "t-v1", [self.row("level", "pass", shot="A", ledger=[]), self.row("background-depth", "fail", shot="B")])
        md = (f / "review" / "FIXES-t-v1.md").read_text(encoding="utf-8")
        self.assertLess(md.index("background-depth"), md.index("level"))

    def test_open_rows_helper_lists_what_is_still_open(self):
        f = self.film()
        vr.update_fixes(f, "t-v1", [self.row("background-depth", "fail")])
        self.assertEqual([r["item"] for r in vr.open_rows(f)], ["background-depth"])
        self.assertEqual(vr.open_rows(self.d / "nofilm"), [])


class Cli(Base):
    def test_the_command_line_writes_review_json_and_the_fixes_file(self):
        film = self.d / "film"
        film.mkdir()
        ctxp = self.d / "ctx.json"
        ctxp.write_text(json.dumps(self.ctx, ensure_ascii=False), encoding="utf-8")
        out = self.d / "review.json"
        env = {**self.env, "FAKE_VERDICTS": "background-depth=fail"}
        rc = vr.main(["--frames", *map(str, self.frames), "--items", "level,background-depth", "--context", str(ctxp), "--refs", str(self.ref), "--out", str(out),
                      "--film-dir", str(film), "--film-id", "t-v1"], env=env, cfg=CFG)
        self.assertEqual(rc, 0)
        rv = json.loads(out.read_text(encoding="utf-8"))
        self.assertEqual(sum(1 for x in rv["results"] if x["verdict"] == "fail"), 2)
        md = (film / "review" / "FIXES-t-v1.md").read_text(encoding="utf-8")
        self.assertIn("1 open", md, "two frames of one shot make one row")
        self.assertIn("83.5 s", md, "its time is the earliest frame that failed")

    def test_strict_returns_1_when_anything_failed(self):
        ctxp = self.d / "ctx.json"
        ctxp.write_text(json.dumps(self.ctx, ensure_ascii=False), encoding="utf-8")
        env = {**self.env, "FAKE_VERDICTS": "level=fail"}
        rc = vr.main(["--frames", str(self.frames[0]), "--items", "level", "--context", str(ctxp), "--strict", "--out", str(self.d / "r.json")], env=env, cfg=CFG)
        self.assertEqual(rc, 1)


if __name__ == "__main__":
    unittest.main()
