"""One of Razz's notes becomes a rule for every film: a draft ledger entry, the rule in its prompts file, a failing test and a row
in the film's NOTES.md. The fix then goes into the block, the prompts rule or the storyboard default where it can, not only this film.

    python -I -X utf8 scripts\\note.py "<Razz's words>" --at 1:21-1:27 --film <film dir> [--project <built project>]
"""
import hashlib
import json
import re
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ledger
import where

ROOT = Path(__file__).resolve().parent.parent
ROUTES = [
    (r"\b(sound|audio|music|drum|noise|loud)", "audio/sound.md"),
    (r"\b(voice|pronounc|spoken|narrat)", "audio/voice.md"),
    (r"\b(text|title|word|spell|letter|label|font)", "style/text-and-framing.md"),
    (r"\b(map|fight|battle|army|armies|board)", "battles/maps-and-battles.md"),
    (r"\b(fort|castle|wall|bridge|temple|building|gate)", "buildings/castles.md"),
    (r"\b(horse|elephant|yak|tiger|animal)", "animals/animals.md"),
    (r"\b(sword|cannon|gun|spear|arrow|musket|talwar)", "weapons/weapons.md"),
    (r"\b(soldier|rank|rider|march)", "people/soldiers.md"),
    (r"\b(face|eye|hat|turban|head|hand|beard)", "people/characters.md"),
    (r"\b(transition|cut|fade|wipe|jump)", "style/transitions.md"),
    (r"\b(walk|move|motion|float|animation)", "style/motion.md"),
]
TEST = """// Draft test for note {nid}: {note}
// At {at}: {scene} shot {shot} [{kind}], code {code}
// Run: node "{here}"   (after the build). Red while the noted shot is drawn as it was when the note came in.
// Tighten it: replace the last check with what must be true now (the shape of tools/test-zorawar-mapfights-v6.mjs).
import {{ readFileSync }} from 'node:fs';
import {{ createHash }} from 'node:crypto';
import {{ join, dirname }} from 'node:path';
import {{ fileURLToPath }} from 'node:url';

const film = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(film, 'project', 'compositions', '{scene}.html'), 'utf8');
const fails = [];
const check = (ok, msg) => {{ console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails.push(msg); }};
const at = html.indexOf('<g id="{sid}"');
const next = html.indexOf('<g id="{sid}"', at + 1);
const shot = at < 0 ? '' : html.slice(at, html.indexOf('</g></g></g>', at) + 12);
const now = createHash('sha1').update(shot).digest('hex');
check(now !== '{noted}', {message});
console.log(fails.length ? `\\n${{fails.length}} failed` : '\\nall green');
process.exit(fails.length ? 1 : 0);
"""


def prompts_file(words, hit):
    low = words.lower()
    for pattern, path in ROUTES:
        if re.search(pattern, low):
            return path
    return "battles/maps-and-battles.md" if hit.get("kind") in ("map", "board", "fight") else "style/style.md"


def shot_markup(html, sid):
    at = html.find(f'<g id="{sid}"')
    return "" if at < 0 else html[at:html.find("</g></g></g>", at) + 12]


def make(film_dir, words, at, project=None, root=ROOT, today=None):
    film_dir, root = Path(film_dir).resolve(), Path(root)
    project = Path(project) if project else film_dir / "project"
    found = where.look(film_dir, at, project=project)
    if not found["hits"]:
        raise ValueError(f"nothing is on screen at {at}")
    hit = found["hits"][0]
    today = today or date.today().isoformat()
    conf = json.loads((film_dir / "film.json").read_text(encoding="utf-8")) if (film_dir / "film.json").is_file() else {}
    film = conf.get("id", film_dir.name)
    path = root / ledger.LEDGER
    data = json.loads(path.read_text(encoding="utf-8"))
    nid = ledger.next_id(data["entries"], "N")
    pf = prompts_file(words, hit)

    test = film_dir / "tests" / f"test-{nid}.mjs"
    test.parent.mkdir(parents=True, exist_ok=True)
    html_file = project / "compositions" / f"{hit['scene']}.html"
    noted = hashlib.sha1(shot_markup(html_file.read_text(encoding="utf-8") if html_file.is_file() else "", hit["sid"]).encode("utf-8")).hexdigest()
    test.write_text(TEST.format(nid=nid, note=words.replace("\n", " "), at=at, scene=hit["scene"], shot=hit["shot"], kind=hit["kind"],
                                code=f"{hit['file']}:{hit['lines']}", here=test.as_posix(), sid=hit["sid"], noted=noted,
                                message=json.dumps(f"{hit['scene']} shot {hit['shot']} changed for the note: {words}", ensure_ascii=False)), encoding="utf-8")

    data["entries"].append({
        "id": nid, "said": f'"{words}" ({film}, {at})', "date": today, "film": film, "rule": f"(draft) {words}", "scope": "every film",
        "enforce": ["open"], "where": {}, "proof": f"red test: {test.as_posix()}", "prompts_file": pf})
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    ledger.sync_prompts(root)

    notes = film_dir / "NOTES.md"
    if not notes.is_file():
        notes.write_text(f"# Notes for {film}\n\n| date | id | time | scene and shot | what Razz said | rule file | status |\n|---|---|---|---|---|---|---|\n", encoding="utf-8")
    cell = words.replace("|", "/").replace("\n", " ")
    with notes.open("a", encoding="utf-8") as f:
        f.write(f"| {today} | {nid} | {at} | {hit['scene']} {hit['shot']} | {cell} | prompts/{pf} | open |\n")
    return {"id": nid, "scene": hit["scene"], "shot": hit["shot"], "test": str(test), "prompts_file": pf, "notes": str(notes)}


def main(argv):
    if not argv or "--at" not in argv or "--film" not in argv:
        print(__doc__)
        return 2
    val = lambda n: argv[argv.index(n) + 1] if n in argv else None
    r = make(val("--film"), argv[0], val("--at"), project=val("--project"))
    print(f"note {r['id']}: {r['scene']} shot {r['shot']}; rule drafted in prompts/{r['prompts_file']}; red test {r['test']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
