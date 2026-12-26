"""Edits: the user watched the film, pointed at moments (captured frames, times in the note) and asked for changes. First the words: asks about
what the voice says or how long the film is are rewritten, voiced (scratch voice) and timed (script_step). Then the scenes they point at, and
scenes whose cue words are gone, are changed by a Claude session each, the film is rebuilt, and a new draft is rendered next to the old one
(the final check is skipped: the build's probe ran every kit check).

    python -I -X utf8 scripts\\edit_agent.py <film dir> <edit id> [--no-render]

<film dir> is a run's video folder. (scene_agent and make_film are imported inside the functions: the API imports this file for locate() and its Python has no PIL.) Reads edits/<id>/request.json, writes edits/<id>/status.json at every step, before/<scene>.mjs (the scene as it was) and the render
renders/<film>-edit-<id>.mp4.
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.append(str(Path(__file__).resolve().parent.parent / "n8n" / "scripts"))   # video_agent: the scratch voice and the word timing
import claude_cli
import spec
import envcfg

TIME = re.compile(r"(?<![\d:.])(\d{1,2}):(\d{2}(?:\.\d+)?)(?![\d:])|\bat\s+(\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?\b", re.I)


def _json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def times_in(text):
    """The film times (seconds) written in a note: 0:42, 1:05.5, at 42s."""
    return [int(m.group(1)) * 60 + float(m.group(2)) if m.group(1) else float(m.group(3)) for m in TIME.finditer(text)]


def locate(film_dir, t):
    """(scene id, time in the scene, shot name or None) of a film time; a time outside the film is clamped into it."""
    project = Path(film_dir) / "project"
    timing = _json(project / "timing.json")
    t = max(0.0, min(float(t), float(timing["TOTAL"])))
    sid = next((s for s in reversed(timing["ORDER"]) if timing["OFF"][s] <= t), timing["ORDER"][0])
    scene_t = round(t - timing["OFF"][sid], 2)
    shots = next((s["shots"] for s in _json(project / "build-data.json")["scenes"] if s["id"] == sid), [])
    shot = next((s["name"] for s in shots if s["t0"] <= scene_t < s["t1"]), shots[-1]["name"] if shots else None)
    return sid, scene_t, shot


def by_scene(film_dir, refs, text, length=None):
    """{scene id: [refs]} in film order: the scenes of the captured frames, and the scenes of the times written in the note
    (not the length the note asks for: "make it 2:59" is no moment of the film)."""
    found = {}
    for r in refs:
        found.setdefault(r.get("scene") or locate(film_dir, r["t"])[0], []).append(r)
    for t in times_in(text):
        if length is None or abs(t - length) >= 1:
            found.setdefault(locate(film_dir, t)[0], [])
    order = _json(Path(film_dir) / "project" / "timing.json")["ORDER"]
    return {s: found[s] for s in order if s in found}


def lines_of(film_dir):
    """[(scene id, start, end, narration, shot names)] for the planner."""
    project = Path(film_dir) / "project"
    timing = _json(project / "timing.json")
    try:   # an imported film (Zorawar v6) has no shot plan: its narration lines name their scene
        said = {l.get("scene"): l.get("text", "") for l in _json(Path(film_dir) / "narration" / "lines.json").get("lines", [])}
    except (OSError, ValueError):
        said = {}
    out = []
    for s in _json(project / "build-data.json")["scenes"]:
        try:
            words = _json(Path(film_dir) / "work" / s["id"] / "scene.json").get("line", "")
        except (OSError, ValueError):
            words = said.get(s["id"], "")
        off = timing["OFF"][s["id"]]
        out.append((s["id"], off, off + timing["DUR"][s["id"]], words, [x["name"] for x in s["shots"]]))
    return out


def plan_scenes(film_dir, text, env=None, cfg=None):
    """No frame and no time in the note: one cheap Claude call, with no tools, names the scenes it is about."""
    rows = "\n".join(f"- {sid}: {a:.1f}-{b:.1f} s, shots {', '.join(shots)}. Narration: {words}" for sid, a, b, words, shots in lines_of(film_dir))
    prompt = f"""A short history film has these scenes:
{rows}

