"""Copies the sound-effect files into kit/assets/sfx/ (they are Pixabay and Freesound files, kept out of git; the credits stay in).
Source: E:\\coding\\shorts-github\\zorawar-singh\\.media\\audio\\sfx\\ (from env.json "shorts_repo").

    python -I -X utf8 kit\\tools\\fetch_sfx.py
"""
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
DEST = ROOT / "kit" / "assets" / "sfx"


def fetch(src=None, dest=DEST):
    sys.path.insert(0, str(ROOT / "scripts"))
    import envcfg
    cfg = envcfg.load()
    src = Path(src or Path(cfg["shorts_repo"]) / "zorawar-singh" / ".media" / "audio" / "sfx")
    dest.mkdir(parents=True, exist_ok=True)
    n = 0
    for f in sorted(src.glob("*.mp3")):
        target = dest / f.name
        if not target.exists() or target.stat().st_size != f.stat().st_size:
            shutil.copyfile(f, target)
            n += 1
    return n, len(list(dest.glob("*.mp3")))


if __name__ == "__main__":
    copied, total = fetch()
    print(f"sfx: copied {copied}, {total} files in {DEST}")
    sys.exit(0 if total >= 27 else 1)
