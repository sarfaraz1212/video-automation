"""Tests for video_agent.py: an approved script becomes a film. The slow and paid steps (voice service, Whisper, Claude, render) are
stand-ins; the gate, the stages, the files and the voice flow are real.
Run: python -I -X utf8 scripts/test_video_agent.py   (needs ffmpeg and ffprobe as named in env.json)"""
import base64, json, os, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import video_agent as va

NARR = ('पहला वाक्य यहाँ है <break time="1.5s" />\n\nदूसरा वाक्य यहाँ है। <break time="1.5s" />\n\n'
        'आख़िर में मिली फ़तेह!')
SCRIPT = "# script\n| # | id | what |\n|---|---|---|\n| 1 | n01_hook | a |\n| 2 | n02_siege | b |\n| 3 | n03_ending | c |\n"

# what stands in for the paid and slow steps; every call is written down in <run>/calls.txt
STEPS = r'''
import json, os, sys
from pathlib import Path
sys.path.insert(0, os.environ["VA_SCRIPTS"])
import video_agent as va


class Steps(va.Steps):
    def note(self, what):
        with (self.run_dir / "calls.txt").open("a", encoding="utf-8") as f:
            f.write(what + "\n")

    def time_words(self, film):
        self.note("words")
        lines = json.loads((film / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]
        words = {l["id"]: {"dur": 2.0, "words": [{"w": w, "t": 0.1 * i, "e": 0.1 * i + 0.09} for i, w in enumerate(l["text"].split())]} for l in lines}
        (film / "narration" / "words.json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")

    def plan(self, film, brief, script, research, voice):
        self.note("plan " + " ".join(Path(r).name for r in research))
        conf = json.loads((film / "film.json").read_text(encoding="utf-8"))
        sb = {"scenes": [{"id": s, "line": conf["line"][s], "shots": [{"id": "A", "kind": "scene", "shows": "picture of " + s}]} for s in conf["order"]], "battles": []}
        (film / "storyboard.json").write_text(json.dumps(sb, ensure_ascii=False), encoding="utf-8")
        problems = ["story: something"] if os.environ.get("VA_PLAN_BAD") else []
        (film / "storyboard-report.json").write_text(json.dumps({"problems": problems}), encoding="utf-8")
        return {"problems": problems, "calls": 1, "cost": 1.0}

    def pauses(self, film):
        self.note("pauses")

    def refit(self, film):
        self.note("refit")

    def drift(self, film):
        self.note("drift")
        return {"s01": {"B": "shot B moved by an edit"}}

    def fit(self, film, before):
        self.note("fit " + ",".join(f"{k}:{''.join(v)}" for k, v in before.items()))
        return {}

    def scenes(self, film):
        self.note("scenes")
        return {"problems": [], "scenes": [], "cast": {"cost": 0}}

    def frames(self, film, out):
        self.note("frames")
        out.mkdir(exist_ok=True)
        rows = [{"id": "s01-A", "scene": "s01", "shot": "A", "file": "s01-A.jpg", "t": 1, "shows": "x"}]
        (out / "frames.json").write_text(json.dumps(rows), encoding="utf-8")
        return rows

    def feedback(self, film, notes):
        self.note("feedback " + ",".join(f"{k}={v}" for k, v in notes.items()))
        return []

    def finish(self, film, final):
        self.note("finish final" if final else "finish draft")
        if os.environ.get("VA_CRASH"):
            1 / 0
        if os.environ.get("VA_NOFILM"):
            return {"problems": ["the build crashed: missing scene file s01.mjs"], "fails": [], "film": "", "failed_step": None,
                    "self_review": {"file": "", "fails": 0}}
        conf = json.loads((film / "film.json").read_text(encoding="utf-8"))
        name = conf["id"] + ("" if final else "-draft") + ("-scratch" if conf.get("voice") == "scratch" else "")
        (film / "renders").mkdir(exist_ok=True)
        (film / "renders" / (name + ".mp4")).write_bytes(b"mp4")
        (film / "review").mkdir(exist_ok=True)
        (film / "review" / "SELF-REVIEW.md").write_text("# review", encoding="utf-8")
        return {"problems": [], "fails": [], "film": str(film / "renders" / (name + ".mp4")), "failed_step": None,
                "self_review": {"file": str(film / "review" / "SELF-REVIEW.md"), "fails": int(os.environ.get("VA_OPEN", "0"))}}

    def cut(self, film, take):
        self.note("cut " + Path(take).name)
        for lid in ("n01_hook", "n02_siege", "n03_ending"):
            (film / "voice" / (lid + ".scratch")).unlink(missing_ok=True)
        return {"problems": ["n02_siege: not heard"] if os.environ.get("VA_BAD_TAKE") else [], "lines": []}

    def splice(self, film, line):
        self.note("splice " + line)

    def sync(self):
        if os.environ.get("VA_SYNC_NOTE"):
            self.note("sync")
        if os.environ.get("VA_SYNC_FAIL"):
            raise RuntimeError("the bucket is unreachable")
        return ""
'''


