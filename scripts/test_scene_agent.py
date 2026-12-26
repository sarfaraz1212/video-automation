"""Tests for scene_agent.py (write, build, look, fix, then the whole film) and self_review.py.
Run from E:\\video automation: python -I -X utf8 scripts\\test_scene_agent.py"""
import copy, json, os, re, shutil, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import ledger
import scene_agent as sa
import self_review as sr
import storyboard as st

ROOT = Path(__file__).resolve().parent.parent
CFG = envcfg.load()
FIXTURE = ROOT / "kit" / "fixtures" / "zorawar"
BOARD = json.loads((ROOT / "agents" / "examples" / "storyboard-zorawar.json").read_text(encoding="utf-8"))

# the writer stand-in: it records the prompt and writes whatever scene the test prepared
STANDIN = '''import sys, re, os
from pathlib import Path
prompt = sys.stdin.buffer.read().decode("utf-8")
home = Path(os.environ["SA_HOME"])
n = len(list(home.glob("prompt-*.txt"))) + 1
(home / f"prompt-{n}.txt").write_text(prompt, encoding="utf-8")
m = re.search(r"Write `([^`]+\\.mjs)`|fix the scene file `([^`]+)`", prompt)
out = Path(m.group(1) or m.group(2))
out.parent.mkdir(parents=True, exist_ok=True)
src = home / f"scene-{n}.mjs"
if not src.exists():
    src = home / "scene-1.mjs"
out.write_text(src.read_text(encoding="utf-8") if src.exists() else "export default function () {}", encoding="utf-8")
out.write_text(out.read_text(encoding="utf-8") + f"\\n// call {n}\\n", encoding="utf-8")   # a real writer changes the file; one that does not is stopped
print("DONE")
'''


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="sa-", dir=CFG["env"]["TMP"]))
        self.film = self.tmp / "film"
        shutil.copytree(FIXTURE / "narration", self.film / "narration")
        shutil.copy2(FIXTURE / "film.json", self.film / "film.json")
        (self.film / "storyboard.json").write_text(json.dumps(BOARD, ensure_ascii=False), encoding="utf-8")
        (self.tmp / "standin.py").write_text(STANDIN, encoding="utf-8")
        self.env = dict(os.environ, SA_HOME=str(self.tmp), VP_CLAUDE_CMD=f"\"{CFG['python']}\" -I -X utf8 \"{self.tmp / 'standin.py'}\"",
                        VP_CLAUDE_USAGE_LOG=str(self.tmp / "usage.jsonl"), VP_VISION="0")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def prompts(self):
        return [p.read_text(encoding="utf-8") for p in sorted(self.tmp.glob("prompt-*.txt"), key=lambda p: int(p.stem.split("-")[1]))]


