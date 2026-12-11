"""Tests for storyboard_check.py (the shot plan's refusals). Run from E:\\video automation: python -I -X utf8 scripts\\test_storyboard_check.py"""
import copy, json, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import envcfg
import draft_words as dw
import fixture_film
import storyboard_check as sc

ROOT = Path(__file__).resolve().parent.parent
CFG = envcfg.load()
EXAMPLES = ROOT / "agents" / "examples"
FIXTURE = ROOT / "kit" / "fixtures" / "zorawar"
RESEARCH = Path(CFG["shorts_repo"]) / "zorawar-singh" / "RESEARCH.md"
BOARD = json.loads((EXAMPLES / "storyboard-zorawar.json").read_text(encoding="utf-8"))
FILM = sc.load_film(FIXTURE)
TEXT = RESEARCH.read_text(encoding="utf-8") if RESEARCH.is_file() else None


def board():
    return copy.deepcopy(BOARD)


def shot(sb, scene, sid):
    return next(s for sc_ in sb["scenes"] if sc_["id"] == scene for s in sc_["shots"] if s["id"] == sid)


def run(sb, research=TEXT):
    return sc.check(sb, FILM, research=research)


class Example(unittest.TestCase):
    def test_the_hand_made_zorawar_storyboard_passes(self):
        self.assertEqual(run(board()), [])

    def test_every_one_of_its_ten_scenes_is_there(self):
        self.assertEqual([s["id"] for s in BOARD["scenes"]], FILM["conf"]["order"])

    def test_the_akali_and_nalwa_examples_pass_on_their_own_lines(self):
        for name in ("akali", "nalwa"):
            sb = json.loads((EXAMPLES / f"storyboard-{name}.json").read_text(encoding="utf-8"))
            self.assertEqual(sc.check(sb, sc.load_film(EXAMPLES / name)), [], name)
            self.assertEqual(len(sb["scenes"]), 2, name)


class Mutants(unittest.TestCase):
    """The four mutants of TASK-one-go phase 8: each must fail, and for its own reason."""

    def assert_fails(self, sb, *words):
        got = run(sb)
        self.assertTrue(any(all(w in p for w in words) for p in got), f"wanted a problem with {words}, got {got}")

    def test_zorawar_at_chushul(self):
        sb = board()
        shot(sb, "legacy", "B")["cast"] = ["zorawar"]
        self.assert_fails(sb, "outcome", "zorawar", "1841-12-12")

    def test_zorawar_listed_present_at_chushul(self):
        sb = board()
        next(b for b in sb["battles"] if b["id"] == "chushul")["present"] = ["zorawar"]
        self.assert_fails(sb, "outcome", "zorawar", "chushul")

    def test_fire_at_skardu(self):
        sb = board()
        shot(sb, "baltistan", "F")["burn"] = ["skardu"]
        self.assert_fails(sb, "outcome", "skardu", "surrendered")

    def test_a_khanda_on_an_1841_flag(self):
        sb = board()
        shot(sb, "tibet", "B").setdefault("symbols", []).append("khanda-flag")
        self.assert_fails(sb, "symbols", "khanda-flag", "1841")

    def test_a_board_with_no_fight(self):
        sb = board()
        scene = next(s for s in sb["scenes"] if s["id"] == "toyo")
        scene["shots"] = [s for s in scene["shots"] if s["id"] != "B2"]
        self.assert_fails(sb, "battle", "toyo", "no fight")


