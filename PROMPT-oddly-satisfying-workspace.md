# Build the "Oddly Satisfying Videos" workspace

## 0. Your job

You already know what videos I want to make. Build the pipeline that makes them, as a new **workspace** in my existing video platform. You **cannot see the platform's repository**. This file describes the parts you plug into. I will bring your work back as a **zip**, and another Claude that does have the repository will wire it in. It must be plug and play.

## 1. How to work with me: ask, never assume

This is the most important rule.

1. **Step 1, before any code or design:** tell me in your own words what videos you will be making (format, look, sound, length, how one video differs from the next). Then ask every question you have, in numbered rounds, each with your recommended answer. Wait for my replies. Section 10 lists gaps to start from.
2. **Step 2:** show a short design (stages, what Claude writes, what is plain code, the panel pages, the files). Wait until I approve it.
3. **Step 3:** build.
4. At any later point, if something is unclear, missing or could go two ways: **stop and ask**. Do not fill the gap with a guess.
5. Never invent a function, file, table, route or setting of my platform that is not described here. If you need to see a real file, ask me for it by path. I will get it from the Claude that has the repository.
6. Never say something works unless you ran it. Say plainly what you could not run.

## 2. The platform

A local platform that makes narrated or animated vertical films, rendered on my own PC and published from an admin panel.

- **PC:** Windows 11, NVIDIA RTX 4060 with 8 GB VRAM. PowerShell.
- **Panel** (`admin/`): Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, shadcn components in `@/components/ui`, lucide-react icons, sonner toasts, Biome lint. Port 3000, production build.
- **API** (`api/`): Python 3.13, FastAPI, port 8000. Database is one local SQLite file.
- **Renderer:** HyperFrames 0.9.37 (HTML page to video in headless Chrome), Node 24, ffmpeg.
- **AI:** Claude through the Claude Code CLI on my subscription (not the API). Local models through Ollama on `http://localhost:11434` (`qwen3.5:9b`). Local text-to-speech through VoiceStudio on `http://127.0.0.1:3900`.
- **Workspaces:** `sikh`, `book`, `space` exist. Each is a self-contained content area with its own pipeline and pages. They share only the panel shell, the database, the Claude wrapper and one global render queue.
- n8n is used only by the `sikh` workspace. **Do not use it.** Follow the `space` pattern below: a Python package that runs as a detached process.

## 3. Fixed names

| Thing | Value |
|---|---|
| Workspace id | `satisfying` |
| Label | `Oddly Satisfying Videos` |
| Python package | `satisfying/` (project root) |
| API module | `api/satisfying_api.py` (not `api/satisfying.py`: it would hide the package) |
| API routes | `/satisfying-videos...` |
| Panel pages | `/dashboard/satisfying/new`, `/dashboard/satisfying/[id]` |
| Run id | `os-` + 8 hex characters |
| Run folder | `pipeline/runs/<run_id>/` |
| Finished film | `pipeline/runs/<run_id>/video/renders/final.mp4` (the panel plays and publishes from exactly this path) |

The package must not import anything from `kit/`, `agents/` or `prompts/` (they belong to another workspace), and must not mention that workspace's content.

## 4. The interfaces you plug into

These exist already. Use them; do not rewrite or copy them.

### 4.1 Stage engine (`book/stages.py`)

Resumable stages. Each status is saved, so a run restarts at the first stage that is not done.

```python
from book import stages
NAMES = ["plan", "approval", ..., "render", "output-check", "finalize"]   # yours
stages.init(db, run_id, NAMES)                       # db: path of the SQLite file
out = stages.run(db, run_id, folder, fns, names=NAMES, confirm=False, log=print)
# out = {"state": "done" | "waiting" | "failed" | "stale", "stage": name or None}
# fns = {name: function(ctx) -> relative path of the artifact}; ctx.db, ctx.run_id, ctx.folder, ctx.log
raise stages.Gate("what I must do")                  # inside a stage: pause for me
stages.status(db, run_id, NAMES)                     # [{stage, status, artifact, started, finished, seconds, error, retries}]
stages.retry(db, run_id, stage, NAMES)               # that stage pending, later done stages become stale
stages.recover(db, run_id)                           # a "running" stage of a dead process becomes failed
stages.beat(folder, True); stages.alive(folder)      # liveness heartbeat in pipeline.json
```

