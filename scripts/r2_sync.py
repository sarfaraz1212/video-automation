"""The project's data in an R2 bucket (env.json: r2_bucket), as a few small archives. Renders and every video are never uploaded.

    python -I -X utf8 scripts\\r2_sync.py push-run <run dir>     one run (brief, research, script, storyboard, scenes, voice, review)
    python -I -X utf8 scripts\\r2_sync.py pull-run <run id>      it comes back into pipeline\\runs\\ (never over a folder that is there)
    python -I -X utf8 scripts\\r2_sync.py push-db                runs.db, a consistent copy (sqlite's own backup)
    python -I -X utf8 scripts\\r2_sync.py backup-db              runs.db again as db/backups/runs-<date>-<time>.db (a new object each time)
    python -I -X utf8 scripts\\r2_sync.py pull-db [--force]      into pipeline\\runs.db (refuses to replace one that is there)
    python -I -X utf8 scripts\\r2_sync.py push-all               db + every run + sound effects + usage log + Zorawar's real voice clips
    python -I -X utf8 scripts\\r2_sync.py pull-all               the same, back: what exists on this PC is kept, the rest is fetched

Keys: trees/<name>.tar.gz (runs are trees/runs/<run id>.tar.gz) and db/runs.db. R2 has no listing in wrangler, so the keys are fixed
and `pull-all` finds the run ids in the pulled runs.db. Wrangler is called the way E:\\clipper\\deliver.py calls it (`npx wrangler ... --remote`);
a file over 300 MiB cannot go that way (no archive here comes close). Nothing is public: the bucket has no public URL.
Left out on purpose: renders and video (.mp4/.mov), work\\ folders, node_modules, __pycache__, .lock files, secrets, n8n's own database.
"""
import datetime
import os
import shutil
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg

SKIP_DIRS = {"renders", "work", "node_modules", "__pycache__"}
SKIP_SUFFIX = {".mp4", ".mov", ".lock"}
EXTRAS = {"extra/accept-zorawar": (ROOT / "pipeline" / "tmp", "accept-zorawar"),
          "extra/eval-zorawar": (ROOT / "pipeline" / "tmp", "eval-zorawar"),
          "extra/sfx": (ROOT / "kit" / "assets", "sfx"),
          "extra/logs": (ROOT, "logs")}
DB_KEY = "db/runs.db"


def keep(rel):
    """Is this file (a path starting with its tree's folder name) part of an upload? No video, no work files, no locks."""
    rel = Path(rel)
    return not (set(rel.parts[:-1]) & SKIP_DIRS) and rel.suffix.lower() not in SKIP_SUFFIX


def tree_key(name):
    return f"trees/{name}.tar.gz"


def put_cmd(bucket, key, file):
    return ["npx", "--yes", "wrangler", "r2", "object", "put", f"{bucket}/{key}", "--file", str(file), "--remote"]


def get_cmd(bucket, key, file):
    return ["npx", "--yes", "wrangler", "r2", "object", "get", f"{bucket}/{key}", "--file", str(file), "--remote"]


def _run(runner, cmd, what):
    r = runner(cmd)
    if r.returncode:
        raise RuntimeError(f"{what} failed (wrangler exit {r.returncode}): {(r.stderr or r.stdout or '').strip()[-400:]}")


def make_archive(src, out):
    """tar.gz of the kept files of a folder, each named <folder>/<path inside>. Returns the number of files."""
    src, n = Path(src), 0
    with tarfile.open(out, "w:gz") as tf:
        for p in sorted(src.rglob("*")):
            rel = p.relative_to(src.parent)
            if p.is_file() and keep(rel):
                tf.add(p, arcname=str(rel).replace("\\", "/"))
                n += 1
    return n


def push_tree(name, src, runner, bucket):
    src = Path(src)
    if not src.is_dir():
        raise FileNotFoundError(f"{src} is not a folder")
    with tempfile.TemporaryDirectory() as d:
        arc = Path(d) / "tree.tar.gz"
        n = make_archive(src, arc)
        _run(runner, put_cmd(bucket, tree_key(name), arc), f"upload of {name}")
        return n, arc.stat().st_size if arc.exists() else 0


def _safe_members(tf, dest):
    base = Path(dest).resolve()
    out = []
    for m in tf.getmembers():
        target = (base / m.name).resolve()
        if m.name.startswith(("/", "\\")) or ".." in Path(m.name).parts or not (m.isfile() or m.isdir()) or base not in target.parents:
            raise ValueError(f"the archive holds an unsafe entry: {m.name}")
        out.append(m)
    return out


def pull_tree(name, dest_parent, runner, bucket):
    """The archive of `name` is unpacked under dest_parent. A top folder that is already there is never overwritten."""
    dest_parent = Path(dest_parent)
    with tempfile.TemporaryDirectory() as d:
        arc = Path(d) / "tree.tar.gz"
        r = runner(get_cmd(bucket, tree_key(name), arc))
        if r.returncode or not arc.is_file():
            raise RuntimeError(f"could not get {name} from the bucket: {(r.stderr or r.stdout or '').strip()[-300:]}")
        with tarfile.open(arc, "r:gz") as tf:
            members = _safe_members(tf, dest_parent)
            for top in sorted({Path(m.name).parts[0] for m in members}):
                if (dest_parent / top).exists():
                    raise FileExistsError(f"{dest_parent / top} is already there: not overwritten")
            dest_parent.mkdir(parents=True, exist_ok=True)
            tf.extractall(dest_parent, members=members, filter="data")
    return len([m for m in members if m.isfile()])


