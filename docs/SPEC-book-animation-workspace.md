Status: ready-for-agent
Database: the local SQLite admin database only. D1 is not used for anything in this spec.
Tracker: markdown files in docs/ (this file is the issue)
Verified against the code on 2026-12-15 (see "Verification" under Further Notes).

# Book Animation Workspace and global render queue

## Problem Statement

I can only turn Sikh history briefs into films. I want to upload a book PDF, see its chapters, pick a chapter and get a short narrated animated explainer of it, without the Sikh pipeline's prompts or assumptions leaking in. I also need a guarantee that only one film renders at a time across the whole panel, whichever workspace started it, and that switching workspace, refreshing the browser, opening a second tab or restarting the server never starts a second render or loses a job.

## Solution

A second Workspace, Book Animation, sits beside Sikh History in the existing panel shell. Uploading a Book extracts its Chapters once and stores them. A Chapter table lets me generate a Chapter video per Chapter, one at a time and on demand. Each Chapter video runs a staged, resumable, Book-only pipeline (analysis, script, voice, scene plan, timeline, render) and appears in the existing editor. Every final render of any film goes through one global Render queue that runs a single Render job at a time and survives restarts. Before full Chapter videos are enabled, six 20-second Style clips let me choose a visual style.

## User Stories

1. As an editor, I want a workspace switcher in the shell, so that I can move between Sikh History and Book Animation without a separate app.
2. As an editor, I want each workspace to keep its own library, projects, render history and pipeline status, so that one never shows or changes the other's data.
3. As an editor, I want switching workspace to leave the other workspace's state untouched, so that I can come back exactly where I was.
4. As an editor, I want a running render to continue when I switch workspace or close the tab, so that I can do other work meanwhile.
5. As an editor, I want to return later and see the exact status of a render, so that I never have to guess whether it finished.
6. As an editor, I want a second render request to wait in a queue with the message "Queued — waiting for the current render to finish", so that I know why it has not started.
7. As an editor, I want to see my position in the queue, so that I can judge how long to wait.
8. As an editor, I want the Render queue to be shared by both workspaces, so that a Sikh render and a Book render never run together.
9. As an editor, I want repeated clicks on Render to return the existing Render job, so that I never get duplicate renders of one film.
10. As an editor, I want a second browser tab to be unable to start a parallel render, so that the single-render rule does not depend on the page I use.
11. As an editor, I want a server restart to leave queued jobs queued and mark an interrupted running job as failed, so that nothing renders twice and no lock stays held.
12. As an editor, I want to cancel a queued job, so that I can drop a render I no longer want.
13. As an editor, I want to cancel the running job and have its render process stopped and the lock released, so that the next job can start.
14. As an editor, I want a failed render to stay failed until I press Retry, so that nothing is re-run behind my back.
15. As an editor, I want Retry to put the film at the back of the queue, so that the order stays fair.
16. As an editor, I want the shell to show the running job and queued jobs from the backend, so that the display is right after a refresh.
17. As an editor, I want to upload a book PDF into a Book library, so that it becomes a persistent project.
18. As an editor, I want to see each Book's processing status and open the uploaded PDF, so that I know when its Chapters are ready and can check them against the source.
19. As an editor, I want Chapters extracted once and stored, so that choosing a Chapter never reprocesses the PDF.
20. As an editor, I want extraction to use the PDF's table of contents and headings, so that results are fast, free and repeatable.
21. As an editor, I want extraction to check that every page belongs to a Chapter or to front or back matter, so that no content is silently dropped.
22. As an editor, I want empty, overlapping or gapped Chapters reported as errors, so that I can fix or reprocess them.
23. As an editor, I want a local model used only when the table of contents is missing or validation fails, and only to return boundaries, so that nothing is summarised or invented at extraction.
24. As an editor, I want uncertain boundaries flagged rather than guessed, so that I can review them.
25. As an editor, I want a scanned PDF rejected with a clear message that OCR is not installed, so that I understand why it failed.
26. As an editor, I want to reprocess a Book's extraction, so that I can recover from a bad result, with the extraction version recorded.
27. As an editor, I want to delete a Book and its PDF and Chapters while keeping its generated videos unless I tick "also delete videos", so that deletion is safe.
28. As an editor, I want a Chapter table showing number, title, pages, and script, video, render and processing status, so that I see where each Chapter stands.
29. As an editor, I want Generate, View script and View render details actions per Chapter, so that I can act on one Chapter at a time.
30. As an editor, I want no Chapter generated automatically, so that I decide what to spend time and tokens on.
31. As an editor, I want regenerating a Chapter to create a new version and keep the old ones, so that I can compare and never lose a good film.
32. As an editor, I want every script and video tied to its Chapter and version, so that I can tell which is which.
33. As an editor, I want to see the chapter analysis (central idea, concepts, examples, takeaways) before the script, so that I can see what the script was built from.
34. As an editor, I want a script that explains the chapter in original spoken language and does not reproduce large parts of the book, so that the video is an explainer and not a substitute for the book.
35. As an editor, I want the script to avoid inventing facts or presenting illustrative examples as history, so that the video stays faithful to the author.
36. As an editor, I want the script to be structured per segment with narration, purpose, visual concept and Scene ID, so that voice, animation and the editor can use it.
37. As an editor, I want the script output validated against a schema and retried with a correction prompt if invalid, so that bad output never reaches later stages.
38. As an editor, I want a single pause after the script is validated, so that I can approve or reject it before voice and animation work.
39. As an editor, I want the video never to exceed 2:59, so that it fits the hard limit.
40. As an editor, I want the duration checked on the script estimate, again on the real audio length (with one trim-and-retry), and again on the final render, so that the limit is enforced where it is measurable.
41. As an editor, I want narration recorded as one continuous take with one voice and fixed settings, then cut into the script's segments by word timing, so that the voice does not shift tone between sentences.
42. As an editor, I want a standard stock voice and no cloning, so that quality is consistent.
42a. As an editor, I want narration generated automatically by VoiceStudio with one designed male English narrator voice, so that no manual recording step or API key is needed.
43. As an editor, I want English narration now and Hindi possible later by configuration alone, so that I can switch language without changing the pipeline.
44. As an editor, I want voice artifacts (text, segment IDs, audio files, provider, model, settings, durations, status, errors, retries) stored, so that re-rendering never regenerates voice.
45. As an editor, I want each stage to save its own artifact and status, so that a failure does not force me to redo earlier stages.
46. As an editor, I want a rerun to start at the first incomplete stage, so that finished work is reused.
47. As an editor, I want an upstream change to mark later stages stale without deleting them until I confirm, so that I do not lose work by accident.
48. As an editor, I want each failed stage to have its own Retry, so that I can retry just that stage.
49. As an editor, I want to see every stage with its status, duration, artifacts, errors and Retry, so that I can follow the pipeline as I can for Sikh films.
50. As an editor, I want that progress to come from persisted backend status, so that it survives refresh and workspace switches.
51. As an editor, I want scene plans (characters, actions, environments, composition, timing, camera, transitions) generated from the script segments, so that every visual is tied to its narration.
52. As an editor, I want characters and environments reused consistently inside one video, so that appearance and style do not drift.
53. As an editor, I want to regenerate only a failed or unwanted Scene, so that I do not redo the whole film.
54. As an editor, I want a distinctive, non-stick-figure style with expressive characters and real motion, so that the videos do not look like generic explainers.
55. As an editor, I want six 20-second Style clips with the same sample narration in six different styles, so that I can compare styles fairly and choose one.
56. As an editor, I want full Chapter generation disabled until I have chosen a style from the clips, so that effort is not spent on an untested look.
57. As an editor, I want the timeline generated and saved in the editor's own format, so that I can open the video in the existing editor.
58. As an editor, I want timeline validation (no negative durations, no missing audio or assets, no gaps or overlaps, no bad Scene references, audio and video within tolerance) before rendering, so that bad timelines never reach the renderer.
59. As an editor, I want each Scene to have a permanent ID that survives reordering, insertion and deletion, so that notes never attach to the wrong Scene.
60. As an editor, I want each captured frame saved together with its Scene ID, time in the Scene and my note, so that the AI knows which instruction belongs to which frame.
61. As an editor, I want the edit prompt built per Scene with its own frame and note, so that an instruction is never applied to another Scene.
62. As an editor, I want frames of a deleted Scene shown as orphaned for review instead of moving to a neighbour, so that nothing is silently reassigned.
63. As an editor, I want frame, note and Scene associations kept after saving and reopening, so that the context is never lost.
64. As an editor, I want the render validated (file exists and plays, duration correct, audio present, picture not blank, Scene order right, sync reasonable, under 2:59), so that a clean exit code is not mistaken for success.
65. As an editor, I want a failed validation to mark the render failed with a useful message, so that I know what to fix.
66. As an editor, I want output as 1080×1920 with captions in the narration's language and no background music, matching the existing renders, so that videos are consistent.
67. As an editor, I want the Sikh workspace to keep working exactly as before, so that nothing there regresses.
68. As an editor, I want Book prompts, agents, scene logic and assets kept apart from Sikh ones, so that the two never mix.
69. As an editor, I want Book edits to run through the existing editor UI but a Book-specific edit agent, so that Sikh edit prompts never touch a Book video.

