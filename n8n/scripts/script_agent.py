#!/usr/bin/env python3
"""Script-writer agent: turns the research dossier into a draft narration script for Razz to approve.

Usage: script_agent.py <run id>

The writer is a Claude session (the Claude CLI, `claude -p`), started in the run folder with read access to the
research and to the rule files in prompts\\ (story/script.md, story/respect.md, audio/voice.md). It writes:
  script/script.md      beat list, the narration in copy-paste blocks, what each paragraph rests on (source numbers),
                        what was left out and why, open doubts
  script/narration.txt  only the narration, Devanagari, paragraphs ending in <break time="1.5s" />
This program checks the result (Devanagari, about the right number of words for the length asked), tries once more with
the problems named if the check fails, records both files in the database, and sets the stage "script drafted".
Nothing is built from the script until Razz approves it (prompts/story/script.md section 1).

Env: VP_CLAUDE_CMD (default: the claude CLI found on PATH or in ~/.local/bin), CLAUDE_MODEL (default sonnet),
VP_PIPELINE_DIR, VP_PROMPTS_DIR (default <project>/../prompts), VP_FILM_NOTES_DIR (default <shorts_repo of env.json>/prompts: the finished films' approved scripts), DRY_RUN=1 (write nothing, call nothing; prints the prompt).
"""
import json
import os
import re
import shlex
import shutil
import sqlite3
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))      # scripts/claude_cli.py: the only code that starts Claude
import battle_plan
import claude_cli
import db
import envcfg
import fact_picks
import spec
import vp_common as vp

WORDS_PER_SECOND = 2.45          # measured on the ElevenLabs Maahir read of the Zorawar script (261 words in 106 s)
VOICE_WPS = {"elevenlabs": 2.45, "scratch": 2.1}   # scratch: the Guru Gobind Singh draft read 409 words in 195.7 s
OVER, UNDER = 0.0, 0.5           # the length the user picks is the most it may run (the user's rule): never over, shorter is fine down to half
AIM = 0.9                        # aim under the ceiling: the voice's real pace and the pauses vary
BREAK = '<break time="1.5s" />'


def words_per_second(voice=None):
    return VOICE_WPS.get(voice or "elevenlabs", WORDS_PER_SECOND)


def target_words(length_s, voice=None):
    return round(length_s * words_per_second(voice)) if length_s else 0


def prompts_dir():
    return Path(os.environ.get("VP_PROMPTS_DIR") or vp.PROJECT.parent / "prompts")


def db_tool_command():
    """The one command the writer may run besides reading and writing files: the read-only lookup over the run database."""
    return f'"{Path(sys.executable).as_posix()}" -X utf8 "{(Path(__file__).resolve().parent / "research_db.py").as_posix()}"'


def allowed_tools():
    return f"Read,Write,Glob,Grep,Bash({db_tool_command()}:*)"


def film_notes_dir():
    """Where the finished films' approved scripts and notes are kept (read-only examples for the writer)."""
    return Path(os.environ.get("VP_FILM_NOTES_DIR") or Path(envcfg.load()["shorts_repo"]) / "prompts")


def read_dirs(prompts):
    """The folders the writer may read: the rule files, and the finished films' notes when that folder exists."""
    films = film_notes_dir()
    return [prompts] + ([films] if films.is_dir() else [])


def prompt_files(prompts):
    """Every .md rule file under prompts/ (relative paths, INDEX.md first), so the writer knows what it may open."""
    files = [f.relative_to(prompts).as_posix() for f in prompts.rglob("*.md")] if prompts.is_dir() else []
    return sorted(files, key=lambda f: (f != "INDEX.md", f))


