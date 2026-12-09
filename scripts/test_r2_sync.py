"""Tests for r2_sync.py: runs, the database and the other data go to an R2 bucket as a few small archives and come back.
Run from E:\\video automation: python -I -X utf8 scripts\\test_r2_sync.py"""
import io, shutil, sqlite3, subprocess, sys, tarfile, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import r2_sync as r2

BUCKET = "bkt"


class Fake:
    """Stands in for wrangler: records every call, keeps what a put uploaded (by key), serves what a get asks for."""
    def __init__(self, fail=False):
        self.calls, self.objects, self.fail = [], {}, fail

    def __call__(self, cmd):
        self.calls.append(cmd)
        if self.fail:
            return subprocess.CompletedProcess(cmd, 1, "", "Error: boom " * 100)
        verb, target = cmd[cmd.index("object") + 1], cmd[cmd.index("object") + 2]
        key = target.split("/", 1)[1]
        path = Path(cmd[cmd.index("--file") + 1])
        if verb == "put":
            self.objects[key] = path.read_bytes()
        elif key in self.objects:
            path.write_bytes(self.objects[key])
        else:
            return subprocess.CompletedProcess(cmd, 1, "", "The specified key does not exist.")
        return subprocess.CompletedProcess(cmd, 0, "ok", "")


def build_tree(base, name="run1"):
    t = Path(base) / name
    for rel, data in {"brief.json": "{}", "video/storyboard.json": "[]", "video/renders/film.mp4": "VIDEO", "video/scene.mp4": "VIDEO",
                      "video/work/frame1.png": "PNG", "video/voice/n1.mp3": "MP3", "video-agent.lock": "", "research/DOSSIER.md": "d"}.items():
        f = t / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(data, encoding="utf-8")
    return t


def members(blob):
    with tarfile.open(fileobj=io.BytesIO(blob), mode="r:gz") as tf:
        return sorted(m.name for m in tf.getmembers() if m.isfile())


class Keep(unittest.TestCase):
    def test_renders_videos_work_and_locks_are_left_out(self):
        for rel, want in [("run1/video/renders/a.mp4", False), ("run1/x.mp4", False), ("run1/video/work/f.png", False), ("run1/a.lock", False),
                          ("run1/a/node_modules/x.js", False), ("run1/__pycache__/m.pyc", False), ("run1/video/voice/n1.mp3", True), ("run1/brief.json", True)]:
            self.assertEqual(r2.keep(Path(rel)), want, rel)


