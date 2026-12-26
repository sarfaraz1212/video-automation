# Task: review the video pipeline end to end and tell me how to get a better film with much less of my time and tokens

Model: Opus. Effort: very high. This session is analysis and planning only. Do not change code, prompts, the database or any run folder, and do not render. The one file you write is `docs/PIPELINE-REVIEW.md`.

## 1. Who I am and what I want
I am Razz. I make Hindi history films (vertical 1080x1920, mostly 2 to 3 minutes) on Sikh history for Instagram and YouTube Shorts. The pipeline in `E:\video automation` makes them. The films about Banda Singh Bahadur (Sirhind / Chappar Chiri), Akali Phula Singh, Maharaja Ranjit Singh and Hari Singh Nalwa performed exceptionally well on Instagram. Treat those as the quality bar and work out what made them good.

The problem: a film is only good after many revisions. I sit at the desk for 2 to 3 hours per video, and one video can take about 4 Opus sessions. That is not acceptable.

**My end goal: sit back, and spend at most 30 minutes a day, in total, to finish everything.** The day looks like this:
1. I give topics and references.
2. The pipeline works without me. It does not stop to ask me things it can decide from my rules and past films.
3. I watch the final draft (not frames, not storyboards, not half-built scenes).
4. I give all my changes in **one** round.
5. The next time I look, the video is ready to post.

Also: several films in one session, and **no compromise on quality**. I want completely beautiful assets, depth and detail in every scene, and no "AI slop". My biggest complaint: scenes lack detail until I revise them many times.

**The quality bar to reproduce:** the Banda Singh Bahadur (Sirhind) film, above all the moment where Fateh Singh throws a spear at Wazir Khan. It was astonishing, great work, but it took a very long run of prompting and revisions to get there. Find that scene, its code and its history (`edits/003` to `007`, the chat transcripts). Explain exactly what makes it good, and how the pipeline can produce that level on the **first** draft. If the 30-minute goal or the one-round goal cannot be met at this bar, say so and give the closest honest target.

## 2. The project as it is (verify, do not trust blindly)
**Flow:** admin panel (Next.js, `admin/`, port 3000) -> API (FastAPI, `api/`, port 8000) -> n8n workflow (`n8n/video-pipeline-admin.json`, port 5678) -> step scripts in `n8n/scripts/` and `scripts/`.
Steps: brief -> research (SearXNG in Docker on 8080 + local Qwen) -> script (Claude) -> interview -> voice (ElevenLabs take, or a local scratch voice) -> storyboard (Claude) -> one Claude session per scene -> build and render (HyperFrames) -> draft -> my edit notes -> re-render.

**Key files**
- `pipeline/PIPELINE.md` (original design; parts are out of date), `README.md`, `GLOSSARY.md`, `STATE-one-go.md`, `STATE-detailed-battles.md`, `REVIEW-one-go-pipeline.md`, `TASK-*.md`, `docs/`.
- `agents/`: `storyboard.md`, `scene-writer.md`, `cast-writer.md`, `vision-review.md`, `interviewer.md`.
- `prompts/`: `INDEX.md` (one reading row per scene kind, worked examples from the good films), `notes-ledger.json` (70 rules taken from my own notes, each with how it is enforced), `library/`.
- `kit/`: the drawing and animation engine (figures, soldiers, battles, maps, checks, blocks). `kit/REFERENCE.md`, `kit/blocks.json`.
- `scripts/`: `claude_cli.py` (the only code that starts Claude), `storyboard.py`, `scene_agent.py`, `make_film.py` (uses `hyperframes check` and `hyperframes render`, local copy 0.9.37 in `kit/node_modules`), `edit_agent.py`, `vision_review.py`, `scene_lint.py`, `self_review.py`.

**Data**
- Live admin database: `pipeline/tmp/admin-local.db` (runs, sources, facts, run_steps, run_videos, render_jobs, library_entries, books).
- `pipeline/runs.db` (runs, sources, facts, artifacts, events).
- Run folders: `pipeline/runs/<id>/` with `brief.json`, `script/`, `video/film.json`, `storyboard.json`, `storyboard-report.json`, `scenes/`, `renders/`, `edits/NNN/`.
- Claude usage: `logs/claude-usage.jsonl`.

**What is tracked per film today, and what is not** (checked 22 December; verify)