class Pure(unittest.TestCase):
    def test_split_beats_cuts_paragraphs_and_drops_break_tags(self):
        b = va.split_beats(NARR)
        self.assertEqual([x["id"] for x in b], ["n01", "n02", "n03"])
        self.assertEqual(b[0]["text"], "पहला वाक्य यहाँ है")
        self.assertEqual(b[1]["words"], 4)
        self.assertEqual(va.split_beats("  \n\n  "), [])

    def test_split_beats_ignores_headings(self):
        self.assertEqual([x["text"] for x in va.split_beats("# title\n\nएक दो")], ["एक दो"])

    def test_the_lines_take_their_names_from_the_scripts_beat_table(self):
        self.assertEqual(va.beat_names(SCRIPT, 3), [("n01_hook", "hook"), ("n02_siege", "siege"), ("n03_ending", "ending")])
        self.assertEqual(va.beat_names("no table", 2), [("n01", "s01"), ("n02", "s02")])
        self.assertEqual(va.beat_names(SCRIPT, 4), [("n01", "s01"), ("n02", "s02"), ("n03", "s03"), ("n04", "s04")])
        self.assertEqual([s for _, s in va.beat_names("n01_march n02_march", 2)], ["march", "march2"])

    def test_gate_needs_approval(self):
        self.assertFalse(va.is_approved("script drafted"))
        self.assertFalse(va.is_approved(None))
        for stage in ("script approved", "storyboard ready", "scenes built", "self-review passed", "self-review: 3 open", "waiting for voice", "film ready", "video drafted"):
            self.assertTrue(va.is_approved(stage), stage)

    def test_the_one_take_text_is_the_lines_a_blank_line_apart(self):
        self.assertEqual(va.one_take([{"text": "एक।"}, {"text": "दो!"}]), "एक।\n\nदो!\n")


