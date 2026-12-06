"""Build prompts\\notes-ledger.json from the seed (one-go\\LEDGER-SEED.md) plus where each rule is enforced, its prompts file and the rows the seed does not cover.
Run once (python -I -X utf8 scripts\\ledger_build.py); afterwards the JSON is the source of truth and note.py adds rows to it.
`where` names what enforces a rule: default -> kit file#symbol (or the storyboard guide), check -> a kit\\checks\\*.mjs, a script#word or kit\\build.mjs#message, vision -> an item id in agents\\vision-items.json.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ledger_seed

ROOT = Path(__file__).resolve().parent.parent
C = "kit/checks/"

# id -> (prompts file, where)
PLACE = {
    "L01": ("battles/maps-and-battles.md", {"default": "agents/storyboard.md#mode", "check": C + "mapfight.mjs", "vision": "on-the-map"}),
    "L02": ("battles/maps-and-battles.md", {"check": "kit/build.mjs#battle hold"}),
    "L03": ("battles/maps-and-battles.md", {"default": "kit/war.mjs#pushBack", "check": C + "pushback.mjs"}),
    "L04": ("battles/maps-and-battles.md", {"default": "kit/war.mjs#campaignMap", "vision": "period-map"}),
    "L05": ("battles/maps-and-battles.md", {"check": C + "board.mjs"}),
    "L06": ("battles/maps-and-battles.md", {"check": "scripts/storyboard_check.py#outcome"}),
    "L07": ("people/soldiers.md", {"default": "kit/rig.mjs#jog", "check": C + "rest-tilt.mjs"}),
    "L08": ("people/soldiers.md", {"default": "kit/lib/armies.mjs#denseRanks", "check": C + "ranks.mjs"}),
    "L09": ("people/characters.md", {"default": "kit/rig.mjs#FIG", "check": C + "heights.mjs"}),
    "L10": ("people/characters.md", {"check": C + "hat.mjs", "vision": "headwear-on-head"}),
    "L11": ("people/characters.md", {"default": "kit/rig.mjs#eye", "vision": "faces-readable"}),
    "L12": ("people/characters.md", {"default": "kit/rig.mjs#held", "check": C + "face-clear.mjs", "vision": "props-in-hands"}),
    "L13": ("people/soldiers.md", {"default": "kit/lib/forts.mjs#contactShadow", "check": C + "feet.mjs"}),
    "L14": ("people/soldiers.md", {"check": C + "sound-list.mjs", "vision": "riders-seated"}),
    "L15": ("buildings/castles.md", {"default": "kit/lib/forts.mjs#footing", "check": C + "fort-ground.mjs"}),
    "L16": ("buildings/castles.md", {"default": "kit/lib/forts.mjs#dograFort", "vision": "fort-regional-type"}),
    "L17": ("weapons/weapons.md", {"default": "kit/rig.mjs#blade", "check": C + "blade.mjs"}),
    "L18": ("buildings/places-and-props.md", {"vision": "prop-reads-real"}),
    "L19": ("buildings/places-and-props.md", {"check": C + "layers.mjs", "vision": "background-depth"}),
    "L20": ("buildings/castles.md", {"check": C + "break-cause.mjs", "vision": "wall-breaks-after-cause"}),
    "L21": ("style/text-and-framing.md", {"default": "kit/rig.mjs#pennant", "check": C + "edges.mjs"}),
    "L22": ("process/build-and-render.md", {"check": "kit/build.mjs#duplicate ids"}),
    "L23": ("style/text-and-framing.md", {"check": "scripts/make_film.py#contrast"}),
    "L24": ("style/text-and-framing.md", {"check": C + "safe-zone.mjs"}),
    "L25": ("style/text-and-framing.md", {"check": C + "text-hold.mjs"}),
    "L26": ("style/text-and-framing.md", {"check": C + "first-frame.mjs", "vision": "thumbnail"}),
    "L27": ("story/script.md", {"check": "scripts/storyboard_check.py#adjacent"}),
    "L28": ("story/script.md", {"check": "scripts/storyboard_check.py#named entity", "vision": "picture-shows-line"}),
    "L29": ("story/script.md", {"default": "agents/storyboard.md#flag finale", "check": "scripts/storyboard_check.py#ending"}),
    "L30": ("story/script.md", {"check": "kit/build.mjs#the cut comes"}),
    "L31": ("story/script.md", {"default": "kit/tools/splice_fateh.py", "check": C + "fateh.mjs"}),
    "L32": ("story/script.md", {"check": "scripts/storyboard_check.py#source"}),
    "L33": ("story/respect.md", {"default": "agents/storyboard.md#last stand", "vision": "respect"}),
    "L34": ("story/respect.md", {"check": "scripts/storyboard_check.py#symbols", "vision": "flags-in-year"}),
    "L35": ("style/motion.md", {"default": "kit/rig.mjs#walk", "check": C + "walk.mjs"}),
    "L36": ("audio/sound.md", {"check": C + "cues.mjs"}),
    "L37": ("audio/sound.md", {"check": "scripts/make_film.py#loudness"}),
    "L38": ("style/style.md", {"check": C + "depth-bar.mjs"}),
    "P1": ("process/working-with-razz.md", {"default": "scripts/deliver_film.py#--go"}),
    "P2": ("process/working-with-razz.md", {"default": "scripts/deliver_film.py#DELIVERY.md"}),
    "P3": ("process/working-with-razz.md", {"default": "scripts/note.py"}),
    "P4": ("process/working-with-razz.md", {"default": "scripts/make_film.py#ebur128"}),
}
# proofs the seed leaves as a dash: the check or the calibration frame that will show it (made in phases 6 and 7)
PROOF_FIX = {
    "L14": "mutant: a cue list with an `elephant` sound -> sound-list red; a rider drawn standing beside his horse -> vision `riders-seated` fails on the calibration frame (cut in phase 7 from the Akali v8 riders if one shows it, else the mutant).",
    "L20": "mutant: a `break` cue with its cause cue 0.9 s earlier -> break-cause red; vision `wall-breaks-after-cause` fails on a calibration frame of a wall already cracked before the shot (mutant render, phase 7).",
    "L33": "mutant: a hero-takes-the-hit shot, a pyre, a Nishan Sahib lying on the ground -> vision `respect` fails on each calibration frame (mutant renders, phase 7).",
    "L18": "frame: Zorawar v4 legacy tank shot (about 164 s) must fail `prop-reads-real`; v6 at 163.0 must pass.",
}

# the seed's frame times were +-1 s; these are the ones checked by eye on 06-Dec (a wrong time is a wrong proof)
PROOF_REPLACE = {
    "L08": ("frame: v3 at 32.0.", "frame: v3 at 34.0 (a handful of men round the hero; at 32.0 the film is in the throne room)."),
    "L01": ("v6-round1 at 83.0 and 153.0 (cut-away fights)", "v6-round1 at 83.5 (the cut-away ground fight, seen on 06-Dec; 153.0 is a whip blur and is not used)"),
    "L15": ("frames: v3 at 28.0, 73.0 and 91.0.", "frames: v3 at 28.0 and Nalwa v5 at 118.5 (the fort sliced off by a ruler-flat base); v3 at 73.0 and 91.0 show no fort and are not used (seen on 06-Dec)."),
    "L17": ("frame: v3 at 136.0.", "frame: v3 at 140.0 (the planted sword, blade widest at the point; at 136.0 the blade is drawn right and is a pass; seen on 06-Dec)."),
}

EXTRA = [
    # id, said, film, date, rule, scope, enforce, where, proof, prompts_file
    ("C01", "Two people who talk or meet stand face to face (review checklist, Characters)", "all", "2026-12-05",
     "Two people who talk or meet stand face to face on the same ground line, close enough to read as one exchange.",
     "every film", ["vision"], {"vision": "face-to-face"}, "frame: Zorawar v6 at 23.5 (the Raja approves) must pass; mutant: the ruler 150 px higher than the hero must fail.", "people/characters.md"),
    ("C02", "Ages look right; long robes read as stilts (review checklist, Characters)", "all", "2026-12-05",
     "A baby has a baby face, an old man looks old, and a long robe never reads as stilts: the hem ends above the feet.",
     "every film", ["vision"], {"vision": "ages-and-robes"}, "frame: a mutant with an adult face on the child in the Nalwa legend scene must fail.", "people/characters.md"),
    ("C03", "Only the side the line names is shown; opponents never caricatured (review checklist, Soldiers and respect)", "all", "2026-12-05",
     "Show only the side the line names. Opponents are armies with their own colours and flags, drawn with the same care as the hero's side, never caricatured.",
     "every film", ["vision"], {"vision": "respect"}, "frame: a mutant that draws the opponent with a grotesque face must fail `respect`.", "story/respect.md"),
    ("C04", "Cannons have a crew, recoil and one sound (review checklist, Places and props)", "all", "2026-12-05",
     "A cannon has a crew of at least two, a recoil on the shot and exactly one sound per shot; no silent flashes and no layered boom.",
     "every film", ["check", "vision"], {"check": C + "cues.mjs", "vision": "cannon-crew"}, "mutant: a cannon flash with no cue -> cues red; a cannon with no crew -> vision `cannon-crew` fails (Akali v9 at 123.5 passes).", "weapons/weapons.md"),
    ("C05", "Counters and numbers actually render (review checklist, Places and props)", "all", "2026-12-05",
     "Every counter, number and label the script shows has a box with width and height at its time; none is empty, off-frame or behind another layer.",
     "every film", ["check"], {"check": C + "text-render.mjs"}, "mutant: a day counter whose text node is empty -> red.", "style/text-and-framing.md"),
    ("C06", "Every hit is seen (review checklist, Motion)", "all", "2026-12-05",
     "A hit is seen before it is heard: the arrow, spear or shot flies in and strikes, and the sound lands within 0.1 s of the contact.",
     "every film", ["vision"], {"vision": "hit-seen"}, "frame strip: a mutant where the arrow appears already stuck must fail.", "style/motion.md"),
    ("C07", "Key fights are not flat side-on exchanges (review checklist, Motion)", "all", "2026-12-05",
     "A key fight uses slow motion, a punch-in or a follow-cam, with a leader recoil; it is never a flat side-on exchange.",
     "every film", ["vision"], {"vision": "fight-not-flat"}, "frame: a mutant fight shot with the camera move removed must fail.", "style/motion.md"),
    ("C08", "Charges are staged in depth lanes (review checklist, Motion)", "all", "2026-12-05",
     "A charge runs in separate depth lanes, nearest rider lowest and largest, with no random overlap between riders.",
     "every film", ["vision"], {"vision": "charge-lanes"}, "frame: Akali v9 at 253.0 (cavalry charge) passes; a mutant with all riders on one y fails.", "style/motion.md"),
    ("C09", "Bursts and shockwaves centre on the impact (review checklist, Motion)", "all", "2026-12-05",
     "A burst or shockwave is centred on its impact point, and no arrow crosses the hero's face by accident.",
     "every film", ["vision"], {"vision": "impact-centered"}, "frame: a mutant with the burst 200 px off its target must fail.", "style/motion.md"),
    ("C10", "Colours match the legend; emblem cards; action inside the band (review checklist, Maps and battles)", "all", "2026-12-05",
     "On a battle board the colours follow the film's one legend, each army has an emblem card, and the action stays inside y 500-1330.",
     "every film", ["default", "vision"], {"default": "kit/war.mjs#board", "vision": "board-legend"}, "frame: Zorawar v6 at 36.0 passes; a mutant board with the enemy in the hero's colour fails.", "battles/maps-and-battles.md"),
    ("C11", "End camera positions keep every named person fully inside the frame (review checklist, Text and framing)", "all", "2026-12-05",
     "At the end of a shot's camera move every named figure is fully inside 0-1080 x 0-1920 (a figure is `fig`; a big grounded thing is `cut-ok`).",
     "every film", ["check"], {"check": C + "edges.mjs"}, "mutant: a shot whose camera ends with the hero cut by the right edge -> red.", "style/text-and-framing.md"),
    ("C12", "No elephant sound, no layered boom, no cannon under a quiet dialogue (review checklist, Sound)", "all", "2026-12-05",
     "Never an elephant sound; one sound per cannon shot with no layered boom; no cannon under a quiet dialogue line.",
     "every film", ["check"], {"check": C + "sound-list.mjs"}, "mutant: an `elephant` cue; two cannon cues within 0.3 s -> red.", "audio/sound.md"),
    ("C13", "Repeated sounds rotate; sparkle at most once (review checklist, Sound)", "all", "2026-12-05",
     "A sound used again rotates to another file of its kind; the sparkle is used at most once in a film.",
     "every film", ["check"], {"check": C + "sound-list.mjs"}, "mutant: the same hit file five times in a row; two sparkles -> red.", "audio/sound.md"),
    ("C14", "Effects duck under the voice; voice lines land on their pictures (review checklist, Sound)", "all", "2026-12-05",
     "Effects duck under the voice, and the voice lands on its pictures: median word-sync error 0.15 s or less, 95th percentile 1.0 s or less, at least 70% of words timed.",
     "every film", ["check"], {"check": "scripts/make_film.py#sync"}, "mutant: a voice clip shifted 1.5 s -> sync red.", "audio/sound.md"),
    ("C15", "Narration transcripts are checked for wrong words (review checklist, Sound and voice)", "all", "2026-12-05",
     "Narration transcripts are checked word by word (Whisper) for wrong words; names are flagged for Razz's ear and a quote is written in its own script.",
     "every film", ["default"], {"default": "kit/tools/verify_sync.py#misses"}, "frame: n/a. Proof: verify_sync.py lists every script word with no match in `misses`.", "audio/voice.md"),
    ("C16", "The first sentence asks the whole question and works alone (review checklist, Script)", "all", "2026-12-05",
     "The first sentence asks the whole question and works alone; every title is explained before it is given.",
     "every film", ["open"], {}, "none yet: a language judgement; the storyboard writer applies it and Razz reviews the hook.", "story/script.md"),
    ("C17", "Cause before effect in narration and pictures (review checklist, Script)", "all", "2026-12-05",
     "Cause comes before effect in the narration and in the pictures (the shot is fired, then the wall breaks).",
     "every film", ["open"], {}, "none yet: partly covered by L20 (break cause) and L36 (cues).", "story/script.md"),
    ("C18", "hyperframes check reports 0 errors (review checklist, Delivery)", "all", "2026-12-05",
     "`hyperframes check` on the built project reports 0 errors; a waiver needs a code, a text and a reason in film.json.",
     "every film", ["default"], {"default": "scripts/make_film.py#waive"}, "mutant: a pale title with no shadow -> make_film stops at the check (run on 06-Dec).", "process/build-and-render.md"),
    ("C19", "Exact length verified on the final file (review checklist, Delivery)", "all", "2026-12-05",
     "The exact length is verified on the final file (ffprobe); an upload copy is at most 2:59.",
     "every film", ["default"], {"default": "scripts/make_film.py#length"}, "mutant: a final file 0.3 s long -> make_film's loudness step fails on the length.", "process/build-and-render.md"),
    ("C20", "Frames at every scene change from the final file (review checklist, Delivery)", "all", "2026-12-05",
     "Frames at every scene change are pulled from the final file and looked at; crossfade seams show no blotches.",
     "every film", ["default"], {"default": "scripts/make_film.py#sheets"}, "proof: make_film writes review/sheet-1s-*.jpg and sheet-2s-*.jpg from the leveled file.", "process/build-and-render.md"),
    # transitions: "all the transitions smooth" (Razz, 06-Dec, TASK-one-go.md)
    ("T01", "\"all the transitions smooth\" (Razz, 06-Dec)", "all", "2026-12-06",
     "Every seam uses a transition from prompts/style/transitions.md (whip-pan hit, snow gust, prayer-flag wipe, fog, haze between scenes, crossfade, punch-in); no hard jump between unrelated shots.",
     "every film", ["check"], {"check": C + "seam-transition.mjs"}, "mutant: a seam with no transition between two unrelated shots -> red; green on v6.", "style/transitions.md"),
    ("T02", "\"all the transitions smooth\" (Razz, 06-Dec)", "all", "2026-12-06",
     "No black frame at any seam: the mean brightness at each seam stays above the floor.",
     "every film", ["check"], {"check": C + "seam-black.mjs"}, "mutant: a 0.1 s fade to black at one seam -> red; green on v6.", "style/transitions.md"),
    ("T03", "\"all the transitions smooth\" (Razz, 06-Dec)", "all", "2026-12-06",
     "A crossfade lasts 0.3 s or less; a long full-frame crossfade is never used.",
     "every film", ["check"], {"check": C + "crossfade-length.mjs"}, "mutant: a 0.6 s crossfade -> red; green on v6.", "style/transitions.md"),
    # process
    ("P5", "\"if the vision model reports something make .md file for fixes ... specific to the video\" (Razz, 06-Dec)", "all", "2026-12-06",
     "Whatever the vision model reports becomes a fixes file for that film only (review/FIXES-<film id>.md: time, scene, shot, what is wrong, rule, fix, status); it is rewritten on every run, and the film goes to Razz only with it empty or each open row under Waiting on Razz.",
     "every film", ["default"], {"default": "scripts/vision_review.py#FIXES"}, "proof: a vision run on a calibration frame that fails writes a row in FIXES-<film>.md; a second run keeps fixed rows.", "process/working-with-razz.md"),
    ("P6", "\"one session per film; each render a new version\" (review checklist, Delivery)", "all", "2026-12-05",
     "While iterating, each render is a new version (vN); once final, one file only, and only after Razz says so.",
     "every film", ["default"], {"default": "scripts/deliver_film.py#--go"}, "proof: deliver_film.py refuses without --go.", "process/build-and-render.md"),
    ("P7", "\"CREDITS.txt and CC BY credits to Razz\" (review checklist, Delivery)", "all", "2026-12-05",
     "CREDITS.txt is updated for every sound used; CC BY credits go to Razz for the description.",
     "every film", ["default"], {"default": "scripts/deliver_film.py#CREDITS"}, "proof: DELIVERY.md lists the CC BY credits found in CREDITS.txt.", "process/licensing.md"),
    ("P8", "\"Reuse approved cast\" (Razz, memory note)", "all", "2026-12-05",
     "Anyone or anything already drawn and approved (Hari Singh Nalwa, Akali Phula Singh, Maharaja Ranjit Singh, Zorawar Singh, elephants, forts, maps) is drawn from its card in prompts/library; Hari Singh is the Nalwa v5 look.",
     "every film", ["default"], {"default": "agents/storyboard.md#library"}, "proof: the storyboard names a library card for every person it reuses; storyboard_check refuses an approved person drawn with no card.", "process/working-with-razz.md"),
    ("P9", "\"R2 is off; films go to Drive\" (Razz, 06-Dec)", "all", "2026-12-06",
     "Cloudflare R2 is disabled (code 10042): a delivery uploads to Drive with rclone (gdrive:YouTube Shorts/); nothing goes to R2.",
     "every film", ["default"], {"default": "scripts/deliver_film.py#rclone"}, "proof: deliver_film.py has no R2 code path.", "process/build-and-render.md"),
]


# Phase 6 (the probe and kit\checks): where the kit could not honestly measure a rule, or where Zorawar v6, the bar, breaks the seed's number,
# the entry says what really enforces it. id -> {enforce, where, rule: (old text, new text)}. Reasons are in STATE-one-go.md ("Phase 6 deviations").
REWORK = {
    "L05": {"enforce": ["default", "vision"], "where": {"default": "kit/war.mjs#drawArrow", "vision": "board-legend"},
            "rule": ("A board lasts ≤8 s.", "A board lasts only as long as its lines need (v6's longest holds 12.9 s).")},
    "L09": {"enforce": ["default"], "where": {"default": "kit/rig.mjs#FIG"}},
    "L10": {"enforce": ["default", "vision"], "where": {"default": "kit/rig.mjs#toon", "vision": "headwear-on-head"}},
    "L12": {"enforce": ["default", "vision"], "where": {"default": "kit/rig.mjs#held", "vision": "props-in-hands"}},
    "L13": {"enforce": ["default", "vision"], "where": {"default": "kit/lib/forts.mjs#contactShadow", "vision": "feet-on-ground"}},
    "L15": {"enforce": ["default", "vision"], "where": {"default": "kit/lib/forts.mjs#footing", "vision": "fort-grounded"}},
    "L17": {"enforce": ["default", "vision"], "where": {"default": "kit/rig.mjs#blade", "vision": "prop-reads-real"}},
    "L19": {"where": {"check": "scripts/storyboard_check.py#layers", "vision": "background-depth"}},
    "L20": {"where": {"check": "scripts/storyboard_check.py#breaks", "vision": "wall-breaks-after-cause"}},
    "L35": {"enforce": ["default", "vision"], "where": {"default": "kit/rig.mjs#walk", "vision": "walk-natural"}},
    "T01": {"enforce": ["check", "vision"], "where": {"check": C + "seam-transition.mjs", "vision": "transition-smooth"}},
    "T03": {"enforce": ["check", "vision"], "where": {"check": C + "crossfade-length.mjs", "vision": "transition-smooth"}},
    "L21": {"rule": ("is fully inside 0–1080 × 0–1920 on every sampled frame, unless it is tagged `cut-ok` (big grounded things: trees, tents, rocks, palace domes, a column entering).",
                     "is fully inside 0–1080 × 0–1920 when the camera rests (0.3 s into every shot and 0.3 s before it ends). A pole may run off the bottom; a prop may be up to 20 % outside; "
                     "big grounded things are tagged `cut-ok` (tents, chortens, sacks, lamps, trees, rocks, a column entering).")},
    "C11": {"rule": ("is fully inside 0-1080 x 0-1920 (a figure is `fig`; a big grounded thing is `cut-ok`).",
                     "is inside 0-1080 x 0-1920, with at most 35 % of its box outside (the box includes spears and shadows; v6's worst is 30 %). A named person is `fig named`; a big grounded thing is `cut-ok`.")},
    "T02": {"rule": ("the mean brightness at each seam stays above the floor.", "the mean brightness at each seam stays at 12 or more (pure black is 0), and no seam frame is one flat dark colour. The film's own last frame may fade out.")},
}


def entry(id, said, film, date, rule, scope, enforce, where, proof, prompts_file):
    return {"id": id, "said": said, "date": date, "film": film, "rule": rule, "scope": scope, "enforce": enforce,
            "where": where, "proof": proof, "prompts_file": prompts_file}


def build(root=ROOT):
    entries = []
    for row in ledger_seed.load_seed(root):
        pf, where = PLACE[row["id"]]
        proof = row["proof"].strip()
        if proof in ("", "—", "-"):
            proof = PROOF_FIX.get(row["id"], "")
        if row["id"] in PROOF_REPLACE:
            old, new = PROOF_REPLACE[row["id"]]
            if old not in proof:
                raise SystemExit(f"PROOF_REPLACE {row['id']}: {old!r} is not in the seed proof {proof!r}")
            proof = proof.replace(old, new)
        if row["id"].startswith("P") and not proof:
            proof = f"proof: {where['default']} does it; its test (written with the script) fails without it."
        rule, enforce = row["rule"], row["enforce"]
        if row["id"] in REWORK:
            rw = REWORK[row["id"]]
            where = rw.get("where", where)
            enforce = rw.get("enforce", enforce)
            if "rule" in rw:
                old, new = rw["rule"]
                if old not in rule:
                    raise SystemExit(f"REWORK {row['id']}: {old!r} is not in the seed rule {rule!r}")
                rule = rule.replace(old, new)
        entries.append(entry(row["id"], row["said"], row["film"], row["date"], rule,
                             "every film" if not row["id"].startswith("P") else "the pipeline", enforce, where, proof, pf))
    missing = set(PLACE) - {e["id"] for e in entries}
    if missing:
        raise SystemExit(f"PLACE names ids the seed does not have: {sorted(missing)}")
    entries += [entry(*x) for x in EXTRA]
    return entries


if __name__ == "__main__":
    es = build()
    out = ROOT / "prompts" / "notes-ledger.json"
    out.write_text(json.dumps({"version": 1, "entries": es}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(es)} entries -> {out}")
