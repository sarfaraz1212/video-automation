"""The prompts of the Space pipeline. The <<NAME>> fields are filled with str.replace (the texts hold braces)."""


def fill(text, **fields):
    for name, value in fields.items():
        text = text.replace(f"<<{name}>>", str(value))
    return text


PLAN = """You are planning ONE short vertical 3D film about space. Another model builds it Scene by Scene from your plan alone. It sees one Scene at a time and never the idea, so every set, camera move and beat must be complete in itself.

THE IDEA, from the person who ordered the film: <<IDEA>>
LENGTH: about <<SECONDS>> seconds, which is about <<WORDS>> words of narration.
LANGUAGE of the narration and the labels: <<LANGUAGE>>. <<LANGUAGE_RULE>> Write everything else in English.
VOICE: <<VOICE>>

STEP 1, FACTS. Search the web and open the pages you rely on. Prefer nasa.gov, jpl.nasa.gov, esa.int, eso.org, iau.org and published papers. List every fact the film states, once each, in "facts".
- A program opens each source page and looks for "printed" close to "near". "printed" is the number, or a phrase of 2 to 6 words, exactly as it stands on that page. "near" is a word that stands beside it there, such as the body's name. Copy both from the page.
- When a number is in KNOWN NUMBERS below, use that value and name its body and field.
- A number you worked out has kind "computed" and a "formula" over the ids of other facts, for example "f2 / 299792.458 / 60". A program works it out again. The number of an imagined case has kind "what-if" and a formula too.
- Use "estimate" or "debated" when scientists give a range or disagree, and let the narration say so ("about", "may").

STEP 2, STORY.
- The first sentence is the hook: at most 14 words, a surprising question or claim that the film then pays off. The last Scene answers it.
- One idea per sentence, at most 22 words, easy to say aloud. Each sentence follows from the one before.
- Every sentence between the hook and the conclusion cites the facts it states. A sentence with a number always cites one.
- An imagined Scene has "what_if": true, and its first sentence says so in words ("Imagine", "If").

STEP 3, PICTURES.
- Give every sentence its own "beat": the one thing that visibly changes in 3D while that sentence is spoken, and that shows what it says. Good beats: "the camera drops from orbit to the cloud tops"; "Venus turns a quarter while the Sun circles behind it once". A beat is movement of a body, the camera or the light.
- A Scene is one place and one continuous camera move with 1 to 3 sentences. Start a new Scene when the place changes.
- "set" gives each body's position and size in units of the subject's radius, and the direction of the sunlight. "camera" gives where it starts, where it ends and what it looks at, in the same units.
- The frame is 9:16. Keep the subject in the middle, between 22% and 62% of the height: labels stand above it and captions below.
- Make neighbouring Scenes differ in distance, direction or light: a wide view after a close one, a night side after a day side.
- Be honest about size. Choose "scale" for each Scene; the program prints the matching note on screen.
- A label is a number or a name worth remembering, at most 5 words. Use one where it helps and null elsewhere.
- Take bodies from KNOWN BODIES or BUILDERS where you can. Describe a "custom" body shape by shape, so that it can be built from simple solids.

STEP 4, QUESTIONS. In "questions", ask what only the person can decide and what would change the film: what the idea means, or which side to take when good sources disagree. Give options and your recommendation. When you are unsure of a fact, ask about it or leave it out. Use an empty list when nothing is open.

KNOWN NUMBERS (NASA and JPL):
<<BODIES_JSON>>

KNOWN BODIES (id: what it is):
<<CATALOGUE>>

BUILDERS (name: what it makes):
<<BUILDERS>>

Reply with ONE JSON object in this shape and nothing else:
<<TEMPLATE>>"""

REVISE = PLAN + """

YOU WROTE THIS PLAN BEFORE:
<<PLAN>>

THE PERSON ANSWERED:
<<ANSWERS>>
THEIR NOTE: <<NOTE>>
WHAT THE FACT CHECK SAID:
<<FACT_REPORT>>

Change what the answers, the note and the fact check ask for, and keep the rest word for word, including the "claim" of every fact you keep. Leave out every question that has been answered. Reply with the complete new JSON object."""