class Whole(unittest.TestCase):
    voice = "OmniVoice"

    def setUp(self):
        self.d = Path(tempfile.mkdtemp(prefix="va-", dir=va.CFG["env"]["TMP"]))
        self.here = Path(__file__).resolve().parent
        self.env = {**os.environ, "VP_VOICESTUDIO": "0", "VP_SCRIPT_ONLY": "0", "VP_PIPELINE_DIR": str(self.d), "VA_SCRIPTS": str(self.here), "VP_CLAUDE_USAGE_LOG": str(self.d / "usage.jsonl")}
        self.run_id = self.brief(self.voice)
        self.run_dir = self.d / "runs" / self.run_id
        (self.run_dir / "script").mkdir()
        (self.run_dir / "script" / "narration.txt").write_text(NARR, encoding="utf-8")
        (self.run_dir / "script" / "script.md").write_text(SCRIPT, encoding="utf-8")
        (self.run_dir / "research" / "raw").mkdir(parents=True)
        (self.run_dir / "research" / "DOSSIER.md").write_text("# dossier", encoding="utf-8")
        (self.run_dir / "research" / "raw" / "01-a.md").write_text("page", encoding="utf-8")
        (self.d / "steps.py").write_text(STEPS, encoding="utf-8")
        (self.d / "fake_tts.py").write_text(
            "import sys, wave\nout = sys.argv[2]\nw = wave.open(out, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)\n"
            "w.writeframes(b'\\0\\0' * 32000); w.close()\n", encoding="utf-8")
        self.env.update({"VP_VIDEO_STEPS": str(self.d / "steps.py"), "VP_TTS_CMD": f'"{sys.executable}" "{self.d / "fake_tts.py"}"', "VP_TTS_WAIT": "0"})

    def brief(self, voice, platform="YouTube Shorts", about="Zorawar Singh"):
        fields = {"about": about, "length": 30, "platform": platform, "voice": voice}
        r = subprocess.run([sys.executable, "-X", "utf8", str(self.here / "save_brief.py"), base64.b64encode(json.dumps(fields).encode()).decode()],
                           capture_output=True, env=self.env, encoding="utf-8")
        return json.loads(r.stdout)["run_id"]

    def tearDown(self):
        shutil.rmtree(self.d, ignore_errors=True)

    def go(self, *extra, **env):
        return subprocess.run([sys.executable, "-X", "utf8", str(self.here / "video_agent.py"), self.run_id, *extra],
                              capture_output=True, env={**self.env, **env}, encoding="utf-8")

    def out(self, r):
        self.assertTrue(r.stdout.strip(), r.stderr)
        return json.loads(r.stdout.strip().splitlines()[-1])

    def stage(self, stage):
        import db
        con = db.connect(self.d / "runs.db"); db.set_stage(con, self.run_id, stage); con.close()

    def stages(self):
        import db
        con = db.connect(self.d / "runs.db")
        try:
            return [e["stage"] for e in db.get_events(con, self.run_id)]
        finally:
            con.close()

    def calls(self):
        p = self.run_dir / "calls.txt"
        return p.read_text(encoding="utf-8").splitlines() if p.is_file() else []