def examples_block(films):
    """The two approved scripts the writer must match in tone and format (only the ones that exist)."""
    found = [films / rel for rel in ("hari-singh-nalwa/hari-singh-nalwa-SCRIPT.md", "akali-phula-singh/SCRIPT-akali-v8-approved.md")
             if (films / rel).is_file()]
    if not found:
        return ""
    return ("EXAMPLES TO MATCH (finished films Razz approved; read both, copy their voice, line length and format, never their facts):\n"
            + "\n".join(f"  - {f.as_posix()}" for f in found)
            + "\n  hari-singh-nalwa-SCRIPT.md is the format: Hinglish lines in copy-paste blocks, a Devanagari line under each, ⚠ on lines to fact-check."
              "\n  SCRIPT-akali-v8-approved.md is the tone: short spoken sentences, a question in the hook, \"सोचिए…\" asides, a tradition marked as one (\"कहते हैं\" at most once a film).\n\n")


def backbone_block(run_dir):
    """The part of the prompt for a run whose user gave a video: the script follows it."""
    f = Path(run_dir) / "research" / "dossier.json"
    try:
        video = json.loads(f.read_text(encoding="utf-8")).get("video")
    except (OSError, ValueError):
        video = None
    if not video:
        return ""
    files = ", ".join(f"research/{x}" for x in video.get("files", [])) or "the transcript named in the dossier"
    only = sum(c.get("status") == "only in the video" for c in video.get("claims", []))
    return f"""THE USER'S VIDEO IS THE BACKBONE
He gave a video and wants most of the script from it. research/DOSSIER.md opens with its story and its claims, each marked
confirmed (a written source says it) or only in the video ({only} of them). Read the transcript itself: {files}.
- Tell the video's story, in its order, with its key moments and its strongest beats, in your own words (never copy its sentences).
- A confirmed claim is stated. A claim only in the video may stay when it is part of the video's story: say it as the telling
  ("कहते हैं", "इस ख़त के बारे में कहा जाता है"), mark the line ⚠ and list it under (5) Open doubts. A written source that says otherwise wins.
- The other sources fill gaps and correct errors; they do not replace the video's story.

"""


BATTLES_SHAPE = """{"version": 1, "battles": [
 {"id": "kebab-id", "name": "English name", "hi": "Devanagari name", "date": "YYYY or YYYY-MM-DD", "detail": "detailed", "why": "one line",
  "sides": [{"key": "a", "hi": "...", "role": "hero", "leader": "Devanagari name or null", "total": {"n": 12000, "say": "as the narration says it", "quote": "..."},
             "units": [{"key": "a1", "kind": "cavalry", "hi": "...", "leader": null, "n": 4000, "quote": "...", "place": "left"}]}],
  "terrain": [{"kind": "river", "hi": "...", "where": "plain words: along the east of the field", "quote": "..."}],
  "phases": [{"key": "p0", "what": "the lineup", "units": [], "contact": null, "losses": null, "quote": "...", "tradition": false},
             {"key": "p1", "what": "English: what happens", "units": ["b2", "a1"], "contact": {"atk": ["b2"], "def": ["a1"]},
              "losses": {"a": {"lost": 3000, "quote": "..."}}, "quote": "...", "tradition": false}]},
 {"id": "other-fight", "name": "...", "hi": "...", "date": "...", "detail": "brief"}]}"""


def battle_block(brief):
    """What the writer is told about battles: the order of battle file, and for a battle film the story of the battle step by step."""
    limits = battle_plan.budget(brief.get("length_s"))
    words = target_words(brief.get("length_s"), brief.get("voice"))
    about = f" (about {int(words * limits['share'])} words)" if words else ""
    if battle_plan.battle_film(brief.get("topic", "")):
        told = (f"THIS IS A BATTLE FILM. Tell the battle the topic names (or the decisive battle of the war it names) as a detailed battle: "
                f"about {round(limits['share'] * 100)} % of the narration{about}, in {limits['phases']} steps including the lineup. "
                "Order: the lineup (where, who, how many on each side, who leads) → move and answer, one step a paragraph or two sentences, in time order "
                "→ the turning point → the collapse or the last stand → the toll and what it decided. Each step names who moved, where, and what it did "
                "to the other side, so a board can show it.")
    else:
        told = (f"A detailed battle only for the film's climax, when the hero fights it and the research gives the sides and at least three steps "
                f"(at most {limits['phases']} steps, the lineup included).")
    return f"""THE BATTLES (script/battles.json)
Write it for every film ({{"version": 1, "battles": []}} when the film has no battle). Every battle the narration tells is listed; only the detailed
ones need sides, units, terrain and phases. Its shape:
{BATTLES_SHAPE}
- detail: detailed | brief. role: hero (the film's own side; exactly one in a detailed battle) | enemy | ally. kind: {' | '.join(battle_plan.UNIT_KINDS)}.
  place: {' | '.join(battle_plan.PLACES)}. total may be null. The first phase is p0, the lineup: no units move and no contact. losses is null or per side.
- NEVER invent a number: every n and lost carries a quote. Every quote is copied word for word from the .md files under research/.
  A phase with no written source has "tradition": true and the narration says it as tradition.
- At most {limits['detailed_max']} detailed battle{'s' if limits['detailed_max'] > 1 else ''} in this film.
{told}
- The user's notes and spec win: if they ask for a short battle, every battle is brief.

"""