The viewer wrote this note about the film:
\"\"\"{text}\"\"\"

Which scenes does the note ask to change? Reply with JSON only: {{"scenes": ["scene id", ...]}}. Reply {{"scenes": []}} if the note does not say."""
    r = claude_cli.run(prompt, role="writer", tools=[], label="edit planner", env=envcfg.child_env(cfg, base=env), cfg=cfg, timeout=300)
    m = re.search(r"\{.*\}", r["text"], re.S)
    try:
        ids = json.loads(m.group(0)).get("scenes", []) if m else []
    except ValueError:
        ids = []
    known = [s[0] for s in lines_of(film_dir)]
    return [s for s in known if s in ids]


def _at(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"


# ---------- the spoken words and the film's length ----------
CUE = re.compile(r"\bw\(\s*'([^']+)'\s*(?:,\s*(\d+)\s*)?\)")
DEVANAGARI = re.compile(r"[ऀ-ॿ]")
_STRIP = re.compile(r"[…।,!?.]")


def _norm(word):
    return _STRIP.sub("", unicodedata.normalize("NFC", word))   # as kit/film.mjs matches a cue word


def cues(scene_file):
    """[(word, nth)] the scene's animation waits for: w('word', nth) calls on script words."""
    try:
        code = Path(scene_file).read_text(encoding="utf-8")
    except OSError:
        return []
    return list(dict.fromkeys((m.group(1), int(m.group(2) or 1)) for m in CUE.finditer(code) if DEVANAGARI.search(m.group(1))))


def lost_cues(scene_file, new_text):
    """The cue words a new line no longer says (or says fewer times): the build would stop on them."""
    said = [_norm(w) for w in new_text.split()]
    return [(w, n) for w, n in cues(scene_file) if said.count(_norm(w)) < n]


def script_prompt(film_dir, text, lines, words, total, can_voice, again=None):
    film = _json(Path(film_dir) / "film.json")
    scene_of = {lid: sid for sid, lid in film.get("line", {}).items()}
    said = sum(len(l["text"].split()) for l in lines)
    secs = sum(words.get(l["id"], {}).get("dur", 0) for l in lines) or 1
    rows = "\n".join(f"- {l['id']} (scene {scene_of.get(l['id'], l.get('scene', '?'))}, {words.get(l['id'], {}).get('dur', 0):.1f} s, {len(l['text'].split())} words"
                     f"; the animation waits for: {', '.join(w for w, _ in cues(Path(film_dir) / 'scenes' / f'{scene_of.get(l['id'])}.mjs')) or 'no word'}): {l['text']}"
                     for l in lines)
    pts = "\n".join(f"P{k}: {p}" for k, p in enumerate(points(text), 1))
    if again:
        return f"""Your change is in and voiced. The film is now {again[0]} s; the note asks for {again[1]} s at most.
Cut about {again[0] - again[1]} s more (about {round((again[0] - again[1]) * said / secs)} words at this voice's pace). The lines as they are now:
{rows}
Reply in the same form: the JSON with the full new text of each line you change now (and the same target), then your P lines again."""
    return f"""A viewer watched a short vertical history film and wrote a note to change it. Some notes ask to change what the voice says,
or how long the film is. You do only that part; other sessions change the pictures.

The film is {total} s ({_at(total)}) long. Its voice reads these lines, in order ({said} words in {secs:.0f} s of speech: {said / secs:.2f} words a second;
a scene lasts as long as its line plus about a second):
{rows}

The note, word for word (it may be in Hinglish, with typos, or speech-to-text):
\"\"\"{text}\"\"\"

Do what it asks about the spoken words or the length, and nothing else:
- A changed line: write the line again with the change, in the same language and script as the line (Devanagari), keeping the rest of it word for word.
- A length ("2:59", "under 3 minutes"): the target in seconds. Reach it by cutting words: the least needed words, phrases and repeats, from as many lines
  as it takes; never a name, a date, a fact the story needs, the opening question or the closing words. Keep the words the animation waits for if you can.
- The film never gets longer unless the note asks.{'' if can_voice else '''
- This film has a recorded voice. A sentence it already says, word for word, is cut from the recording: reordering or dropping sentences
  needs no new voice. Any other new words are recorded again by the user, so change only what the note asks and keep every other sentence
  of the line exactly as it is.'''}

Reply with the JSON first: {{"lines": {{"<line id>": "<the full new text of that line>"}}, "target": <seconds or null>, "target_point": <k of the point that asks for it, or null>}}
({{"lines": {{}}, "target": null, "target_point": null}} if the note asks nothing about the words or the length.)
Then one line for each point of the note that is about the spoken words or the length, and none for the others:
`P<k> DONE` or `P<k> NOT DONE: <why, in a few words>`.
The note's points:
{pts}"""