def push_db(db, runner, bucket, key=DB_KEY):
    with tempfile.TemporaryDirectory() as d:
        copy = Path(d) / "runs.db"
        src = sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)
        dst = sqlite3.connect(copy)
        src.backup(dst)
        dst.close()
        src.close()
        _run(runner, put_cmd(bucket, key, copy), f"upload of {key}")


def backup_db(db, runner, bucket, now=None):
    """A dated copy db/backups/runs-<date>-<time>.db next to the latest one; an older backup is never replaced. Returns the key."""
    key = f"db/backups/runs-{(now or datetime.datetime.now()).strftime('%Y%m%d-%H%M%S')}.db"
    push_db(db, runner, bucket, key=key)
    return key


def pull_db(dest, runner, bucket, force=False, key=DB_KEY):
    dest = Path(dest)
    if dest.exists() and not force:
        raise FileExistsError(f"{dest} is already there: not replaced (--force to replace it)")
    with tempfile.TemporaryDirectory() as d:
        got = Path(d) / "runs.db"
        r = runner(get_cmd(bucket, key, got))
        if r.returncode or not got.is_file():
            raise RuntimeError(f"could not get runs.db from the bucket: {(r.stderr or r.stdout or '').strip()[-300:]}")
        check = sqlite3.connect(got)
        try:
            check.execute("select count(*) from sqlite_master").fetchone()   # a damaged file stops here
        finally:
            check.close()                                                    # Windows cannot move a file that is still open
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(got), str(dest))


def run_ids(db):
    c = sqlite3.connect(Path(db).resolve().as_uri() + "?mode=ro", uri=True)
    try:
        return sorted(r[0] for r in c.execute("select id from runs"))
    finally:
        c.close()


def wrangler_runner(cfg):
    env = envcfg.child_env(cfg)

    def run(cmd):
        return subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace", env=env, shell=(os.name == "nt"))
    return run


def push_all(runner, bucket, say=print):
    db = ROOT / "pipeline" / "runs.db"
    push_db(db, runner, bucket)
    say("runs.db up")
    for run in sorted((ROOT / "pipeline" / "runs").glob("*")):
        if run.is_dir():
            n, size = push_tree(f"runs/{run.name}", run, runner, bucket)
            say(f"run {run.name}: {n} files, {size // 1024} KB up")
    for name, (parent, folder) in EXTRAS.items():
        if (parent / folder).is_dir():
            n, size = push_tree(name, parent / folder, runner, bucket)
            say(f"{name}: {n} files, {size // 1024} KB up")


def pull_all(runner, bucket, say=print):
    db = ROOT / "pipeline" / "runs.db"
    try:
        pull_db(db, runner, bucket)
        say("runs.db fetched")
    except FileExistsError:
        say("runs.db is already here: kept")
    todo = [(f"runs/{rid}", ROOT / "pipeline" / "runs") for rid in run_ids(db)] + [(n, parent) for n, (parent, _) in EXTRAS.items()]
    for name, parent in todo:
        try:
            say(f"{name}: {pull_tree(name, parent, runner, bucket)} files fetched")
        except FileExistsError:
            say(f"{name}: already here, kept")
        except RuntimeError as e:
            say(f"{name}: {e}")


def main(argv):
    cfg = envcfg.load()
    bucket = cfg.get("r2_bucket")
    if not bucket:
        print("r2_sync: env.json has no r2_bucket", file=sys.stderr)
        return 2
    runner = wrangler_runner(cfg)
    cmd, args = (argv[1] if len(argv) > 1 else ""), argv[2:]
    try:
        if cmd == "push-run" and len(args) == 1:
            n, size = push_tree(f"runs/{Path(args[0]).name}", args[0], runner, bucket)
            print(f"run {Path(args[0]).name}: {n} files, {size // 1024} KB up")
        elif cmd == "pull-run" and len(args) == 1:
            print(f"{pull_tree(f'runs/{args[0]}', ROOT / 'pipeline' / 'runs', runner, bucket)} files fetched")
        elif cmd == "push-db" and not args:
            push_db(ROOT / "pipeline" / "runs.db", runner, bucket)
            print("runs.db up")
        elif cmd == "backup-db" and not args:
            print("dated backup up:", backup_db(ROOT / "pipeline" / "runs.db", runner, bucket))
        elif cmd == "pull-db" and args in ([], ["--force"]):
            pull_db(ROOT / "pipeline" / "runs.db", runner, bucket, force=bool(args))
            print("runs.db fetched")
        elif cmd == "push-all" and not args:
            push_all(runner, bucket)
        elif cmd == "pull-all" and not args:
            pull_all(runner, bucket)
        else:
            print(__doc__, file=sys.stderr)
            return 2
    except (FileExistsError, FileNotFoundError, RuntimeError, ValueError) as e:
        print("r2_sync:", e, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
