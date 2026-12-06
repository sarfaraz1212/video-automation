"""Stages the Zorawar fixture as a film folder somewhere else (so builds, renders and sheets never land inside the repo tree).

    python -I -X utf8 scripts\\fixture_film.py <dest dir>

The scenes stay in kit/fixtures/zorawar (their imports are relative to the kit): the staged folder gets a scenes.mjs that
re-exports them by absolute file URL, so the module identity is the same as in the golden build.
"""
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIX = ROOT / "kit" / "fixtures" / "zorawar"


def stage(dest):
    dest = Path(dest)
    dest.mkdir(parents=True, exist_ok=True)
    for name in ("narration", "voice", "plain", "takes"):
        if (dest / name).exists():
            shutil.rmtree(dest / name)
        shutil.copytree(FIX / name, dest / name)
    shutil.copy2(FIX / "film.json", dest / "film.json")
    (dest / "scenes.mjs").write_text(f"export * from {FIX.joinpath('scenes.mjs').as_uri().__repr__().replace(chr(39), chr(34))};\n", encoding="utf-8")
    return dest


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    print(stage(sys.argv[1]))
