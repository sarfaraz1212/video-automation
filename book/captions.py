"""Word captions: the one word being spoken is on screen, and only that word.

    times("Every city begins.", 1.0, 3.0)  ->  [("Every", 1.0, 1.7), ("city", 1.7, 2.3), ("begins", 2.3, 3.0)]

`start`..`end` is where the segment's speech really is (book/voice.py speech_span). Each word gets a share of it by its length, plus a share for the pause that
follows a comma or a full stop, and stays up until the next word starts. The segment's audio is exact; the split inside a segment is an estimate (a word is
at most a fraction of a second off).
"""
STRIP = "\"'“”‘’()[]—-"
SOFT, HARD = ",;:", ".?!।"


def show(word):
    """The word as it is shown: quotes and brackets go, a trailing . , ; : ! ? stay out of the way too (the pause is the punctuation)."""
    return word.strip(STRIP + SOFT + HARD)


def times(text, start, end):
    ws = [w for w in text.split() if show(w)]
    if not ws:
        return []
    weight = [len(show(w)) + 1 + (3 if w[-1] in SOFT else 6 if w[-1] in HARD else 0) for w in ws]
    weight[-1] = len(show(ws[-1])) + 1                       # the last word carries no pause: the segment ends with it
    unit = (end - start) / sum(weight)
    out, t = [], start
    for w, k in zip(ws, weight):
        out.append((show(w), round(t, 3), round(t + k * unit, 3)))
        t += k * unit
    out[-1] = (out[-1][0], out[-1][1], round(end, 3))
    return out


def hook(text, limit=14):
    """The hook line: the first sentence of the opening segment, cut at `limit` words if it runs on."""
    first = ""
    for i, ch in enumerate(text.strip()):
        if ch in HARD:
            first = text.strip()[:i + 1]
            break
    first = first or text.strip()
    ws = first.split()
    return first if len(ws) <= limit else " ".join(ws[:limit]) + "…"