class Scratch(Whole):
    def test_refuses_an_unapproved_script(self):
        r = self.go()
        self.assertNotEqual(r.returncode, 0); self.assertIn("approv", (r.stdout + r.stderr).lower())
        self.assertFalse((self.run_dir / "video").exists())

    def test_an_approved_script_becomes_a_scratch_film_through_every_stage(self):
        self.stage("script approved")
        r = self.go()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        out = self.out(r)
        self.assertEqual((out["status"], out["scenes"], out["voice"], out["problems"]), ("draft ready", 3, "scratch", []))
        self.assertTrue(out["video"].endswith("-draft-scratch.mp4") and Path(out["video"]).is_file())
        v = self.run_dir / "video"
        lines = json.loads((v / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]
        self.assertEqual([(l["id"], l["scene"]) for l in lines], [("n01_hook", "hook"), ("n02_siege", "siege"), ("n03_ending", "ending")])
        self.assertTrue((v / "voice" / "n02_siege.mp3").is_file() and (v / "voice" / "n02_siege.scratch").is_file())
        self.assertEqual(self.calls(), ["words", "plan DOSSIER.md 01-a.md", "pauses", "scenes", "finish draft"])
        self.assertEqual(self.stages()[-4:], ["storyboard ready", "scenes built", "self-review passed", "film ready"])
        import db
        con = db.connect(self.d / "runs.db"); self.assertIn("video", [a["kind"] for a in db.get_artifacts(con, self.run_id)]); con.close()

    def test_the_same_script_is_not_planned_twice_and_a_changed_one_is(self):
        self.stage("script approved")
        self.go()
        self.go()
        self.assertEqual(sum(c.startswith("plan") for c in self.calls()), 1)
        (self.run_dir / "video" / "scenes").mkdir(exist_ok=True)
        (self.run_dir / "video" / "scenes" / "hook.mjs").write_text("old", encoding="utf-8")
        (self.run_dir / "script" / "narration.txt").write_text(NARR.replace("पहला", "नया"), encoding="utf-8")
        self.go()
        self.assertEqual(sum(c.startswith("plan") for c in self.calls()), 2)
        self.assertFalse((self.run_dir / "video" / "scenes" / "hook.mjs").exists())

    def test_open_findings_are_said_in_the_stage_and_the_status(self):
        self.stage("script approved")
        out = self.out(self.go(VA_OPEN="2"))
        self.assertEqual(out["status"], "needs review")
        self.assertTrue(any("self-review: 2 open" in p for p in out["problems"]))
        self.assertIn("self-review: 2 open", self.stages())

    def test_no_film_means_no_self_review_pass_and_the_run_is_stopped_with_why(self):
        self.stage("script approved")
        out = self.out(self.go(VA_NOFILM="1"))
        self.assertEqual((out["status"], out["video"]), ("needs review", ""))
        self.assertIn("self-review: no film to check", self.stages())
        self.assertNotIn("self-review passed", self.stages())
        import db
        con = db.connect(self.d / "runs.db")
        row = db.get_run(con, self.run_id)
        last = con.execute("SELECT message FROM events WHERE run_id=? ORDER BY id DESC LIMIT 1", (self.run_id,)).fetchone()[0]
        con.close()
        self.assertEqual(row["status"], "stopped")
        self.assertIn("missing scene file", last)

    def test_pages_of_earlier_runs_the_script_cites_are_research_for_the_plan(self):
        other = self.d / "runs" / "20261209-220500-guru" / "research" / "raw"
        other.mkdir(parents=True)
        (other / "02-wiki.md").write_text("In 1699 ...", encoding="utf-8")
        script = self.run_dir / "script" / "script.md"
        script.write_text(script.read_text(encoding="utf-8") + "\n- **G2** `runs/20261209-220500-guru/research/raw/02-wiki.md`\n"
                          "- **G9** `.../20261209-220500-guru/research/raw/09-gone.md`\n", encoding="utf-8")
        self.stage("script approved")
        self.go()
        self.assertIn("plan DOSSIER.md 01-a.md 02-wiki.md", self.calls())

    def test_a_plan_that_fails_its_check_stops_before_any_scene_is_paid_for(self):
        self.stage("script approved")
        r = self.go(VA_PLAN_BAD="1")
        out = self.out(r)
        self.assertEqual(out["status"], "needs review")
        self.assertNotIn("scenes", self.calls())
        # the user pressed Continue: the plan they accepted is kept, not paid for again
        report = self.run_dir / "video" / "storyboard-report.json"
        report.write_text(json.dumps({**json.loads(report.read_text(encoding="utf-8")), "accepted": True}), encoding="utf-8")
        self.go(VA_PLAN_BAD="1")
        self.assertEqual(sum(c.startswith("plan") for c in self.calls()), 1)
        self.assertIn("scenes", self.calls())

    def test_a_flaky_voice_service_is_retried(self):
        self.stage("script approved")
        (self.d / "flaky_tts.py").write_text("\n".join([
            "import sys, wave, pathlib",
            "out = sys.argv[2]",
            "mark = pathlib.Path(out + '.tried')",
            "if not mark.exists():",
            "    mark.write_text('x'); sys.stderr.write('NoAudioReceived'); sys.exit(1)",
            "w = wave.open(out, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)",
            "w.writeframes(bytes(64000)); w.close()", ""]), encoding="utf-8")
        r = self.go(VP_TTS_CMD=f'"{sys.executable}" "{self.d / "flaky_tts.py"}"')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(self.out(r)["status"], "draft ready")

    def test_a_voice_that_always_fails_stops_with_a_clear_message(self):
        self.stage("script approved")
        (self.d / "dead_tts.py").write_text("import sys\nsys.stderr.write('NoAudioReceived'); sys.exit(1)\n", encoding="utf-8")
        r = self.go(VP_TTS_CMD=f'"{sys.executable}" "{self.d / "dead_tts.py"}"')
        self.assertNotEqual(r.returncode, 0); self.assertIn("voice for n01_hook failed", r.stdout)

    def test_a_crash_inside_a_step_still_ends_in_one_readable_line(self):
        # the first real run ended in a bare traceback: the page had nothing to show
        self.stage("script approved")
        r = self.go(VA_CRASH="1")
        out = self.out(r)
        self.assertEqual((r.returncode, out["status"]), (1, "stopped"), r.stdout + r.stderr)
        self.assertIn("ZeroDivisionError", out["problems"][0])
        self.assertIn("Traceback", r.stderr)

    def test_a_square_video_is_refused_in_plain_words(self):
        self.run_id = self.brief("OmniVoice", "Square - 1:1 (1080x1080)", about="A square one")
        run = self.d / "runs" / self.run_id
        shutil.copytree(self.run_dir / "script", run / "script")
        self.stage("script approved")
        r = self.go()
        self.assertNotEqual(r.returncode, 0); self.assertIn("9:16", r.stdout)

    def test_a_second_agent_for_the_same_video_is_turned_away(self):
        self.stage("script approved")
        held = va.lock(self.run_dir)
        try:
            r = self.go()
            self.assertNotEqual(r.returncode, 0); self.assertIn("already", r.stdout)
        finally:
            held.close()
        self.assertEqual(self.go().returncode, 0)


    def test_a_take_uploaded_after_a_scratch_film_makes_the_real_voice_film(self):
        self.stage("script approved")
        self.assertEqual(self.out(self.go())["status"], "draft ready")
        (self.run_dir / "voice").mkdir(exist_ok=True)
        (self.run_dir / "voice" / "take.mp3").write_bytes(b"take")
        (self.run_dir / "calls.txt").unlink()
        r = self.go()
        out = self.out(r)
        self.assertEqual((out["status"], out["voice"]), ("film ready", "eleven"), r.stderr)
        self.assertEqual(self.calls(), ["drift", "cut take.mp3", "words", "refit", "pauses", "fit s01:B", "finish final"])   # the draft is not made again


class ScriptOnly(Whole):
    def test_the_run_stops_after_the_script_even_with_a_take(self):
        self.stage("script drafted")
        (self.run_dir / "voice").mkdir(exist_ok=True)
        (self.run_dir / "voice" / "take.mp3").write_bytes(b"take")
        r = self.go("--approve", VP_SCRIPT_ONLY="1", VP_VOICESTUDIO="1")
        self.assertEqual(self.out(r)["status"], "waiting for voice", r.stderr)
        self.assertEqual((self.calls(), self.stages()[-1]), ([], "waiting for voice"))
        self.assertFalse((self.run_dir / "video" / "voice").exists())

    def test_a_film_whose_voice_is_timed_goes_on_and_keeps_it(self):
        brief = self.run_dir / "brief.json"
        brief.write_text(json.dumps({**json.loads(brief.read_text(encoding="utf-8")), "voice": "elevenlabs"}), encoding="utf-8")
        self.stage("script approved")
        (self.run_dir / "voice").mkdir(exist_ok=True)
        (self.run_dir / "voice" / "take.mp3").write_bytes(b"take")
        self.assertEqual(self.out(self.go())["status"], "assets ready")
        film = self.run_dir / "video"                    # the stand-ins time nothing: put the clips and the word times there
        ids = [l["id"] for l in json.loads((film / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]]
        (film / "voice").mkdir(exist_ok=True)
        for i in ids:
            (film / "voice" / f"{i}.mp3").write_bytes(b"clip")
        (film / "narration" / "words.json").write_text(json.dumps({i: {"words": []} for i in ids}), encoding="utf-8")
        before = self.calls()
        (self.run_dir / "video" / "frames" / "approved.json").write_text('{"approved": true}', encoding="utf-8")
        r = self.go(VP_SCRIPT_ONLY="1")
        self.assertEqual(self.out(r)["status"], "film ready", r.stderr)
        new = self.calls()[len(before):]
        self.assertFalse([c for c in new if "cut" in c or "time" in c or "words" in c], new)


class Silent(Whole):
    def test_a_silent_film_is_timed_from_the_script_and_needs_no_voice(self):
        brief = self.run_dir / "brief.json"
        brief.write_text(json.dumps({**json.loads(brief.read_text(encoding="utf-8")), "silent": True}), encoding="utf-8")
        (self.run_dir / "pictures").mkdir()
        (self.run_dir / "pictures" / "pictures.mjs").write_text("// x", encoding="utf-8")
        self.stage("script approved")
        r = self.go(VP_SCRIPT_ONLY="1")
        self.assertEqual(self.out(r)["status"], "assets ready", r.stderr)
        self.assertTrue((self.run_dir / "video" / "new" / "pictures.mjs").is_file())
        words = json.loads((self.run_dir / "video" / "narration" / "words.json").read_text(encoding="utf-8"))
        self.assertTrue(words and all(w["draft"] for w in words.values()))
        self.assertEqual(len(list((self.run_dir / "video" / "voice").glob("*.draft"))), len(words))
        scenes = self.calls().count("scenes")
        self.assertTrue(scenes, self.calls())
        (self.run_dir / "video" / "frames" / "approved.json").write_text('{"approved": true}', encoding="utf-8")
        r = self.go(VP_SCRIPT_ONLY="1")
        self.assertEqual(self.out(r)["status"], "film ready", r.stderr)
        self.assertEqual(self.calls().count("scenes"), scenes, "approved frames are rendered as they are")
        self.assertFalse([c for c in self.calls() if c == "words" or c == "pauses" or c.startswith("cut")], self.calls())
        self.assertIn("[0:00 - ", (self.run_dir / "script" / "SCRIPT-with-times.txt").read_text(encoding="utf-8"))


class R2(Whole):
    """The run is copied to R2 after every stage; a bucket that cannot be reached never stops a film."""

    def test_the_run_is_synced_after_each_stage(self):
        self.stage("script approved")
        out = self.out(self.go(VA_SYNC_NOTE="1"))
        self.assertEqual(out["status"], "draft ready")
        self.assertEqual(self.calls().count("sync"), 4)         # storyboard ready, scenes built, self-review passed, film ready

    def test_an_unreachable_bucket_does_not_stop_the_film(self):
        self.stage("script approved")
        out = self.out(self.go(VA_SYNC_FAIL="1"))
        self.assertEqual((out["status"], out["problems"]), ("draft ready", []))
        self.assertEqual(self.stages()[-1], "film ready")


class RealSync(unittest.TestCase):
    """va.Steps.sync itself, with subprocess.run replaced: nothing leaves the PC in these tests."""

    def setUp(self):
        self.calls, self.rc = [], 0
        self.real_run, self.real_env = va.subprocess.run, os.environ.get("VP_R2_SYNC")
        va.subprocess.run = self.fake_run
        os.environ.pop("VP_R2_SYNC", None)
        self.cfg = dict(va.CFG)
        va.CFG["r2_bucket"] = "bkt"

    def tearDown(self):
        va.subprocess.run = self.real_run
        va.CFG.clear(); va.CFG.update(self.cfg)
        os.environ.pop("VP_R2_SYNC", None)
        if self.real_env is not None:
            os.environ["VP_R2_SYNC"] = self.real_env

    def fake_run(self, cmd, **kw):
        self.calls.append([str(c) for c in cmd])
        return subprocess.CompletedProcess(cmd, self.rc, "ok", "bad news" if self.rc else "")

    def test_off_unless_asked_for(self):
        self.assertEqual(va.Steps("X:/runs/r1").sync(), "")
        self.assertEqual(self.calls, [])

    def test_off_without_a_bucket_in_env_json(self):
        os.environ["VP_R2_SYNC"] = "1"
        del va.CFG["r2_bucket"]
        self.assertEqual(va.Steps("X:/runs/r1").sync(), "")
        self.assertEqual(self.calls, [])

    def test_on_it_pushes_the_run_and_the_database(self):
        os.environ["VP_R2_SYNC"] = "1"
        self.assertEqual(va.Steps("X:/runs/r1").sync(), "")
        self.assertEqual([[c for c in cmd if c in ("push-run", "push-db")] for cmd in self.calls], [["push-run"], ["push-db"]])
        self.assertTrue(all(cmd[-3].endswith("r2_sync.py") or cmd[-2].endswith("r2_sync.py") for cmd in self.calls))
        self.assertTrue(self.calls[0][-1].replace("\\", "/").endswith("runs/r1"))

    def test_a_failure_is_said_not_raised(self):
        os.environ["VP_R2_SYNC"] = "1"
        self.rc = 1
        msg = va.Steps("X:/runs/r1").sync()
        self.assertIn("R2 sync failed", msg)
        self.assertIn("bad news", msg)

    def test_a_crash_of_the_call_is_said_not_raised(self):
        os.environ["VP_R2_SYNC"] = "1"

        def boom(cmd, **kw):
            raise OSError("no such program")
        va.subprocess.run = boom
        self.assertIn("R2 sync failed", va.Steps("X:/runs/r1").sync())


class ElevenLabs(Whole):
    voice = "ElevenLabs Maahir (made in the browser)"

    def test_the_agent_waits_for_the_take_before_any_claude_work_then_plans_and_finishes(self):
        self.stage("script approved")
        out = self.out(self.go())
        self.assertEqual(out["status"], "waiting for voice")
        text = (self.run_dir / "voice" / "ELEVENLABS-one-take.txt").read_text(encoding="utf-8")
        self.assertEqual(text, "पहला वाक्य यहाँ है\n\nदूसरा वाक्य यहाँ है।\n\nआख़िर में मिली फ़तेह!\n")
        self.assertEqual(self.stages()[-1], "waiting for voice")
        self.assertEqual(self.out(self.go())["status"], "waiting for voice")       # still no take: nothing is paid for
        self.assertEqual(self.calls(), [])

        (self.run_dir / "voice" / "take.mp3").write_bytes(b"take")
        r = self.go()
        self.assertEqual(self.out(r)["status"], "assets ready", r.stderr)       # the frames wait for the user's look before the render
        self.assertNotIn("finish final", self.calls())
        frames = self.run_dir / "video" / "frames"
        (frames / "approved.json").write_text(json.dumps({"approved": False, "feedback": {"s01-A": "make the sky red"}}), encoding="utf-8")
        self.assertEqual(self.out(self.go())["status"], "assets ready")          # a note is applied and the frames are shown again
        self.assertIn("feedback s01-A=make the sky red", self.calls())
        self.assertNotIn("finish final", self.calls())
        approved = json.loads((frames / "approved.json").read_text(encoding="utf-8"))
        approved["approved"] = True
        (frames / "approved.json").write_text(json.dumps(approved), encoding="utf-8")
        r = self.go()
        out = self.out(r)
        self.assertEqual((out["status"], out["voice"]), ("film ready", "eleven"), r.stderr)
        self.assertEqual(self.calls().count("feedback s01-A=make the sky red"), 1)     # a note is applied once
        self.assertTrue(out["video"].endswith(f"{self.run_id}.mp4"))
        self.assertEqual(self.stages()[-1], "film ready")
        self.assertIn("voice ready", self.stages())

    def test_a_take_that_does_not_hold_every_line_is_sent_back(self):
        self.stage("script approved")
        self.go()
        (self.run_dir / "voice" / "take.mp3").write_bytes(b"take")
        out = self.out(self.go(VA_BAD_TAKE="1"))
        self.assertEqual(out["status"], "needs review")
        self.assertTrue(any("n02_siege" in p for p in out["problems"]))
        self.assertEqual(self.stages()[-1], "waiting for voice")


if __name__ == "__main__":
    unittest.main()