| Film (run id) | Pipeline Claude calls | Cache-read tokens | Output tokens | Failed calls | Renders | Edit rounds in folder |
|---|---|---|---|---|---|---|
| Hari Singh Nalwa (20261205-201146) | 69 | 29.1 M | 0.49 M | 4 | 2 | 0 |
| Guru Gobind Singh Ji / Zafarnama (20261209-220500) | 59 | 132.9 M | 1.54 M | 6 | 1 | 0 |
| Panj Pyare (20261210-162154) | 76 | 103.6 M | 1.36 M | 12 | 1 | 7 |
| 10 Sikh Gurus (20261211-103554) | 18 | 27.7 M | 0.65 M | 1 | 0 | 0 |
| Nadir Shah (20261212-121813) | 63 | 21.0 M | 0.62 M | 1 | 2 | 0 |
| Sirhind / Banda Singh (20261216-150127) | 34 | 26.9 M | 0.68 M | 1 | 9 | 8 |
| Gaddar (20261217-192000) | 21 | 13.7 M | 0.36 M | 0 | 0 | 0 |

These counts are **only the calls the pipeline made itself**. They leave out the chat sessions, where most revision happened. The main chat folder holds 61 sessions with about 5,300 model calls, 1.04 billion cache-read tokens and 4.8 million output tokens. That folder also has non-pipeline work (for example vlog editing), so separate it.

Gaps: there is no stored count of sessions per film; the `usage_log` table in `admin-local.db` is empty; cost is recorded as 0; voice takes are not counted as a number; chat tokens are not linked to a film; and `logs/claude-usage.jsonl` contains many one-call, zero-token `zorawar-singh` / `panj-pyare` ids that look like test runs writing into the real log.

**You must:** build the full per-film picture from all sources (usage log, chat transcripts, run folders, `render_jobs`, `run_steps`): sessions, calls, tokens, renders, voice takes, revision rounds, my typed messages, and wall-clock time. Then propose the smallest tracking that records this automatically for every new film and shows it in the panel.

