# Baseline: the Guru Gobind Singh run, 10-Dec-2026

Run `20261209-220500-guru-gobind-singh-ji`; figures from `logs/claude-usage.jsonl` on the home PC.

| | |
|---|---|
| Whole run | 42.23 USD, 40 successful Claude calls, 6 failed on the 5-hour limit |
| Scene writers | 34.87 USD (83 %); 119 M cache-read tokens; 1.10 M output tokens, 0.64 M of them thinking |
| Shot plan / vision / script | 3.42 / 2.56 / 1.38 USD (vision is now local: `VP_VISION_OLLAMA=1`) |

Per scene, all calls of the scene:

| Scene | Shots | USD | Minutes | State at the snapshot |
|---|---|---|---|---|
| hook | 5 | 3.65 | 15 | timing crash (`n01_hook does not fit hook`) |
| guru | 10 | 5.72 | 24 | clean |
| oath | 10 | 5.73 | 25 | clean |
| sarsa | 6 | 0.90 (+ a failed 17-min call) | 22 | clean |
| **chamkaur** | **12** | **6.79** | **38** | **clean: the step 8 trial scene** |
| sirhind | 10 | 4.70 | 20 | timing crash |
| zafarnama | 19 | 7.37 | 32 | timing crash |
| end | 13 | lost to the limit twice | 24+ | unfinished |

## Why it costs this much

1. **Starting context.** A scene writer starts by reading 270-310 KB:
   - 6-7 worked-example and topic files of the scene kind (55-79 KB)
   - 6-8 whole block cards (71-92 KB)
   - all of `kit/blocks.json` (140 KB)

   The first turn is about 136 k tokens, and the agent re-reads the context every turn. That gives 16-28 M cache-read tokens per scene call.
2. **New drawings are never kept.** The storyboard declared 2 new items in 85 shots, but the writers wrote 116 exported helpers in
   `video/new/*.mjs` (184 KB). Families written more than once:
   - the scroll family: 6 times
   - `kalgi`: 3 times
   - twice each: `dais`, `lampStand`, `mudWall`, `archer`, `reedPen`
   - Sikh figure variants: `SIKH`, `sikh`, `sikhMan`, `SIKHP`
3. **Long parallel calls die on the usage limit.** `jobs=3`, and a whole scene call is lost when the limit hits.