class Parts(Base):
    def test_every_scene_kind_has_a_row_of_files_that_exist(self):
        for kind in ("hook", "journey", "court", "places", "maps", "battles", "sieges", "animals", "death-and-honour", "legacy-and-endings"):
            row = sa.row_for(kind)
            self.assertTrue(row["files"] and row["cards"], kind)
            self.assertEqual([f for f in row["files"] + row["cards"] if not Path(f).is_file()], [], kind)

    def test_reference_frames_of_a_kind_exist(self):
        refs = sa.refs_for("battles", 3)
        self.assertEqual(len(refs), 3)
        self.assertTrue(all(Path(r).is_file() for r in refs))

    def test_one_reference_frame_can_be_asked_for(self):
        refs = sa.refs_for("places", 1)                       # the first real whole-film review stopped here
        self.assertEqual(len(refs), 1)
        self.assertTrue(Path(refs[0]).is_file())

    def test_the_reviewer_sees_the_approved_drawing_of_each_building_it_judges(self):
        shots = [{"id": "D", "kind": "scene", "blocks": ["sky", "reasi", "man"]}]
        refs, note = sa.references("wazir-unknown-kind", shots)
        self.assertEqual(Path(refs[0]).name, "zorawar-v6-reasi-0019.jpg")
        self.assertTrue(all(Path(r).is_file() for r in refs) and len(refs) <= 5)
        self.assertIn("r01.jpg is the approved drawing of reasi (shot D)", note)
        refs, note = sa.references("battles", [{"id": "A", "kind": "scene", "blocks": ["sky", "man"]}])
        self.assertEqual((len(refs), note), (3, ""))

    def test_a_shot_with_a_building_is_also_shown_to_the_reviewer_zoomed_on_its_foot(self):
        # a fort lifted 40 px was passed on the whole 540x960 frame and failed once the reviewer also got a 2x view of its foot
        data = {"scene": "wazir", "kind": "places", "line": "x", "date": "1821", "battles": [],
                "shots": [{"id": "C", "kind": "scene", "blocks": ["sky", "man"], "shows": "a man"}, {"id": "D", "kind": "scene", "blocks": ["reasi"], "shows": "the fort"}]}
        (self.film / "work" / "wazir").mkdir(parents=True)
        seen = {}

        def stills(film, sid, cfg=None, seams=False, zoom=()):
            seen["zoom"] = list(zoom)
            return [{"file": f, "scene": sid, "shot": s, "why": w, "t": 1.0, "ts": 1.0} for f, s, w in
                    (("wazir-C-m.png", "C", "middle"), ("wazir-D-m.png", "D", "middle"), ("wazir-D-m-zoom.png", "D", "zoom"))]

        def review(frames, items, ctx, refs, **kw):
            seen["frames"], seen["ctx"] = [Path(f).name for f in frames], ctx
            seen.setdefault("calls", []).append((list(items), seen["frames"]))
            return {"results": []}

        old = (sa.take_stills, sa.vr.review, sa.vr.update_fixes)
        sa.take_stills, sa.vr.review, sa.vr.update_fixes = stills, review, lambda *a, **k: None
        try:
            sa.look_scene(self.film, "wazir", data)
        finally:
            sa.take_stills, sa.vr.review, sa.vr.update_fixes = old
        self.assertEqual(seen["zoom"], ["D"])
        self.assertIn("wazir-D-m-zoom.png", seen["frames"])
        self.assertIn("2x", seen["ctx"]["frames"]["wazir-D-m-zoom.png"]["view"])
        self.assertNotIn("view", seen["ctx"]["frames"]["wazir-D-m.png"])
        # asked among ten other questions the lifted fort still passed: the footing is a question of its own
        foot = [(items, frames) for items, frames in seen["calls"] if "fort-grounded" in items]
        self.assertEqual(foot, [(["fort-grounded"], ["wazir-D-m.png", "wazir-D-m-zoom.png"])])

    def test_the_scene_data_carries_shot_times_and_words(self):
        d = sa.scene_data(self.film, "wazir")
        self.assertEqual(d["scene"], "wazir")
        self.assertEqual(d["shots"][0]["t0"], 0)
        self.assertEqual(d["shots"][-1]["t1"], d["dur"])
        self.assertTrue(all(a["t1"] == b["t0"] for a, b in zip(d["shots"], d["shots"][1:])))
        self.assertEqual(d["words"][0]["t"] >= 0.3, True)
        self.assertEqual(d["kind"], next(s for s in BOARD["scenes"] if s["id"] == "wazir")["kind"])

    def test_the_items_of_a_shot_follow_its_kind_and_blocks(self):
        scene = sa.items_for({"kind": "scene", "blocks": ["sky", "reasi", "man"]})
        self.assertIn("level", scene)
        self.assertIn("fort-grounded", scene)
        self.assertIn("figures-natural", scene)
        self.assertIn("figures-natural", sa.items_for({"kind": "fight", "blocks": []}))
        self.assertNotIn("period-map", scene)
        self.assertIn("on-the-map", sa.items_for({"kind": "map", "blocks": [], "battles": ["x"]}, modes={"x": "map"}))
        self.assertNotIn("on-the-map", sa.items_for({"kind": "map", "blocks": []}))
        self.assertNotIn("transition-smooth", sa.items_for({"kind": "fight", "blocks": ["groundFight"]}))

    def test_the_rig_sheet_names_every_motion_verb_pose_and_figure_kind(self):
        sheet = sa.rig_sheet()
        for v in sa.VERBS:
            self.assertIn(f"`{v}(", sheet)
        for word in ("swordDown", "offer", "hero", "jawan", "glowFace(svg, id)", "pagriPlain", "`toon(p, pal, o)`", "moves `<id>-RA`"):
            self.assertIn(word, sheet)

    def test_the_writer_sees_this_films_own_drawings_without_opening_them(self):
        (self.film / "new").mkdir()
        (self.film / "new" / "hook.mjs").write_text("// hut   a mud hut, base on y\nimport { r2 } from '../kit.mjs';\nexport function hut(id, x, y, k = 1) { return ''; }\nexport const HUES = { a: 1 };\n", encoding="utf-8")
        (self.film / "new" / "hook.test.mjs").write_text("export function notMe() {}\n", encoding="utf-8")
        (self.film / "new" / "wazir.mjs").write_text("export function mine() {}\n", encoding="utf-8")
        (self.film / "cast.mjs").write_text("// the hero, drawn once\nexport function hero(id, k, o = {}) { return ''; }\n", encoding="utf-8")
        (self.film / "scenes").mkdir()
        (self.film / "scenes" / "hook.mjs").write_text("import { sky, man } from '../kit.mjs';\nimport { hut } from '../new/hook.mjs';\nexport default function () {}\n", encoding="utf-8")
        text = sa.write_prompt(self.film, "wazir", sa.scene_data(self.film, "wazir"), sa.envcfg.load())
        part = text[:text.index("# Output contract")]
        for want in ("### `../new/hook.mjs`", "// hut   a mud hut, base on y", "`hut(id, x, y, k = 1)`", "`const HUES`",
                     "### `../cast.mjs`", "`hero(id, k, o = {})`", "- `scenes/hook.mjs`: ../kit.mjs: sky, man; ../new/hook.mjs: hut", "## The rig"):
            self.assertIn(want, part)
        self.assertNotIn("notMe", text)                   # a test file is not a drawing
        self.assertNotIn("`mine()`", text)                # this scene's own file is the one being rewritten

    def test_a_film_with_nothing_drawn_yet_says_so_and_a_huge_one_is_cut(self):
        text = sa.write_prompt(self.film, "wazir", sa.scene_data(self.film, "wazir"), sa.envcfg.load())
        self.assertIn("None yet: this scene is the first to add any.", text)
        (self.film / "new").mkdir()
        for i in range(60):
            (self.film / "new" / f"x{i:02d}.mjs").write_text("".join(f"export function f{i}_{j}(id, x, y, k = 1) {{}}\n" for j in range(40)), encoding="utf-8")
        self.assertLessEqual(len(sa.film_digest(self.film, "wazir")), sa.DIGEST_MAX + 200)
        self.assertIn("… (cut here", sa.film_digest(self.film, "wazir"))