class Push(unittest.TestCase):
    def test_a_tree_goes_up_as_one_archive_without_video(self):
        with tempfile.TemporaryDirectory() as d:
            t, fake = build_tree(d), Fake()
            r2.push_tree("runs/run1", t, fake, BUCKET)
            self.assertEqual(list(fake.objects), ["trees/runs/run1.tar.gz"])
            self.assertEqual(members(fake.objects["trees/runs/run1.tar.gz"]),
                             ["run1/brief.json", "run1/research/DOSSIER.md", "run1/video/storyboard.json", "run1/video/voice/n1.mp3"])

    def test_the_wrangler_command_is_a_remote_put_into_the_bucket(self):
        with tempfile.TemporaryDirectory() as d:
            fake = Fake()
            r2.push_tree("runs/run1", build_tree(d), fake, BUCKET)
            cmd = fake.calls[0]
            self.assertEqual(cmd[:2], ["npx", "--yes"])
            self.assertIn("--remote", cmd)
            self.assertEqual(cmd[cmd.index("object") + 1:cmd.index("object") + 3], ["put", "bkt/trees/runs/run1.tar.gz"])

    def test_a_failing_wrangler_is_an_error_with_the_end_of_its_message(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(RuntimeError) as cm:
                r2.push_tree("runs/run1", build_tree(d), Fake(fail=True), BUCKET)
            self.assertIn("boom", str(cm.exception))
            self.assertLess(len(str(cm.exception)), 800)

    def test_a_missing_folder_is_an_error_not_an_empty_upload(self):
        with tempfile.TemporaryDirectory() as d:
            fake = Fake()
            with self.assertRaises(FileNotFoundError):
                r2.push_tree("x", Path(d) / "nope", fake, BUCKET)
            self.assertEqual(fake.calls, [])


class Pull(unittest.TestCase):
    def test_a_tree_comes_back_under_the_given_parent(self):
        with tempfile.TemporaryDirectory() as d:
            fake = Fake()
            r2.push_tree("runs/run1", build_tree(Path(d) / "a"), fake, BUCKET)
            dest = Path(d) / "b"
            dest.mkdir()
            r2.pull_tree("runs/run1", dest, fake, BUCKET)
            self.assertEqual((dest / "run1" / "brief.json").read_text(encoding="utf-8"), "{}")
            self.assertFalse((dest / "run1" / "video" / "scene.mp4").exists())

    def test_an_existing_folder_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as d:
            fake = Fake()
            r2.push_tree("runs/run1", build_tree(Path(d) / "a"), fake, BUCKET)
            dest = Path(d) / "b"
            (dest / "run1").mkdir(parents=True)
            (dest / "run1" / "mine.txt").write_text("keep", encoding="utf-8")
            with self.assertRaises(FileExistsError):
                r2.pull_tree("runs/run1", dest, fake, BUCKET)
            self.assertEqual((dest / "run1" / "mine.txt").read_text(encoding="utf-8"), "keep")

    def test_a_missing_object_is_an_error_that_names_it(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(RuntimeError) as cm:
                r2.pull_tree("runs/nope", Path(d), Fake(), BUCKET)
            self.assertIn("runs/nope", str(cm.exception))

    def test_an_archive_that_reaches_outside_the_folder_is_refused(self):
        with tempfile.TemporaryDirectory() as d:
            buf = io.BytesIO()
            with tarfile.open(fileobj=buf, mode="w:gz") as tf:
                info = tarfile.TarInfo("../evil.txt")
                info.size = 4
                tf.addfile(info, io.BytesIO(b"evil"))
            fake = Fake()
            fake.objects["trees/x.tar.gz"] = buf.getvalue()
            dest = Path(d) / "dest"
            dest.mkdir()
            with self.assertRaises(ValueError):
                r2.pull_tree("x", dest, fake, BUCKET)
            self.assertFalse((Path(d) / "evil.txt").exists())


class Database(unittest.TestCase):
    def make_db(self, path):
        c = sqlite3.connect(path)
        c.execute("create table runs (id text)")
        c.execute("insert into runs values ('r1'), ('r2')")
        c.commit()
        c.close()

    def test_the_database_goes_up_as_a_consistent_copy(self):
        with tempfile.TemporaryDirectory() as d:
            db, fake = Path(d) / "runs.db", Fake()
            self.make_db(db)
            r2.push_db(db, fake, BUCKET)
            self.assertEqual(list(fake.objects), ["db/runs.db"])
            out = Path(d) / "copy.db"
            out.write_bytes(fake.objects["db/runs.db"])
            c = sqlite3.connect(out)
            try:
                self.assertEqual(sorted(r[0] for r in c.execute("select id from runs")), ["r1", "r2"])
            finally:
                c.close()

    def test_a_dated_backup_is_a_new_object_and_the_latest_stays(self):
        import datetime
        with tempfile.TemporaryDirectory() as d:
            db, fake = Path(d) / "runs.db", Fake()
            self.make_db(db)
            r2.push_db(db, fake, BUCKET)
            key = r2.backup_db(db, fake, BUCKET, now=datetime.datetime(2026, 12, 9, 11, 5, 7))
            self.assertEqual(key, "db/backups/runs-20261209-110507.db")
            self.assertEqual(sorted(fake.objects), ["db/backups/runs-20261209-110507.db", "db/runs.db"])
            r2.backup_db(db, fake, BUCKET, now=datetime.datetime(2026, 12, 9, 11, 6, 0))
            self.assertEqual(len(fake.objects), 3)          # the first backup was not replaced

    def test_a_dated_backup_can_be_fetched_by_its_key(self):
        import datetime
        with tempfile.TemporaryDirectory() as d:
            db, fake = Path(d) / "runs.db", Fake()
            self.make_db(db)
            key = r2.backup_db(db, fake, BUCKET, now=datetime.datetime(2026, 12, 9, 11, 5, 7))
            new = Path(d) / "restored.db"
            r2.pull_db(new, fake, BUCKET, key=key)
            self.assertEqual(r2.run_ids(new), ["r1", "r2"])

    def test_pulling_never_replaces_a_database_that_is_there(self):
        with tempfile.TemporaryDirectory() as d:
            db, fake = Path(d) / "runs.db", Fake()
            self.make_db(db)
            r2.push_db(db, fake, BUCKET)
            with self.assertRaises(FileExistsError):
                r2.pull_db(db, fake, BUCKET)

    def test_pulling_into_a_new_place_gives_the_same_rows(self):
        with tempfile.TemporaryDirectory() as d:
            db, fake = Path(d) / "runs.db", Fake()
            self.make_db(db)
            r2.push_db(db, fake, BUCKET)
            new = Path(d) / "new" / "runs.db"
            r2.pull_db(new, fake, BUCKET)
            self.assertEqual(r2.run_ids(new), ["r1", "r2"])


if __name__ == "__main__":
    unittest.main()
