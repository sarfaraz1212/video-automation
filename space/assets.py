"""The 3D assets of Space films: what may be used, where it comes from, and a download that cannot keep a damaged file."""
import hashlib
import urllib.request
from pathlib import Path

FILES = Path(__file__).resolve().parent / "assets" / "files"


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
