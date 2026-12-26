"""The prompts of the Space pipeline. The <<NAME>> fields are filled with str.replace (the texts hold braces)."""


EDIT = """

THIS SCENE IS ALREADY BUILT AND RENDERED. A viewer watched the film and asked for changes to it.
Change what their notes ask for and keep the rest of the picture as it is. Only this Scene's 3D can change. The narration, the words and labels on screen, the facts, the times and the length are fixed: they need a new video.
If what is asked cannot be done by changing this Scene's code, reply with one line and nothing else: CANNOT: <reason>

THE PRESENT CODE:
```js
<<CODE>>
```

THE VIEWER'S NOTE FOR THE WHOLE EDIT: <<NOTE>>
THE FRAMES THEY CAPTURED IN THIS SCENE (open them with Read):
<<FRAMES>>
"""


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
- The first sentence is the hook: at most 14 words, a surprising claim or question about what is ahead in the first Scene. The last Scene is a short ending.
- Never open on an overview of the solar system or of the whole set: the first frame is already flying toward the first subject.
- One idea per sentence, at most 22 words, easy to say aloud. Each sentence follows from the one before.
- Every sentence between the hook and the conclusion cites the facts it states. A sentence with a number always cites one.
- An imagined Scene has "what_if": true, and its first sentence says so in words ("Imagine", "If").

STEP 3, PICTURES.
- Give every sentence its own "beat": the one thing that visibly changes in 3D while that sentence is spoken, and that shows what it says. Good beats: "the camera drops from orbit to the cloud tops"; "Venus turns a quarter while the Sun circles behind it once". A beat is movement of a body, the camera or the light.
- A Scene is one place and one continuous camera move with 1 to 3 sentences. Start a new Scene when the place changes.
- There are no captions: each sentence is shown whole on screen as the text that explains what is happening, with the label as a short headline over it.
- A SPACESHIP FILM: the spaceship is the KNOWN BODY "ship" (source known) and is in every Scene's "bodies", but it is seen only on the way. The program adds a travel flight that shows it from behind; at a planet the camera is alone and moves round the planet, which is always shown whole, below the words. "set", "camera" and the beats speak of the planet and the camera, never of the ship, and never of filling or leaving the frame, diving to the surface or flying along it.
- In a spaceship film the program adds a wordless travel flight between two Scenes with different subjects. Do not write travel Scenes or travel sentences; LENGTH above is the narration alone.
- "set" gives each body's position and size in units of the subject's radius, and the direction of the sunlight. "camera" gives where it starts, where it ends and what it looks at, in the same units.
- The frame is 9:16. The text stands at the top. Keep the subject between 28% and 62% of the height (a spaceship film's close-ups show the whole planet below the words, its centre at 55% to 70%).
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

SCENE = """Write the three.js code of ONE Scene of a vertical 3D space film (1080x1920, 30 frames a second).

Reply with one ES module in a single ```js block and nothing else, in the shape of the worked example.

RULES
- Frames are rendered out of order, so update(t, b) sets every moving thing from t and b alone. Assign values ("x.rotation.y = 0.3 * t"); a value that builds on its previous one gives a different film each time. t is seconds since this Scene began.
- Sentence n of this Scene, counted from 0, is spoken while b(n) goes from 0 to 1. Play its beat in exactly that span, eased with k.ease. Something always moves a little, also between sentences.
- Create every object once, before "return". Inside update, only change them.
- Follow "set" and "camera" of the Scene. Their unit is the subject's radius, and the subject has radius 1.
- Keep the subject between 22% and 62% of the frame's height, unless the camera is meant to fly into it.
- With scale "sizes" or "true", each body's radius is its radius_km divided by the subject's radius_km. With "true", distances follow the same division.
- Light it like space: one sun, deep shadows, a night side that is nearly black. Keep highlights below pure white.
- Randomness comes from k.rng(seed). Use only what k offers and k.THREE. The program adds the words, labels, notes and sound.
- The library's builders register their body. Register a shape you build yourself with k.body(id, object, radius), using the id from the plan.
- In a shader, clamp the base of every pow() to zero or more.

THE LIBRARY
<<API>>

WORKED EXAMPLE
```js
<<EXAMPLE>>```

THE FILM'S LOOK: <<LOOK>>
THE SCENE BEFORE (already built, for continuity): <<BEFORE>>
THE SCENE AFTER: <<AFTER>>

YOUR SCENE (times are film seconds):
<<SCENE>>

ITS BODIES:
<<BODIES>>
<<JOINS>>"""

CLOSE = """
A PLANET CLOSE-UP. This overrides "set", "camera", the beats and the rules above wherever they speak of a ship, a chase view or a flight behind it, or ask for the planet to fill, leave or cross the frame: there is no spaceship in this Scene. Where a beat speaks of the ship, its wings or engines, show the same idea with the camera, the light and the planet.
- THE WHOLE PLANET IS IN VIEW IN EVERY FRAME: its complete disc, and the complete rings of Saturn and Uranus, below the words. Film it with k.shot(id, keys, t) (read THE LIBRARY), which keeps this. Never use k.view and never move or aim k.camera yourself.
- Detail comes from going round the planet (az, el), the planet turning, the light, and a modest approach: size 0.7 to 1, never below 0.6. A beat that dives to the ground or flies along something is shown by turning that place to face the camera (from: k.over(id, lat, lon, 1)), coming to size 1, and marking it with a fine line or a small point.
- For Saturn and Uranus a roll of 0.9 to 1.3 stands the rings steeply across the tall frame, so that the globe is larger.
- The camera goes round in every Scene: az or el changes by 20 degrees or more between the first and last key. Put keys where the sentences change.
- LIGHT: what the sentence names is lit and faces the camera. The angle between the sunlight and the camera stays between 30 and 80 degrees (turn the sun with the camera, gently), except when the words are about night or cold: then show the night side with a thin lit crescent.
- Nothing may burn to white: no glow stronger than needed, no thick bright line."""

BODY = """Build ONE 3D object for a vertical space film. Every Scene that shows it uses your module, so it looks the same throughout.

Reply with one ES module in a single ```js block and nothing else: `export default (k) => object`, returning a k.THREE.Object3D.
Its first line is a comment with a one-line description of the object.

RULES
- The object is centred on the origin and lies inside a sphere of radius 1; it fills that sphere along its longest side. Its front points along +x and its top along +y.
- Build it from simple solids with k.THREE.MeshStandardMaterial (metalness at most 0.3; a metal with nothing to reflect renders black). A weak emissive colour keeps the night side readable; small parts such as windows or an engine flame may glow.
- Clouds, haze, wisps and dust are never tubes or ribbons: draw them as faint, soft, half transparent textures made in code (a k.THREE.DataTexture), with ragged edges, nothing that looks drawn on.
- Add no light, camera or sky, and do not call k.body: the program places and registers the object.
- Frames are rendered out of order: anything that moves is set from t alone, with k.onFrame((t) => { part.rotation.x = 2 * t; }). Never build on a previous value.
- Randomness comes from k.rng(seed). No import, no file, no texture from outside. Use only what k offers and k.THREE.

THE LIBRARY
<<API>>

THE FILM'S LOOK: <<LOOK>>

THE OBJECT TO BUILD:
<<BUILD>>"""