TEMPLATE = """{
  "title": "Why a day on Venus outlasts its year",
  "promise": "The viewer learns that Venus turns more slowly than it orbits.",
  "look": {"mood": "calm, golden, slow", "palette": ["#0b1020", "#f2c27a", "#e8f1ff"], "stars": 0.5, "bloom": 0.3},
  "bodies": [
    {"id": "venus", "source": "known"},
    {"id": "sun", "source": "builder", "builder": "star", "options": "warm white, radius 3"},
    {"id": "dayhand", "source": "custom", "build": "a thin glowing clock hand, 1.6 long, standing on a small disc", "size_km": null}
  ],
  "facts": [
    {"id": "f1", "claim": "Venus turns once in 243 Earth days", "value": 243.018, "unit": "day", "kind": "measured",
     "body": "venus", "field": "rotation_d", "formula": null,
     "sources": [{"url": "https://ssd.jpl.nasa.gov/planets/phys_par.html", "printed": "243.018", "near": "Venus"}]}
  ],
  "scenes": [
    {"scene": 1, "purpose": "hook", "what_if": false, "scale": "single", "distances": [],
     "subject": "venus", "bodies": ["venus"],
     "set": "Venus alone at the origin, radius 1. Sunlight from the upper right, a little behind the camera.",
     "camera": "Starts 9 radii away, level with the equator, and glides in to 5 radii, looking at the centre of Venus.",
     "sentences": [
       {"text": "On Venus, one day lasts longer than one year.", "facts": ["f1"],
        "beat": "Venus grows from a small disc to fill the middle of the frame while it turns by only a few degrees.",
        "label": {"text": "243 days", "fact": "f1"}}
     ],
     "transition": "cut"}
  ],
  "questions": [
    {"id": "q1", "question": "Do you mean the solar day or the full turn?", "why": "They are 117 and 243 Earth days.",
     "options": ["The full turn (243)", "The solar day (117)"], "recommended": "The full turn (243)", "scenes": [1]}
  ]
}

VALUES
- purpose: hook, context, point, comparison, what-if, conclusion. transition: cut, or dip (a quick dip to black before this Scene).
- scale: single (no sizes are compared); sizes (sizes true to each other, distances not); true (sizes and distances both true); none (neither is true).
- distances, only with scale true: [{"a": "earth", "b": "moon", "fact": "f4"}], the fact's value in km.
- body source: known (an id of KNOWN BODIES), builder (a name of BUILDERS in "builder"), custom (described in "build"; "size_km" is its real longest size, or null when it is imagined). A body id is lower-case letters, digits and hyphens. A custom body is built once and looks the same in every Scene that lists it in "bodies". Rings of saturn and uranus come with the planet and are not bodies of their own.
- fact kind: measured, estimate, debated, computed, what-if. With "body" and "field", "value" is in the unit of that field's name.

A PROGRAM REJECTS THE PLAN unless all of this holds
- The title has at most 60 characters. 2 to 20 Scenes, numbered 1, 2, 3; each has 1 to 3 sentences. The first Scene's purpose is hook, the last one's conclusion. stars is 0 to 1, bloom 0 to 0.8, palette colours are #rrggbb.
- The narration's word count stays between <<MIN_WORDS>> and <<MAX_WORDS>>. Each sentence has one closing . ? ! or । and at most 22 words; the very first at most 14.
- Every beat has at least 6 words and no two beats are the same. "set" and "camera" are filled in, and "subject" is one of the Scene's bodies.
- A Scene with two or more bodies that have a real size (every planet, the Sun, a custom body with size_km) does not use scale single. A spaceship drawn beside a planet it could never match in size makes the Scene "none".
- Every fact listed is used and every fact used is listed. Every sentence outside the first and last Scene cites at least one fact, and so does any sentence with a number word other than "one".
- A number in a label equals the value of the fact the label names, within 2% ("million", "billion" and "%" are read).
- A computed fact has a formula. Every other fact, except a what-if one, has at least one source with url, printed and near.
- A what-if fact appears only in Scenes with "what_if": true."""

VOICED = "a narrator reads the sentences"
SILENT = "no voice: the sentences are read on screen, so keep them short"
SILENT_SHARE = 0.85      # a silent film adds reading time and pauses to every sentence, so it gets fewer words for the same length
