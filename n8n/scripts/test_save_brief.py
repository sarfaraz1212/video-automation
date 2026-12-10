"""Tests for save_brief.py. Run: python -I -X utf8 scripts/test_save_brief.py"""
import base64, json, os, subprocess, sys, tempfile, unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import save_brief as sb


class Mapping(unittest.TestCase):
    def test_labels_by_keyword(self):
        f = {"Who or what is the video about?": "Zorawar Singh", "References (links, one per line, optional)": "a\nb",
             "Length in seconds (for example 178 for 2:58)": 178, "Platform and ratio": "YouTube Shorts - 9:16 (1080x1920)", "Voice": "ElevenLabs Maahir (made in the browser)"}
        b = sb.build_brief(f)
        self.assertEqual(b["topic"], "Zorawar Singh")
        self.assertEqual(b["references"], ["a", "b"])
        self.assertEqual(b["length_s"], 178)
        self.assertEqual((b["platform"], b["ratio"], b["width"], b["height"]), ("YouTube Shorts", "9:16", 1080, 1920))
        self.assertEqual(b["warnings"], [])

    def test_length_formats(self):
        self.assertEqual(sb.parse_length("2:58"), 178)
        self.assertEqual(sb.parse_length("178"), 178)
        self.assertEqual(sb.parse_length(59.0), 59)
        self.assertIsNone(sb.parse_length(""))

    def test_length_from_hours_minutes_seconds_fields(self):
        f = {"about": "x", "Length: hours": 0, "Length: minutes": 2, "Length: seconds": 58, "platform": "Square - 1:1 (1080x1080)"}
        self.assertEqual(sb.build_brief(f)["length_s"], 178)
        self.assertEqual(sb.build_brief({"about": "x", "Hours": 1, "Minutes": "1", "Seconds": 1})["length_s"], 3661)
        self.assertEqual(sb.build_brief({"about": "x", "Seconds": 30})["length_s"], 30)             # empty fields are fine
        self.assertEqual(sb.build_brief({"about": "x", "Hours": "", "Minutes": "", "Seconds": 45})["length_s"], 45)
        b = sb.build_brief({"about": "x", "Hours": 0, "Minutes": 0, "Seconds": 0})
        self.assertIsNone(b["length_s"]); self.assertTrue(any("length" in w for w in b["warnings"]))   # all zero = no length

    def test_old_single_length_field_still_works(self):
        self.assertEqual(sb.build_brief({"about": "x", "Length in seconds": 178})["length_s"], 178)

    def test_shorts_over_limit_warns_with_minutes(self):
        b = sb.build_brief({"about": "x", "Minutes": 3, "Seconds": 5, "platform": "YouTube Shorts - 9:16 (1080x1920)"})
        self.assertEqual(b["length_s"], 185); self.assertTrue(any("179" in w for w in b["warnings"]))

    def test_shorts_over_limit_warns(self):
        b = sb.build_brief({"about": "x", "length": 200, "platform": "YouTube Shorts - 9:16 (1080x1920)"})
        self.assertTrue(any("179" in w for w in b["warnings"]))

    def test_other_platforms(self):
        b = sb.build_brief({"about": "x", "length": 30, "platform": "Instagram post - 4:5 (1080x1350)"})
        self.assertEqual((b["ratio"], b["width"], b["height"]), ("4:5", 1080, 1350))
        b = sb.build_brief({"about": "x", "length": 30, "platform": "YouTube landscape - 16:9 (1920x1080)"})
        self.assertEqual((b["ratio"], b["width"], b["height"]), ("16:9", 1920, 1080))

    def test_voice_choice(self):
        b = sb.build_brief({"about": "x", "length": 60, "platform": "Square - 1:1 (1080x1080)",
                            "Voice (who reads the script)": "ElevenLabs Maahir (made in the browser)"})
        self.assertEqual(b["voice"], "elevenlabs"); self.assertEqual(b["warnings"], [])
        # the draft voice is edge-tts (OmniVoice was never used by the builder); a form that still says OmniVoice means the same thing
        for choice in ("Scratch voice (edge-tts; drafts and timing only)", "OmniVoice (local; drafts only, non-commercial licence)"):
            b = sb.build_brief({"about": "x", "length": 60, "platform": "Square - 1:1 (1080x1080)", "Voice (who reads the script)": choice})
            self.assertEqual(b["voice"], "scratch")
            self.assertTrue(any("never publish" in w for w in b["warnings"]), b["warnings"])
        b = sb.build_brief({"about": "x", "length": 60, "platform": "Square - 1:1 (1080x1080)"})
        self.assertIsNone(b["voice"]); self.assertTrue(any("voice" in w for w in b["warnings"]))

    def test_slug_devanagari_falls_back(self):
        self.assertEqual(sb.slug("Zorawar Singh Kahluria!"), "zorawar-singh-kahluria")
        self.assertEqual(sb.slug("जोरावर सिंह"), "video")