def build_prompt(brief, run_dir, prompts):
    words = target_words(brief.get("length_s"), brief.get("voice"))
    refs = "\n".join(f"  - {r}" for r in brief.get("references", [])) or "  (none given)"
    p = prompts.as_posix()
    listing = "\n".join(f"   - {p}/{f}" for f in prompt_files(prompts)) or "   (the folder could not be listed)"
    return f"""You are the script writer for a short Hindi history video. Write a DRAFT narration script. Razz approves it before anything is built.

THE BRIEF (from his form)
- Topic and his notes about the video: {brief['topic']}
- Length: at most {brief.get('length_s')} seconds (shorter is fine, longer is not), so never more than {words} words of narration; aim for about {int(words * AIM)}
  (the {brief.get('voice') or 'ElevenLabs'} voice reads about {words_per_second(brief.get('voice'))} words a second)
- Platform: {brief.get('platform')} ({brief.get('ratio')}); the voice will be {brief.get('voice') or 'not chosen yet'}
- Links he gave:
{refs}

READ FIRST (all paths are readable; you are working in the run folder)
0. {p}/INDEX.md : what every rule file covers. These are ALL the .md files you may open; read the ones that matter for this topic
   (story and audio always; open people, animals, weapons, battles or buildings only to learn how Razz wants such things told):
{listing}
1. {p}/story/script.md : the hook, story shape, facts and tradition, narration format. Follow it exactly.
2. {p}/story/respect.md : Sikh symbols, non-graphic death, dignity for both sides.
3. {p}/audio/voice.md : how the voice reads the text (pauses, numbers as words, names).
   {p}/library/cast/<name>.md : if the film shows that person, their card's facts and decisions.
4. research/DOSSIER.md : the index of everything found. Open the files it names (research/raw/*.md pages and PDFs,
   research/transcripts/*.md video transcripts) for the facts you use. Facts in the dossier are a digest; check the file.
5. THE DATABASE TOOL: the same research is stored in the run database. You may run this command (and only this one) from the shell:
   {db_tool_command()} <command>
   runs | sources {brief['run_id']} | facts {brief['run_id']} [--source N] | questions {brief['run_id']} | search <words> [--run {brief['run_id']}]
   Use it to list the sources with their credibility and the file to open, to pull every fact about a person, place or year in one go,
   to see what the sources leave open, and (search without --run) to see what earlier videos already found about the same people or places.
   It only holds a digest: open the file it names before you rely on a fact.

{examples_block(film_notes_dir())}{backbone_block(run_dir)}{spec.spec_block(run_dir)}{battle_block(brief)}RULES THAT MATTER MOST
- Hindi in Devanagari. Numbers and years as words (अठारह सौ चौंतीस). Hook first: one sentence that asks the whole question before naming the hero.
- Use only facts a WRITTEN source in the dossier supports ([verified] facts as facts; [one encyclopedia] softened; [lead only] never as fact).
  A claim that only a YouTube transcript makes stays out unless a written source confirms it, except the user's own video (see above).
  Where sources disagree use the safest wording (no year, no number). Folk tradition is marked as tradition: "कहते हैं" AT MOST ONCE in the whole script (the user finds it overused); otherwise मान्यता है, परंपरा है कि, साखी है कि, बताया जाता है, कहा जाता है, or who tells it. A nickname is a nickname ("कई लोग उन्हें कहते हैं").
- Never invent a number, a quote or a date. Do not put in what the sources do not support.
- Cause before effect. Show struggle before triumph. End grounded (dignity, the place or the flag, then the Fateh/Jai if it fits).
- Accuracy is a hard rule: this is history, not myth. Check every claim against the dossier. Never overclaim (holding a frontier is not conquering a country):
  use safe, defensible wording for this hero. The hook must still hit hard.
- Draft three hook options (fear or mystery, a question, a paradox) in script.md and recommend one; narration.txt uses the recommended one.
- Mark every line that needs a fact-check with ⚠ in script.md and list those at the top with what to check.
- Stay between {int(words * (1 - UNDER) + 0.999)} and {int(words * (1 + OVER))} words, best near {int(words * AIM)}. If you must cut, drop whole sections and keep the strongest scene.
- Tension (prompts/story/script.md, "Tension in a Short"): the hook asks and does not answer; every paragraph ends with a pull;
  one moment is told slowly; the payoff adds something new and never recaps.

WRITE EXACTLY THREE FILES (create the folder script/ if needed)
- script/battles.json : the order of battle (THE BATTLES above).
- script/narration.txt : ONLY the narration. Devanagari. Paragraphs separated by one blank line; each paragraph except the last ends with {BREAK}
  No headings, no notes, no English.
- script/script.md : in English and Hindi for Razz. Sections: (0) The three hook options and your pick. (1) Beat list as a table: # | id (nNN_beat, for example n03_baghmar) | what it shows | seconds.
  (2) The narration in copy-paste blocks in Nalwa format: for each beat a bold id, a code block holding only the Hinglish line (Hindi in Roman letters, sparse break tags),
  then the same line in Devanagari under it; also the paragraph's word count. One Hindi keyword per beat.
  (3) "Rests on": for each paragraph, which source numbers from the dossier support it. (4) "Left out on purpose" and why. (5) "Open doubts": conflicts between sources,
  anything unconfirmed, names whose pronunciation needs checking. (6) One suggested rewording if the hook and the intro sound doubled.
  (7) "Promise and payoff": the promise the hook makes, the beat that pays it off, the one moment told slowly, the two turns of fortune.
  (8) "The battle, step by step", for each detailed battle: a table phase | what happens | the words of the narration that say it | source.

When all three files are written, reply with the single word DONE."""