def _reply_json(text):
    m = re.search(r"\{.*\}", text or "", re.S)
    try:
        got = json.loads(m.group(0)) if m else {}
    except ValueError:
        got = {}
    return got if isinstance(got, dict) else {}


def _narration_txt(run_dir, film_dir, lines):
    """The run's script/narration.txt says the new lines too (and script.sha1 follows it, or the video agent would start the film over),
    and so does the ElevenLabs one-take text when there is one."""
    import video_agent as va
    path = Path(run_dir) / "script" / "narration.txt"
    if path.is_file():
        parts = re.split(r"(\n\s*\n)", path.read_text(encoding="utf-8").replace("\r", ""))
        k = 0
        for i, para in enumerate(parts):
            if i % 2 or not va.split_beats(para):
                continue
            if k < len(lines):
                kept = para.split("\n")
                heads = [l for l in kept if l.lstrip().startswith("#")]
                breaks = re.findall(r"<break[^>]*/>", para)
                if va.split_beats(para)[0]["text"] != lines[k]["text"]:
                    parts[i] = "\n".join(heads + [lines[k]["text"] + "".join(" " + b for b in breaks)])
            k += 1
        new = "".join(parts)
        path.write_text(new, encoding="utf-8")
        mark = Path(film_dir) / "script.sha1"
        if mark.is_file():
            mark.write_text(hashlib.sha1(new.encode("utf-8")).hexdigest() + "\n", encoding="utf-8")
    take = Path(run_dir) / "voice" / "ELEVENLABS-one-take.txt"
    if take.is_file():
        take.write_text(va.one_take(lines), encoding="utf-8")