## Implementation Decisions

- **Workspaces.** Add a workspace value to the admin database's runs (default Sikh, so existing rows and behaviour are unchanged). The admin schema only creates missing tables, so adding this column needs a small guarded migration (add the column only if the table lacks it) that runs at startup on the local SQLite file. No workspace switcher exists yet: a new one is added to the existing shell's sidebar header. Each list and page filters by workspace. A Chapter video is a run in the Book workspace and keeps the existing run-folder layout, status protocol and editor screens.
- **Isolation.** Book code, Book prompts and Book render templates each live in their own Book-only module or folder. They may use shared infrastructure (storage, auth, job and status plumbing, the editor UI, the voice provider client, the Claude CLI wrapper) but never the Sikh prompts, scenarios, characters or assets. An automated check fails the build if a Book file references Sikh-only material. The edit agent is selected by workspace.
- **Global Render queue.** Renders do not run in the API process: Sikh renders run inside the pipeline's own processes (the video agent and the edit agent), both through the one shared film-making function (build, check, render, loudness, sync). So the queue is a cross-process ticket lock, not an API worker. A persistent render_jobs table (film, workspace, status queued/running/succeeded/failed/cancelled, owner process id, enqueued, started and finished times, heartbeat, error) lives in the local admin SQLite file, because the lock needs atomic local transactions. A render takes a ticket (an insert); it may run only when its ticket is the oldest queued one and no job is running, claimed in one immediate transaction; otherwise it waits and re-checks. The holder heartbeats while it renders and holds the lock for the whole film-making call. Any acquirer that finds a running job whose heartbeat is stale or whose process is gone marks it failed (interrupted) before going on, so a crash or reboot never leaves the lock held; interrupted jobs are never auto-resumed. At most one queued or running job per film, so a repeated request returns the existing job. Cancelling a queued job marks it cancelled and its waiter exits; cancelling the running job kills its process tree and frees the lock. Retry creates a new ticket at the back. Script, voice and asset stages are not locked here and keep their existing limits (one Claude session at a time).
- **Queue integration.** The lock is taken around the shared film-making function, the one choke point every Sikh render already passes through (film render and edit re-render), and around the Book render. No other Sikh logic changes. The panel reads queue state (running job, queued jobs, position) and cancels through API endpoints that read and write the same table.
- **Book pipeline process.** A Chapter video's pipeline runs as a detached Python process the API starts, the same way edits are started today, writing stage status to the database and artifacts to the run folder. It heartbeats; a stage whose process died is shown interrupted with a Retry.
- **Book data.** New tables in the local SQLite admin database for books (metadata, PDF path and hash, status, extraction version, timestamps, error), book chapters (number, title, subtitle, page range, text, kind such as chapter, intro or appendix, extraction status), Chapter video versions, and per-stage status rows for a Chapter video. The schema is idempotent SQLite (no PostgreSQL-only features); D1 is not targeted. The pipeline's separate run database is not touched. PDFs stay on disk; the database keeps only the path and hash. Finished videos sync to R2 as other media do.
- **Extraction.** Deterministic first: read the PDF's text layer, use the table of contents and heading patterns to find boundaries, slice by page range. Validation rules: every page assigned, no overlap, no empty Chapter, ordered numbering. A local Ollama model is a fallback for boundaries only, returns schema-validated JSON, flags uncertainty, never summarises, and is retried a bounded number of times. No OCR in this spec. A PDF with no text layer fails with an explicit message. Results are stored once and reprocessing creates a new extraction version.
- **Chapter video pipeline.** Stages: load chapter, analysis, script, script validation, (gate) segment narration, voice, scene plan, asset generation, timeline assembly, timeline validation, render (via the queue), output validation, finalize. Each stage is its own module with a declared input and output, saves a JSON or media artifact and a status row, and can be tested alone. A rerun resumes at the first stage not done. Changing an upstream artifact marks later stages stale and nothing is deleted before confirmation. Voice is never regenerated by a re-render.
- **Model use.** At most three Sonnet 5.5 calls at medium effort per Chapter video (analysis, script with per-segment visual concepts, scene plan), each with its own Book-only prompt and schema-validated JSON output with a correction-prompt retry. Everything else is deterministic code. Book edit sessions also run at medium effort.
- **Script rules.** Original explanatory language, no large verbatim passages, no invented facts, no illustrative example presented as history, author's meaning preserved, hook, progression and conclusion. Output schema carries segment ID, narration, purpose, visual concept, Scene ID, estimated duration and validation flags, enough for scene planning, voice, timeline, segment-level regeneration and render debugging.
- **Duration.** Target about 150 seconds for full videos (20 seconds for Style clips); hard limit 179 seconds. Checked on the word-count estimate using a measured per-language speaking rate, again on actual audio length (one trim-and-retry, then stop before any animation work), and again on the final render.
- **Voice.** VoiceStudio, the local app over its HTTP API, automatic with no manual step. The narrator is one male English VoiceStudio profile made in design mode from attributes (a voice description such as male, middle-aged, low pitch, calm), not cloned from any recording; the existing cloned profile is never used. After the designed voice is approved by ear it is locked, so every generation uses the same voice. Every segment of a Chapter video uses the same profile, seed and generation settings. Audio is generated per script segment (segments follow meaning, not arbitrary sentence splits), each segment heard back by VoiceStudio's own speech-to-text and regenerated with another seed when words are missing or repeated, then joined with fixed pauses into the Take. Because each segment is generated on its own, its timing is known exactly and no word-timing cut is needed. Narration language is English; Hindi stays a configuration value (profile and language), not a code change. Book code has its own small VoiceStudio client: the Sikh local-take script is not reused (it is hard-wired to Hindi and the Sikh take format). If VoiceStudio is not running, the voice stage fails with that message and a Retry. Stored artifacts: text, segment IDs, audio references, provider, profile, seed and settings, durations, status, errors, retries.
- **Animation.** Book scenes are generated as a HyperFrames project (HTML with SVG characters) by a Book-only builder from the structured scene plan, with per-video reusable character and environment kits. The Sikh kit's builder and its checks (flags, battles, soldiers and the rest) are not used for Book films. The shared render infrastructure is the HyperFrames CLI and the generic loudness, sync and contact-sheet helpers of the film-making step, called without the Sikh build. Characters have faces, hands and clothing (no stick figures). Camera moves, transitions and real character motion are required. No per-frame model calls and no AI video-generation service. The two named GitHub repositories (both MIT) are idea references only: their techniques may be re-implemented, nothing is imported and no new rendering dependency is added.
- **Style clips.** Six 20-second clips on one shared sample narration in six styles: flat-vector editorial, paper-cut diorama, graphic-novel ink with halftone, painterly watercolour, woodblock print, low-poly isometric. They run through the same queue and renderer. Full Chapter generation stays disabled until a style is chosen.
- **Timeline and editor.** The existing editor is a watch-and-edit page: it plays the latest render, lets the user capture frames at a time, takes one note for the whole edit, and sends them to an edit agent that maps each frame's time to a Scene and re-renders. It has no timeline UI and no timeline file format. So the Book timeline is a Book-owned persisted file in the run folder (Scene IDs, order, start and end, duration, narration segment, audio, animation asset, character and environment references, instructions, camera, transition, optional captions or overlays), derived from the script and scene plan, editable by the Book edit agent, and used by the Book render. The editor page needs only the run's renders and a way to map a time to a Scene, which the Book edit agent provides from this timeline. The editor stays as it is apart from per-frame notes; regeneration and asset replacement happen through edit notes and per-stage Retry.
- **Scene context.** Scene IDs are created once and never derived from position. Today a captured frame is already stored with its time and the Scene it falls in, but the note is one text for the whole edit. A captured frame becomes one record holding frame ID, Scene ID, time within the Scene, image reference and its own note (the shared editor gains a note field per frame, and the existing single note stays as an edit-wide note). The Sikh edit agent also receives the per-frame notes, each with its frame's Scene; an edit without per-frame notes behaves exactly as today. The Book edit prompt is assembled per Scene from those records. Deleting a Scene marks its frames orphaned for review. Reordering, inserting, replacing a frame and editing a note do not change associations. All of this is saved with the project.
- **Render and output.** 1080×1920, same frame rate as existing renders, captions in the narration's language (English now; the bundled Devanagari font covers Hindi later), no music. Output validation checks file exists and is readable, duration, audio present, picture not blank, Scene order, sync tolerance and the 179-second limit, and fails the render with a clear message otherwise.
- **Deletion and versions.** Deleting a Book removes PDF, Chapters and rows; its videos survive as detached unless "also delete videos" is chosen. Regeneration always creates a new version and never overwrites.
- **Build order.** (1) Render queue; (2) workspace switcher and Book data model; (3) six Style clips; (4) the user chooses a style; (5) PDF upload, extraction and Chapter table; (6) the full Chapter video pipeline and editor integration.