class Loop(Base):
    def hooks(self, builds, looks):
        calls = {"build": 0, "look": 0}

        def build(film, sid, **kw):
            calls["build"] += 1
            return builds[min(calls["build"], len(builds)) - 1]

        def look(film, sid, data, **kw):
            calls["look"] += 1
            return looks[min(calls["look"], len(looks)) - 1]
        return dict(build=build, look=look), calls

    def test_a_clean_scene_takes_one_writer_call(self):
        hooks, calls = self.hooks([[]], [[]])
        r = sa.one_scene(self.film, "wazir", env=self.env, **hooks)
        self.assertEqual((r["calls"], r["rounds"], r["problems"]), (1, 0, []))
        self.assertEqual(calls, {"build": 1, "look": 1})
        p = self.prompts()[0]
        self.assertNotIn("{{", p)
        self.assertIn("scene.json", p)
        self.assertIn("scenes/wazir.mjs", p)

    def test_the_usage_limit_stops_the_run_instead_of_being_one_more_problem(self):
        def look(*a, **kw):
            raise sa.claude_cli.LimitReached("Claude usage limit reached: resets 6:20pm")
        with self.assertRaises(sa.claude_cli.LimitReached):
            sa.one_scene(self.film, "wazir", env=self.env, build=lambda *a, **kw: [], look=look)

    def test_after_the_usage_limit_no_later_scene_starts(self):
        started = []

        def one(film, sid, **kw):
            started.append(sid)
            raise sa.claude_cli.LimitReached("Claude usage limit reached: resets 4:20am")
        class Ahead:  # the worker takes the next scene before the main thread cancels it (the s07 call after s06 hit the limit)
            def __init__(self, **kw): pass
            def __enter__(self): return self
            def __exit__(self, *a): return False
            def map(self, fn, items):
                out = []
                for i in items:
                    try:
                        out.append(fn(i))
                    except Exception as e:
                        out.append(e)
                raise next(o for o in out if isinstance(o, Exception))
        old = (sa.setup, sa.draw_cast, sa.one_scene, sa.ThreadPoolExecutor)
        sa.setup, sa.one_scene, sa.ThreadPoolExecutor = lambda *a, **k: None, one, Ahead
        sa.draw_cast = lambda *a, **k: {"calls": 0, "cost": 0.0, "need": [], "problems": []}
        try:
            with self.assertRaises(sa.claude_cli.LimitReached):
                sa.scenes(self.film, log=lambda m: None)
        finally:
            sa.setup, sa.draw_cast, sa.one_scene, sa.ThreadPoolExecutor = old
        self.assertEqual(len(started), 1, started)

    def test_build_problems_go_back_before_anyone_looks(self):
        hooks, calls = self.hooks([["[edges] wazir: flag x is 40 % outside"], []], [[]])
        r = sa.one_scene(self.film, "wazir", env=self.env, **hooks)
        self.assertEqual((r["calls"], r["rounds"], r["problems"]), (2, 1, []))
        self.assertEqual(calls, {"build": 2, "look": 1})
        self.assertIn("40 % outside", self.prompts()[1])
        self.assertIn("fix the scene file", self.prompts()[1])

    def test_vision_fails_go_back_as_findings_without_images(self):
        fail = [{"frame": "wazir-D-m.png", "item": "fort-grounded", "note": "the fort hangs above the hill", "fix": "set it down", "shot": "D", "t": 20.0}]
        hooks, _ = self.hooks([[]], [fail, []])
        r = sa.one_scene(self.film, "wazir", env=self.env, **hooks)
        self.assertEqual((r["rounds"], r["problems"]), (1, []))
        self.assertIn("the fort hangs above the hill", self.prompts()[1])
        self.assertIn("shot D, fort-grounded", self.prompts()[1])
        self.assertNotIn(".png", self.prompts()[1])  # the writer never opens frames; the vision model does

    def test_writer_cannot_shoot_stills(self):
        text = sa.write_prompt(self.film, "wazir", sa.scene_data(self.film, "wazir"), sa.envcfg.load())
        self.assertNotIn("stills.mjs", text)
        self.assertNotIn("{{", text)

    def test_the_spec_leads_the_scene_prompt_only_when_there_is_one(self):
        write = lambda: sa.write_prompt(self.film, "wazir", sa.scene_data(self.film, "wazir"), sa.envcfg.load())
        self.assertNotIn("THE USER'S SPEC", write())
        (self.film.parent / "docs").mkdir(exist_ok=True)
        (self.film.parent / "docs" / "SPEC.md").write_text("## Look\nThe Panj Pyare wear saffron.", encoding="utf-8")
        self.assertIn("The Panj Pyare wear saffron.", write())

    def test_writer_reads_the_kit_on_one_page(self):
        text = sa.write_prompt(self.film, "wazir", sa.scene_data(self.film, "wazir"), sa.envcfg.load())
        page = (sa.ROOT / "kit" / "REFERENCE.md").read_text(encoding="utf-8")
        self.assertIn("kit/REFERENCE.md", text)
        self.assertNotIn("blocks.json", text)
        self.assertIn("`title(S, id, t, d, text, o = {})`", page)   # the options object is not cut off
        self.assertIn("whoosh", page)
        self.assertIn("**safe-zone**", page)

    def test_the_writer_gets_its_kit_lines_in_the_prompt_and_does_not_build(self):
        text = sa.write_prompt(self.film, "wazir", sa.scene_data(self.film, "wazir"), sa.envcfg.load())
        self.assertIn("- `dograFort(", text)                   # a block of the plan
        self.assertNotIn("- `akaliBoat(", text)                # not in the plan
        self.assertIn("## Sounds", text)
        self.assertIn("**safe-zone**", text)
        self.assertNotIn("kit/build.mjs", text)                # the pipeline builds; the writer does not
        tools = []
        old = sa.claude_cli.run
        sa.claude_cli.run = lambda prompt, **kw: tools.append(kw["tools"]) or {"cost": 0.0}
        try:
            sa._session("w", self.film, "wazir", self.env, sa.envcfg.load(), build=False)
            sa._session("f", self.film, "wazir", self.env, sa.envcfg.load())
        finally:
            sa.claude_cli.run = old
        self.assertFalse(any(t.startswith("Bash") for t in tools[0]), tools[0])
        self.assertTrue(any(t.startswith("Bash") for t in tools[1]), tools[1])

    def test_a_resume_does_not_pay_again_for_fix_rounds_the_same_file_had(self):
        (self.film / "scenes").mkdir()
        (self.film / "scenes" / "wazir.mjs").write_text("// fixed once", encoding="utf-8")
        hooks, _ = self.hooks([["[safe-zone] wazir: text too low"]], [[]])
        r = sa.one_scene(self.film, "wazir", env=self.env, keep=True, rounds=1, **hooks)
        self.assertEqual((r["calls"], r["rounds"]), (1, 1))
        r = sa.one_scene(self.film, "wazir", env=self.env, keep=True, rounds=2, **hooks)   # resumed: one round left
        self.assertEqual((r["calls"], r["rounds"]), (1, 2))
        r = sa.one_scene(self.film, "wazir", env=self.env, keep=True, rounds=2, **hooks)   # resumed again: none left
        self.assertEqual((r["calls"], r["rounds"]), (0, 2))

    def test_after_three_rounds_what_is_left_is_listed(self):
        hooks, _ = self.hooks([["[safe-zone] wazir: text too low"]], [[]])
        r = sa.one_scene(self.film, "wazir", env=self.env, rounds=3, **hooks)
        self.assertEqual((r["calls"], r["rounds"]), (4, 3))
        self.assertIn("text too low", r["problems"][0])

    def test_a_fix_that_changes_nothing_stops_the_rounds(self):
        hooks, _ = self.hooks([["[safe-zone] wazir: text too low"]], [[]])
        old = sa._session
        sa._session = lambda *a, **k: (old(*a, **k), (self.film / "scenes" / "wazir.mjs").write_text("same", encoding="utf-8"))[0]   # always the same file
        try:
            r = sa.one_scene(self.film, "wazir", env=self.env, rounds=3, **hooks)
        finally:
            sa._session = old
        self.assertEqual((r["calls"], r["rounds"]), (2, 1))     # the write made "same", the first fix left it so: stop, not 3 rounds
        self.assertIn("text too low", r["problems"][0])

    def test_after_a_vision_fail_only_the_failed_shots_are_looked_at_again(self):
        fail = [{"frame": "wazir-D-m.png", "item": "level", "note": "flat", "fix": "", "shot": "D", "t": 20.0}]
        asked = []

        def look(film, sid, data, only=None, **kw):
            asked.append(only and sorted(only))
            return fail if len(asked) == 1 else []
        r = sa.one_scene(self.film, "wazir", env=self.env, build=lambda film, sid, **kw: [], look=look)
        self.assertEqual((r["problems"], asked), ([], [None, ["D"]]))

    def test_a_scene_that_passed_is_not_paid_for_again_until_it_changes(self):
        hooks, calls = self.hooks([[]], [[]])
        sa.one_scene(self.film, "wazir", env=self.env, **hooks)
        r = sa.one_scene(self.film, "wazir", env=self.env, keep=True, **hooks)
        self.assertEqual((r["calls"], r["problems"], calls["look"]), (0, [], 1))
        with open(self.film / "scenes" / "wazir.mjs", "a", encoding="utf-8") as f:
            f.write("\n// changed by hand\n")
        sa.one_scene(self.film, "wazir", env=self.env, keep=True, **hooks)
        self.assertEqual(calls["look"], 2)

    def test_an_existing_scene_is_kept_and_only_fixed(self):
        (self.film / "scenes").mkdir()
        (self.film / "scenes" / "wazir.mjs").write_text("// seeded", encoding="utf-8")
        hooks, _ = self.hooks([["[crossfade-length] wazir shot C fades in over 0.80 s"], []], [[]])
        r = sa.one_scene(self.film, "wazir", env=self.env, keep=True, **hooks)
        self.assertEqual((r["calls"], r["rounds"]), (1, 1))
        self.assertIn("fix the scene file", self.prompts()[0])