A stage that raises any other exception is saved as `failed` with its message and a Retry. The engine also updates the run's `status` and `stage` columns. Its table is named `chapter_video_stages` for historical reasons: reuse it, create no new one.

### 4.2 Claude (`scripts/claude_cli.py`, the only way to call Claude)

```python
sys.path.insert(0, str(ROOT / "scripts"))
import claude_cli
reply = claude_cli.run(prompt, role="writer", cwd=str(folder), tools=("Read",), model=MODEL, effort=EFFORT,
                       label=f"satisfying plan {run_id}", timeout=1800)["text"]
```

- Models: `claude-opus-5-6`, `claude-sonnet-5-6`. **Never Haiku.** Effort: `low|medium|high|xhigh|max`.
- The model and effort I pick in the form must reach **every** Claude call. A step that ignores them is a bug.
- It already holds a lock so only one Claude session runs on the PC. Never call Claude in parallel and never call the CLI yourself.
- It raises `RuntimeError`, or `claude_cli.LimitReached` when my usage limit is hit. Let the stage fail with that message so I can retry after the reset.
- For a JSON reply with validation and one correction round: `from book import story; obj, _ = story.ask_json(ask, prompt, check)` where `ask(text) -> str` and `check(obj) -> list of error strings`.
- Every call spends my usage. Use plain code wherever it can do the job, and tell me in the design how many Claude calls one video costs.

### 4.3 Tool paths (`scripts/envcfg.py`)

`cfg = envcfg.load()` gives `cfg["node"]`, `cfg["hyperframes"]`, `cfg["ffmpeg"]`, `cfg["ffprobe"]`, `cfg["python"]`, `cfg["voicestudio_url"]`. Pass `env=envcfg.child_env(cfg)` to every child process. Never hard-code a path.

### 4.4 The film page (HyperFrames)

A stage writes `<run>/video/project/`, holding `index.html`, `hyperframes.json`, `meta.json`, `package.json`, and **local copies** of every library and asset (no CDN, no network at render time).

```html
<div id="root" data-composition-id="main" data-start="0" data-duration="SECONDS" data-width="1080" data-height="1920" data-no-timeline>
  <canvas id="gl" width="1080" height="1920" data-layout-allow-overflow></canvas>
  <div class="clip" id="t1" data-start="0" data-duration="2" data-track-index="3">text on screen</div>
  <audio class="clip" id="a1" src="assets/sound.wav" data-start="0" data-duration="SECONDS" data-track-index="2"></audio>
</div>
<script type="module">
  window.addEventListener('hf-seek', (e) => draw(e.detail.time));          // the renderer asks for one time
  window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
  window.__hf.buildReady.satisfying = start();                             // a promise: resolved when assets are loaded
  // at the end of start(): draw(window.__hfThreeTime || 0)
</script>
```

**Every frame must be a pure function of film time.** Frames are rendered out of order by 4 parallel workers. So: no `requestAnimationFrame` state, no `Date.now()`, no unseeded `Math.random()`, nothing that builds on the previous frame. Simulations (falling sand, marbles, slicing, liquid, collisions) must be computed once with a fixed seed into a keyframe table that `draw(t)` only reads. For WebGL use `preserveDrawingBuffer: true`.

### 4.5 Rendering, render queue and loudness

One film renders at a time across all workspaces.

```python
import make_film, render_queue
from book.render import inspect, validate
with render_queue.lock(str(folder), "satisfying", db, log) as job:     # waits for its turn
    rc, out = make_film.run_cmd([cfg["node"], cfg["hyperframes"], "render", project, "-q", "delivery", "-f", "30",
                                 "-w", "4", "--browser-gpu", "--no-best-effort", "-o", raw, "--quiet"], cwd=str(project), env=env)
    # on a failure: job["error"] = "why"; report it, do not raise
    lufs, tp = make_film.measure_loudness(raw, cfg)
    gain, limit = make_film.plan_gain(lufs, tp)              # target -14.5 LUFS, true peak -1 dBTP
    # ffmpeg: volume={gain}dB, plus alimiter=limit=0.84:level=disabled when limit is True; copy the video stream
    # make_film.loudness_ok(*make_film.measure_loudness(final, cfg)) must be True
    problem = validate(inspect(final), seconds)              # None when fine
```