**My revisions (the most important evidence)**
- `pipeline/runs/*/video/edits/NNN/request.json` and `status.json`: Panj Pyare (7 rounds), Sirhind (8 rounds), Zorawar v6 (1).
- `pipeline/runs/20261216-150127-*/video/NEXT-PROMPT*.md`: long revision briefs with my screenshots in `ref/`.
- Most revisions were typed in chat and are not in the edit folders. Claude Code transcripts are in `C:\Users\admin\.claude\projects\E--video-automation*`. The main folder has about 61 sessions, about 690 MB. **Never read these whole.** Write a small script that extracts only my own typed messages (skip tool results, system text and subagent prompts), then classify them.
- Saved rules from past sessions: `C:\Users\admin\.claude\projects\E--video-automation\memory\`.
- Instagram success: I named the four subjects above. I did not find a Ranjit Singh run folder in `pipeline/runs` by name; Ranjit, Akali, Nalwa and Zorawar exist as approved cast in the library and `catalog-*` runs. Find the real films, and ask me for Instagram insights if you need them.

**Token facts, 6 to 17 December 2026** (from the usage log): 559 calls, about 388 million cache-read tokens, 24.5 million cache-write, 6.6 million output, 26 failed calls. Scene writing: 213 calls, about 320 million input tokens. Storyboard: 21 calls, about 61 million. Vision: 166 calls, about 15.5 million. Chat revision sessions are not in this log, so measure them from the transcripts.

**Recurring notes seen so far (a sample, do your own count):** missing or weak figures; armies and cards the wrong size or look; glow and cartoon effects that look cheap; khanda missing from flags; Guru's face must never be drawn; buildings and cities not majestic enough; map problems; battles that need real clashes; unwanted drum sounds; hook and narration lines rewritten.

**Recent changes (22 December 2026)**
- Ollama is now the Windows install on port 11434 (models in `C:\ollama\models`), not the `vp-ollama` container. Its default keep-alive is 5 minutes, while the old container used 0. Check for GPU memory conflicts with Whisper and voice on an 8 GB RTX 4060.
- Panel models are Sonnet 5.6 and Opus 5.6, with a Thinking selector. The choice now reaches the script, storyboard and scene steps (`claude_cli.use_brief`). Edit and interview steps keep their own settings.
- The installed Claude CLI (2.1.341) warns `unrecognized_model` for 5.6, and also reports a small Haiku helper call. My rule is no Haiku: check whether it matters.
- No full video has been made since these changes.

## 3. Local models: use them wherever quality does not drop

This matters for whether the whole thing is viable. I cannot sit for hours, and if one film costs this much of my plan, this is a failing business and I would have to cancel my subscription. I want many more films from the same limit: Claude only where its judgement makes the film better, code or a small local model everywhere else.

**Already on this PC** (check before you suggest downloading anything)
- Ollama (port 11434): `qwen3.5:9b` (has vision), `qwen3.5-9b:q4_k_m`, `nomic-embed-text`.
- Hugging Face cache `E:\hf-cache\hub` (about 19 GB): Qwen3-Embedding-0.6B, Qwen3-Reranker-0.6B, microsoft/harrier-oss-v1-0.6b, faster-whisper-large-v3, Wav2Vec2 large xlsr Hindi, OmniVoice, IndicF5, Chatterbox, vocos, Qwen3.5-9B GGUF.
- Voice experiments: `E:\voice-lab` (venvs for OmniVoice, IndicF5, Chatterbox).
- A cached model is not always a used one. Find which of these the code really calls.

**Research on Hugging Face: small, narrow models that do one job very well.** For example, and not limited to: figure and object detection or counting on rendered frames, segmentation and background removal, image-similarity and aesthetic or defect scoring (to catch "slop" and repeated art), layout and text-overlap checks, OCR of Hindi text on screen, forced alignment and word timing, Hindi text normalisation and pronunciation, voice quality scoring, sound-effect and music generation, image to SVG or vector art, image models for reference or background art, upscaling, embedding search over my past scenes and blocks so that good work is reused, and classifying my notes into the rule ledger. Also check whether a local model can do first-pass work that Claude then only corrects.

**For every step of the pipeline, say:** keep on Claude, move to code, or move to a named local model. For each model give: Hugging Face link, licence (commercial use matters, my films are published), size, VRAM and speed on an 8 GB RTX 4060 (and whether it must take turns with other models), Hindi support where needed, and the Claude tokens saved per film.

**Quality gate:** a local model replaces Claude on a step only after a test on my own past films shows it is at least as good. Give that test (inputs, what counts as pass) for each proposal. Small models I rejected before for good reason stay rejected unless you show new evidence; look at the saved rule "vision = Ollama only / vision checks off" and find out why.

## 3b. My standing rules
- One Claude session at a time. No parallel sessions or subagents (plan limit).
- No Haiku, and never save tokens by using a weaker model on creative work. Save by fewer turns, less re-reading, caching, code instead of model calls, and reuse.
- Claude vision checks have been off since 11 December; the film is always rendered and problems are reported. You may propose changing this, with the cost.
- No drum sounds. Sikh flags always have the khanda. The Guru's face is never drawn. Voice is dry (no reverb).
- Local first: Windows 11, RTX 4060 8 GB, projects on E:. I will install external tools if they clearly improve the result.

## 4. What to do
Work in this order, and keep your own token use low (search and query first, open only what you need).
1. **Map the real pipeline** as it runs today. Note where the docs and the code disagree.
2. **Mine my revisions.** Classify every note: missing detail or depth, historical accuracy, art quality, animation, camera or framing, battle or map, audio, voice and script, pipeline failure. For each class: count, films, examples in my words, and whether it could have been prevented before render, and how. Find which rules in the ledger were broken again after they were written, and why enforcement failed.
3. **Compare the good films with the weak drafts.** Look at frames (extract them with ffmpeg). Define "depth" and "AI slop" in measurable terms, for example layers per shot, figures, props, moving elements, camera moves, shot length, repeated assets.
4. **Trace where time and tokens go**, per step and per film: what is read again and again, retries, failed calls, long chats, things a script could do.
5. **Trace where I have to sit and wait or decide**, and how to remove or batch each point.
6. **Research outside the repo.** Search the web and GitHub, and search for Claude skills. Look at HyperFrames features and blocks we do not use, animation and SVG libraries, character rigging, asset libraries, local image and video models that fit 8 GB, automatic visual quality checks, and how other people run agentic video pipelines. Open the pages you cite. Give link, licence, cost, VRAM and why it beats what we have. Do not install anything.
7. **Design the target pipeline:** topic in, final draft out, several films per session.

## 5. Output: `docs/PIPELINE-REVIEW.md`
Write in plain, simple English.
1. **Verdict** (half a page): the 5 root causes, in order.
2. **Evidence:** the revision table with counts, the per-film table (sessions, calls, tokens, renders, takes, revision rounds, my time), and the token and time breakdown per step. Include the spear-scene study.
3. **The main table**, sorted by value, at least these columns:

| # | Improvement | Pain point it fixes (with evidence) | Effect on video quality | Token saving per film (estimate and basis) | My desk time saved | Work to build | External tool or local model (link, licence, cost, VRAM) | Test that proves quality holds | Risk |

4. **Target pipeline:** a diagram, where I am involved, and what runs unattended.
5. **Budget for one film and one day:** sessions, calls, tokens, wall-clock time and my own minutes (30 a day at most), now and target, including the single revision round. State plainly if "several films per session" is not possible at my quality bar, and what is possible.
6. **Local model map:** every pipeline step, who does it now, who should do it (Claude, code, or a named model), and films per week possible on my plan before and after.
7. **Plan in phases:** phase 1 is the few changes with the largest gain for the least work. For each phase, one test that proves it worked (for example: remake one film and count my notes).
8. **Questions for me**, only the ones that change the plan.

## 6. Honesty rules
- Separate what you measured, what you read, and what you guess.
- Every claim about my pipeline needs a file path or a number.
- If you did not look at something, say so.
- Do not propose removing a quality step to save tokens without showing what replaces it.