class Finish(Base):
    def test_what_the_final_check_finds_goes_back_to_that_scenes_writer_and_the_film_is_made_again(self):
        # the first real run: every scene passed, then `hyperframes check` stopped the render on a hidden title nobody was told about
        import make_film, self_review
        (self.film / "project").mkdir()
        (self.film / "project" / "build-data.json").write_text(json.dumps({"scenes": [{"id": "hook", "off": 0, "dur": 10}, {"id": "wazir", "off": 10, "dur": 20}]}), encoding="utf-8")
        stopped = {"film": "x.mp4", "failed": "check", "steps": [{"name": "check", "ok": False, "detail": {"errors": [
            {"code": "text_occluded", "message": "Text is hidden beneath an opaque element.", "time": 16.85, "text": "1836", "selector": "#x-t5 > span"}]}}]}
        made, sent = [stopped, {"film": "x.mp4", "failed": None, "steps": []}], []
        old = (sa.build_film, sa._session, sa.fix_prompt, make_film.make_film, self_review.write)
        sa.build_film = lambda *a, **k: []
        sa.fix_prompt = lambda film, sid, problems, fails, cfg: f"{sid}: {problems}"
        sa._session = lambda prompt, film, sid, env, cfg: sent.append(prompt) or {"cost": 0.1}
        make_film.make_film = lambda *a, **k: made.pop(0)
        self_review.write = lambda film: {"fails": 0}
        try:
            r = sa.whole(self.film, look=False, log=lambda m: None)
        finally:
            sa.build_film, sa._session, sa.fix_prompt, make_film.make_film, self_review.write = old
        self.assertEqual((r["failed_step"], r["film"], len(sent)), (None, "x.mp4", 1))
        self.assertTrue(sent[0].startswith("wazir:") and "1836" in sent[0] and "hidden beneath" in sent[0], sent)