def plain_text(text):
    text = re.sub(r"<break[^>]*/>", "", text)
    lines = [l.rstrip() for l in text.split("\n") if not l.lstrip().startswith("#")]
    return re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()


def validate_narration(text, length_s, voice=None):
    problems = []
    words = len(plain_text(text).split())
    if not re.search(r"[ऀ-ॿ]", text):
        problems.append("no Devanagari text found")
    want = target_words(length_s, voice)
    if want and not (want * (1 - UNDER) <= words <= want * (1 + OVER)):
        problems.append(f"{words} words; {length_s} s is the most the video may run, and at {words_per_second(voice)} words a second that is {want} words "
                        f"(at most {int(want * (1 + OVER))}, at least {int(want * (1 - UNDER) + 0.999)}): cut a whole section rather than squeezing lines")
    if not text.strip():
        problems.append("narration.txt is empty")
    return not problems, problems, words


def _shingles(text, n=4):
    w = re.findall(r"[ऀ-ॿ\w]+", text)
    return {" ".join(w[i:i + n]) for i in range(len(w) - n + 1)}


def script_warnings(narration, script_md=""):
    """Checks from shorts-kit's tension rules that are reported but do not send the script back (a second paid call)."""
    out = []
    paras = [p for p in re.split(r"\n\s*\n", plain_text(narration)) if p.strip()]
    if paras and "?" not in re.split(r"(?<=[।?!])\s", paras[0].strip())[0] and "?" not in paras[0][:200]:
        out.append("the hook's first sentence asks no question")
    if len(paras) >= 3:
        last = _shingles(paras[-1])
        echoed = [i + 1 for i, p in enumerate(paras[:-1]) if last & _shingles(p)]
        if len(echoed) >= 2:
            out.append(f"the payoff repeats words of paragraphs {', '.join(map(str, echoed))}: it should add something new, not recap")
    if script_md and not re.search(r"(?im)^#+.*promise", script_md):
        out.append("script.md has no Promise and payoff section")
    return out


