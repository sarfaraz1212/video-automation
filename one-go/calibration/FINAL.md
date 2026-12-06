# Vision calibration: the final runs (06-Dec-2026)

Real model, 540x960 frames, 60 frames in 12 groups (`scripts\calibration.py run`). Every item is asked of Claude Sonnet 5.5 except `prop-reads-real`, which is asked of Claude Opus 5.5 in its own call (`model` in `agents\vision-items.json`).

Bars: every bad frame fails its item; at most 1 false fail per 20 good verdicts.

| Run | Bad frames caught | False fails (of good verdicts) | Unsure | Cost | Time |
|---|---|---|---|---|---|
| Final 1 (`results-20261206-224355.json`) | 16 / 16 | 0 / 44 | 1 | 2.64 USD | 217 s |
| Final 2 (`results-20261206-224723.json`) | 16 / 16 | 1 / 44 (`n5-ex47` on level) | 1 | 2.63 USD | 201 s |
| Re-check of `level-good-2` after the label fix (`results-20261206-224834.json`) | n/a | 0 / 12 | 0 | 0.25 USD | 26 s |

Both full runs meet the bars. The two frames that were not clean:
- **`n5-ex41` (unsure in both runs): my label, not the model.** The middle of Nalwa v5's hook (4.8 s) is a near-blank cream fade, so "unsure" was the right answer. The frame is now cut at 3.0 s (Nalwa in his canyon) and passes (the re-check).
- **`n5-ex47` (one false fail in run 2, a pass in run 1):** the night rampart with three soldiers' faces, a starry sky and a plain wall. It is a real shot of an approved film, so this is noise in the model, and one such flip in 44 sits inside the bar. The wording of the level item was not changed again, to keep the 7 of 7 on the flat Khyber frames.

Cost per call: about 0.20 USD for a Sonnet call with 2 to 16 frames (0.17 base plus about 0.005 a frame), 0.39 to 0.40 USD for the Opus call, 12 to 25 s each.

## Items with no real bad frame: their miss rate is NOT measured
No real frame of any film shows these faults, and the manifest holds no planted-mutant frame for them either (the ledger proofs name mutants of v6 that could be built with the kit and cut, which phase 7 did not do). So for these the bad side is untested; their wording is a first draft until a mutant or a real fault shows how the model reads it.
- Bad side untested: feet-on-ground, walk-natural, riders-seated, wall-breaks-after-cause, respect, flags-in-year, cannon-crew, hit-seen, fight-not-flat, charge-lanes, impact-centered, ages-and-robes, background-depth, board-legend, faces-readable, thumbnail, transition-smooth, and L18 (the tank, in prop-reads-real).
- Good side tested (a good frame of an approved film passes, in both full runs): cannon-crew, charge-lanes, board-legend, face-to-face. Every other item in the list above has not been run on any frame yet.

## Noise
Real-model results move between runs (`z6-15` and `z5-10` flipped once earlier; `n5-ex47` flipped here). Run the check twice before reading anything into one run, and treat a single fail as a finding to look at, not as proof.