class Setup(Base):
    def test_the_shim_and_silent_voice_are_made_and_a_scene_builds_alone(self):
        scene = '''import { sky, field, man, PAL, P, shot, cam, whip, kw, title, r2 } from '../kit.mjs';
export default function ({ open, sfx, scenes }) {
  const [S, w] = open('chorten');
  const t = r2(S.dur / 2);
  const A = shot(S, 'A', 0, t, { layers: [[0, sky('chorten-sa', ['#16243e', '#5a7aa4', '#f6dcae'])], [0.6, field(3, 1600, '#d9d4c8')], [1, man('chorten-a', PAL.zorawar, 'hero', 1.4, { X: 540, Y: 1800, arms: P.rest() })]] });
  const B = shot(S, 'B', t, S.dur, { layers: [[0, sky('chorten-sb', ['#16243e', '#5a7aa4', '#f6dcae'])], [0.6, field(4, 1600, '#d9d4c8')], [1, man('chorten-b', PAL.zorawar, 'hero', 1.4, { X: 540, Y: 1800, arms: P.rest() })]] });
  cam(A, 0, t, [1.08, 540, 960]); cam(B, t, r2(S.dur - t), [1.08, 540, 960]);
  whip(S, t, A, B);
  title(S, 'a', 0.1, 1.4, 'स्मारक'); kw(S, 'b', t, 1.2, 'तिब्बत');
  for (let k = 0; k < 6; k++) sfx(S, 'thud', r2(0.1 + k * (S.dur - 0.5) / 6), 0.3);
  scenes.push(S);
}
'''
        sa.setup(self.film)
        self.assertTrue((self.film / "kit.mjs").is_file())
        self.assertTrue((self.film / "voice" / "n08_chorten.mp3").is_file())
        (self.film / "scenes").mkdir(exist_ok=True)
        (self.film / "scenes" / "chorten.mjs").write_text(scene, encoding="utf-8")
        problems = sa.build_scene(self.film, "chorten")
        self.assertFalse([p for p in problems if "missing scene file" in p or "crashed" in p], problems)
        data = json.loads((self.film / "work" / "chorten" / "project" / "build-data.json").read_text(encoding="utf-8"))
        self.assertEqual([s["id"] for s in data["scenes"]], ["chorten"])
        stills = sa.take_stills(self.film, "chorten")
        self.assertEqual(sorted(x["file"] for x in stills), ["chorten-A-a.png", "chorten-A-m.png", "chorten-B-a.png", "chorten-B-m.png"])
        stills = sa.take_stills(self.film, "chorten", zoom=["B"])
        self.assertEqual([x["file"] for x in stills if x["why"] == "zoom"], ["chorten-B-m-zoom.png"])
        folder = self.film / "work" / "chorten" / "stills"
        from PIL import Image
        whole, zoomed = Image.open(folder / "chorten-B-m.png"), Image.open(folder / "chorten-B-m-zoom.png")
        self.assertEqual((zoomed.size, whole.size), ((540, 960), (540, 960)))
        self.assertNotEqual(zoomed.tobytes(), whole.tobytes())