## Testing Decisions

- **What a good test is.** It drives the system through the HTTP API (the existing FastAPI test setup) and checks externally visible behaviour: responses, stored state, produced files. It does not assert on private functions or call order. Stage modules also get tests against their declared inputs and outputs.
- **Primary seam.** The HTTP API with a fake render command and fake voice, LLM and Ollama clients injected at their boundaries. Prefer this single seam. Pure functions with real edge cases (extraction validation, duration checks, timeline validation, Scene-context assembly) may be tested directly because their input and output are the interface.
- **Queue tests.** A second seam is unavoidable here because the lock is taken in the pipeline processes, not the API: test the lock module with real separate processes against one SQLite file. Two renders from different workspaces run one after the other and never overlap; tickets are served in order; a repeated request returns the same job; cancel of queued and of running jobs frees the lock; a holder killed mid-render (stale heartbeat or dead process) is marked failed by the next acquirer and queued jobs keep their place; Retry goes to the back; a failing render releases the lock. The API tests cover only listing, position and cancel.
- **Workspace tests.** Existing Sikh API tests must still pass unchanged; Book and Sikh listings never include each other's rows.
- **Extraction tests.** Use the 48 Laws PDF and one small synthetic PDF: Chapter count and order, full page coverage, gap and overlap detection, no-text-layer rejection, fallback only when validation fails, reprocess creates a new version.
- **Pipeline tests.** Resume from the first incomplete stage, upstream change marks later stages stale, voice not regenerated on re-render, schema-invalid script output triggers one correction retry, over-length audio triggers one trim retry then stops.
- **Scene-context tests.** Reorder, delete, insert, replace-frame and edit-note cases keep every note on its own frame and Scene; deleted Scenes yield orphans; save and reopen round-trips. Through the API: an edit with per-frame notes stores each note on its own frame record for both workspaces, and an edit with only the edit-wide note gives the same stored request as today.
- **Voice tests.** Against a fake VoiceStudio server: every segment is requested with the same profile, seed and settings; a segment whose speech-to-text misses words is regenerated with another seed and the best try kept; the Take's segment timings equal the joined audio; VoiceStudio unreachable fails the stage with a clear message; a Take longer than 179 seconds triggers the trim-and-retry path; re-rendering never calls VoiceStudio.
- **Isolation test.** Fails if any Book file references Sikh prompts, scenarios or assets.
- **Prior art.** The existing API tests and the script-agent and edit-agent tests in the repo.

