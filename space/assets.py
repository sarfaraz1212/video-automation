"""The 3D assets of Space films: what may be used, where it comes from, and a download that cannot keep a damaged file.

    python -X utf8 -m space.assets fetch      downloads every catalogue file that is missing or differs
"""
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent / "assets"
FILES = HERE / "files"
CATALOGUE = HERE / "catalogue.json"
LICENCES = {"public domain", "CC0", "NASA media", "CC BY 4.0"}


def check_licences(entries):
    for e in entries:
        if e.get("licence") not in LICENCES:
            raise ValueError(f"asset {e.get('id')}: the licence {e.get('licence')!r} is not allowed")


def catalogue(path=CATALOGUE):
    """{id: entry}. Refuses the whole file when one licence is not allowed."""
    entries = json.loads(Path(path).read_text(encoding="utf-8"))
    check_licences(entries)
    return {e["id"]: e for e in entries}


def credits(entries):
    """credits.txt: one line per asset used."""
    return "".join(f"{e['id']}: {e['credit']} ({e['licence']}) {e['source_page']}\n" for e in entries)


def _sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def download(url, dest, opener=urllib.request.urlopen, tries=3):
    """Saves `url` as `dest` and returns its SHA-256. The file appears only when it has its declared length and, for a JPEG, its end mark."""
    dest = Path(dest)
    dest.parent.mkdir(parents=True, exist_ok=True)
    part = dest.with_name(dest.name + ".part")
    for k in range(tries):
        try:
            with opener(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
                declared, data = r.headers.get("Content-Length"), r.read()
            if declared is None or len(data) != int(declared):
                raise OSError(f"{len(data)} bytes, {declared} declared")
            if dest.suffix in (".jpg", ".jpeg") and not data.endswith(b"\xff\xd9"):
                raise OSError("the JPEG has no end mark")
            part.write_bytes(data)
            part.replace(dest)
            return hashlib.sha256(data).hexdigest()
        except OSError as e:
            part.unlink(missing_ok=True)
            if k == tries - 1:
                raise OSError(f"could not download {url}: {e}") from e


def fetch(entries, files=FILES, opener=urllib.request.urlopen, log=print):
    """Downloads each entry's files that are missing or differ from their SHA-256; returns how many."""
    check_licences(entries)
    count = 0
    for e in entries:
        for key, name in e["files"].items():
            path, want = Path(files) / name, e["sha256"][key]
            if path.is_file() and _sha(path) == want:
                continue
            got = download(e["urls"][key], path, opener)
            if got != want:
                path.unlink()
                raise ValueError(f"{name}: SHA-256 {got[:12]} is not the catalogue's {want[:12]}")
            log(f"downloaded {name}")
            count += 1
    return count


if __name__ == "__main__":
    if sys.argv[1:] != ["fetch"]:
        raise SystemExit("usage: python -X utf8 -m space.assets fetch")
    entries = list(catalogue().values())
    n = fetch(entries)
    print(f"{sum(len(e['files']) for e in entries)} files present and matching, {n} downloaded")
