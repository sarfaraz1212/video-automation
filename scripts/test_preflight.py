"""Tests for env.json, envcfg.py and preflight.py. Run from E:\\video automation:
python -I -X utf8 scripts\\test_preflight.py"""
import json, os, re, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import preflight

REAL = Path(__file__).resolve().parent.parent / "env.json"
ME = sys.executable  # any file that exists


def good_cfg(tmp):
    return {
        "node": ME, "hyperframes": ME, "hyperframes_version": "0.9.37",
        "ffmpeg": ME, "ffprobe": ME, "python": ME, "chrome": ME, "claude": ME, "rclone": ME,
        "env": {"HF_HOME": "E:/hf-cache", "TMP": "E:/x/tmp", "TEMP": "E:/x/tmp", "npm_config_cache": "E:/x/npm"},
    }


def ok_runner(cmd, **kw):
    class R: returncode = 0; stdout = "0.9.37\n"; stderr = ""
    return R()


class Portable(unittest.TestCase):
    def test_no_machine_path_and_local_file_wins(self):
        raw = REAL.read_text(encoding="utf-8")
        self.assertNotRegex(raw, r'"[A-Za-z]:[/\\]')
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "env.json"
            p.write_text(json.dumps({"python": "python", "claude": "claude", "a": "${ROOT}/../x", "env": {"TMP": "${ROOT}/t", "KEEP": "1"}}), encoding="utf-8")
            p.with_name("env.local.json").write_text(json.dumps({"claude": "Z:/my/claude.exe", "env": {"KEEP": "2"}}), encoding="utf-8")
            cfg = envcfg.load(p)
        self.assertEqual(cfg["a"], (envcfg.ROOT.parent / "x").as_posix())
        self.assertEqual(cfg["env"], {"TMP": (envcfg.ROOT / "t").as_posix(), "KEEP": "2"})
        self.assertEqual(cfg["claude"], "Z:/my/claude.exe")
        self.assertTrue(Path(cfg["python"]).is_file())


class EnvJson(unittest.TestCase):
    def test_the_real_env_json_has_every_entry_the_task_names(self):
        cfg = envcfg.load(REAL)
        for k in ["node", "hyperframes", "hyperframes_version", "ffmpeg", "ffprobe", "python", "chrome", "claude", "rclone"]:
            self.assertIn(k, cfg, k)
        for k in ["HF_HOME", "TMP", "TEMP", "npm_config_cache"]:
            self.assertIn(k, cfg["env"], k)

    def test_no_path_in_the_real_env_json_is_on_c_except_installed_tools(self):
        cfg = envcfg.load(REAL)
        for k, v in cfg["env"].items():
            if k.startswith("VP_") or not re.search(r"[:/\\]", v):   # a switch such as VP_VISION_OLLAMA=1 is not a path
                continue
            self.assertTrue(v.upper().startswith("E:"), f"{k}={v}")


class ChildEnv(unittest.TestCase):
    def test_ffmpeg_and_node_folders_lead_the_path_and_temp_goes_to_e(self):
        cfg = good_cfg(None)
        cfg["ffmpeg"] = "C:/tools/ff/bin/ffmpeg.exe"; cfg["node"] = "C:/n/node.exe"
        e = envcfg.child_env(cfg, base={"PATH": "X"})
        parts = e["PATH"].split(os.pathsep)
        self.assertEqual(parts[0].replace("\\", "/"), "C:/tools/ff/bin")
        self.assertIn("C:/n", [p.replace("\\", "/") for p in parts])
        self.assertEqual(e["TMP"].replace("\\", "/"), "E:/x/tmp")
        self.assertEqual(e["HF_HOME"].replace("\\", "/"), "E:/hf-cache")
        self.assertEqual(e["npm_config_cache"].replace("\\", "/"), "E:/x/npm")

    def test_load_reads_a_given_file(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "env.json"; p.write_text(json.dumps(good_cfg(d)), encoding="utf-8")
            self.assertEqual(envcfg.load(p)["node"], ME)


class Preflight(unittest.TestCase):
    def test_all_good_prints_ok_for_every_entry_and_exits_zero(self):
        res = preflight.check(good_cfg(None), runner=ok_runner)
        self.assertTrue(all(r["ok"] for r in res), [r for r in res if not r["ok"]])
        names = {r["name"] for r in res}
        for n in ["node", "hyperframes", "ffmpeg", "ffprobe", "python", "HF_HOME", "TMP", "TEMP", "chrome", "claude", "rclone"]:
            self.assertIn(n, names)
        self.assertEqual(preflight.report(res, out=lambda s: None), 0)

    def test_a_missing_tool_gets_a_fix_line_and_a_nonzero_exit(self):
        cfg = good_cfg(None); cfg["ffmpeg"] = "C:/nope/ffmpeg.exe"
        res = preflight.check(cfg, runner=ok_runner)
        bad = [r for r in res if not r["ok"]]
        self.assertEqual([r["name"] for r in bad], ["ffmpeg"])
        self.assertIn("ffmpeg", bad[0]["fix"])
        lines = []
        self.assertEqual(preflight.report(res, out=lines.append), 1)
        self.assertTrue(any(l.startswith("FIX") and "ffmpeg" in l for l in lines))
        self.assertTrue(any(l.startswith("OK") and "node" in l for l in lines))

    def test_a_wrong_hyperframes_version_fails_with_the_pin_in_the_fix(self):
        def runner(cmd, **kw):
            class R: returncode = 0; stdout = "0.9.12\n"; stderr = ""
            return R()
        res = preflight.check(good_cfg(None), runner=runner)
        hf = [r for r in res if r["name"] == "hyperframes"][0]
        self.assertFalse(hf["ok"]); self.assertIn("0.9.37", hf["fix"])

    def test_temp_or_cache_on_c_fails(self):
        cfg = good_cfg(None); cfg["env"]["TMP"] = "C:/Users/x/AppData/Local/Temp"
        res = preflight.check(cfg, runner=ok_runner)
        tmp = [r for r in res if r["name"] == "TMP"][0]
        self.assertFalse(tmp["ok"]); self.assertIn("E:", tmp["fix"])

    def test_a_tool_that_exits_nonzero_fails(self):
        def runner(cmd, **kw):
            class R: returncode = 1; stdout = ""; stderr = "boom"
            return R()
        res = preflight.check(good_cfg(None), runner=runner)
        self.assertFalse([r for r in res if r["name"] == "node"][0]["ok"])


if __name__ == "__main__":
    unittest.main()
