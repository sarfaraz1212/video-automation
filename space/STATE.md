# Space Videos: build state

## Done
- Task 0. three 0.188.0 in space/. Probes through claude_cli.run (Claude Code 2.1.341): claude-opus-5-6 xhigh replied "ok", claude-sonnet-5-6 medium replied "ok". No update needed.
- Task 1. `python -X utf8 -m space.video testcard` -> pipeline/runs/space-testcard/video/renders/final.mp4: 1080x1920, 30 fps, 6.000 s, one video and one audio stream; two renders gave identical framemd5 (4 workers); render_jobs rows workspace "space" succeeded; hyperframes check: 0 errors, 1 warning. Tests: test_space_builder, test_space_render, test_space_timeline.
- Task 2. catalogue.json (11 surfaces, 5 NASA models, sizes and SHA-256), bodies.json (read once from the four NASA/JPL pages), `python -X utf8 -m space.assets fetch`: 20 files present and matching, second run 0 downloaded (43 MB). test_space_assets. No Pluto/Ceres surface map was added (first film is the 8 planets).

- Task 3. space/lib/space.js has every function of reference I; space/lib/API.md; test_space_library. One project per builder in pipeline/runs/space-gallery/ (stills in stills/), all with 0 probe errors, sameInAnyOrder true, not blank, subject on screen. What the stills showed:
  - planet mercury / moon: grey cratered surface, sharp terminator. venus: cream cloud swirls, warm rim. earth: clouds, sea, blue air rim, city lights only on the night side. mars: canyons, thin dusty rim. jupiter: bands and red spot, flattened. neptune: deep blue, blue rim (the Solar System Scope picture is deeper blue than the real planet).
  - saturn + rings: rings with the Cassini gap, planet's shadow on rings and rings' shadow on the planet. uranus + rings: pale cyan on its side with its thin ringlets (drawn wider than real).
  - sun: granulated, bright corona, not white. star (no picture): blue-white with glow; plainer than the sun.
  - blackhole: black centre, thin bright ring, tilted disc, far side bent over the top. nebula: soft filament clouds with pin stars (first version was blobby, redone; still the weakest look). galaxy: two spiral arms, small calm core. belt: lumpy lit rocks around a star. orbit: thin clean circle. comet: rocky core, coma, blue straight tail and curved dust tail pointing from the sun.
  - stars: sharp points of natural brightness over a faint Milky Way. fly + voyager: the probe passes in front of Mars on a smooth curve. model voyager, cassini, hubble, webb, parker: clean, no NASA logo seen. custom: the test gizmo (gold box on a stick), as written.
- Task 4. space/check.py (static_errors, probe, judge, film_check); test_space_check runs the real probe in about 20 s: the test card has no fault; a cut-short texture, `rotation.y += 0.01`, Math.random(), a Scene that throws, a black Scene, a subject out of frame, a still Scene (soft) and a Moon at half size each fail naming their Scene. The testcard command now stops on a hard fault or a hyperframes check error.
- After task 4: test card again 1080x1920, 30 fps, 6.000 s, two renders identical (180 frames); all 27 gallery projects pass film_check (soft "hardly moves" only: orbit, fly, custom, starlit); run_all_tests.py --quick 920 tests, only the 2 baseline failures.