## Out of Scope

- OCR for scanned PDFs (add when such a Book exists).
- Voice cloning, background music, and any AI video-generation service.
- Distributed queue infrastructure; multiple concurrent renders; priorities or reordering of the queue.
- Automatic generation of every Chapter, and multi-chapter or whole-book videos.
- Publishing Book videos to social platforms (existing publishing is not extended here).
- Changes to Sikh pipeline logic beyond the single render-queue entry point and the workspace filter.
- Redesigning the editor UI, and the editor features it does not have today (visual timeline, audio track, segment selection, text overlays, asset replacement, render settings).
- An ElevenLabs API integration, and Hindi narration (supported by configuration, not produced in this spec).
- Cloudflare D1.

## Further Notes

- Domain terms are in the repository glossary (Workspace, Book, Chapter, Chapter video, Style clip, Render job, Render queue, Scene).
- Possible ADR to record separately: one global Render queue in the database, locking only the final render.
### Decisions taken during verification (2026-12-15)

- **Q22 Voice (revised).** VoiceStudio with one designed (not cloned) male English narrator voice, generated automatically. Replaces the earlier manual ElevenLabs take.
- **Q25 Licence (decided: VoiceStudio for building and testing, mark kept, publishing voice decided before the first Book film is published).** VoiceStudio runs OmniVoice, whose model weights are licensed CC-BY-NC (non-commercial); the repo's own voice notes already say films voiced with it are for timing only and never published. Until the user decides, every Book film voiced by VoiceStudio is marked "non-commercial voice" in its run folder and in the panel, the same way the Sikh local take is marked. Options for publishing later: keep VoiceStudio for non-commercial use only, or switch the narrator to Chatterbox (MIT, commercial use allowed, already installed in the voice lab) or a paid stock voice, without changing the pipeline's shape.
- **Q23 Per-frame notes for Sikh edits.** Yes: the Sikh edit agent receives per-frame notes too, the old single note stays as the edit-wide note.
- **Q24 Editor features.** The prompt's timeline, audio track, segment selection, overlays, asset replacement and render-settings features are not added: the editor stays as it is plus per-frame notes. A visual timeline is a later, separate spec.
- **Database.** The local SQLite admin database only; D1 is not used.

### Verification (2026-12-15)

- Confirmed: PyMuPDF installed; the 48 Laws PDF has 476 pages with a text layer and 55 table-of-contents entries; a Devanagari font is bundled with the kit; the Claude CLI wrapper accepts a per-call effort; HyperFrames is the existing renderer at 1080×1920; both named repositories are MIT.
- Corrected in this spec: the queue is a cross-process lock around the shared film-making function (renders run in pipeline processes, not the API); the admin schema has no migration step, so the new runs column needs one; there is no existing workspace switcher; the editor has no timeline; the Sikh kit builder and checks cannot be reused for Book films without breaking isolation; voice has no API provider.
- Still unverified: Ollama did not answer on its default local port during the check (it is only the extraction fallback); VoiceStudio was not running during the check, so its design-mode request fields were read from its local profile store, not tried against the live app.
- VoiceStudio facts: local app on port 3900 (OmniVoice); profiles are either cloned or designed from attributes; two profiles exist today, a bundled demo voice and a cloned comparison voice, neither used for Book films; it also serves a speech-to-text endpoint.
- Source material for the first test: the user's local copy of The 48 Laws of Power (476 pages, selectable text, 55 table-of-contents entries).
