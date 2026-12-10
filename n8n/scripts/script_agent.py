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
VP_PIPELINE_DIR, VP_PROMPTS_DIR (default <project>/../prompts), VP_FILM_NOTES_DIR (default E:/coding/shorts-github/prompts: the finished films' approved scripts), DRY_RUN=1 (write nothing, call nothing; prints the prompt).
"""
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))      # scripts/claude_cli.py: the only code that starts Claude
import claude_cli
import db
import vp_common as vp

WORDS_PER_SECOND = 2.45          # measured on the ElevenLabs Maahir read of the Zorawar script (261 words in 106 s)
TOLERANCE = 0.20
BREAK = '<break time="1.5s" />'


def target_words(length_s):
    return round(length_s * WORDS_PER_SECOND) if length_s else 0


def prompts_dir():
    return Path(os.environ.get("VP_PROMPTS_DIR") or vp.PROJECT.parent / "prompts")


def db_tool_command():
    """The one command the writer may run besides reading and writing files: the read-only lookup over the run database."""
    return f'"{Path(sys.executable).as_posix()}" -X utf8 "{(Path(__file__).resolve().parent / "research_db.py").as_posix()}"'


def allowed_tools():
    return f"Read,Write,Glob,Grep,Bash({db_tool_command()}:*)"


def film_notes_dir():
    """Where the finished films' approved scripts and notes are kept (read-only examples for the writer)."""
    return Path(os.environ.get("VP_FILM_NOTES_DIR") or "E:/coding/shorts-github/prompts")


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
              "\n  SCRIPT-akali-v8-approved.md is the tone: short spoken sentences, a question in the hook, \"सोचिए…\" asides, \"कहते हैं\" for tradition.\n\n")


def build_prompt(brief, run_dir, prompts):
    words = target_words(brief.get("length_s"))
    refs = "\n".join(f"  - {r}" for r in brief.get("references", [])) or "  (none given)"
    p = prompts.as_posix()
    listing = "\n".join(f"   - {p}/{f}" for f in prompt_files(prompts)) or "   (the folder could not be listed)"
    return f"""You are the script writer for a short Hindi history video. Write a DRAFT narration script. Razz approves it before anything is built.

THE BRIEF (from his form)
- Topic: {brief['topic']}
- Length: {brief.get('length_s')} seconds, so about {words} words of narration (Maahir reads about 2.45 words a second)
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
4. research/DOSSIER.md : the index of everything found. Open the files it names (research/raw/*.md pages and PDFs,
   research/transcripts/*.md video transcripts) for the facts you use. Facts in the dossier are a digest; check the file.
5. THE DATABASE TOOL: the same research is stored in the run database. You may run this command (and only this one) from the shell:
   {db_tool_command()} <command>
   runs | sources {brief['run_id']} | facts {brief['run_id']} [--source N] | questions {brief['run_id']} | search <words> [--run {brief['run_id']}]
   Use it to list the sources with their credibility and the file to open, to pull every fact about a person, place or year in one go,
   to see what the sources leave open, and (search without --run) to see what earlier videos already found about the same people or places.
   It only holds a digest: open the file it names before you rely on a fact.

{examples_block(film_notes_dir())}RULES THAT MATTER MOST
- Hindi in Devanagari. Numbers and years as words (अठारह सौ चौंतीस). Hook first: one sentence that asks the whole question before naming the hero.
- Use only facts a WRITTEN source in the dossier supports. A claim that only a YouTube transcript makes stays out unless a written source confirms it.
  Where sources disagree use the safest wording (no year, no number). Folk tradition starts with "कहते हैं". A nickname is a nickname ("कई लोग उन्हें कहते हैं").
- Never invent a number, a quote or a date. Do not put in what the sources do not support.
- Cause before effect. Show struggle before triumph. End grounded (dignity, the place or the flag, then the Fateh/Jai if it fits).
- Accuracy is a hard rule: this is history, not myth. Check every claim against the dossier. Never overclaim: Hari Singh Nalwa took Peshawar and held the frontier
  at the Khyber Pass, never write that he "conquered Afghanistan". Find the equivalent safe, defensible wording for this hero. The hook must still hit hard.
- Draft three hook options (fear or mystery, a question, a paradox) in script.md and recommend one; narration.txt uses the recommended one.
- Mark every line that needs a fact-check with ⚠ in script.md and list those at the top with what to check.
- Stay within 15% of {words} words. If you must cut, drop whole sections and keep the strongest scene.

WRITE EXACTLY TWO FILES (create the folder script/ if needed)
- script/narration.txt : ONLY the narration. Devanagari. Paragraphs separated by one blank line; each paragraph except the last ends with {BREAK}
  No headings, no notes, no English.
- script/script.md : in English and Hindi for Razz. Sections: (0) The three hook options and your pick. (1) Beat list as a table: # | id (nNN_beat, for example n03_baghmar) | what it shows | seconds.
  (2) The narration in copy-paste blocks in Nalwa format: for each beat a bold id, a code block holding only the Hinglish line (Hindi in Roman letters, sparse break tags),
  then the same line in Devanagari under it; also the paragraph's word count. One Hindi keyword per beat.
  (3) "Rests on": for each paragraph, which source numbers from the dossier support it. (4) "Left out on purpose" and why. (5) "Open doubts": conflicts between sources,
  anything unconfirmed, names whose pronunciation needs checking. (6) One suggested rewording if the hook and the intro sound doubled.

When both files are written, reply with the single word DONE."""