def claude_cmd():
    if os.environ.get("VP_CLAUDE_CMD"):
        return [t.strip('"') for t in shlex.split(os.environ["VP_CLAUDE_CMD"], posix=False)]
    exe = shutil.which("claude") or next((str(p) for p in (Path.home() / ".local" / "bin").glob("claude*") if p.suffix in ("", ".exe", ".cmd")), None)
    if not exe:
        raise RuntimeError("the Claude CLI was not found; set VP_CLAUDE_CMD")
    return [exe]


MODEL_IDS = claude_cli.MODEL_IDS                        # the brief's "model" (the admin panel's choice)


def call_claude(prompt, run_dir, prompts, model=None):
    """The script writer: a Claude session in the run folder that may read the prompts and write its files (see scripts/claude_cli.py)."""
    r = claude_cli.run(prompt, role="writer", cwd=run_dir, tools=[allowed_tools()], add_dirs=read_dirs(prompts), permission_mode="acceptEdits",
                       timeout=1800, label=f"script {Path(run_dir).name}", model=model)
    return r["raw"]


def apply_hook(narration, hook):
    """The narration with its first paragraph replaced by `hook`; that paragraph's pause tag and the rest stay as they were."""
    m = re.search(r"\n\s*\n", narration)
    first, rest = (narration[:m.start()], narration[m.start():]) if m else (narration, "")
    tag = re.search(r"<break[^>]*/>\s*$", first)
    return " ".join(hook.split()) + (" " + tag.group(0).strip() if tag else "") + rest


def past_hooks(db_path=None, runs=None):
    """The opening paragraph of every film linked to an Instagram reel, with that reel's newest numbers, lowest skip rate first.
    skip_rate is Instagram's share of views that swiped away in the first seconds: the hook's own score."""
    db_path, runs = Path(db_path or vp.PIPE / "data" / "publishing.db"), Path(runs or vp.PIPE / "runs")
    if not db_path.is_file():
        return []
    con = sqlite3.connect(f"file:{db_path.as_posix()}?mode=ro", uri=True)
    try:
        rows = con.execute(
            "SELECT l.run_id, m.duration_s, s.views, s.skip_rate, s.avg_watch_ms FROM ig_links l JOIN ig_media m ON m.media_id = l.media_id"
            " JOIN ig_media_stats s ON s.media_id = l.media_id AND s.sync_id = (SELECT MAX(sync_id) FROM ig_media_stats WHERE media_id = l.media_id)").fetchall()
    except sqlite3.Error:   # no Instagram sync yet
        return []
    finally:
        con.close()
    out = []
    for rid, length, views, skip, watch in rows:
        f = runs / rid / "script" / "narration.txt"
        if f.is_file():
            hook = plain_text(re.split(r"\n\s*\n", f.read_text(encoding="utf-8"))[0]).strip()
            out.append({"run_id": rid, "hook": hook, "skip_rate": skip, "views": views, "watch_s": round(watch / 1000, 1) if watch else None, "length_s": length})
    return sorted(out, key=lambda h: (h["skip_rate"] is None, h["skip_rate"] or 0))