class SelfReview(Base):
    def test_every_ledger_entry_has_a_verdict_and_open_rows_wait_on_razz(self):
        checks = [{"id": "edges", "problems": ["wazir: flag is outside"]}, {"id": "cues", "problems": []}]
        fixes = [{"id": "F01", "item": "fort-grounded", "ledger": ["L15"], "scene": "wazir", "shot": "D", "t": 20.0, "what": "the fort floats", "fix": "", "status": "open"}]
        text = sr.render("zorawar", checks=checks, vision_asked={"fort-grounded": 4, "faces-readable": 6}, fixes=fixes, storyboard_problems=[])
        for e in ledger.load():
            self.assertRegex(text, rf"\| {re.escape(e['id'])} \| (pass|fail|not applicable) \|")
        self.assertRegex(text, r"\| L15 \| fail \|")
        self.assertRegex(text, r"\| L21 \| fail \|.*flag is outside")
        self.assertRegex(text, r"\| L11 \| pass \|")
        self.assertIn("## Waiting on Razz", text)
        self.assertIn("the fort floats", text.split("## Waiting on Razz")[1])


class Notes(unittest.TestCase):
    def test_the_users_notes_reach_the_scene_writer(self):
        with tempfile.TemporaryDirectory() as d:
            film = Path(d) / "video"
            film.mkdir()
            self.assertEqual(sa.notes_line(film), "")
            (Path(d) / "brief.json").write_text(json.dumps({"topic": "The Zafarnama, told as in the video"}), encoding="utf-8")
            self.assertIn("The Zafarnama, told as in the video", sa.notes_line(film))
        self.assertIn("{{notes}}", sa.PROMPT.read_text(encoding="utf-8"))