- Task 5. space/plan.py (check_plan, assign_ids, known), space/facts.py (verify), space/briefs.py, space/fixtures/plan.json (request seconds 30). test_space_plan (every rule of reference D has a failing example), test_space_facts. Real pages: all 6 fixture facts `verified`.
- Task 6. timeline.make_take (voiced or silent). test_space_timeline: 7 tests, both takes. The test card Scenes rebuilt on a silent Take of the fixture plan: 32.47 s MP4 with audio, film check without fault.
- Task 7. space/scenes.py (ask_code, write_scene, write_body, turntable), SCENE and BODY prompts. test_space_scenes (fakes). Real run: claude-sonnet-5-6 medium wrote both fixture Scenes at the first try (25 s and 12 s), no warning, film check clean, stills looked at: right.
- Task 8. space/video.py: stages wired, commands new/run/approve/feedback/retry/testcard. test_space_video (10 tests, fakes), test_space_isolation. testcard rendered again through it.
- After task 8: run_all_tests.py --quick 952 tests, only the 2 baseline failures.
- Task 9. api/spaces.py, the six endpoints, api/test_space_api.py (13 tests, one reads the finished run sp-3704c0bd through GET /space-videos from a copy: done, 10 Scenes, no open question, no warning). `import spaces` works with the API's Python. Panel: Space workspace, sidebar, overview, /dashboard/space/new and /dashboard/space/<id>, src/server/space-actions.ts. tsc: 0 errors before and after. biome: my files clean; default/page.tsx and videos/[id]/page.tsx keep the errors they had before. The panel is NOT built: the user builds and restarts.
- Task 10. space/edit_agent.py (EDIT prompt in briefs.py), test_space_edit (fakes): only the pointed-at Scene changes, old code kept as <id>.before-edit-<edit>.js, new film final-edit-<id>.mp4, voice untouched, CANNOT ends with "This needs a new video". When some Scenes can be changed and others cannot, the possible ones are made and the message names the others. After a failed edit the project is built back from the old Scenes. The timeline and the Scene keys stay as they are, so `retry scenes` keeps an edited Scene. test_book_edit green; a Book project still launches book.edit_agent (test_space_api).
- Task 11. Step 1 with real Sonnet on the fixture plan (test run sp-ee9ac48d): the process tree was killed while Scene 2 was being written; Retry wrote only Scene 2 (Scene 1's files unchanged), both at the first try, no warning; MP4 1080x1920, 30 fps, 32.47 s, output-check ok. (It was also killed once by accident during the render; Retry resumed there.) Then one edit of it through the real build, probe, film check and render with the model faked: done, final-edit-001.mp4. The test run was then removed from the panel's database and from pipeline/runs. Step 2 (real Opus) is sp-3704c0bd, not run again. Step 3: VoiceStudio did not answer on 127.0.0.1:3900, so voice is proven with fakes only. Step 4: GLOSSARY.md and this file.
- Final: run_all_tests.py --quick 958 tests, only the 2 baseline failures; api/test_api.py 123 OK; api/test_space_api.py 13 OK; admin tsc 0 errors. sp-3704c0bd read through the API's code on the real database: done, 101 s, 10 Scenes, 20 facts, none open, no warning, all 11 stages done, render_url set.

## Baseline (Task 0, 2026-12-23, before any Space code)
- run_all_tests.py --quick: 892 tests, 2 failing: scripts/test_research_agent.py (Depth.test_short_is_lighter_in_every_way), scripts/test_battle_plan.py (Generic.test_no_real_battle_is_named_in_code_or_prompts).
- api/test_api.py: 123 tests, all OK.

## Deviations from the plan
- builder.py: `.label` is anchored by its bottom (bottom: 1600px), so a two-line label cannot run into the tag.
- director.start(custom) takes the film's custom Body modules from index.html.
- The test card keeps its asset entries in space/fixtures/testcard/assets.json (the 2k files are not catalogue entries).
- hyperframes check is not inside render_film: film-check (check.py) runs it.
- All five NASA models are Draco-compressed (hubble and parker also carry WebP textures), so the project ships three's DRACOLoader and decoder (Task 3).
- The Moon has no sun_distance_e6km: the fact sheet's distance for it is from Earth.
- director.js draws 2x too large and scales down (no MSAA): with MSAA 4 samples, any see-through layer (air, clouds, rings) gave 1-level pixel differences between two draws of the same time on this GPU, so sameInAnyOrder was false. Sizes in pixels are multiplied by SS in space.js.
- preload gives custom Bodies and NASA models; per-frame work that needs the placed camera runs after update() (k.after).
- ringed, flattened planets: rings() un-flattens its own plane; the air rim is worked out in the planet's own space.
- A film with 8k Earth, Mars, Jupiter, Saturn and stars needs about 1 GB of video memory per render worker.
- probe.mjs also returns `differ` (the film times that drew another picture), so a fault names its Scene; it samples max(12, 3 x Scenes) times. director.js puts "scene <id>:" before an error from a Scene's code. judge() takes the bodies' real radii as a third argument.
- A probe error that no Scene raises (a damaged texture is only a WebGL warning) names every Scene that was probed.
- A Scene's subject must be a registered body: a belt or an orbit the plan names is registered with k.body (API.md says so).
- The test card's sky is the 2k picture, whose stars look soft; a film uses the 8k one from the catalogue.
- Uranus: look at it from a camera well to one side, or its rings are a line (API.md says so).

- Task 7/8: builder.build takes `voice=` (a Scene is probed in its own folder, <run>/try/<scene id>/); check.static_errors(code, None) checks a custom Body.
- A silent film's plan is asked for 85% of the words (reading time and pauses are added per sentence); the checker's 80% to 115% is unchanged.
- The PLAN template carries the checker's rules, so that Opus is told them before it replies. Opus's raw reply is kept as <run>/plan.reply.txt.
- BUILDERS for the plan leaves out rings: they come with saturn and uranus (the Scene writer is told, with the camera advice).
- The film's assets always hold the 8k stars.
- A film-check hard fault that names one Scene drops its record, so `retry <run> scenes` writes it again (`retry` of film-check alone would fail the same way).
- Seen in the real Scenes: the Moon passed partly behind the scale note (the writer put it above 22% of the height). No check looks for this.
- Task 9: the API file is api/spaces.py, not api/space.py, which would hide the `space` package inside the API (PLAN.md fixed).
- `run <id> --launched` (hidden) is how the API starts a run: it has already written the heartbeat, which the CLI would otherwise take for another process.
- Feedback also resets a stage that had failed after the gate (a voice over 179 s), is refused while there is no plan yet, and through the API is refused for a finished film.

## Edited, not committed
These held the user's own changes before, so the Space edits in them are left uncommitted. Space Videos does not work from a clean checkout without them.
- api/app.py (the six endpoints, `import spaces`, "space" in two Literals)
- api/store.py (library count 0 for space)
- api/edits.py (launches space.edit_agent)
- admin/src/lib/api.ts (SpaceVideo types and read)
- admin/src/app/(main)/dashboard/default/page.tsx, library/page.tsx, videos/[id]/page.tsx (the Space branches)
- GLOSSARY.md (never committed: untracked file of the user's)

## Next
- Nothing to build. All tasks of PLAN.md are done.

## Waiting for the user
1. Review and commit the files above.
2. In admin: `npm run build`, then restart the panel.
3. Restart the API (port 8000 still runs the old code, so /space-videos answers 404 until then).
4. Switch the Workspace to Space Videos. The first film is under Videos.
- The panel pages have not been looked at in a browser (they need the build); they pass tsc and biome.
- For a voiced film, open VoiceStudio first.
- After a killed or crashed run, Retry from the terminal is refused for 90 s (the last heartbeat must go stale).

## Settled with the user
- First film: the 8 planets only (no Pluto or Ceres), no voice.

## First film (2026-12-23)
- Run sp-3704c0bd: 8 planets and a spaceship, silent, 100.55 s, 1080x1920 30 fps, output-check ok, no warnings. pipeline/runs/sp-3704c0bd/video/renders/final.mp4.
- Approved by the managing session with the recommended answers, because the user said "just build it".
- After the first render the custom axis-rod body was trimmed by hand (its orbiting sparks read as broken ships), then film-check onwards ran again.

## Second round (2026-12-23): Reel, chase view, no captions
- User's asks: no captions; aesthetic text with no box; chase view like GTA; no overview, start at Mercury; under 3 minutes as a Reel; a "hold to speed up" hint on travel legs between planets (the 2x is Instagram's, nothing interactive is built). PLAN.md reference F and F2.
- `k.chase`, `k.cruise`, travel Scenes (program-written, no model call), `timeline.TRAVEL` = 7 s, one `.say` per sentence (EB Garamond + Montserrat, shadow only), ship.js rebuilt. A Scene with a ship is refused without `k.chase` or if it touches `k.camera`.
- Film: run sp-25649aa3, 163.17 s, silent, 16 Scenes (9 planned + 7 legs), all 23 facts verified, no open question, approved as printed. contact-sheet.jpg and travel-leg-frame.png are in the run folder.
- Seen in the first render and fixed by rewriting those three Scenes with a viewer's note (scenes.ask_code): Uranus (an axis rod crossed the ship and text, rings became lines), Neptune (cloud streaks like stickers past the edge), the ending (night side read as a hoop).
- No check looks for text over a bright planet or for odd shapes: look at the frames.

## Third round (2026-12-23): no ship at a planet
- User's ask: hide the spaceship near a planet and show the planet in detail; show it again once off to the next. PLAN.md reference F2.
- Built: `timeline.assemble` drops `ship` from planet Scenes (`close`); `k.view`, `k.over`, `k.swing`; `briefs.CLOSE`; `scenes.PLACES`; the travel leg flies the ship in and out and ends on the pose the close-up starts from; `check.CLOSE`. WRITER_EFFORT is xhigh. Mercury's map is now the 8k one.
- Film: sp-25649aa3, 163.15 s, silent. Every planet Scene and custom Body written by claude-sonnet-5-6 at xhigh; the plan and its facts unchanged. After the first render Mercury, Mars, Uranus and the ending were rewritten with viewer's notes (scenes.ask_code). Earlier films: pipeline/tmp/space-planets-medium.mp4 (chase view) and space-planets-closeup-v1.mp4 (before the notes).
- No check looks for drawn things or bright planets behind the words: look at the frames. Still seen: the ground of Venus, Earth and Jupiter's closest shot reach behind the text; Neptune's wisps look drawn on; Uranus's rings cross the words for the first moment of its Scene.
- `book/stages.beat` can raise PermissionError on Windows while another process is reading pipeline.json, which ends the heartbeat thread (the run goes on). Do not poll that file.