def hook_prompt(brief, narration, prompts, past):
    p = Path(prompts).as_posix()
    current = plain_text(re.split(r"\n\s*\n", narration)[0]).strip()
    total = len(plain_text(narration).split())
    want = target_words(brief.get("length_s"), brief.get("voice"))
    room = f"between {int(want * (1 - UNDER) + 0.999)} and {int(want * (1 + OVER))}" if want else "as it is"
    reels = "\n".join(f"- skip {h['skip_rate']}% · {h['views']:,} views · watched {h['watch_s']} s of {h['length_s']} s: «{h['hook']}»"
                       for h in past if h.get("views") is not None) or "- (no reel data yet)"
    return f"""You are the hook editor for a short Hindi history video. The script is written; your only job is its hook, the first paragraph.
Most viewers decide in the first two seconds whether to swipe away. Spend your effort here.

READ
- script/narration.txt (the whole narration) and script/script.md (its promise and payoff, section 7).
- {p}/story/script.md, sections "2. The hook" and "Tension in a Short": follow them.
- research/DOSSIER.md and the files it names: every fact in the hook must be there. Never invent a number, a name, a quote or a date.

THE CURRENT HOOK ({len(current.split())} words)
{current}

WHAT EARLIER REELS DID (Instagram; skip = share of viewers who swiped away at the start, lower is better)
{reels}
Look at what the low-skip hooks share (a number, a named stake, a direct question, a scene) and what the high-skip ones lack.

DO THIS
1. Write 10 new hooks: at least two each of a direct question, a mystery or fear, a paradox, a number or named stake, and a scene dropped
   into mid-action. Each in Devanagari, spoken Hindi, the first sentence asks the whole question before naming the hero, it asks and
   does not answer, and it promises only what the film pays off.
2. Score every hook, and the current one, 1 to 5 on: stops the scroll in two seconds; concrete (noun, number, named stakes); asks without
   answering; honest (the film pays it off, the dossier supports it); sounds natural read aloud; 3 to 7 words on screen carry it with the sound off.
3. Pick the best. Keep the current hook if nothing clearly beats it.
   The whole narration is now {total} words and must stay {room} words with your hook in place.

WRITE EXACTLY TWO FILES
- script/hooks.md : in English for Razz: a table of all 11 hooks (Hindi, type, the six scores, total), your pick, its 3 to 7 on-screen words,
  and one line on why it beats the others and which past reels taught you that.
- script/hook.txt : only the chosen hook paragraph in Devanagari. No tags, no notes. The current one unchanged if you keep it.
Do not change any other file. When both are written, reply with the single word DONE."""


def sharpen_hook(run_dir, brief, prompts, past=None):
    """A second session, at max effort, that only writes the hook (the user asked for more effort on it). Its pick replaces the
    first paragraph when the narration still passes its checks; the old one is kept in narration-before-hook.txt. Warnings, never raises."""
    run_dir = Path(run_dir)
    narration, hook_file = run_dir / "script" / "narration.txt", run_dir / "script" / "hook.txt"
    before = narration.read_text(encoding="utf-8")
    hook_file.unlink(missing_ok=True)
    try:
        claude_cli.run(hook_prompt(brief, before, prompts, past_hooks() if past is None else past), role="writer", cwd=run_dir,
                       tools=[allowed_tools()], add_dirs=read_dirs(prompts), permission_mode="acceptEdits", timeout=1800,
                       label=f"hook {run_dir.name}", model=MODEL_IDS.get(brief.get("model")), effort="max")
    except Exception as e:  # noqa: BLE001 - the script stands without the pass
        return [f"the hook pass did not run ({e}): kept the first hook"]
    finally:
        narration.write_text(before, encoding="utf-8")   # only hook.txt counts, whatever else the session touched
    hook = hook_file.read_text(encoding="utf-8").strip() if hook_file.is_file() else ""
    if not hook:
        return ["the hook pass wrote no script/hook.txt: kept the first hook"]
    after = apply_hook(before, hook)
    if after == before:
        return []
    ok, problems, _ = validate_narration(after, brief.get("length_s"), brief.get("voice"))
    if not ok:
        return [f"the hook pass's hook failed ({'; '.join(problems)}): kept the first hook"]
    (run_dir / "script" / "narration-before-hook.txt").write_text(before, encoding="utf-8")
    narration.write_text(after, encoding="utf-8")
    return []