class Drift(unittest.TestCase):
    """A new take reads at its own pace: shots built at typed times no longer start on their words."""
    def test_shots_off_their_word_and_a_last_shot_that_misses_the_end_are_named(self):
        from unittest import mock
        tmp = Path(tempfile.mkdtemp())
        try:
            (tmp / "project").mkdir()
            built = {"scenes": [{"id": "s01", "shots": [{"name": "A", "t0": 0, "t1": 3}, {"name": "B", "t0": 3, "t1": 8}]},
                                {"id": "s02", "shots": [{"name": "A", "t0": 0, "t1": 5}]}, {"id": "s03", "shots": [{"name": "A", "t0": 0, "t1": 4}]}]}
            (tmp / "project" / "build-data.json").write_text(json.dumps(built), encoding="utf-8")
            plans = {"s01": {"dur": 6.0, "shots": [{"id": "A", "t0": 0}, {"id": "B", "t0": 2.2}]}, "s02": {"dur": 5.2, "shots": [{"id": "A", "t0": 0}]}}

            def data(film, sid):
                if sid == "s03":
                    raise RuntimeError("the storyboard's times are wrong")
                return plans[sid]
            sb = {"scenes": [{"id": "s01"}, {"id": "s02"}, {"id": "s03"}]}
            with mock.patch.object(sa, "storyboard", return_value=sb), mock.patch.object(sa, "scene_data", side_effect=data):
                got = sa.drift(tmp)
            self.assertEqual(got, {"s01": {"B": "shot B starts at 3.00 s; its word is now at 2.20 s",
                                           "end": "the last shot ends at 8.00 s; the scene is now 6.00 s long"},
                                   "s03": {"plan": "the plan does not fit the voice: the storyboard's times are wrong"}})
            self.assertEqual(sa.drift(tmp / "nothing"), {})
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    unittest.main(verbosity=1)
