"""Tests for open_findings.py. Run: python -I -X utf8 scripts/test_open_findings.py"""
import json, os, socket, subprocess, sys, tempfile, unittest, urllib.request
from pathlib import Path
HERE = Path(__file__).resolve().parent


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


class T(unittest.TestCase):
    def test_starts_server_once_and_returns_run_url(self):
        with tempfile.TemporaryDirectory() as d:
            port = free_port()
            env = {**os.environ, "VP_PIPELINE_DIR": d, "OPEN_REPORTS": "0", "VP_GUI_PORT": str(port)}
            pid = None
            try:
                for _ in (1, 2):   # second call must not start a second server
                    r = subprocess.run([sys.executable, "-X", "utf8", str(HERE / "open_findings.py"), "r1"], capture_output=True, env=env, encoding="utf-8", timeout=60)
                    self.assertEqual(r.returncode, 0, r.stderr)
                    out = json.loads(r.stdout.strip().splitlines()[0])
                    self.assertEqual(out["url"], f"http://127.0.0.1:{port}/run/r1")
                body = urllib.request.urlopen(f"http://127.0.0.1:{port}/").read().decode("utf-8")
                self.assertIn("Videos", body)
            finally:
                try:
                    urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{port}/shutdown", data=b"", method="POST"), timeout=3)
                except Exception:
                    pass


if __name__ == "__main__":
    unittest.main()
