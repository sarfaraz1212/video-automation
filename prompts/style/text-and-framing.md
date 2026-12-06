# On-screen text, safe zones and framing

For every new film. Vertical 1080x1920.

## 1. Safe zones
- **YouTube Shorts UI covers** the top about **170 px**, the bottom about **590 px** (so nothing important below **y 1330**), and the right rail. Nothing important sits there.
- **Keyword strips** sit at **y 262-470** (Zorawar v3 moved them to a top of 300 after Razz's audit found them too high; Lakshmana had them about 196 px from the top, just under the UI).
- **Action band for boards** is **y 500-1330**.
- Place labels and emblem cards stay inside the same band.

## 2. Keyword strips
- **One short keyword per beat**, top centre, fading in and out. Mukta font for Hindi.
- Examples: रावण पुत्र इंद्रजीत, भयंकर युद्ध, कोई तोड़ नहीं, अजेय रथ, जय श्री राम.
- **Dark text on bright skies, white text on dark ones.** Always readable.
- **No subtitles:** the narration tells the story. Keywords anchor it.
- A title never covers the subject. Titles do not cover a flag (Akali v9 moved the "सिखों की जीत" strip off the Nishan Sahib and lowered the finale flag so the Khanda cleared both titles).
- **Two titles never share the top zone at once** (the build warns "title overlap").
- Keywords do not overlap heads or crowns.
- **End camera positions** keep every named person fully inside the frame.

## 3. Labels and names
- **Place labels (boards):** Mukta 600, 70-110 px, white fill with a 10 px dark stroke and `paint-order="stroke"`; each label pops in on its spoken word.
- **Name or title reveals:** a big centred title that burns or wipes into the new name; the name lands on the beat where it is spoken (Akali note 3: "from this scene tell the name 'ये हैं अकाली फूला सिंह जी'").
- **Names under emblem cards** in Devanagari.
- **Hook titles** match the new first sentence exactly (Akali v9 changed the strips with the hook line).
- **A quote in another language** is written in that script on screen too when shown (a Punjabi caption "दूर हो जा, कनेया" was used in v7).

## 4. Thumbnail and first frame
- The first frame works as a thumbnail: a face, eyes, the hero or a strong image. **Never black.**
- Both principals recognisable at phone size inside the safe zone in a two-person hook.

## 5. Fonts
SIL OFL only: **Mukta** (Hindi), Cinzel, Tiro Devanagari Hindi, Outfit, Inter.

## 6. Checks
- [ ] Keywords are inside the safe zone, readable, and not over heads, crowns or flags.
- [ ] Nothing important above y 170 or below y 1330.
- [ ] Two titles never at the top at once.
- [ ] The first frame is a thumbnail, not black.
- [ ] Counters and numbers render (look at the frame).
- [ ] End camera positions keep every named person in the frame.

## Seen in
Lakshmana STYLE-GUIDE §5; Akali v9 titles; Zorawar v3 audit rows 11 and 18; REVIEW-CHECKLIST.
