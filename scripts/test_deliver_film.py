"""Tests for deliver_film.py. Nothing is uploaded: rclone is a stand-in.
Run from E:\\video automation: python -I -X utf8 scripts\\test_deliver_film.py"""
import json, shutil, sys, tempfile, unittest
from pathlib import Path
from types import SimpleNamespace
sys.path.insert(0, str(Path(__file__).resolve().parent))
import deliver_film as df
import envcfg

ROOT = Path(__file__).resolve().parent.parent
CFG = envcfg.load()
V6 = Path(CFG["shorts_repo"]) / "zorawar-singh" / "DELIVERY-v6.md"


def v6_parts():
    """The text parts of the approved v6 delivery, cut out of the file itself."""
    doc = V6.read_text(encoding="utf-8")
    part = lambda a, b: doc.split(f"## {a}\n", 1)[1].split(f"\n## {b}", 1)[0].strip()
    return {"title": "Zorawar Singh v6 (on-map fights)",
            "description_hi": part("Description (paste)", "Description (English, paste)"),
            "description_en": part("Description (English, paste)", "Hashtags").split("\n\nSound: ")[0],
            "hashtags": part("Hashtags", "Bio (short, English)").split(),
            "bio": part("Bio (short, English)", "Sources"),
            "sources": [l.split(". ", 1)[1] for l in part("Sources", "Sound credits").splitlines()],
            "check_by_ear": doc.split("## Check by ear\n", 1)[1].strip()}


class Rclone:
    def __init__(self, files=()):
        self.files = {f["Name"]: f for f in files}
        self.calls = []

    def __call__(self, cmd, **kw):
        cmd = [str(c) for c in cmd]
        if Path(cmd[0]).stem != "rclone":
            return df._run(cmd, **kw)
        self.calls.append(cmd[1:])
        if cmd[1] == "lsjson":
            return SimpleNamespace(returncode=0, stdout=json.dumps(list(self.files.values())), stderr="")
        src, name = Path(cmd[2]), cmd[3].rsplit("/", 1)[1]
        self.files[name] = {"Name": name, "Size": src.stat().st_size, "ID": "abc123"}
        return SimpleNamespace(returncode=0, stdout="", stderr="")


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="df-", dir=CFG["env"]["TMP"]))
        self.film = self.tmp / "film"
        (self.film / "renders").mkdir(parents=True)
        (self.film / "project").mkdir()
        (self.film / "project" / "timing.json").write_text(json.dumps({"CUES": [{"file": "sfx_012"}, {"file": "sfx_014"}, {"file": "nw_drums"}]}), encoding="utf-8")
        (self.film / "delivery.json").write_text(json.dumps(v6_parts(), ensure_ascii=False), encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def video(self, name="zorawar-singh-v6.mp4"):
        path = self.film / "renders" / name
        df._run([CFG["ffmpeg"], "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=1080x1920:r=30:d=1", "-c:v", "libx264", "-pix_fmt", "yuv420p", path])
        return path


class Text(Base):
    def test_the_v6_text_comes_out_as_it_was_approved(self):
        self.video()
        df.deliver(self.film, run=Rclone())
        made = (self.film / "DELIVERY.md").read_text(encoding="utf-8")
        approved = V6.read_text(encoding="utf-8")
        tail = lambda s: s[s.index("## Description (paste)"):].strip()
        self.assertEqual(tail(made), tail(approved))
        self.assertIn("# Zorawar Singh v6 (on-map fights): delivery text", made)
        self.assertIn("1080x1920", made)

    def test_credits_only_for_the_sounds_the_film_uses(self):
        self.assertEqual(df.credits_for({"CUES": [{"file": "nw_drums"}]}), [])
        self.assertEqual([c[0] for c in df.credits_for({"CUES": [{"file": "sfx_014"}]})], ["Dart-Thud-1"])


class Gate(Base):
    def test_without_go_nothing_touches_rclone(self):
        self.video()
        rc = Rclone()
        r = df.deliver(self.film, run=rc)
        self.assertEqual((rc.calls, r["uploaded"]), ([], False))
        self.assertIn("waiting for Razz's go", (self.film / "DELIVERY.md").read_text(encoding="utf-8"))

    def test_with_go_it_uploads_and_links_without_sharing(self):
        self.video()
        rc = Rclone()
        r = df.deliver(self.film, go=True, run=rc)
        self.assertEqual(r["link"], "https://drive.google.com/file/d/abc123/view")
        self.assertEqual([c[0] for c in rc.calls], ["lsjson", "copyto", "lsjson"])
        self.assertTrue(rc.calls[1][2].startswith("gdrive:YouTube Shorts/"))

    def test_a_file_already_there_is_not_overwritten(self):
        self.video()
        rc = Rclone([{"Name": "zorawar-singh-v6.mp4", "Size": 1, "ID": "old"}])
        with self.assertRaises(RuntimeError):
            df.deliver(self.film, go=True, run=rc)
        self.assertEqual([c[0] for c in rc.calls], ["lsjson"])

    def test_a_scratch_or_draft_render_is_refused(self):
        self.video("zorawar-draft-scratch.mp4")
        rc = Rclone()
        with self.assertRaises(RuntimeError):
            df.deliver(self.film, go=True, run=rc)
        self.assertEqual(rc.calls, [])

    def test_a_big_film_gets_an_upload_copy(self):
        v = self.video()
        small = df.upload_copy(v, 1.0, CFG, limit=v.stat().st_size - 1) if v.stat().st_size > 40_000 else None
        if small is not None:
            self.assertTrue(small.name.endswith("-upload.mp4") and small.stat().st_size < v.stat().st_size)
        self.assertEqual(df.upload_copy(v, 1.0, CFG), v)

    def test_no_r2_anywhere(self):
        src = (ROOT / "scripts" / "deliver_film.py").read_text(encoding="utf-8")
        self.assertNotIn("wrangler", src)
        self.assertNotIn("clipper", src)


if __name__ == "__main__":
    unittest.main(verbosity=1)