It raises `render_queue.AlreadyQueued`, `Cancelled`, `Interrupted`. `validate` needs an **audio stream**, a length within 0.15 s of the project's, at most 179 s, and a picture that is not blank. Output is 1080x1920 at 30 fps unless I say otherwise.

### 4.6 Database

A run is one row in `runs`, with `workspace = 'satisfying'`:

```python
con.execute("INSERT INTO runs (id, created, topic, title, length_s, platform, ratio, width, height, voice, stage, status, folder, warnings_json, workspace)"
            " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            [run_id, now, idea, idea[:60], None, "satisfying video", "9:16", 1080, 1920, "none", "queued", "running", str(folder), "[]", "satisfying"])
```

The SQLite file is `render_queue.db_path()` (env `VP_ADMIN_SQLITE`). The runs folder is `Path(os.environ.get("VP_PIPELINE_DIR") or ROOT / "pipeline") / "runs"`. Everything else about a video lives in files in its run folder.

### 4.7 API

`api/satisfying_api.py` holds the logic; you give me the route lines for `api/app.py`. Routes go on the `protected` router with pydantic request models. Errors are `HTTPException` with 404, 409 or 422 and a plain sentence in `detail` (the panel shows it).

- Start the pipeline as a detached process so an API restart does not stop it:
  `subprocess.Popen([cfg["python"], "-X", "utf8", "-B", "-m", "satisfying.video", "run", run_id, "--launched"], cwd=ROOT, stdout=<run>/pipeline.log, stderr=STDOUT, creationflags=0x00000200 | 0x08000000)`
- Call `stages.beat(folder, True)` at launch. A run marked `running` whose heartbeat is stale is failed as `interrupted`.
- One satisfying video is made at a time: otherwise answer 409.
- `GET /satisfying-videos/{id}` returns `{run, state, stages, request, plan, warnings, render_url, ...}`. `render_url` is `/api/videos/{id}/renders/final.mp4` when the file exists (that route already works).
- Listing (`GET /videos?workspace=satisfying`) and deleting (`DELETE /videos/{id}`) already exist.
- CLI, the same shape as the API: `python -X utf8 -m satisfying.video new|run|retry|approve|testcard`.

### 4.8 Panel

- Data: `api<T>(path, init)` from `@/lib/api` (server side only, sends the login).
- Changes: a server actions file `src/server/satisfying-actions.ts` returning `{ok: true} | {ok: false, error: string}`.
- Pages: a "new video" form (include model: Sonnet or Opus, and effort) and a video page (state badge, player, stage table with Retry, approval box if there is a gate, warnings, asset credits). While a run is working the page refreshes itself.
- An overview component `src/app/(main)/dashboard/_components/satisfying-views.tsx` exporting `SatisfyingOverview`, using `getStats("satisfying")`.

## 5. Rules that always apply

- Nothing is uploaded, posted or deleted on YouTube or Instagram by the pipeline. Only my own clicks in the panel do that.
- Install nothing on the C: drive. Models and caches stay on the project's drive.
- Any GPU work must fit 8 GB and share it with the renderer.
- Every downloaded asset (model, texture, sound, font) must be licensed for **commercial** use, fetched by a script, and recorded with its source and licence.
- VoiceStudio's voice is non-commercial: a film using it must be marked `non-commercial voice` and is not for publishing.
- The finished film is always rendered. Quality problems are shown to me as warnings; they do not silently stop it.
- Keep it as small as it can be: the fewest files and dependencies that do the whole job. No options I did not ask for.

## 6. Tests and definition of done

- Tests are `unittest` files: `scripts/test_satisfying_*.py` and `api/test_satisfying_api.py`. Put what reaches outside (Claude, renderer, network, voice) in one `Deps` dataclass so tests pass fakes. Tests use a temporary `VP_PIPELINE_DIR` and `VP_ADMIN_SQLITE`, and never call Claude, the network or my real database.
- One isolation test: `from test_book_isolation import BANNED` and check that no source file under `satisfying/` matches it.
- `python -X utf8 -m satisfying.video testcard` makes a short MP4 from fixture files with **no Claude call**. It is how we prove the wiring.
- The same input and seed must give the same frames.
- A killed run resumes from the first unfinished stage.

