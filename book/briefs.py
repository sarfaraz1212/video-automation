"""The three Book-only instructions a Chapter video sends to the model (analysis, script, scene plan). Each asks for one JSON object and nothing else;
book/story.py checks the reply and asks once more, naming what was wrong, when it does not fit.
"""

ANALYSIS = """You are preparing a short narrated animated explainer of ONE chapter of a book. Read the chapter text below and analyse it. Use only what the chapter says.

Reply with ONE JSON object and nothing else:
{{"central_idea": "one sentence: the chapter's main claim",
  "concepts": ["3 to 6 short key ideas, each a phrase or a sentence"],
  "examples": [{{"text": "an example or story the chapter uses, in one sentence", "illustrative": true or false}}],
  "takeaways": ["2 to 4 practical takeaways the author wants the reader to keep"]}}

"illustrative" is true when the example is a made-up or hypothetical illustration, and false when the chapter presents it as something that really happened.
Do not invent facts that are not in the chapter.

CHAPTER: {title}
{text}
"""

SCRIPT = """Write the narration script of a short explainer video (about {seconds} seconds, about {words} words spoken), narrated in {language} of this book chapter.

Rules:
- {language_rule} Original spoken narration, in your own words. Never copy {copy} or more words in a row from the chapter; it is an explainer, not a substitute for the book.
- Keep the author's meaning. Do not invent facts. If an example is marked illustrative, never present it as history.
- The hook is ONE short punchy sentence (at most 14 words): a surprising question or a bold claim that makes the viewer stay. It is also shown on screen as the headline.
- Structure: a hook first, then context and points that build on each other, then a conclusion. Between {lo} and {hi} segments. Each segment is one idea of 1 to 3 sentences, easy to say aloud. Keep sentences short, so the words on screen can follow the voice one at a time.
- For every segment give a visual concept (always in English): one plain sentence saying what the viewer sees (people, a place, a map, a growing city, an idea as a light bulb) while it is spoken. The pictures are animated cartoon-style people and places, never real photos or text.

Reply with ONE JSON object and nothing else:
{{"title": "a short title for the video",
  "segments": [{{"id": "s01", "narration": "...", "purpose": "hook | context | point | example | takeaway | conclusion", "visual": "..."}}]}}
Segment ids run s01, s02, s03 ... in order. The first purpose is "hook", the last is "conclusion".

ANALYSIS OF THE CHAPTER:
{analysis}

CHAPTER: {title}
{text}
"""

PLAN = """Plan the animation of this narrated explainer, one scene per script segment, in the same order.

The artwork is built from a fixed set of layouts; pick the one that best fits what the viewer should see:
- idea: a person with a thought bubble and a glowing light bulb (a new idea, an insight)
- map: a person unrolling a map while a crowd walks in (planning, strategy, gathering)
- city: buildings rising and people walking between them (growth, society, power structures)
- share: two people passing an idea from one to the other (teaching, influence, persuasion)
- talk: two people facing each other, speaking in turn (conversation, negotiation, conflict)
- walk: one person walking past a skyline to an idea (a journey, a decision, a consequence)

Define 2 to 4 recurring characters once (the same person looks the same in every scene they appear in). Each has skin (0, 1 or 2), hair (0, 1 or 2) and cloth (0, 1, 2 or 3), and optionally glasses and bun (true or false).
Each scene casts role "a" (always) and optionally role "b" with a character id. camera is one of push, pull, pan-left, pan-right (vary it). transition is null (the film's style decides) or one of slide, wipe, fade.

Reply with ONE JSON object and nothing else:
{{"characters": [{{"id": "c1", "name": "who they are", "skin": 0, "hair": 0, "cloth": 0, "glasses": false, "bun": false}}],
  "scenes": [{{"segment": "s01", "layout": "idea", "cast": {{"a": "c1", "b": "c2"}}, "camera": "push", "transition": null, "note": "what happens in the scene"}}]}}

SCRIPT SEGMENTS:
{segments}
"""


STAGE_PLAN = """Plan the animation of this narrated explainer as a SHADOW-PUPPET THEATRE: coloured cut-out puppets act on a lit cloth screen, one Scene per script segment, in the same order.
What happens on the screen must make sense for what the narration says in that segment, and happen WHEN it is said: every Scene has a few beats, each fixed to one word of the narration.

For each Scene choose:
- "set": the backdrop. "actors": 1 to 4 puppets (a role, a starting place, and which way they face). "props": 0 to 5 things (kind, place, optional "scale" 0.5 to 1.6).
- "beats": 3 to 7 things that happen, each as {{"at": "<ONE word exactly as it appears in the narration>", "who": "<actor or prop id>", "do": "<verb>", "to": "<place, or the id of an actor or prop>"}}.
  Put the beat on the word that says it: when the narration says "feast", the feast appears; when it says "arrested", the king points at the prisoner and the prisoner falls.
  Use different words for different beats, in the order they are spoken. A puppet that is not on the screen yet starts at offstage-left or offstage-right and uses "enter".
  Use the actors to show the meaning: a king and a minister facing each other, a crowd of commoners cheering (raise), a scholar pointing at the stars, a merchant bowing to a king, someone falling, a prop growing, a ship moving.
- Vary the sets, the roles and the verbs from Scene to Scene. Do not repeat the same picture. Never leave the screen empty.

{vocabulary}
"to" is a place for enter, walk and move; an actor or prop id for point and give; leave it out for the other verbs (exit may take an offstage place).
camera is one of push, pull, pan-left, pan-right (vary it). transition is null or fade.

Reply with ONE JSON object and nothing else:
{{"scenes": [{{"segment": "s01", "stage": {{"set": "palace", "actors": [{{"id": "king", "role": "king", "at": "center-right", "face": "left"}}], "props": [{{"id": "throne", "kind": "throne", "at": "right"}}], "beats": [{{"at": "word", "who": "king", "do": "speak"}}]}}, "camera": "push", "transition": null, "note": "what the viewer sees"}}]}}

SCRIPT SEGMENTS (the narration is what is spoken, the visual is what the writer imagined):
{segments}
"""
