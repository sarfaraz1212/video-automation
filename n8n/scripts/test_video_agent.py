"""Tests for video_agent.py: pure parts, then the whole agent with a fake voice, a fake Claude and a fake HyperFrames.
Run: python -I -X utf8 scripts/test_video_agent.py   (needs ffprobe on PATH or in the hermes tools folder)"""
import base64, json, os, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import video_agent as va

NARR = ('पहला वाक्य यहाँ है <break time="1.5s" />\n\nदूसरा वाक्य यहाँ है। <break time="1.5s" />\n\n'
        'तीसरा वाक्य आख़िरी है')


class Pure(unittest.TestCase):
    def test_split_beats_cuts_paragraphs_and_drops_break_tags(self):
        b = va.split_beats(NARR)
        self.assertEqual([x["id"] for x in b], ["n01", "n02", "n03"])
        self.assertEqual(b[0]["text"], "पहला वाक्य यहाँ है")
        self.assertEqual(b[1]["words"], 4)
        self.assertEqual(va.split_beats("  \n\n  "), [])

    def test_split_beats_ignores_headings(self):
        self.assertEqual([x["text"] for x in va.split_beats("# title\n\nएक दो")], ["एक दो"])

    def test_plan_timeline_adds_lead_and_pad_and_is_gapless(self):
        plan = va.plan_timeline([("n01", 4.0), ("n02", 6.5)])
        self.assertEqual(plan[0]["start"], 0)
        self.assertAlmostEqual(plan[0]["duration"], 4.0 + va.LEAD + va.PAD)
        self.assertAlmostEqual(plan[1]["start"], plan[0]["duration"])
        self.assertAlmostEqual(plan[0]["voice_start"], va.LEAD)
        self.assertAlmostEqual(plan[1]["voice_start"], plan[1]["start"] + va.LEAD)

    def test_index_html_has_every_scene_and_voice_clip(self):
        plan = va.plan_timeline([("n01", 4.0), ("n02", 6.0)])
        h = va.index_html(plan, 1080, 1920)
        for s in ('data-composition-src="compositions/n01.html"', 'data-composition-src="compositions/n02.html"',
                  'src="assets/voice/n01.mp3"', 'src="assets/voice/n02.mp3"', 'data-width="1080"', 'data-height="1920"',
                  'window.__timelines["main"]'):
            self.assertIn(s, h)
        self.assertIn(f'data-duration="{plan[0]["duration"] + plan[1]["duration"]:.3f}"', h)

    def test_scene_problems(self):
        entry = {"id": "n01", "duration": 5.0}
        ok = ('<template><div id="root" data-composition-id="n01" data-duration="5.0" data-width="1080" data-height="1920"></div>'
              '<script>window.__timelines = window.__timelines || {}; window.__timelines["n01"] = gsap.timeline({paused:true});</script></template>')
        self.assertEqual(va.scene_problems(ok, entry), [])
        self.assertTrue(va.scene_problems("<div></div>", entry))
        self.assertTrue(any("timeline" in p for p in va.scene_problems(ok.replace('window.__timelines["n01"]', 'x'), entry)))
        self.assertTrue(any("svgOrigin" in p for p in va.scene_problems(ok.replace("</script>", "gsap.to('a',{svgOrigin:'1 1'})</script>"), entry)))
        self.assertTrue(any("duration" in p for p in va.scene_problems(ok.replace('data-duration="5.0"', 'data-duration="9"'), entry)))

    def test_prompt_names_beats_rules_and_tool(self):
        plan = va.plan_timeline([("n01", 4.0)])
        beats = [{"id": "n01", "text": "पहला", "words": 1}]
        p = va.build_scene_prompt({"run_id": "r1", "topic": "Zorawar Singh", "width": 1080, "height": 1920}, beats, plan, Path("E:/prompts"))
        for s in ("n01", "पहला", "Zorawar Singh", "compositions/n01.html", "window.__timelines", "style/style.md",
                  "research/DOSSIER.md", "svgOrigin", "1080", "DONE"):
            self.assertIn(s, p)

    def test_prompt_gives_the_library_card_of_every_person_it_mentions(self):
        with tempfile.TemporaryDirectory() as d:
            lib = Path(d) / "library"; (lib / "cast").mkdir(parents=True)
            (lib / "cast" / "hari-singh-nalwa.md").write_text("# card", encoding="utf-8")
            (lib / "library.json").write_text(json.dumps({"entries": [
                {"id": "nalwa", "kind": "cast", "title": "Hari Singh Nalwa", "names": ["Hari Singh Nalwa", "नलुआ"],
                 "card": "cast/hari-singh-nalwa.md", "approved_in": "Nalwa v5", "refs": [], "source": [], "kit": "port"}]}), encoding="utf-8")
            plan = va.plan_timeline([("n01", 4.0)])
            brief = {"run_id": "r1", "topic": "the Khyber Pass", "width": 1080, "height": 1920}
            p = va.build_scene_prompt(brief, [{"id": "n01", "text": "तब नलुआ आए", "words": 3}], plan, Path(d))
            self.assertIn(f"{lib.as_posix()}/LIBRARY.md", p)
            mentions = p.split("This film mentions", 1)[1].split("READ FIRST", 1)[0]
            self.assertIn(f"card: {lib.as_posix()}/cast/hari-singh-nalwa.md", mentions)
            self.assertIn("Nalwa v5", mentions)
            self.assertNotIn("Do not draw faces or people", p)
            other = va.build_scene_prompt({**brief, "topic": "Rani Lakshmibai"}, [{"id": "n01", "text": "झाँसी", "words": 1}], plan, Path(d))
            self.assertIn(f"{lib.as_posix()}/LIBRARY.md", other)
            self.assertNotIn("This film mentions", other)
            self.assertIn("No entry matches", other)

    def test_gate_needs_approval(self):
        self.assertFalse(va.is_approved("script drafted"))
        self.assertTrue(va.is_approved("script approved"))
        self.assertTrue(va.is_approved("video drafted"))     # later stages stay approved


