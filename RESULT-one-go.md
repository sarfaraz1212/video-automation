# One-go pipeline: result (08-Dec-2026)

Phases 0 to 11 are built, tested and pushed (568 tests green). **Phase 12 is only partly done:** the Khyber test film went through the whole new pipeline; the Zorawar film from its script and the new 2:30 film were **not made** (the weekly limit ran out).

## Watch this
Folder: `E:\video automation\pipeline\runs\20261205-201146-hari-singh-nalwa-and-the-khyber-pass\video`

| File | What it is |
|---|---|
| `renders\20261205-201146-hari-singh-nalwa-and-the-khyber-pass-draft-scratch.mp4` | **New pipeline**, 43 s, draft quality, scratch voice (do not publish) |
| `renders\20261205-201146-hari-singh-nalwa-and-the-khyber-pass-scratch.mp4` | Old pipeline, the flat one, for comparison |
| `review\compare-old-new.jpg` | Eight frames of each, side by side |
| `review\SELF-REVIEW.md` | Every rule judged; what is still open |

## The Khyber test in numbers
| Scene | Length | Shots |
|---|---|---|
| s01 | 10.6 s | 5 |
| s02 | 9.0 s | 6 |
| s03 | 23.4 s | 11 |

- Build checks: 0 problems (including the depth bar). `hyperframes check`: 0 errors, after one fix for a title hidden behind a drawing.
- Sound -14.5 LUFS, true peak -2.3 dB, length 43.000 s. Word sync: 70 of 78 words timed, median 0.03 s off.
- Fix rounds: up to 3 per scene, then 1 after the final check.
- Claude: 18 writer calls (10.22 USD) and 51 vision calls (5.81 USD), about 16 USD in API prices on your subscription. This is higher than a clean run would be: it was stopped twice by the usage limit, crashed once, and a second session ran it at the same time.

## Still open in that film (your call)
1. **Haze cuts flash plain cream** for a split second (four cuts). v6 uses the same haze, so decide: keep it, or thin it.
2. The first frame: the hero is small and the face is dark.
3. One map frame is sparse next to the others.

## Not done
- **Zorawar from its script.** Ready to start: `pipeline\tmp\accept-zorawar\film` (your voice and word times).
- **The new 2:30 film** (Multan).
- Rough cost of each: 2 to 3 hours and about a fifth to a quarter of a week's limit. This is an estimate from the Khyber run, not measured.
- **n8n import** of the renamed "Scratch voice" option: waits for your yes.
- Nothing was uploaded. The delivery email is not sent.

## Planted-fault test (phase 9)
A scene was seeded with a flag off the edge, a fort lifted 40 px and a 0.8 s crossfade.
- The flag and the crossfade are fixed by the loop on its own (shown twice).
- The lifted fort **was missed** three times by the loop. It is caught now that the footing is its own question, with no approved drawing beside it: it failed the lifted fort and passed three good buildings (one seeded case only).
- **Not yet shown:** one full loop run in which the writer then moves the fort down. It was left out because the limit was at 91 %.

## Where the pipeline differs from the plan
- Delivery goes to Google Drive with rclone (R2 is off).
- 9:16 only; other shapes are refused with a message.
- The delivery text does not reproduce the header paragraphs of the v6 delivery file.
- Tests for the old blank-page scene prompt were removed with that prompt.
- Shot plan consistency passed on the second try at the bar (80 % same shot kinds, battle modes the same).
- Buildings get a zoomed view of their base and their own footing question. The full vision calibration was not rerun, so its false-fail rate for this question is not measured.

## Found and fixed while running it for real
- The draft voice ends each line in 1 s of silence, so scenes hung on too long.
- The whole-film review crashed on a divide by zero.
- Errors found only by the final render check never reached a writer.
- A rerun paid again for scenes that had already passed.
- A crash showed a bare error dump instead of one readable line.
- The late automatic restart ran alongside an open session. It is now paused with `one-go\auto\DONE.flag`.