## 7. What the zip contains

Paths exactly as they will sit in the repository:

```
INTEGRATION.md
satisfying/            __init__.py, video.py (stages + CLI), render.py, builder.py, briefs.py (prompts), lib/*.js, fixtures/testcard/, package.json
api/satisfying_api.py
api/test_satisfying_api.py
scripts/test_satisfying_*.py
admin/src/app/(main)/dashboard/satisfying/new/...
admin/src/app/(main)/dashboard/satisfying/[id]/...
admin/src/app/(main)/dashboard/_components/satisfying-views.tsx
admin/src/server/satisfying-actions.ts
```

Add or drop files in `satisfying/` as your design needs. **Leave out** `node_modules`, virtual environments, renders, caches, secrets and large media.

Do **not** ship changed copies of my existing files: you have not seen them. Put every change to a shared file in `INTEGRATION.md`, as the exact lines to add and where.

If you cannot produce a zip, give me every file one by one with its full path.

## 8. Shared files that need a change (current text)

Write your additions against these.

| File | What is there now |
|---|---|
| `admin/src/lib/workspace.ts` | `WORKSPACES = [{ id: "sikh", label: "Sikh History" }, { id: "book", label: "Book Animation" }, { id: "space", label: "Space Videos" }] as const` |
| `admin/src/navigation/sidebar/sidebar-items.ts` | one `NavGroup[]` per workspace, e.g. `spaceSidebarItems = [{ id: 1, label: "Space Videos", items: [{ id: "overview", title: "Overview", url: "/dashboard/default", icon: LayoutDashboard }, { id: "new-video", title: "New video", url: "/dashboard/space/new", icon: Plus }, { id: "videos", title: "Videos", url: "/dashboard/videos", icon: Clapperboard }] }]` |
| `admin/src/app/(main)/dashboard/_components/sidebar/app-sidebar.tsx` | `const ITEMS = { sikh: sidebarItems, book: bookSidebarItems, space: spaceSidebarItems };` |
| `admin/src/app/(main)/dashboard/_components/sidebar/render-queue-status.tsx` | `const WORKSPACE_LABEL = { sikh: "Sikh", book: "Book", space: "Space" } as const;` |
| `admin/src/app/(main)/dashboard/default/page.tsx` | `if (workspace === "space") return <SpaceOverview />;` |
| `admin/src/app/(main)/dashboard/library/page.tsx` | `if (workspace === "space") redirect("/dashboard/default");` |
| `admin/src/app/(main)/dashboard/videos/page.tsx` | the "New video" button shows only for `sikh`; an empty list links to `/dashboard/videos/new` |
| `admin/src/app/(main)/dashboard/videos/[id]/page.tsx` | ``if (workspace === "space") redirect(`/dashboard/space/${id}`);`` |
| `admin/src/lib/api.ts` | add your response type and `getSatisfyingVideo` beside `getSpaceVideo = (id: string) => api<SpaceVideo>(...)` |
| `api/app.py` | `get_stats` and `videos` take `workspace: Literal["sikh", "book", "space"]`; add `satisfying`, the import and your routes |

## 9. INTEGRATION.md must contain

1. New files, one line each.
2. Every change to a shared file, as exact lines (section 8).
3. Commands to install dependencies and fetch assets.
4. Commands to test: your tests, the testcard, then `npm run check` and `npm run build` in `admin/`.
5. What you ran yourself, and what you could not run.
6. Open questions. This should be empty: if it is not, ask me before you hand over.

## 10. Start by asking about these

Ask only what you do not already know from our video work, and add your own questions.

- What exactly is on screen, and what makes one video different from the next?
- 3D or 2D? Real physics, or hand-animated to look satisfying?
- Who invents each video's idea: me typing it, Claude proposing several, or a random seeded mix? One at a time or in batches?
- Length, ratio, and should it loop without a visible seam?
- Sound: generated effects synced to each hit, a sound library, music, a voice, or silent?
- Any text, captions or hooks on screen? Which language?
- Do I approve a plan or a preview before the full render?
- Which platforms, and do I want titles, captions and thumbnails written too?
- Do I want to edit a finished video by typing changes, or only make a new one?
- Which Claude model and effort by default, and how much usage may one video cost?

Now do **step 1** from section 1.