class AdminFields(unittest.TestCase):
    def test_model_defaults_to_sonnet_and_takes_opus(self):
        self.assertEqual(sb.build_brief({"about": "x"})["model"], "sonnet")
        self.assertEqual(sb.build_brief({"about": "x", "model": "opus"})["model"], "opus")
        self.assertEqual(sb.build_brief({"about": "x", "model": "gpt"})["model"], "sonnet")

    def test_a_call_with_no_topic_starts_nothing(self):
        with tempfile.TemporaryDirectory() as d:
            old = sb.vp.PIPE
            sb.vp.PIPE = Path(d)
            try:
                with self.assertRaises(ValueError):
                    sb.save({})
                self.assertFalse((Path(d) / "runs").exists() and any((Path(d) / "runs").iterdir()))
            finally:
                sb.vp.PIPE = old

    def test_admin_run_id_is_kept_and_bad_ones_are_not(self):
        with tempfile.TemporaryDirectory() as d:
            old = sb.vp.PIPE
            sb.vp.PIPE = Path(d)
            try:
                good = sb.save({"about": "x", "run_id": "20261209-215422-40-vs-10-lakh"})
                self.assertEqual(good["run_id"], "20261209-215422-40-vs-10-lakh")
                bad = sb.save({"about": "x", "run_id": "../evil"})
                self.assertNotIn("..", bad["run_id"])
                with self.assertRaises(FileExistsError):   # starting the same run twice is refused
                    sb.save({"about": "x", "run_id": "20261209-215422-40-vs-10-lakh"})
            finally:
                sb.vp.PIPE = old


class EndToEnd(unittest.TestCase):
    def test_cli_writes_files(self):
        with tempfile.TemporaryDirectory() as d:
            payload = {"Who or what is the video about?": "जोरावर सिंह", "Length in seconds": 60, "Platform and ratio": "Square - 1:1 (1080x1080)"}
            arg = base64.b64encode(json.dumps(payload, ensure_ascii=False).encode("utf-8")).decode()
            r = subprocess.run([sys.executable, "-I", "-X", "utf8", str(HERE / "save_brief.py"), arg],
                               capture_output=True, env={**os.environ, "VP_PIPELINE_DIR": d}, encoding="utf-8")
            self.assertEqual(r.returncode, 0, r.stderr)
            out = json.loads(r.stdout)
            run = Path(d) / "runs" / out["run_id"]
            self.assertEqual(json.loads((run / "brief.json").read_text(encoding="utf-8"))["topic"], "जोरावर सिंह")
            self.assertEqual(json.loads((run / "status.json").read_text(encoding="utf-8"))["stage"], "brief saved")
            import db   # the form submit also leaves a record in the run database
            con = db.connect(Path(d) / "runs.db")
            r = db.get_run(con, out["run_id"])
            self.assertEqual((r["topic"], r["stage"]), ("जोरावर सिंह", "brief saved"))
            con.close()


if __name__ == "__main__":
    unittest.main()