class Refusals(unittest.TestCase):
    def assert_fails(self, sb, *words, research=TEXT):
        got = run(sb, research)
        self.assertTrue(any(all(w in p for w in words) for p in got), f"wanted a problem with {words}, got {got}")

    def test_an_unknown_block(self):
        sb = board()
        shot(sb, "hook", "A")["blocks"].append("laserCannon")
        self.assert_fails(sb, "blocks", "laserCannon")

    def test_an_unknown_cast_id(self):
        sb = board()
        shot(sb, "hook", "A")["cast"].append("nobody")
        self.assert_fails(sb, "cast", "nobody")

    def test_a_sahibzada_or_a_pyara_is_never_in_a_shot(self):
        for pid, name in (("ajit", "साहिबज़ादा अजीत सिंह"), ("jujhar", "बाबा जुझार सिंह"), ("p5", "पंज प्यारे")):
            sb = board()
            sb["people"][pid] = {"name": name}
            shot(sb, "hook", "A")["cast"].append(pid)
            self.assert_fails(sb, "respect", pid, "never drawn")

    def test_naming_them_and_showing_a_symbol_is_fine_and_so_are_other_men(self):
        sb = board()
        sb["people"]["guru"] = {"name": "गुरु गोबिंद सिंह"}
        shot(sb, "hook", "A")["stands_for"] = {"guru": "the Nishan Sahib over the fort"}
        sb["people"]["sandhanwalia"] = {"name": "अजीत सिंह संधावालिया"}
        sb["people"]["drona"] = {"name": "गुरु द्रोणाचार्य"}
        sb["people"]["tegh"] = {"name": "गुरु तेग़ बहादुर"}             # a Guru is drawn, with the glowFace light (Razz, 2026-12-11)
        shot(sb, "hook", "A")["cast"] += ["sandhanwalia", "drona", "tegh"]
        self.assertEqual([p for p in run(sb) if p.startswith("respect")], [])

    def test_every_writer_is_told_they_are_never_drawn(self):
        for f in ("prompts/story/respect.md", "agents/storyboard.md", "agents/scene-writer.md"):
            text = (ROOT / f).read_text(encoding="utf-8")
            self.assertTrue(any("Sahibzade" in line and "never drawn" in line for line in text.splitlines()), f)

    def test_an_unknown_sound(self):
        sb = board()
        shot(sb, "hook", "A")["sfx"].append("airhorn")
        self.assert_fails(sb, "sfx", "airhorn")

    def test_an_anchor_that_is_not_in_the_line(self):
        sb = board()
        shot(sb, "hook", "B")["at"] = {"w": "लाहौर"}
        self.assert_fails(sb, "anchor", "hook B", "लाहौर")

    def test_anchors_out_of_order(self):
        sb = board()
        shot(sb, "hook", "D")["at"] = {"w": "भारत"}
        self.assert_fails(sb, "anchor", "hook D")

    def test_a_shot_too_short(self):
        sb = board()
        shot(sb, "wazir", "F")["at"] = {"w": "और", "nth": 2, "d": 1.4}
        self.assert_fails(sb, "length", "wazir F")

    def test_a_shot_too_long_with_no_reason(self):
        sb = board()
        del shot(sb, "chorten", "A")["length_reason"]
        self.assert_fails(sb, "length", "chorten A")

    def test_the_depth_bar_texts(self):
        sb = board()
        for scene in sb["scenes"]:
            for s in scene["shots"]:
                s["texts"] = s["texts"][:0] if scene["id"] != "ending" else s["texts"]
        self.assert_fails(sb, "depth", "texts")

    def test_a_shot_with_no_camera_move(self):
        sb = board()
        shot(sb, "wazir", "D")["camera"] = "still"
        self.assert_fails(sb, "depth", "wazir D", "camera")

    def test_too_few_shots_with_a_figure(self):
        sb = board()
        for scene in sb["scenes"][:5]:
            for s in scene["shots"]:
                s["figures"] = {"count": 0, "doing": ""}
        self.assert_fails(sb, "depth", "figure")

    def test_a_flat_ground_shot(self):
        sb = board()
        shot(sb, "wazir", "D")["layers"] = ["sky", "one ridge"]
        self.assert_fails(sb, "layers", "wazir D")

    def test_a_ground_shot_with_nothing_alive(self):
        sb = board()
        shot(sb, "wazir", "D")["life"] = []
        self.assert_fails(sb, "layers", "wazir D", "life")

    def test_an_approved_person_with_no_card(self):
        sb = board()
        del sb["people"]["zorawar"]["library"]
        self.assert_fails(sb, "library", "zorawar")

    def test_an_approved_look_drawn_new(self):
        sb = board()
        shot(sb, "hook", "D")["new"] = [{"id": "zorawar", "reason": "a fresh look"}]
        self.assert_fails(sb, "library", "zorawar", "new")

    def test_a_new_drawing_with_no_reason(self):
        sb = board()
        shot(sb, "hook", "A")["new"] = [{"id": "french-flag"}]
        self.assert_fails(sb, "library", "french-flag", "reason")

    def test_a_line_that_names_an_approved_person_who_is_not_in_the_cast_table(self):
        sb = board()
        del sb["people"]["gulab"]
        for scene in sb["scenes"]:
            for s in scene["shots"]:
                s["cast"] = [c for c in s["cast"] if c != "gulab"]
        self.assert_fails(sb, "named entity", "gulab")

    def test_a_named_person_not_shown(self):
        sb = board()
        shot(sb, "wazir", "C")["cast"] = ["zorawar"]
        self.assert_fails(sb, "named entity", "gulab", "wazir C")

    def test_a_named_thing_not_shown(self):
        sb = board()
        shot(sb, "baltistan", "E")["things"] = []
        self.assert_fails(sb, "named entity", "skardu", "baltistan E")

    def test_adjacent_shots_with_the_same_setting_and_cast(self):
        sb = board()
        shot(sb, "wazir", "F").update(setting="the fort storeroom", cast=["zorawar"])
        self.assert_fails(sb, "adjacent", "wazir E", "wazir F")

    def test_a_seam_with_no_transition(self):
        sb = board()
        del shot(sb, "wazir", "D")["transition"]
        self.assert_fails(sb, "transition", "wazir D")

    def test_a_plain_cut_inside_a_scene_needs_no_reason(self):
        sb = board()
        shot(sb, "wazir", "D")["transition"] = {"kind": "cut"}
        self.assertFalse([p for p in run(sb) if "wazir D" in p])

    def test_a_cut_between_scenes_with_no_reason(self):
        sb = board()
        shot(sb, "wazir", "B")["transition"] = {"kind": "cut"}
        self.assert_fails(sb, "transition", "wazir B", "reason")

    def test_too_many_effect_transitions(self):
        sb = board()
        for sc_ in sb["scenes"]:
            for s in sc_["shots"][1:]:
                s["transition"] = {"kind": "whip"}
        self.assert_fails(sb, "pace", "effect transitions", "plain cuts")

    def test_pace_caps_on_their_own(self):
        rows = lambda kinds: [{"name": f"s {i}", "shot": {"transition": {"kind": k}}} for i, k in enumerate(kinds)]
        self.assertEqual(sc._check_pace(rows(["haze", "cut", "fog", "cut"]), {"s": 10.0}), [])     # 4 shots and 1 effect in 10 s
        self.assertIn("effect transitions", sc._check_pace(rows(["haze", "fog", "whip", "cut"]), {"s": 10.0})[0])
        self.assertIn("per 10 s", sc._check_pace(rows(["haze", "cut", "cut", "cut", "cut"]), {"s": 10.0})[0])

    def test_a_scene_seam_needs_a_haze_colour(self):
        sb = board()
        shot(sb, "wazir", "B")["transition"] = {"kind": "whip"}
        self.assert_fails(sb, "transition", "wazir B", "haze")

    def test_a_number_on_screen_with_no_source(self):
        sb = board()
        del shot(sb, "ladakh", "A")["sources"]
        self.assert_fails(sb, "source", "ladakh A")

    def test_a_source_quote_that_is_not_in_the_research(self):
        sb = board()
        shot(sb, "ladakh", "A")["sources"] = [{"claim": "men", "quote": "nine thousand elephants"}]
        self.assert_fails(sb, "source", "nine thousand elephants")

    def test_a_tradition_not_said_as_one(self):
        sb = board()
        next(s for s in sb["scenes"] if s["id"] == "legacy")["tradition"] = True
        self.assert_fails(sb, "source", "marker")

    def test_a_modern_flag_in_1841(self):
        sb = board()
        shot(sb, "tibet", "B")["blocks"].append("tiranga")
        self.assert_fails(sb, "symbols", "tiranga", "1947")

    def test_a_film_may_allow_a_symbol_with_a_written_reason(self):
        sb = board()
        shot(sb, "tibet", "B")["symbols"] = ["khanda-flag"]
        sb["allow_symbols"] = [{"symbol": "khanda-flag", "reason": "the Nalwa v5 look Razz approved"}]
        self.assertFalse([p for p in run(sb) if "khanda-flag" in p])

    def test_a_break_with_no_sound(self):
        sb = board()
        shot(sb, "baltistan", "B")["breaks"][0]["sound"] = "horn"
        self.assert_fails(sb, "breaks", "bridge", "sound")

    def test_a_break_of_something_never_shown_whole(self):
        sb = board()
        del shot(sb, "baltistan", "B")["intact"]
        self.assert_fails(sb, "breaks", "bridge", "whole")

    def test_a_sikh_film_that_does_not_end_on_the_flag(self):
        sb = board()
        shot(sb, "ending", "A")["blocks"].remove("nishanSahib")
        self.assert_fails(sb, "ending", "Nishan Sahib")

    def test_victory_is_written_fateh_on_screen(self):
        sb = board()
        shot(sb, "baltistan", "F")["texts"] = ["क़िला फ़तह!"]
        self.assert_fails(sb, "fateh", "baltistan F")

    def test_a_map_battle_never_cuts_to_a_ground_fight(self):
        sb = board()
        shot(sb, "legacy", "C").update(kind="fight", battles=["chushul"], layers=["a", "b", "c"], life=["dust"])
        self.assert_fails(sb, "battle", "chushul", "map")

    def test_a_battle_that_is_never_seen(self):
        sb = board()
        sb["battles"].append({"id": "kasur", "date": "1807", "mode": "map", "outcome": "stormed", "present": []})
        self.assert_fails(sb, "battle", "kasur", "never")

    def test_a_board_that_goes_before_the_hold(self):
        sb = board()
        shot(sb, "baltistan", "E")["battles"] = [{"id": "skardu", "contact": {"w": "फ़तह", "d": -0.4}}]
        self.assert_fails(sb, "battle", "skardu", "hold")


