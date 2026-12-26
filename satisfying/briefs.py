"""The two Claude prompts, and the checks their replies must pass."""
import json

LOOKS = {"plasma": "blue, violet and pink", "molten": "yellow, orange and red", "candy": "pink, coral and mint", "mono": "white and grey"}
LIMITS = {"top": 26, "end": 26, "youtube_title": 70, "youtube_description": 400, "instagram_caption": 500}
TYPES = {
    "reveal": ("Bounce reveal", "A ball bounces inside a dark blob and chips it away until the picture shows.",
               "a short label under a percentage counter, such as REVEALED", "a short line that greets the finished picture"),
    "tray": ("Tray doubling", "Balls on a metal tray split in two again and again until 32,768 of them form the picture.",
             "a teaser, such as WAIT FOR IT...", "a call to share or tag that fits the picture"),
    "board": ("Board doubling", "Glossy marbles double on a black board until 8,192 of them form the picture, then it rewinds.",
              "a short question about what the picture will be", "a friendly line asking to send it to someone it fits"),
    "popcorn": ("Popcorn", "Popcorn kernels double on a dark board until there are 16,384. Then a wave of pops turns each one into a piece of the picture.",
                "a short question about what will pop out", "a friendly line asking to send it to someone it fits"),
    "gear": ("Gear crusher", "A gear pops glowing balls that multiply until the ring overheats and bursts. There is no picture.",
             "a short dare, such as DO NOT BLINK", "a short sign-off of two to four words"),
    "slice": ("Knife slicer", "A knife cuts one block of colour into 16,384 pixels until the picture appears.",
              "a question, such as CAN YOU GUESS THE ANIMAL?", "the answer in one or two words, ending with !"),
}


def words_prompt(request, picture):
    name, what, top, end = TYPES[request["type"]]
    see = f"First read the image file {picture}. It is the picture the viewer will discover." if picture else "This type has no picture."
    fixed = [f'"{k}" is already decided: {json.dumps(request[k])}. Return it unchanged.' for k in ("top", "end") if request.get(k)]
    return f"""You write the few words that appear in a short vertical "oddly satisfying" video, and its post text.

Video type: {name}. {what}
{see}
{chr(10).join(fixed)}
Return one JSON object and nothing else:
{{"answer": "what the picture shows, 1 to 4 words, or an empty string without a picture",
 "top": "{top}; at most {LIMITS['top']} characters",
 "end": "{end}; at most {LIMITS['end']} characters",
 "look": one of {json.dumps(LOOKS)} (give the key that suits the picture best),
 "focus": [x, y] with the centre of the main subject as fractions from 0 to 1, from the left and from the top,
 "youtube_title": "at most {LIMITS['youtube_title']} characters",
 "youtube_description": "one to three sentences, at most {LIMITS['youtube_description']} characters",
 "instagram_caption": "at most {LIMITS['instagram_caption']} characters"}}

Rules:
- Plain English. Only letters, digits and ordinary punctuation in "top" and "end": no emoji.
- "top", the titles and the captions must not give away what the picture is.
- No hashtags, no invented facts, and nothing that asks viewers to tap or press a video.
- If the picture shows a person, do not name or guess who it is."""


def words_check(request):
    def check(obj):
        if not isinstance(obj, dict):
            return ["Return one JSON object."]
        bad = []
        for key, most in LIMITS.items():
            value = obj.get(key)
            if not isinstance(value, str) or not value.strip():
                bad.append(f'"{key}" is missing or empty.')
            elif len(value) > most:
                bad.append(f'"{key}" has {len(value)} characters; the most is {most}.')
            elif key in ("top", "end") and not value.isascii():
                bad.append(f'"{key}" may only use plain letters, digits and punctuation.')
            elif "#" in value:
                bad.append(f'"{key}" must not contain hashtags.')
            if request.get(key) and value != request[key]:
                bad.append(f'"{key}" must stay exactly {json.dumps(request[key])}.')
        if obj.get("look") not in LOOKS:
            bad.append(f'"look" must be one of {", ".join(LOOKS)}.')
        focus = obj.get("focus")
        if not (isinstance(focus, list) and len(focus) == 2 and all(isinstance(v, (int, float)) and 0 <= v <= 1 for v in focus)):
            bad.append('"focus" must be two numbers from 0 to 1.')
        answer = obj.get("answer")
        if not isinstance(answer, str):
            bad.append('"answer" must be text.')
        elif answer.strip():
            for key in ("top", "youtube_title", "youtube_description", "instagram_caption"):
                if not request.get(key) and answer.strip().lower() in str(obj.get(key, "")).lower():
                    bad.append(f'"{key}" gives away the answer "{answer}".')
        return bad
    return check


def review_prompt(plan, sheet):
    name, what, *_ = TYPES[plan["type"]]
    return f"""Read the image file {sheet}. It holds six frames of one finished vertical video, in order, left to right and top to bottom.

Video type: {name}. {what}
Words on screen: {json.dumps(plan['top'])} first, {json.dumps(plan['end'])} at the end.

Look only for clear blunders a viewer would notice: text cut off, unreadable or misspelt; an empty or broken frame; the main
subject of the picture cropped badly; the final picture not recognisable. An early frame that hides the picture is correct.
Do not comment on taste.

Return one JSON object and nothing else: {{"problems": ["one plain sentence for each blunder"]}}. Use an empty list when it is fine."""


def review_check(obj):
    ok = isinstance(obj, dict) and isinstance(obj.get("problems"), list) and all(isinstance(p, str) for p in obj["problems"])
    return [] if ok else ['Return {"problems": [...]} with a list of sentences.']
