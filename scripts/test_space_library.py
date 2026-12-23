"""The functions space/lib/API.md documents are the functions a Scene gets on `k`. Run from E:\\video automation: python -I -X utf8 scripts\\test_space_library.py"""
import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import envcfg

JS = """import('./space.js').then(({ makeKit }) => {
  const k = makeKit({ start: 0, end: 4, sentences: [] }, { stars: 0.5 }, { catalogue: {}, textures: {} });
  console.log(JSON.stringify(Object.keys(k).filter((n) => typeof k[n] === 'function')));
});"""


class Library(unittest.TestCase):
    def test_api_md_and_the_library_name_the_same_functions(self):
        r = subprocess.run([envcfg.load()["node"], "-e", JS], cwd=ROOT / "space" / "lib", capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(r.returncode, 0, r.stderr[-800:])
        documented = re.findall(r"^### `(\w+)\(", (ROOT / "space" / "lib" / "API.md").read_text(encoding="utf-8"), re.M)
        self.assertEqual(len(documented), len(set(documented)))
        self.assertEqual(sorted(documented), sorted(json.loads(r.stdout)))


if __name__ == "__main__":
    unittest.main()