def plain_text(text):
    text = re.sub(r"<break[^>]*/>", "", text)
    lines = [l.rstrip() for l in text.split("\n") if not l.lstrip().startswith("#")]
    return re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()


def validate_narration(text, length_s):
    problems = []
    words = len(plain_text(text).split())
    if not re.search(r"[ऀ-ॿ]", text):
        problems.append("no Devanagari text found")
    want = target_words(length_s)
    if want and not (want * (1 - TOLERANCE) <= words <= want * (1 + TOLERANCE)):
        problems.append(f"{words} words; the length asked needs about {want} (within {int(TOLERANCE * 100)}%)")
    if not text.strip():
        problems.append("narration.txt is empty")
    return not problems, problems, words


def claude_cmd():
    if os.environ.get("VP_CLAUDE_CMD"):
        return [t.strip('"') for t in shlex.split(os.environ["VP_CLAUDE_CMD"], posix=False)]
    exe = shutil.which("claude") or next((str(p) for p in (Path.home() / ".local" / "bin").glob("claude*") if p.suffix in ("", ".exe", ".cmd")), None)
    if not exe:
        raise RuntimeError("the Claude CLI was not found; set VP_CLAUDE_CMD")
    return [exe]


MODEL_IDS = {"sonnet": "claude-sonnet-5-5", "opus": "claude-opus-5-5"}   # the brief's "model" (the admin panel's choice)


def call_claude(prompt, run_dir, prompts, model=None):
    """The script writer: a Claude session in the run folder that may read the prompts and write its files (see scripts/claude_cli.py)."""
    r = claude_cli.run(prompt, role="writer", cwd=run_dir, tools=[allowed_tools()], add_dirs=read_dirs(prompts), permission_mode="acceptEdits",
                       timeout=1800, label=f"script {Path(run_dir).name}", model=model)
    return r["raw"]


def run(run_id):
    run_dir = vp.PIPE / "runs" / run_id
    brief = json.loads((run_dir / "brief.json").read_text(encoding="utf-8"))
    prompts = prompts_dir()
    narration_done = run_dir / "script" / "narration.txt"
    if narration_done.exists() and os.environ.get("VP_FORCE") != "1":   # a resumed run keeps a script that already passes its checks
        ok_done, _, words_done = validate_narration(narration_done.read_text(encoding="utf-8"), brief.get("length_s"))
        if ok_done:
            return {"run_id": run_id, "status": "already written", "words": words_done, "script": str(run_dir / "script" / "script.md")}
    prompt = build_prompt(brief, run_dir, prompts)
    if os.environ.get("DRY_RUN") == "1":
        return {"run_id": run_id, "status": "dry run", "prompt_chars": len(prompt)}
    narration = run_dir / "script" / "narration.txt"
    problems, words = [], 0
    for attempt in (1, 2):
        call_claude(prompt if attempt == 1 else prompt + "\n\nYOUR LAST ATTEMPT FAILED THESE CHECKS, FIX THEM: " + "; ".join(problems),
                    run_dir, prompts, MODEL_IDS.get(brief.get("model")))   # VP_CLAUDE_MODEL in the environment still wins
        if narration.exists():
            ok, problems, words = validate_narration(narration.read_text(encoding="utf-8"), brief.get("length_s"))
            if ok:
                break
        else:
            problems = ["script/narration.txt was not written"]
    status = "draft ready" if not problems else "needs review"
    con = db.connect()
    try:
        if narration.exists():
            db.add_artifact(con, run_id, "narration", "script/narration.txt")
        if (run_dir / "script" / "script.md").exists():
            db.add_artifact(con, run_id, "script", "script/script.md")
        db.set_stage(con, run_id, "script drafted", "ok" if not problems else "check",
                     f"{words} words" + ("" if not problems else "; " + "; ".join(problems)))
    finally:
        con.close()
    return {"run_id": run_id, "status": status, "words": words, "target_words": target_words(brief.get("length_s")),
            "problems": problems, "script": str(run_dir / "script" / "script.md")}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("usage: script_agent.py <run id>", file=sys.stderr)
        sys.exit(2)
    print(json.dumps(run(sys.argv[1]), ensure_ascii=False))
