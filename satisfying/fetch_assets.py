"""Downloads the two fonts (SIL Open Font License, commercial use allowed) into satisfying/assets/ and records them.

Run once: python -X utf8 -m satisfying.fetch_assets
"""
import hashlib
import json
import urllib.request
from pathlib import Path

ASSETS = Path(__file__).resolve().parent / "assets"
BASE = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
FILES = [("ArchivoBlack-Regular.ttf", "archivoblack/ArchivoBlack-Regular.ttf", "Archivo Black"),
         ("Unbounded.ttf", "unbounded/Unbounded%5Bwght%5D.ttf", "Unbounded")]


def main():
    ASSETS.mkdir(exist_ok=True)
    credits = []
    for name, path, font in FILES:
        with urllib.request.urlopen(BASE + path, timeout=60) as reply:
            data = reply.read()
        if data[:4] != b"\x00\x01\x00\x00":
            raise SystemExit(f"{BASE + path} did not return a font file.")
        (ASSETS / name).write_bytes(data)
        credits.append({"asset": f"{font} (font)", "file": name, "source": BASE + path, "licence": "SIL Open Font License 1.1",
                        "licence_url": BASE + path.split("/")[0] + "/OFL.txt", "sha256": hashlib.sha256(data).hexdigest()})
        print(f"{name}: {len(data)} bytes")
    (ASSETS / "credits.json").write_text(json.dumps(credits, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