def reanchor(film_dir, old, new):
    """The shot plan (storyboard.json) starts shots on words: {line id: (old text, new text)}. A shot whose word the new line no longer says
    starts on the word at the same place in the new line, after the shot before it. Returns ["s01 D: और -> सिर"]; the take path
    (scene_data, storyboard_check) would stop on a missing word."""
    path = Path(film_dir) / "storyboard.json"
    if not path.is_file():
        return []
    sb, moved = _json(path), []

    def index(words, w, nth):
        hits = [i for i, x in enumerate(words) if x == _norm(w)]
        return hits[nth - 1] if len(hits) >= nth else None

    for scene in sb.get("scenes", []):
        if scene.get("line") not in new:
            continue
        said = [w for w in new[scene["line"]].split() if _norm(w)]
        was, now = [_norm(w) for w in old[scene["line"]].split()], [_norm(w) for w in said]
        last = -1
        for shot in scene.get("shots", []):
            at = shot.get("at")
            if not isinstance(at, dict) or not now:
                continue
            i = index(now, at.get("w", ""), int(at.get("nth", 1)))
            if i is None:
                j = index(was, at.get("w", ""), int(at.get("nth", 1)))
                i = max(last + 1, round((j if j is not None else 0) / max(1, len(was)) * len(now)))
                if i >= len(now):
                    continue                             # no word left after the shot before: the build reports it
                word = now[i]
                shot["at"] = {**{k: v for k, v in at.items() if k != "nth"}, "w": word, **({"nth": now[:i + 1].count(word)} if now[:i].count(word) else {})}
                moved.append(f"{scene['id']} {shot.get('name', shot.get('id', '?'))}: {at.get('w')} -> {word}")
            last = i
    if moved:
        path.write_text(json.dumps(sb, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return moved


class WaitingForVoice(Exception):
    """A recorded voice must say new words: the edit waits for the user's take of these lines ({line id: text})."""
    def __init__(self, lines):
        super().__init__("waiting for voice")
        self.lines = lines


SENTENCE = re.compile(r"(?<=[?।!.])\s+")
PRE, POST = 0.30, 0.35                                    # as scripts/cut_take.py cuts a take: before the first word, after the last


def sentences(text):
    return [s for s in SENTENCE.split(text.strip()) if s.strip()]


def recorded(sentence, words):
    """(line id, start, end) in that line's clip of a sentence the recorded voice already says word for word, else None.
    The cut keeps PRE/POST around the words and never goes past the middle of the pause to a neighbouring word."""
    want = [w for w in (_norm(x) for x in sentence.split()) if w]
    for lid, entry in words.items():
        ws = entry.get("words") or []
        got = [_norm(w["w"]) for w in ws]
        for i in range(len(got) - len(want) + 1):
            if want and got[i:i + len(want)] == want:
                a, b, k = ws[i], ws[i + len(want) - 1], i + len(want)
                start = max(a["t"] - PRE, (ws[i - 1]["e"] + a["t"]) / 2 if i else 0.0)
                end = min(b["e"] + POST, (b["e"] + ws[k]["t"]) / 2 if k < len(ws) else entry.get("dur", b["e"] + POST))
                return lid, round(start, 3), round(end, 3)
    return None


def _splice(film_dir, source, lid, parts, cfg):
    """voice/<lid>.mp3 = these (source line, start, end) pieces of the recorded clips in `source`, joined with short fades."""
    cmd, chains = [cfg["ffmpeg"], "-v", "error", "-y"], []
    for k, (src, a, b) in enumerate(parts):
        cmd += ["-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", str(Path(source) / f"{src}.mp3")]
        chains.append(f"[{k}:a]aformat=sample_rates=44100:channel_layouts=mono,afade=t=in:st=0:d=0.01,afade=t=out:st={max(0.0, b - a - 0.06):.3f}:d=0.06[a{k}]")
    mix = ";".join(chains) + ";" + "".join(f"[a{k}]" for k in range(len(parts))) + f"concat=n={len(parts)}:v=0:a=1[out]"
    subprocess.run(cmd + ["-filter_complex", mix, "-map", "[out]", "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k",
                          str(Path(film_dir) / "voice" / f"{lid}.mp3")], check=True, capture_output=True)


def recorded_voice(film_dir, folder, new, cfg):
    """The voice for these lines of a film with a recorded (ElevenLabs) voice: a line whose every sentence is already said is cut from the
    recorded clips (a reordered or shortened line costs no new voice); the other lines come from the user's take of them,
    edits/<id>/take.mp3, cut like a whole take. With no take yet: WaitingForVoice."""
    import cut_take
    film_dir, folder = Path(film_dir), Path(folder)
    source = folder / "before" / "voice"                  # the clips as recorded, saved before any line is changed
    words = _json(folder / "before" / "words.json") if (folder / "before" / "words.json").is_file() else _json(film_dir / "narration" / "words.json")
    found = {lid: [recorded(s, words) for s in sentences(t)] for lid, t in new.items()}
    need = {lid: t for lid, t in new.items() if not found[lid] or None in found[lid]}
    take = folder / "take.mp3"
    if need and not take.is_file():
        raise WaitingForVoice(need)
    for lid, parts in found.items():
        if lid not in need:
            _splice(film_dir, source, lid, parts, cfg)
    if need:
        tmp = folder / "take-cut"
        shutil.rmtree(tmp, ignore_errors=True)
        (tmp / "narration").mkdir(parents=True)
        (tmp / "narration" / "lines.json").write_text(json.dumps({"lines": [{"id": lid, "text": t} for lid, t in need.items()]}, ensure_ascii=False), encoding="utf-8")
        cut = cut_take.cut(tmp, take, cfg=cfg)
        if cut["problems"]:
            raise RuntimeError("your take of the new lines could not be cut: " + "; ".join(cut["problems"][:3]) + ". Upload it again, read as the text shows.")
        for lid in need:
            shutil.copy2(tmp / "voice" / f"{lid}.mp3", film_dir / "voice" / f"{lid}.mp3")
        shutil.rmtree(tmp, ignore_errors=True)


def revoice(film_dir, folder, new, put=lambda **kw: None, cfg=None):
    """New words for these lines: lines.json, the voice of each (the scratch voice, or for a recorded voice: recorded_voice), its word timing,
    the film's total, the shot plan's line, narration.txt. What was there before goes to edits/<id>/before/ once."""
    import video_agent as va
    film_dir = Path(film_dir)
    cfg = cfg or envcfg.load()
    scratch = _json(film_dir / "film.json").get("voice") == "scratch"
    before = Path(folder) / "before"
    (before / "voice").mkdir(parents=True, exist_ok=True)
    for name in ("narration/lines.json", "narration/words.json", "film.json", "storyboard.json"):
        if (film_dir / name).is_file() and not (before / Path(name).name).is_file():
            shutil.copy2(film_dir / name, before / Path(name).name)
    for clip in (film_dir / "voice").glob("*.mp3"):    # every clip: a recorded line may be cut from another line's clip
        if not (before / "voice" / clip.name).is_file():
            shutil.copy2(clip, before / "voice" / clip.name)
    if not scratch:
        recorded_voice(film_dir, folder, new, cfg)        # may wait for the user's take: nothing of the film is changed before it
    data = _json(film_dir / "narration" / "lines.json")
    old = {l["id"]: l["text"] for l in data["lines"] if l["id"] in new}
    for line in data["lines"]:
        if line["id"] in new:
            line["text"] = new[line["id"]]
    reanchor(film_dir, old, new)
    (film_dir / "narration" / "lines.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    steps = va.Steps(film_dir.parent)
    if scratch:
        for lid in new:
            (film_dir / "voice" / f"{lid}.mp3").unlink(missing_ok=True)
        put(step="voicing " + ", ".join(new))
        steps.scratch_voice(film_dir, [l for l in data["lines"] if l["id"] in new])
    put(step="timing the new words")
    steps._tool(va.ROOT / "kit" / "tools" / "film_words.py", film_dir, *new)
    steps.pauses(film_dir)                        # the battle pauses again, then film.json "total" for these lines
    scene_of = {lid: sid for sid, lid in _json(film_dir / "film.json").get("line", {}).items()}
    for lid, t in new.items():
        plan = film_dir / "work" / str(scene_of.get(lid)) / "scene.json"
        if plan.is_file():
            p = _json(plan)
            p["line"] = t
            plan.write_text(json.dumps(p, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    _narration_txt(film_dir.parent, film_dir, data["lines"])


def script_step(film_dir, folder, text, env=None, cfg=None, put=lambda **kw: None, rounds=3):
    """The note's asks about the spoken words and the film's length, before any scene is touched: one Claude call (no tools) rewrites lines,
    the scratch voice says them again and the scenes re-flow on the new word times. A length is checked on the voiced film and cut again
    (up to `rounds` calls). A film with a recorded voice keeps it: the new lines go to edits/<id>/new-lines.txt for a new take.
    Returns (reply with P lines for the checklist, {line id: (old text, new text)}, target seconds or None)."""
    film_dir, folder = Path(film_dir), Path(folder)
    if not (film_dir / "narration" / "lines.json").is_file() or not (film_dir / "film.json").is_file():
        return "", {}, None
    if any(film_dir.glob("voice/*.draft")):               # silent placeholder clips: there is no voice to change yet
        return "", {}, None
    saved = folder / "words-plan.json"                    # an edit that waited for the user's take goes on with the plan it made
    if saved.is_file():
        plan = _json(saved)
        first = plan["first"]
        revoice(film_dir, folder, plan["lines"], put, cfg)
        return plan["reply"], {lid: (first[lid], t) for lid, t in plan["lines"].items()}, plan.get("target")
    first = {l["id"]: l["text"] for l in _json(film_dir / "narration" / "lines.json")["lines"]}
    scratch = _json(film_dir / "film.json").get("voice") == "scratch"
    changed, reply, target, point, again = {}, "", None, None, None
    for _ in range(rounds if scratch else 1):             # a recorded voice: one plan, then the user's take of what is new
        put(step="rewriting the words" if again is None else f"cutting {again[0] - again[1]} s more")
        lines = _json(film_dir / "narration" / "lines.json")["lines"]
        words = _json(film_dir / "narration" / "words.json") if (film_dir / "narration" / "words.json").is_file() else {}
        total = _json(film_dir / "film.json").get("total") or 0
        r = claude_cli.run(script_prompt(film_dir, text, lines, words, total, scratch, again), role="writer", tools=[], label="edit words",
                           env=envcfg.child_env(cfg, base=env), cfg=cfg, timeout=600)
        got = _reply_json(r.get("text"))
        if again is None:
            reply = r.get("text") or ""
            t = got.get("target")
            target = int(t) if isinstance(t, (int, float)) and 10 <= t < (total or 1e9) else None
            point = got.get("target_point") if isinstance(got.get("target_point"), int) else None
        now = {l["id"]: l["text"] for l in lines}
        new = {lid: re.sub(r"\s+", " ", t).strip() for lid, t in (got.get("lines") or {}).items()
               if lid in now and isinstance(t, str) and t.strip() and re.sub(r"\s+", " ", t).strip() != now[lid]}
        if not new:
            break
        if not scratch:
            saved.write_text(json.dumps({"reply": reply, "lines": new, "target": target, "first": first}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        revoice(film_dir, folder, new, put, cfg)
        changed.update({lid: (first[lid], t) for lid, t in new.items()})
        total = _json(film_dir / "film.json").get("total") or 0
        if not target or total <= target:
            break
        again = (total, target)
    total = _json(film_dir / "film.json").get("total") or 0
    if target and total > target and point:
        miss = f"NOT DONE: the film is {total // 60}:{total % 60:02d}, {total - target} s over"
        reply = re.sub(rf"^([^\w\n]*P{point}[^\w\n]+)(?:NOT )?DONE\b.*$", rf"\1{miss}", reply, flags=re.M | re.I)
        if not re.search(rf"P{point}\b", reply):
            reply += f"\nP{point} {miss}"
    return reply, changed, target


def edit_prompt(film_dir, sid, text, refs, cfg, spoken=None):
    import scene_agent as sa
    film_dir = Path(film_dir).resolve()
    (_, build), _ = sa.commands(film_dir, sid, cfg)
    frames ="".join(f"\n- [{r['n']}] at film time {_at(r['t'])} (scene time {r.get('scene_t', 0):.1f} s, shot {r.get('shot') or '?'}): the frame they captured is "
                     f"`{(film_dir / 'edits' / r['edit'] / r['image']).as_posix()}`; Read it."
                    + (f' Their note on this frame: """{r["note"]}"""' if r.get("note") else "") for r in refs)
    plan = film_dir / "work" / sid / "scene.json"   # an imported film (Zorawar v6) has no shot plan
    return spec.spec_block(film_dir.parent) + f"""A viewer watched a vertical history film and asked for a change. Change the scene file `{(film_dir / 'scenes' / f'{sid}.mjs').as_posix()}` (edit it in place).
The contract and the bar are in `{sa.PROMPT.as_posix()}`{f"; the plan is `{plan.as_posix()}`" if plan.is_file() else ""}.

Their note, word for word:
\"\"\"{text}\"\"\"
{f'Frames they pointed at in this scene:{frames}' if frames else 'They pointed at no frame of this scene: the note or a time in it names the scene.'}
{"A name in backticks followed by a kit/ path is a drawing they picked from the library: draw what they mean with exactly that one, importing it by that name from '../kit.mjs' (its call is in kit/REFERENCE.md). Their pick beats the contract's rule on reusing drawings." + chr(10) if "(kit/" in text else ""}A [n] in the note that is not listed above is a frame of another scene: another session changes that one. You change this scene only.

{f'''This edit changed what the voice says in this scene. It said: "{spoken[0]}"
It says now: "{spoken[1]}"
The new voice is in and timed, and the scene's length follows it (the build gives the new length). Move every cue that waited for a word that is gone
or moved, w('word', nth), onto the new words, and fit every shot into the new length. Do not change the words.''' if spoken else
"The voice and the timing are fixed: do not change the scene's length or its cue times."}
The spoken words and the film's length are changed by another step: leave points that are only about them out of your reply.
Change what the note asks for and nothing else.
Then build until it prints 0 problems: `{build}`
Do not render or open still images (no vision check: user, 2026-12-11).
Change no file outside `{film_dir.as_posix()}`.
The note's points, numbered:
{chr(10).join(f"P{k}: {p}" for k, p in enumerate(points(text), 1))}
End your reply with one line for each point that is about this scene, and none for the others:
`P<k> DONE` or `P<k> NOT DONE: <why, in a few words>`."""


def points(text):
    """The note cut into the points the panel ticks off: one per line, and a new one at every [n]."""
    return [p.strip() for p in re.split(r"\n+|(?=\[\d+\])", text) if p.strip()]


def checklist(text, replies, words=""):
    """[{text, done, why}] for each point of the note from the scene sessions' `P<k> DONE` / `P<k> NOT DONE: why` lines.
    A point one scene did is done; done is None when no session spoke of it. `words` is the script step's reply: its NOT DONE wins,
    since only that step can change the voice or the length ("a new figure and 2:58" is not done by the figure alone)."""
    items = [{"text": p, "done": None, "why": ""} for p in points(text)]
    found = lambda reply: re.findall(r"^[^\w\n]*P(\d+)[^\w\n]+(DONE|NOT DONE)\b[^\w\n]*(.*)$", reply or "", re.M | re.I)
    for reply in [words, *replies]:
        for k, state, why in found(reply):
            if 1 <= int(k) <= len(items) and items[int(k) - 1]["done"] is not True:
                done = state.upper() == "DONE"
                items[int(k) - 1].update(done=done, why="" if done else why.strip())
    for k, state, why in found(words):
        if 1 <= int(k) <= len(items) and state.upper() != "DONE":
            items[int(k) - 1].update(done=False, why=why.strip())
    return items


def no_check(cmd, cwd=None, env=None):
    """make_film's runner for an edit: the `check` step answers ok (the build's probe ran every kit check), the rest runs for real."""
    import make_film
    if len(cmd) > 2 and str(cmd[2]) == "check":
        return 0, '{"ok": true}'
    return make_film.run_cmd(cmd, cwd=cwd, env=env)


def run(film_dir, edit_id, render=True, env=None, cfg=None, log=print):
    """Does the edit; returns its status, which is also in edits/<id>/status.json. Any crash ends as `failed`."""
    import make_film
    import scene_agent as sa
    cfg = cfg or envcfg.load()
    env = {**(os.environ if env is None else env), "VP_CLAUDE_EFFORT": "high"}   # edits think at high effort (user, 2026-12-11); the rest of the pipeline runs at medium
    film_dir = Path(film_dir).resolve()
    folder = film_dir / "edits" / edit_id
    status = {"status": "running", "step": "start", "message": "", "scenes": [], "render": None, "started": time.strftime("%Y-%m-%dT%H:%M:%S"), "finished": None}

    def put(**kw):
        status.update(kw)
        (folder / "status.json").write_text(json.dumps(status, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    try:
        for other in (film_dir / "edits").glob("*/status.json"):
            # a status quiet for 2 hours is an edit that was killed (api/edits.py STALE), not one that is running
            if other.parent.name != edit_id and _json(other).get("status") == "running" and time.time() - other.stat().st_mtime < 2 * 3600:
                raise RuntimeError("another edit is running")
        put()
        request = _json(folder / "request.json")
        text = request["text"]
        refs = [{**r, "edit": edit_id} for r in request.get("refs", [])]
        try:
            said, changed, length = script_step(film_dir, folder, text, env=env, cfg=cfg, put=put)   # the words first: the scenes re-flow on them
        except WaitingForVoice as w:                     # a recorded voice must say new words: the user records them, uploads, and the edit goes on
            put(status="waiting", step="waiting for voice", voice={"lines": [{"id": k, "text": t} for k, t in w.lines.items()],
                                                                   "text": "\n\n".join(w.lines.values()) + "\n"},
                message="Record these lines in ElevenLabs (the film's voice) as one take, a blank line between them, and upload the MP3.")
            return status
        groups = by_scene(film_dir, refs, text, length)
        if not groups:
            put(step="planning")
            groups = {s: [] for s in plan_scenes(film_dir, text, env=env, cfg=cfg)}
        if not groups and not changed:
            raise RuntimeError("say which moment: capture a frame or write a time")
        line_of = _json(film_dir / "film.json").get("line", {}) if changed else {}
        spoken = {sid: changed[lid] for sid, lid in line_of.items() if lid in changed}
        order = _json(film_dir / "project" / "timing.json")["ORDER"]
        # a scene whose words changed gets a session when the note is about it or a word its animation waits for is gone; else the build tells
        sessions = [s for s in order if s in groups or (s in spoken and lost_cues(film_dir / "scenes" / f"{s}.mjs", spoken[s][1]))]
        touched = [s for s in order if s in groups or s in spoken]
        put(scenes=touched)
        if sa._node(cfg, [sa.ROOT / "kit" / "tools" / "shim.mjs", film_dir]).returncode:   # the kit may have moved since the film was made
            raise RuntimeError("the kit shim (kit.mjs) could not be written")
        (folder / "before").mkdir(exist_ok=True)
        for sid in touched:
            if not (folder / "before" / f"{sid}.mjs").is_file():   # a re-run keeps the scene as it was before the first run
                shutil.copy2(film_dir / "scenes" / f"{sid}.mjs", folder / "before" / f"{sid}.mjs")
        notes = {}
        for sid in sessions:
            put(step=f"editing {sid}")
            r = sa._session(edit_prompt(film_dir, sid, text, groups.get(sid, []), cfg, spoken.get(sid)), film_dir, sid, env, cfg)
            notes[sid] = (r.get("text") or "").strip()
        put(step="building")
        problems = sa.build_film(film_dir, cfg)
        if problems:
            for sid in touched:
                put(step=f"fixing {sid}")
                sa._session(sa.fix_prompt(film_dir, sid, problems, [], cfg), film_dir, sid, env, cfg)
            problems = sa.build_film(film_dir, cfg)
        if any("crashed" in p for p in problems):         # other build problems do not stop the render (user, 2026-12-11)
            raise RuntimeError("the build crashed: " + "; ".join(p[:300] for p in problems[:5]))
        film = None
        if render:
            put(step="rendering")
            film = make_film.make_film(film_dir, draft=True, suffix=f"-edit-{edit_id}", runner=no_check, cfg=cfg, log=log,
                                       skip_sync=any(film_dir.glob("voice/*.draft")))
            if film["failed"] in ("build", "check", "render", "queue"):   # a loudness or sync miss keeps the film (user, 2026-12-11)
                raise RuntimeError(f"the render stopped at its {film['failed']} step")
        items = checklist(text, notes.values(), said)
        put(status="done", step="done", render=film and Path(film["film"]).name, items=items,
            words={lid: new for lid, (_, new) in changed.items()})
        done = sum(i["done"] is True for i in items)   # later edits and re-renders keep what was asked: it goes into the spec
        spec.append_change(film_dir.parent, text, f"edit {edit_id}: {done} of {len(items)} points done")
    except Exception as e:  # noqa: BLE001
        put(status="failed", message=str(e) if isinstance(e, RuntimeError) else f"{type(e).__name__}: {e}")
    finally:
        if status["status"] == "running":                 # a BaseException (Ctrl+C) is not caught above
            put(status="failed", message="stopped")
        put(finished=time.strftime("%Y-%m-%dT%H:%M:%S"))
    return status


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    if len(args) != 2:
        print(__doc__)
        return 2
    return 0 if run(args[0], args[1], render="--no-render" not in argv)["status"] == "done" else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
