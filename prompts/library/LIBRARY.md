# The library: approved people, animals, buildings and maps

**Reuse what fits, draw what does not.** Anyone or anything listed here is drawn with its card's look and its card's code when the film needs exactly that person or thing. Someone or something with no entry, or whose entry would put the wrong side or person on screen, is drawn new, and then gets an entry (below).

## How to use it
1. **Find the entries** a film needs: `python -X utf8 "E:\video automation\n8n\scripts\library.py" match "<topic, script or line>"` prints their ids. The video agent does this itself and puts the matching cards in its prompt.
2. **Read each card** (`cast\<name>.md`, `assets\<name>.md`): the approved look as a prompt, the film and frames it was approved in, the source code with line ranges, sizes, Razz's notes.
3. **Look at the frames** in `refs\` before drawing. The drawing in the new film must match them.
4. **Use the code:** in a kit film, call the kit's cast entry (`kit\cast\<id>.mjs`, phase 3 of `TASK-film-builder.md`). Where the card says "port needed" and the kit entry does not exist yet, copy the named functions and palette from the source file, unchanged in look, and check them against the frames.
5. **A change Razz asks for** is made in the card and the kit entry (with a new frame), never in one film only.

## What is here
| Id | Card | Approved in |
|---|---|---|
| `nalwa` | `cast\hari-singh-nalwa.md` | Nalwa v5 |
| `phula` | `cast\akali-phula-singh.md` | Akali v9 |
| `ranjit` | `cast\ranjit-singh.md` | Nalwa v5, unchanged in Akali v9 |
| `zorawar` | `cast\zorawar-singh.md` | Zorawar v3 (kit-native) |
| `akbar`, `azim`, `mahan`, `ghazi`, `sher`, `naina`, `gulab`, `gyalpo` | `cast\others.md` | Nalwa v5, Akali v9, Zorawar v3 |
| `elephant` | `assets\elephant.md` | Akali v9 |
| `horses` | `assets\horses-and-riders.md` | Nalwa v5, Zorawar (kit) |
| `forts` | `assets\forts-and-palaces.md` | Nalwa v5, Akali v9, Zorawar v3/v4 |
| `maps` | `assets\maps-and-boards.md` | Nalwa v5 (parchment), Zorawar (boards) |
| `props` | `assets\props.md` | Nalwa v5, Akali v9, Zorawar v4 |

`library.json` holds the same list for programs: id, kind, title, the names a script may use (English and Devanagari), card, frames, source files with line ranges, kit status. The rules for drawing (heights, never floating, density, respect) stay in the topic folders (`people\`, `buildings\`, `animals\`, `battles\`); a card points to them.

## Adding an entry
When a film draws a new person or thing and Razz approves it:
1. Write a card in the same shape as `cast\hari-singh-nalwa.md`: the header table, "The look", variants, size, the code with line ranges, how to reuse, Razz's notes.
2. Take 1-3 frames from the approved render: `ffmpeg -ss <s> -i <film.mp4> -frames:v 1 -vf scale=540:-1 -q:v 3 refs\<id>-<film>-<what>.jpg`.
3. Add the entry to `library.json` with every name the scripts use for it (a name used by another entry is refused).
4. Run `python -I -X utf8 n8n\scripts\test_library.py` and `library.py check`: both green.

Built on 05-Dec-2026 from the films' code and renders; line numbers were checked that day (Zorawar v4 was still running, so search by function name if a line has moved).