class WaitingForPicks(RuntimeError):
    """The run waits for the user to pick facts; the exit code stops n8n before the video agent approves anything."""


def run(run_id):
    run_dir = vp.PIPE / "runs" / run_id
    brief = json.loads((run_dir / "brief.json").read_text(encoding="utf-8"))
    prompts = prompts_dir()
    con = db.connect()
    try:
        db.clear_stopped(con, run_id)
    finally:
        con.close()
    narration_done = run_dir / "script" / "narration.txt"
    if narration_done.exists() and os.environ.get("VP_FORCE") != "1":   # a resumed run keeps a script that already passes its checks
        ok_done, _, words_done = validate_narration(narration_done.read_text(encoding="utf-8"), brief.get("length_s"), brief.get("voice"))
        if ok_done:
            return {"run_id": run_id, "status": "already written", "words": words_done, "script": str(run_dir / "script" / "script.md")}
    if fact_picks.unpicked(run_dir):   # the user's video and a written source disagree: the user picks first (panel, Facts that disagree)
        raise WaitingForPicks(f"{len(fact_picks.unpicked(run_dir))} facts disagree between the video and the sources; pick them in the panel")
    prompt = build_prompt(brief, run_dir, prompts)
    if os.environ.get("DRY_RUN") == "1":
        return {"run_id": run_id, "status": "dry run", "prompt_chars": len(prompt)}
    narration = run_dir / "script" / "narration.txt"
    problems, words = [], 0
    for attempt in (1, 2):
        call_claude(prompt if attempt == 1 else prompt + "\n\nYOUR LAST ATTEMPT FAILED THESE CHECKS, FIX THEM: " + "; ".join(problems),
                    run_dir, prompts, MODEL_IDS.get(brief.get("model")))   # VP_CLAUDE_MODEL in the environment still wins
        if narration.exists():
            ok, problems, words = validate_narration(narration.read_text(encoding="utf-8"), brief.get("length_s"), brief.get("voice"))
            if ok:
                problems = battle_plan.check_file(run_dir, brief)      # a battles.json problem goes back like a narration problem
            if not problems:
                break
        else:
            problems = ["script/narration.txt was not written"]
    hook_warnings = sharpen_hook(run_dir, brief, prompts) if not problems else []
    status = "draft ready" if not problems else "needs review"
    script_md = run_dir / "script" / "script.md"
    warnings = script_warnings(narration.read_text(encoding="utf-8"), script_md.read_text(encoding="utf-8") if script_md.exists() else "") \
        if narration.exists() else []
    warnings += hook_warnings
    con = db.connect()
    try:
        if narration.exists():
            db.add_artifact(con, run_id, "narration", "script/narration.txt")
        if (run_dir / "script" / "script.md").exists():
            db.add_artifact(con, run_id, "script", "script/script.md")
        db.set_stage(con, run_id, "script drafted", "ok" if not problems else "check",
                     f"{words} words" + ("" if not problems else "; " + "; ".join(problems)) + "".join(f"; warning: {w}" for w in warnings))
    finally:
        con.close()
    return {"run_id": run_id, "status": status, "words": words, "target_words": target_words(brief.get("length_s"), brief.get("voice")),
            "problems": problems, "warnings": warnings, "script": str(run_dir / "script" / "script.md")}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("usage: script_agent.py <run id>", file=sys.stderr)
        sys.exit(2)
    claude_cli.use_brief(vp.PIPE / "runs" / sys.argv[1])
    try:
        print(json.dumps(run(sys.argv[1]), ensure_ascii=False))
    except WaitingForPicks as e:
        print(json.dumps({"run_id": sys.argv[1], "status": "waiting for fact picks", "problems": [str(e)]}, ensure_ascii=False))
        sys.exit(3)
    except Exception as e:                       # the panel shows why it stopped instead of a step that looks busy
        db.mark_stopped(sys.argv[1], f"script: {e}")
        raise
