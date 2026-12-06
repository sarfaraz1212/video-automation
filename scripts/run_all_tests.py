"""Runs every test suite of the project and prints the counts (put them in STATE).

    python -I -X utf8 scripts\\run_all_tests.py [--quick]

Suites: n8n\\scripts\\test_*.py (run from n8n\\), scripts\\test_*.py and kit\\tools\\test_*.py (run from the project root),
and the kit's node tests: node --test "kit/test/*.test.mjs" (Node 24 does not take a bare directory).
--quick skips the node suite (it builds the Zorawar fixture several times).
"""
import glob
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg

ROOT = Path(__file__).resolve().parent.parent


def count_python(out):
    m = re.search(r"Ran (\d+) tests?", out)
    if m:
        return int(m.group(1))
    return len(re.findall(r"^PASS ", out, re.M)) + len(re.findall(r"^FAIL ", out, re.M))


def count_node(out):
    p = re.search(r"ℹ pass (\d+)", out)
    f = re.search(r"ℹ fail (\d+)", out)
    return (int(p.group(1)) if p else 0) + (int(f.group(1)) if f else 0)


def run_one(cfg, cmd, cwd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", env=envcfg.child_env(cfg))
    return r.returncode, (r.stdout or "") + (r.stderr or "")


def main(argv):
    cfg = envcfg.load()
    py = cfg["python"]
    rows, bad = [], 0
    suites = [("n8n", ROOT / "n8n", sorted(glob.glob(str(ROOT / "n8n" / "scripts" / "test_*.py")))),
              ("scripts", ROOT, sorted(glob.glob(str(ROOT / "scripts" / "test_*.py")))),
              ("kit/tools", ROOT, sorted(glob.glob(str(ROOT / "kit" / "tools" / "test_*.py"))))]
    for name, cwd, files in suites:
        total, nfail = 0, 0
        for f in files:
            rel = str(Path(f).relative_to(cwd))
            code, out = run_one(cfg, [py, "-I", "-X", "utf8", rel], cwd)
            n = count_python(out)
            total += n
            if code != 0:
                nfail += 1
                print(f"FAILED {rel}\n{out[-1500:]}")
        rows.append((name, len(files), total, nfail))
        bad += nfail
    if "--quick" not in argv:
        code, out = run_one(cfg, [cfg["node"], "--test", "kit/test/*.test.mjs"], ROOT)
        n = count_node(out)
        nf = int(re.search(r"ℹ fail (\d+)", out).group(1)) if re.search(r"ℹ fail (\d+)", out) else 1
        rows.append(("kit node", len(glob.glob(str(ROOT / "kit" / "test" / "*.test.mjs"))), n, nf))
        bad += nf
        if code != 0:
            print(out[-2500:])
    print(f"{'suite':12s} {'files':>5s} {'tests':>6s} {'failing files/tests':>20s}")
    for name, files, tests, nf in rows:
        print(f"{name:12s} {files:5d} {tests:6d} {nf:20d}")
    print(f"TOTAL tests {sum(r[2] for r in rows)}; {'ALL GREEN' if not bad else str(bad) + ' failing'}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