class FitPauses(unittest.TestCase):
    def test_pauses_are_added_where_a_hold_or_a_fight_is_short_on_draft_timing(self):
        lines = {k: v for k, v in FILM["lines"].items()}
        words = {k: dw.draft_line(v, dw.VOICE_PACE["elevenlabs"]) for k, v in lines.items()}
        film = {**FILM, "words": words}
        sb = board()
        sb["pauses"] = dict(BOARD["pauses"])
        added = sc.fit_pauses(sb, film)
        self.assertIn("n03_ladakh", added, added)
        self.assertEqual([p for p in sc.check(sb, film, research=TEXT) if p.startswith("battle:")], [])

    def test_the_zorawar_scenes_build_unchanged_on_draft_timing(self):
        tmp = Path(tempfile.mkdtemp(prefix="draft-fix-", dir=CFG["env"]["TMP"]))
        fixture_film.stage(tmp)
        (tmp / "narration" / "words.json").unlink()
        for f in (tmp / "voice").glob("*.mp3"):
            f.unlink()
        conf = json.loads((tmp / "film.json").read_text(encoding="utf-8"))
        words = {l["id"]: dw.draft_line(l["text"], dw.VOICE_PACE["elevenlabs"]) for l in json.loads((tmp / "narration" / "lines.json").read_text(encoding="utf-8"))["lines"]}
        sb = board()
        sc.fit_pauses(sb, {**sc.load_film(FIXTURE), "words": words})
        conf["pauses"] = sb["pauses"]
        (tmp / "film.json").write_text(json.dumps(conf, ensure_ascii=False), encoding="utf-8")
        dw.write(tmp, "elevenlabs", silence=True)
        r = subprocess.run([CFG["node"], str(ROOT / "kit" / "build.mjs"), str(tmp)], capture_output=True, text=True, encoding="utf-8", env=envcfg.child_env(CFG))
        self.assertEqual(r.returncode, 0, r.stdout[-3000:] + r.stderr[-2000:])
        self.assertIn("0 problems", r.stdout)


class Cli(unittest.TestCase):
    def test_exit_code_and_lines(self):
        tmp = Path(tempfile.mkdtemp(prefix="sbcli-", dir=CFG["env"]["TMP"]))
        good, bad = tmp / "good.json", tmp / "bad.json"
        good.write_text(json.dumps(BOARD, ensure_ascii=False), encoding="utf-8")
        sb = board(); shot(sb, "hook", "A")["blocks"].append("laserCannon")
        bad.write_text(json.dumps(sb, ensure_ascii=False), encoding="utf-8")
        run_ = lambda f: subprocess.run([CFG["python"], "-I", "-X", "utf8", str(ROOT / "scripts" / "storyboard_check.py"), str(f), "--film", str(FIXTURE)], capture_output=True, text=True, encoding="utf-8")
        a, b = run_(good), run_(bad)
        self.assertEqual(a.returncode, 0, a.stdout + a.stderr)
        self.assertEqual(b.returncode, 1, b.stdout + b.stderr)
        self.assertIn("laserCannon", b.stdout)


if __name__ == "__main__":
    unittest.main(verbosity=1)
