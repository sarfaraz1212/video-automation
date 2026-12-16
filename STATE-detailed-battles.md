# STATE: detailed battles

Spec: docs/SPEC-detailed-battles.md. Started 2026-12-16 at HEAD 529ecfd.

## Step 0: baseline (done)

run_all_tests.py: n8n 160 ok, scripts 633 ok, kit/tools 57 ok, kit node 92 with 3 failing. 942 tests, 3 failing.

Failing before (kit node, the user's uncommitted kit work already changes the Zorawar output):
- golden.test.mjs: 'golden: index.html, timing.json and every composition are byte-identical...'
- golden.test.mjs: 'golden: also equal to the original files in the shorts repo...'
- usage.test.mjs: 'the instrumented build ran and was still byte-identical to the golden'

So 'golden stays byte-identical' is checked against the build output as it was at step 0 (sha256):
```
20257797f30142c0200228836f89741b68e157b1c901efece59e0b388f7dd618 *./compositions/baltistan.html
017306ee5def843420caaddc8f62d7fc77aeb5d3de5ce36f4371572ebed28a42 *./compositions/chorten.html
9c68f3976856379d8fa3f1800057064a0e80d2fa8e1b53a431935f43d94bd1c5 *./compositions/ending.html
98a66e344e8a8d6323c2be4ff8b98ea4401ec2b7bf09c2591a1742db656d88ae *./compositions/hook.html
223c5aa10e6b600e39f4d922359153e7f25849830810503e9f3dcfc4a7587b20 *./compositions/ladakh.html
358f1a7387891cfbcec73b055f2664ed742275a791735dea38e4af99f9db8103 *./compositions/legacy.html
4b354fd967374ef7efc9746c339d216111c099464ea37c6a60aa8c0fe445a5db *./compositions/tibet.html
acdf3b90ab7d3d529e8d915a03d217b0c24f78d12b1af563448cd9724f5b2394 *./compositions/toyo.html
1b1ebb23ac53da722113f59411fc7f3b87b8e629a56ca275238b5474bbd646da *./compositions/wazir.html
eb16c4ad59b17169f44b5c4edc7ccc8599365a8edc7bae6c16eafd93ea127dc7 *./compositions/winter.html
a93092ddbd077acf849aac04994de2709f2065688b5f180386df902f4bb10955 *./index.html
c8d0f3d47fa79e4368f9de119f6c117e66ea61ac6b4cbfbde722cbb2185e0e17 *./timing.json
```

## git status --porcelain at step 0
```
 M admin/src/app/(main)/dashboard/connections/_components/connections.tsx
 M admin/src/app/(main)/dashboard/default/page.tsx
 M admin/src/app/(main)/dashboard/library/page.tsx
 M admin/src/app/(main)/dashboard/posts/_components/post-card.tsx
 M admin/src/app/(main)/dashboard/posts/_components/posts-view.tsx
 M admin/src/app/(main)/dashboard/videos/[id]/edit/page.tsx
 M admin/src/app/(main)/dashboard/videos/[id]/page.tsx
 M admin/src/app/(main)/dashboard/videos/_components/interview-card.tsx
 M admin/src/app/(main)/dashboard/videos/_components/pipeline-panel.tsx
 M admin/src/app/(main)/dashboard/videos/_components/publish-card.tsx
 M admin/src/app/(main)/dashboard/videos/_components/voice-card.tsx
 M admin/src/app/(main)/dashboard/videos/new/new-video-form.tsx
 M admin/src/app/(main)/dashboard/videos/page.tsx
 M admin/src/app/api/videos/[id]/voice/route.ts
 M admin/src/lib/api.ts
 M agents/cast-writer.md
 M agents/scene-writer.md
 M agents/storyboard.md
 M api/app.py
 M api/assets.py
 M api/bridge.py
 M api/brief.py
 M api/edits.py
 M api/integrations/api/app.py
 M api/integrations/api/routes.py
 M api/integrations/bootstrap.py
 M api/integrations/config.py
 M api/integrations/instagram/adapter.py
 M api/integrations/instagram/capabilities.py
 M api/integrations/instagram/client.py
 M api/integrations/instagram/oauth.py
 M api/integrations/instagram/publisher.py
 M api/integrations/services/account_connection_service.py
 M api/integrations/smoke_e2e.py
 M api/integrations/youtube/capabilities.py
 M api/integrations/youtube/client.py
 M api/integrations/youtube/oauth.py
 M api/integrations/youtube/publisher.py
 M api/models.py
 M api/pipeline.py
 M api/posts.py
 M api/requirements.txt
 M api/schema.sql
 M api/social_host.py
 M api/store.py
 M api/test_api.py
 M api/voice.py
 M book/briefs.py
 M book/builder.py
 M book/chapter.py
 M book/edit_agent.py
 M book/story.py
 M book/styles.py
 M book/timeline.py
 M book/voice.py
 M docs/social-publishing/env.example
 M env.json
 M kit/REFERENCE.md
 M kit/akali/index.mjs
 M kit/blocks.json
 M kit/blocks/armies.md
 M kit/blocks/draw-args.json
 M kit/blocks/flags-and-small-things.md
 M kit/blocks/overrides.json
 M kit/blocks/scan-config.json
 M kit/blocks/sheet-kinds.json
 M kit/blocks/soldiers.md
 M kit/lib/armies.mjs
 M kit/probe.mjs
 M kit/soldiers/afghan/index.mjs
 M kit/soldiers/khalsa/index.mjs
 M kit/stills.mjs
 M kit/test/_env.mjs
 M kit/tools/draw_block.mjs
 M kit/tools/fetch_sfx.py
 M n8n/scripts/find_sources.py
 M n8n/scripts/library.py
 M n8n/scripts/research_agent.py
 M n8n/scripts/save_brief.py
 M n8n/scripts/script_agent.py
 M n8n/scripts/test_find_sources.py
 M n8n/scripts/test_library.py
 M n8n/scripts/test_research_agent.py
 M n8n/scripts/test_script_agent.py
 M n8n/scripts/test_video_agent.py
 M n8n/scripts/video_agent.py
 M one-go/auto/run.ps1
 M one-go/calibration/manifest.json
 M prompts/INDEX.md
 M prompts/battles/maps-and-battles.md
 M prompts/library/LIBRARY.md
 M prompts/library/assets/props.md
 M prompts/library/cast/akali-phula-singh.md
 M prompts/library/cast/hari-singh-nalwa.md
 M prompts/library/cast/zorawar-singh.md
 M prompts/library/library.json
 M prompts/people/soldiers.md
 M prompts/story/respect.md
 M prompts/style/channel-decisions.md
 M prompts/weapons/weapons.md
 M scripts/blocks.py
 M scripts/calibration.py
 M scripts/claude_cli.py
 M scripts/envcfg.py
 M scripts/import_zorawar.py
 M scripts/local_take.py
 M scripts/preflight.py
 M scripts/promote_blocks.py
 M scripts/scene_agent.py
 M scripts/storyboard.py
 M scripts/storyboard_check.py
 M scripts/test_blocks.py
 M scripts/test_book_chapter.py
 M scripts/test_book_edit.py
 M scripts/test_book_story.py
 M scripts/test_book_voice.py
 M scripts/test_calibration.py
 M scripts/test_claude_cli.py
 M scripts/test_local_take.py
 M scripts/test_preflight.py
 M scripts/test_scene_agent.py
 M scripts/test_storyboard_check.py
?? .mcp.json
?? GLOSSARY.md
?? PROMPT-book-animation.md
?? README.md
?? admin/public/
?? admin/src/app/(main)/dashboard/library/_components/sync-assets.tsx
?? admin/src/app/(main)/dashboard/posts/_components/insights.tsx
?? admin/src/app/(main)/dashboard/videos/_components/frames-card.tsx
?? admin/src/app/(main)/dashboard/videos/_components/thumbnail-section.tsx
?? admin/src/app/api/assets/pending-preview/
?? admin/src/app/api/assets/sync/
?? admin/src/app/api/insights/
?? admin/src/app/api/videos/[id]/draft/
?? admin/src/app/api/videos/[id]/frames/
?? admin/src/app/api/videos/[id]/thumbnail/
?? admin/src/app/api/videos/[id]/voice/choice/
?? api/deps.py
?? api/drafts.py
?? api/integrations/api/insights.py
?? api/integrations/migrations/0002_insights.sql
?? api/integrations/youtube/insights.py
?? api/r2.py
?? api/test_r2.py
?? api/thumbnail.py
?? book/puppet_art.py
?? book/stage.py
?? book/theatre.py
?? docs/HANDOFF-social-publishing.md
?? docs/SPEC-book-animation-workspace.md
?? docs/TASK-asset-library.md
?? docs/TASK-soldier-catalog.md
?? docs/TASK-youtube-analytics.md
?? kit/assets/props/
?? kit/assets/tweak.mjs
?? kit/assets/weapons/
?? kit/blocks/props.md
?? kit/blocks/sheets/bata.jpg
?? kit/blocks/sheets/carried.jpg
?? kit/blocks/sheets/carryWalk.jpg
?? kit/blocks/sheets/faceLight.jpg
?? kit/blocks/sheets/gathri.jpg
?? kit/blocks/sheets/hammer.jpg
?? kit/blocks/sheets/khalsaFlag.jpg
?? kit/blocks/sheets/khandaSword.jpg
?? kit/blocks/sheets/mapLight.jpg
?? kit/blocks/sheets/matka.jpg
?? kit/blocks/sheets/nalwaAfghanFoot.jpg
?? kit/blocks/sheets/nalwaAfghanRider.jpg
?? kit/blocks/sheets/nalwaKhalsaFoot.jpg
?? kit/blocks/sheets/nalwaKhalsaRider.jpg
?? kit/blocks/sheets/sangatBack.jpg
?? kit/blocks/sheets/seaOf.jpg
?? kit/blocks/weapons.md
?? kit/envcfg.mjs
?? kit/nalwa/soldiers.mjs
?? kit/test/tweak.test.mjs
?? kit/thumb_layers.mjs
?? one-go/auto/DONE.flag
?? pipeline/books/
?? pipeline/watchdog.json
?? prompts/people/soldiers/
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-bata-0102.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-carried-0001.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-carryWalk-0003.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-faceLight-0001.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-gathri-0001.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-hammer-0001.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-khandaSword-0105.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-mapLight-0113.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-matka-0001.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-sangatBack-0003.jpg
?? prompts/refs/frames/20261210-162154-panj-pyare-5-pyaare-of-guru-gobind-singh-seaOf-0113.jpg
?? prompts/refs/frames/nalwa-v5-nalwaAfghanFoot-0208.jpg
?? prompts/refs/frames/nalwa-v5-nalwaAfghanRider-0015.jpg
?? prompts/refs/frames/nalwa-v5-nalwaKhalsaFoot-0127.jpg
?? prompts/refs/frames/nalwa-v5-nalwaKhalsaRider-0215.jpg
?? scripts/scene_lint.py
?? scripts/sync_assets.py
?? scripts/test_book_stage.py
?? scripts/test_scene_lint.py
?? scripts/test_sync_assets.py
?? scripts/test_vision_check.py
?? scripts/vision_check.py
?? start-all.cmd
```

## Step 1: scripts/battle_plan.py + test (done)

New: scripts/battle_plan.py, scripts/test_battle_plan.py (22 tests).
Suite: 964 tests, 3 failing (the 3 failing before).
Note: BATTLE_WORDS is the spec's regex as written; it has no word boundary on the Indic words, so जंगल (jungle) also counts as a battle topic.

## Step 2: the storyboard check knows detailed battles (done)

Edited (all held the user's uncommitted work, so left uncommitted): scripts/storyboard_check.py, scripts/storyboard.py, scripts/test_storyboard_check.py.
Suite: 977 tests, 3 failing (the 3 failing before).
Differences from the spec:
- `contact` is required on the FIRST board shot of a phase that has one; a later return to the board in the same phase (`{at: 'end'}`) needs none. A contact on a phase without one is refused.
- battle_plan's list/dict helpers are public (`dicts`, `as_dict`) because storyboard_check uses them.

## Step 3: kit/battle.mjs, two unit kinds (done)

New: kit/battle.mjs, kit/test/battle.test.mjs (10 tests). Edited (clean at step 0): kit/war.mjs (elephants, archers; additive).
Suite: 987 tests, 3 failing (the 3 failing before). Zorawar build output: sha256 identical to step 0.
Choices the spec left open or that differ:
- A block's loss factor is new left / old left (clamped 0.45-0.95), so the block ends the size the next shot draws it.
- pushBack uses dist 50, follow 0.4 (default 120 px would jump the blocks back on the next board shot). It keeps its own thud so the beat has a sound; arrows are silent.
- Outside onBoard the contact also draws the existing clash() burst (beat: false, silent), so there is one beat only.
- fieldFocus of a lineup is the centre of all standing units.
- The same `id` must not be used by two battleBoard calls in a scene (element ids); the card says so.

## Step 4: Mughal rider and war elephant (done)

New: kit/assets/animals/warElephant.mjs, kit/test/war-elephant.test.mjs (4 tests). Edited (clean at step 0): kit/rig.mjs (sawar gains `jo`), kit/soldiers/mughal/index.mjs (mughalRider).
Suite: 991 tests, 3 failing (the 3 failing before). Zorawar build output identical to step 0.

## Step 5: register the new blocks (done; was blocked, the user said to finish all steps)

Unblocked by copying the khalsaFlag `draws` text of kit/blocks.json into kit/blocks/overrides.json; nishanSahib and akaliElephant took the newer source wording.
Five blocks registered (battleBoard, boardStill, tally, mughalRider, warElephant), status pending approval; pictures in prompts/refs/frames/kit-*-0000.jpg (looked at: board, rider, elephant).
blocks.py check: 0 problems. prompts_check: 0 problems (the stale code excerpts in sound.md, soldiers.md and maps-and-battles.md were rebuilt with build_topics.py; other files it touched were restored).
`blocks.py sheets` redraws every sheet; only the 5 new ones were kept.
Edited, left uncommitted (held the user's work): kit/blocks.json, kit/blocks/{overrides,scan-config,draw-args,sheet-kinds}.json, the dirty cards, kit/REFERENCE.md, the prompts above.
Suite: 991 tests, 3 failing (the 3 failing before).

## Step 6: the script writer writes the order of battle (done)

Edited (held the user's work, left uncommitted): n8n/scripts/script_agent.py, n8n/scripts/test_script_agent.py.
Suite: 993 tests, 3 failing (the 3 failing before).

## Step 7: research looks for the order of battle (done)

Edited (held the user's work, left uncommitted): n8n/scripts/find_sources.py, n8n/scripts/test_find_sources.py.
Suite: 994 tests, 3 failing (the 3 failing before).

## Step 8: prompts (done)

prompts/battles/maps-and-battles.md (section 12, code list), prompts/story/script.md ("A detailed battle"), agents/storyboard.md (field, phase/onBoard, detailed mode, the bar), agents/scene-writer.md (battleBoard).
prompts_check: 0 problems; the generic-names guard passes. script.md was clean at step 0 and is committed; the other three are left uncommitted.

## Step 9: all green; waiting for the user's own battle film (done)

run_all_tests.py: n8n 163, scripts 668, kit/tools 57, kit node 106. 994 tests, 3 failing: the same 3 as at step 0 (942 tests then). Zorawar build output identical to step 0.
blocks.py check 0 problems, prompts_check 0 problems.
Extra check: a lineup and a contact board were built with the real engine and shim and seeked in headless Chrome: no page errors, pop-in, arrows, blocks, clash, camera and counter work.
Not checked: a whole film made by the pipeline (the script, research, storyboard and scene writers were only tested with the fake Claude). The next step is a real battle film from the panel; it makes Claude calls, so it is the user's to start.

Left uncommitted (they already held the user's work; commit them together, the committed cards and code expect them):
- scripts/storyboard_check.py, scripts/storyboard.py, scripts/test_storyboard_check.py
- n8n/scripts/script_agent.py, test_script_agent.py, find_sources.py, test_find_sources.py
- agents/storyboard.md, agents/scene-writer.md
- prompts/battles/maps-and-battles.md, prompts/people/soldiers.md
- kit/blocks.json, kit/blocks/overrides.json, scan-config.json, draw-args.json, sheet-kinds.json, armies.md, flags-and-small-things.md, soldiers.md, kit/REFERENCE.md