class Whole(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.TemporaryDirectory()
        here = Path(__file__).resolve().parent
        self.here = here
        d = self.d.name
        self.env = {**os.environ, "VP_PIPELINE_DIR": d}
        fields = {"about": "Zorawar Singh", "length": 30, "platform": "YouTube Shorts", "voice": "OmniVoice"}
        r = subprocess.run([sys.executable, "-X", "utf8", str(here / "save_brief.py"), base64.b64encode(json.dumps(fields).encode()).decode()],
                           capture_output=True, env=self.env, encoding="utf-8")
        self.run_id = json.loads(r.stdout)["run_id"]
        self.run_dir = Path(d) / "runs" / self.run_id
        (self.run_dir / "script").mkdir()
        (self.run_dir / "script" / "narration.txt").write_text(NARR, encoding="utf-8")
        (self.run_dir / "research").mkdir()
        (self.run_dir / "research" / "DOSSIER.md").write_text("# dossier", encoding="utf-8")
        # fake voice: writes a 2 s silent WAV; fake Claude: writes a valid scene per beat; fake HyperFrames: check/snapshot/render
        (Path(d) / "fake_tts.py").write_text(
            "import sys, wave\nout = sys.argv[2]\nw = wave.open(out, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)\n"
            "w.writeframes(b'\\0\\0' * 32000); w.close()\n", encoding="utf-8")
        (Path(d) / "fake_claude.py").write_text(
            "import json, pathlib, re\nidx = pathlib.Path('index.html').read_text(encoding='utf-8')\n"
            "pathlib.Path('compositions').mkdir(exist_ok=True)\n"
            "for m in re.finditer(r'data-composition-id=\"(n\\d+)\"[^>]*data-duration=\"([\\d.]+)\"', idx):\n"
            "    i, dur = m.group(1), m.group(2)\n"
            "    pathlib.Path('compositions', i + '.html').write_text('<template><div id=\"root\" data-composition-id=\"' + i + '\" data-start=\"0\" data-duration=\"' + dur + '\" data-width=\"1080\" data-height=\"1920\"></div><script>window.__timelines = window.__timelines || {}; window.__timelines[\"' + i + '\"] = gsap.timeline({paused:true});</script></template>', encoding='utf-8')\n"
            "print('{}')\n", encoding="utf-8")
        (Path(d) / "fake_hf.py").write_text(
            "import sys, pathlib\ncmd = sys.argv[1]\n"
            "if cmd == 'render':\n    out = sys.argv[sys.argv.index('-o') + 1]\n    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)\n    pathlib.Path(out).write_bytes(b'mp4')\n"
            "elif cmd == 'snapshot':\n    out = pathlib.Path(sys.argv[sys.argv.index('-o') + 1]); out.mkdir(parents=True, exist_ok=True); (out / 'a.png').write_bytes(b'png')\n"
            "print('ok')\n", encoding="utf-8")
        py = f'"{sys.executable}"'
        self.env.update({"VP_TTS_CMD": f'{py} "{Path(d) / "fake_tts.py"}"', "VP_CLAUDE_CMD": f'{py} "{Path(d) / "fake_claude.py"}"',
                         "VP_HYPERFRAMES_CMD": f'{py} "{Path(d) / "fake_hf.py"}"', "VP_FILM_NOTES_DIR": str(Path(d) / "none")})

    def tearDown(self):
        self.d.cleanup()

    def go(self, *extra):
        return subprocess.run([sys.executable, "-X", "utf8", str(self.here / "video_agent.py"), self.run_id, *extra],
                              capture_output=True, env=self.env, encoding="utf-8")

    def stage(self, stage):
        import db
        con = db.connect(Path(self.d.name) / "runs.db"); db.set_stage(con, self.run_id, stage); con.close()

    def test_refuses_an_unapproved_script(self):
        r = self.go()
        self.assertNotEqual(r.returncode, 0); self.assertIn("approv", (r.stdout + r.stderr).lower())
        self.assertFalse((self.run_dir / "video").exists())

    def test_full_run_after_approval(self):
        self.stage("script approved")
        r = self.go()
        self.assertEqual(r.returncode, 0, r.stderr)
        out = json.loads(r.stdout)
        self.assertEqual(out["status"], "draft ready")
        self.assertEqual(out["scenes"], 3)
        v = self.run_dir / "video"
        for rel in ("index.html", "hyperframes.json", "beats.json", "assets/voice/n01.mp3", "assets/voice/n03.mp3",
                    "compositions/n01.html", "compositions/n03.html"):
            self.assertTrue((v / rel).exists(), rel)
        self.assertTrue(out["video"].endswith("-scratch.mp4"))       # a scratch voice is never published
        self.assertTrue(Path(out["video"]).exists())
        self.assertAlmostEqual(out["seconds"], 3 * (2.0 + va.LEAD + va.PAD), places=1)
        import db
        con = db.connect(Path(self.d.name) / "runs.db")
        self.assertEqual(db.get_run(con, self.run_id)["stage"], "video drafted")
        self.assertIn("video", [a["kind"] for a in db.get_artifacts(con, self.run_id)])
        con.close()

    def test_a_flaky_voice_service_is_retried(self):
        self.stage("script approved")
        d = Path(self.d.name)
        (d / "flaky_tts.py").write_text("\n".join([
            "import sys, wave, pathlib",
            "out = sys.argv[2]",
            "mark = pathlib.Path(out + '.tried')",
            "if not mark.exists():",
            "    mark.write_text('x'); sys.stderr.write('NoAudioReceived'); sys.exit(1)",
            "w = wave.open(out, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)",
            "w.writeframes(bytes(64000)); w.close()", ""]), encoding="utf-8")
        self.env["VP_TTS_CMD"] = f'"{sys.executable}" "{d / "flaky_tts.py"}"'
        self.env["VP_TTS_WAIT"] = "0"
        r = self.go()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(json.loads(r.stdout)["status"], "draft ready")

    def test_a_voice_that_always_fails_stops_with_a_clear_message(self):
        self.stage("script approved")
        d = Path(self.d.name)
        (d / "dead_tts.py").write_text("import sys\nsys.stderr.write('NoAudioReceived'); sys.exit(1)\n", encoding="utf-8")
        self.env["VP_TTS_CMD"] = f'"{sys.executable}" "{d / "dead_tts.py"}"'
        self.env["VP_TTS_WAIT"] = "0"
        r = self.go()
        self.assertNotEqual(r.returncode, 0); self.assertIn("voice for n01 failed", r.stdout)

    def test_bad_scene_is_retried_once_then_reported(self):
        self.stage("script approved")
        (Path(self.d.name) / "fake_claude.py").write_text("print('{}')\n", encoding="utf-8")   # writes nothing
        r = self.go()
        out = json.loads(r.stdout)
        self.assertEqual(out["status"], "needs review"); self.assertTrue(out["problems"])
        import db
        con = db.connect(Path(self.d.name) / "runs.db")
        self.assertEqual(db.get_run(con, self.run_id)["stage"], "video drafted"); con.close()


if __name__ == "__main__":
    unittest.main()
