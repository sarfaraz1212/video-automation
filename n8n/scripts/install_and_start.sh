#!/usr/bin/env bash
# Install everything the pipeline can install by itself, then start the services. Windows + Docker Desktop
# version: n8n runs this through Git Bash. STRICT reuse throughout.
#   1. Model runtimes (Docker): vp-ml (Python + PyTorch + transformers + WhisperX, built once),
#      ollama/ollama (pulled once) running as container vp-ollama on 127.0.0.1:11435
#   2. Models stay on the PC, never inside an image. A missing model is downloaded by the host Python
#      into E:\hf-cache (HF_HOME). The Docker services only mount that folder. Qwen3.5-9B is registered
#      in the Ollama service from the GGUF already there (Modelfile FROM), not pulled.
#   3. HyperFrames -> toolbox container vp-hyperframes (Node + Chromium + FFmpeg + hyperframes CLI), :3002
# Reuse rules: an image that exists is NEVER rebuilt or re-downloaded; a model that exists is never
# downloaded again (half-finished downloads resume); running containers are left alone, stopped ones are
# started, missing ones created once.
# Nothing is deleted: the Docker build cache is kept. CLEAR_BUILD_CACHE=1 prunes it (every project's).
# Nothing new lands on C:: the script stops if Docker's disk image or a model folder is on C:.
# Progress: logs/progress.html (opened in Chrome) shows a bar + ETA, and bytes/speed for every download.
# Prints one JSON object on stdout. Always exits 0; read "ok". DRY_RUN=1 = report only.
set -uo pipefail
# Never wait for input: anything that would ask for a login/password fails instead (the checker's
# "Access & logins" group verifies beforehand that every source downloads without a login).
export GIT_TERMINAL_PROMPT=0 GIT_ASKPASS=true HF_HUB_DISABLE_TELEMETRY=1 PIP_NO_INPUT=1 DO_NOT_TRACK=1
export MSYS_NO_PATHCONV=1          # docker.exe gets container paths exactly as written
export PYTHONUTF8=1 PYTHONDONTWRITEBYTECODE=1

SCRIPTS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -W)"       # E:/... form
VP="$(cygpath -m "${VIDEO_PIPELINE_DIR:-$SCRIPTS/..}")"; VP="$(cd "$VP" && pwd -W)"
PY="${VP_PYTHON:-$(command -v python || true)}"
HF_ROOT="$(cygpath -m "${HF_HOME:-${VP:0:2}/hf-cache}")"     # default: next to this project, on its drive
OL_STORE="$(cygpath -m "${OLLAMA_STORE:-$HF_ROOT/ollama}")"
export VIDEO_PIPELINE_DIR="$VP" HF_HOME="$HF_ROOT" OLLAMA_STORE="$OL_STORE"
HF_IMAGE="${HF_IMAGE:-vp-hyperframes:local}";   HF_CONT="${HF_CONT:-vp-hyperframes}"
ML_IMAGE="${ML_IMAGE:-vp-ml:local}"
OL_IMAGE="${OL_IMAGE:-ollama/ollama:latest}";   OL_CONT="${OL_CONT:-vp-ollama}"; OL_PORT=11435
DRY="${DRY_RUN:-0}"
LOGDIR="$VP/logs"; mkdir -p "$LOGDIR" "$VP/docker" "$VP/downloads"
LOGF="$LOGDIR/start-services.log"; : >"$LOGF"          # live log (progress page reads it)
STATUSF="$LOGDIR/start-services.status"                # state|started|step_started|step
STEPSF="$LOGDIR/start-services.steps"; : >"$STEPSF"    # key<TAB>started<TAB>text, one line per step
PLANF="$LOGDIR/start-services.plan"                    # key<TAB>bytes<TAB>label: what this run will do
DLF="$LOGDIR/download.json"; : >"$DLF"                 # live bytes/speed of the current download
START_TS="$(date +%s)"
IDS_BEFORE="$LOGDIR/.ids-before"
PROGRESS_HTML="$LOGDIR/progress.html"
PROGRESS_PY="${PROGRESS_PY:-$SCRIPTS/progress_page.py}"
render_progress() { [ "${NO_PROGRESS:-0}" = "1" ] && return 0
  "$PY" "$PROGRESS_PY" >"$PROGRESS_HTML.tmp" 2>>"$LOGDIR/progress.err" && mv -f "$PROGRESS_HTML.tmp" "$PROGRESS_HTML" 2>/dev/null; }
RT_STATUS="skipped"; RT_DETAIL=""; MD_STATUS="skipped"; MD_DETAIL=""
HF_STATUS="skipped"; HF_DETAIL=""
DOWNLOADED_GB=0
OLLAMA_CREATED=0

log() { echo "[$(date +%H:%M:%S)] $*" | tee -a "$LOGF" >&2; }
step() { printf 'running|%s|%s|%s\n' "$START_TS" "$(date +%s)" "$2" >"$STATUSF"
         printf '%s\t%s\t%s\n' "$1" "$(date +%s)" "$2" >>"$STEPSF"; log "▶ $2"; }
act() { if [ "$DRY" = "1" ]; then log "DRY RUN: would run: $*"; return 0; fi; log "+ $*"; "$@" >>"$LOGF" 2>&1; }
image_exists() { docker image inspect "$1" >/dev/null 2>&1; }
cont_state() { local s; s="$(docker inspect -f '{{.State.Status}}' "$1" 2>/dev/null | tr -d '\r')"; echo "${s:-none}"; }
gpu_flags() { command -v nvidia-smi >/dev/null 2>&1 && echo "--gpus all"; }
py_common() { "$PY" "$SCRIPTS/vp_common.py" "$@" | tr -d '\r'; }
model_present() { "$PY" "$SCRIPTS/vp_common.py" present "$1" >/dev/null 2>&1; }
ollama_made() { "$PY" "$SCRIPTS/vp_common.py" ollama "$1" >/dev/null 2>&1; }
ids() { { docker images -aq --no-trunc; docker ps -aq --no-trunc; } 2>/dev/null | tr -d '\r' | sort -u; }
# Nothing is deleted by default: the build cache only costs disk space.
clear_build_cache() { if [ "${CLEAR_BUILD_CACHE:-0}" = "1" ]; then step "$1" "Clearing Docker build cache"; act docker builder prune -af
  else log "build cache kept (nothing is deleted); free it later with: docker builder prune"; fi; }

finish() {
  local now_images now_conts
  now_images="$(docker images -aq --no-trunc 2>/dev/null | tr -d '\r' | sort -u)"
  now_conts="$(docker ps -aq --no-trunc 2>/dev/null | tr -d '\r' | sort -u)"
  NEW_IMAGES="$(printf '%s\n' "$now_images" | grep -v '^$' | grep -vxF -f "$IDS_BEFORE" | wc -l | tr -d ' ')"
  NEW_CONTAINERS="$(printf '%s\n' "$now_conts" | grep -v '^$' | grep -vxF -f "$IDS_BEFORE" | wc -l | tr -d ' ')"
  log "Created this run: $NEW_IMAGES new image(s), $NEW_CONTAINERS new container(s), $OLLAMA_CREATED Ollama model(s)"
  [ -n "${PROG_PID:-}" ] && kill "$PROG_PID" 2>/dev/null
  RT_STATUS="$RT_STATUS" RT_DETAIL="$RT_DETAIL" MD_STATUS="$MD_STATUS" MD_DETAIL="$MD_DETAIL" \
  HF_STATUS="$HF_STATUS" HF_DETAIL="$HF_DETAIL" HF_ROOT="$HF_ROOT" OL_STORE="$OL_STORE" VP="$VP" \
  LOGF="$LOGF" DRY="$DRY" STATUSF="$STATUSF" START_TS="$START_TS" PROGRESS_HTML="$PROGRESS_HTML" \
  NEW_IMAGES="$NEW_IMAGES" NEW_CONTAINERS="$NEW_CONTAINERS" DOWNLOADED_GB="$DOWNLOADED_GB" \
  OLLAMA_CREATED="$OLLAMA_CREATED" "$PY" - <<'PY'
import json, os, sys, time
E = os.environ
sys.stdout.reconfigure(encoding="utf-8")
ok_states = {"running", "started", "would start", "ready"}
parts = {k: E[f"{k}_STATUS"] for k in ("RT", "MD", "HF")}
ok = all(v in ok_states for v in parts.values())
open(E["STATUSF"], "w", encoding="utf-8").write(
    f"{'done' if ok else 'failed'}|{E['START_TS']}|{int(time.time())}|"
    f"{'Everything installed and running' if ok else 'Finished with errors'}\n")
print(json.dumps({
    "ok": ok, "progress_page": E.get("PROGRESS_HTML", ""), "dry_run": E["DRY"] == "1",
    "created_this_run": {"images": int(E["NEW_IMAGES"]), "containers": int(E["NEW_CONTAINERS"]),
                         "ollama_models": int(E["OLLAMA_CREATED"])},
    "downloaded_this_run_gb": round(float(E["DOWNLOADED_GB"]), 2),
    "model_runtimes": {"status": parts["RT"], "detail": E["RT_DETAIL"], "ollama": "http://127.0.0.1:11435",
                       "ml_image": f"vp-ml:local (run with: docker run --rm --gpus all -v {E['HF_ROOT']}:/models/hf vp-ml:local ...)"},
    "models": {"status": parts["MD"], "detail": E["MD_DETAIL"], "stored_in": E["HF_ROOT"], "ollama_store": E["OL_STORE"]},
    "hyperframes": {"status": parts["HF"], "detail": E["HF_DETAIL"], "container": "vp-hyperframes",
                    "render": "docker exec -w /work/runs/<id> vp-hyperframes hyperframes render",
                    "preview": "http://127.0.0.1:3002"},
    "log": open(E["LOGF"], encoding="utf-8", errors="replace").read().splitlines()[-60:]}, indent=2))
PY
  render_progress
  exit 0
}

fail_all() { for x in RT MD HF; do printf -v "${x}_STATUS" failed; printf -v "${x}_DETAIL" '%s' "$1"; done; log "$1"; finish; }

step docker "Checking Docker"
ids >"$IDS_BEFORE"
[ -n "$PY" ] && "$PY" -c 'pass' >/dev/null 2>&1 || { echo '{"ok": false, "log": ["python not found: set VP_PYTHON"]}'; exit 0; }
case "$HF_ROOT $OL_STORE $VP" in *[Cc]:/*) fail_all "A pipeline or model folder is on C: ($VP, $HF_ROOT, $OL_STORE): nothing may be installed there";; esac
DOCKER_DISK="$(py_common docker-disk)"
case "$DOCKER_DISK" in [Cc]:*) fail_all "Docker's disk image is on C: ($DOCKER_DISK): move it to E: in Docker Desktop settings first";; esac

# ── Plan: exactly which steps this run will do (drives the progress bar + ETA) ──
write_plan() {
  local -a p=()
  add() { p+=("$1"$'\t'"${2:-0}"$'\t'"${3:-}"); }
  add docker
  add rt_ml; image_exists "$ML_IMAGE" || add rt_ml_build 0 "Model runtimes: building ML image"
  add rt_ollama; image_exists "$OL_IMAGE" || add rt_ollama_pull 0 "Model runtimes: downloading Ollama image"
  [ "$(cont_state "$OL_CONT")" = "running" ] || add rt_ollama_start
  add md_check
  local key kind repo bytes label
  while IFS='|' read -r key kind repo bytes label <&3; do
    model_present "$key" || add "$key" "$bytes" "Downloading model: $label"
    if [ "$kind" = "gguf" ]; then ollama_made "$key" || add md_ollama 0 "Models: creating the Ollama model from the GGUF"; fi
  done 3< <(py_common models)
  add hf_image; image_exists "$HF_IMAGE" || add hf_build
  if [ "$(cont_state "$HF_CONT")" = "running" ]; then add hf_start
  else add hf_start; add hf_verify; fi
  printf '%s\n' "${p[@]}" >"$PLANF"
}
docker info >/dev/null 2>&1 && write_plan

# Live progress page: re-rendered every 2 s, opened once in Chrome
render_progress
( while :; do sleep 2; render_progress; done ) >/dev/null 2>&1 </dev/null & PROG_PID=$!
if [ "$DRY" != "1" ] && [ "${OPEN_PROGRESS:-1}" = "1" ]; then
  "$PY" "$SCRIPTS/open_page.py" "$PROGRESS_HTML" >/dev/null 2>&1
fi
docker info >/dev/null 2>&1 || fail_all "Docker Desktop is not running: start it and run this again"

# ── 1. Model runtimes ────────────────────────────────────────────────────
runtimes() {
  step rt_ml "Model runtimes: checking ML image ($ML_IMAGE)"
  local DF="$VP/docker/ml.Dockerfile"
  [ -f "$DF" ] || cat >"$DF" <<'DOCKERFILE'
# ML runtime: Python + PyTorch (CUDA, from the PyPI wheels) + transformers + WhisperX. Models are NOT in
# the image: they stay in the Hugging Face cache on the PC and are mounted at /models/hf.
FROM python:3.11-slim-bookworm
ENV DEBIAN_FRONTEND=noninteractive PIP_NO_INPUT=1
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir whisperx \
    && pip install --no-cache-dir "transformers>=4.51" "sentence-transformers>=2.7" huggingface_hub \
       trafilatura yt-dlp
ENV HF_HOME=/models/hf PYTHONUNBUFFERED=1 HF_HUB_DISABLE_TELEMETRY=1
WORKDIR /work
DOCKERFILE
  if image_exists "$ML_IMAGE"; then log "exists, reused (not rebuilt): $ML_IMAGE"
  else
    step rt_ml_build "Model runtimes: building ML image (only because it does not exist yet, ~10-20 min)"
    act docker build --progress=plain -t "$ML_IMAGE" -f "$DF" "$VP/docker" \
      || { RT_STATUS="failed"; RT_DETAIL="ML image build failed (see log)"; return; }
    clear_build_cache rt_ml_cache
  fi

  step rt_ollama "Model runtimes: checking Ollama image ($OL_IMAGE)"
  if image_exists "$OL_IMAGE"; then log "exists, reused (not re-downloaded): $OL_IMAGE"
  else
    step rt_ollama_pull "Model runtimes: downloading Ollama image (only because it is not on this PC)"
    act docker pull "$OL_IMAGE" || { RT_STATUS="failed"; RT_DETAIL="docker pull $OL_IMAGE failed"; return; }
  fi

  local state; state="$(cont_state "$OL_CONT")"
  if [ "$state" = "running" ]; then log "Ollama container already running"
  else
    step rt_ollama_start "Model runtimes: starting Ollama container on :$OL_PORT"
    [ "$DRY" = "1" ] || mkdir -p "$OL_STORE"
    case "$state" in
      exited|created|paused) act docker start "$OL_CONT" ;;
      *) # models live on the PC (mounted); keep_alive 0 frees GPU memory right after each request
         # shellcheck disable=SC2046
         act docker run -d --name "$OL_CONT" --restart unless-stopped $(gpu_flags) \
             -p "127.0.0.1:$OL_PORT:11434" -v "$OL_STORE:/root/.ollama" -v "$HF_ROOT:/hf:ro" \
             -e OLLAMA_KEEP_ALIVE=0 "$OL_IMAGE" ;;
    esac || { RT_STATUS="failed"; RT_DETAIL="could not start $OL_CONT"; return; }
  fi
  if [ "$DRY" != "1" ]; then
    for _ in $(seq 1 60); do curl -fsS -m 2 "http://127.0.0.1:$OL_PORT/api/tags" >/dev/null 2>&1 && break; sleep 1; done
    curl -fsS -m 2 "http://127.0.0.1:$OL_PORT/api/tags" >/dev/null 2>&1 \
      || { RT_STATUS="failed"; RT_DETAIL="Ollama container did not answer on :$OL_PORT"; return; }
  fi
  RT_STATUS="ready"; RT_DETAIL="ML image + Ollama on :$OL_PORT$( [ -n "$(gpu_flags)" ] && echo ' (GPU)' || echo ' (CPU only: no NVIDIA driver found)')"
}

# ── 2. Models ────────────────────────────────────────────────────────────
HF_DL_PY="$LOGDIR/.hf_download.py"
cat >"$HF_DL_PY" <<'PY'
# Runs on the host, not in Docker. Downloads one Hugging Face repo (or one file of it) into HF_HOME
# and reports bytes/speed. The Docker services only mount that folder.
import json, os, sys, threading, time
from pathlib import Path
from huggingface_hub import HfApi, hf_hub_download, snapshot_download
repo, key = sys.argv[1], sys.argv[2]
only = sys.argv[3] if len(sys.argv) > 3 else ""
out = Path(os.environ.get("DL_OUT", "/logs/download.json"))
files = HfApi().model_info(repo, files_metadata=True).siblings
total = sum((s.size or 0) for s in files if not only or s.rfilename == only) or 1
blobs = Path(os.environ["HF_HOME"]) / "hub" / ("models--" + repo.replace("/", "--")) / "blobs"
def size():
    return sum(f.stat().st_size for f in blobs.glob("*") if f.is_file()) if blobs.exists() else 0
state = {"stop": False}
def watch():
    lb, lt, speed = size(), time.time(), 0.0
    while not state["stop"]:
        time.sleep(1)
        b, t = size(), time.time()
        speed = 0.7 * speed + 0.3 * max(0.0, (b - lb) / max(t - lt, 1e-3)); lb, lt = b, t
        out.write_text(json.dumps({"key": key, "name": repo, "done": min(b, total), "total": total,
                                   "speed": speed, "ts": int(t)}))
threading.Thread(target=watch, daemon=True).start()
hf_hub_download(repo, only) if only else snapshot_download(repo)
state["stop"] = True; time.sleep(1.2)
out.write_text(json.dumps({"key": key, "name": repo, "done": total, "total": total, "speed": 0,
                           "ts": int(time.time()), "finished": True}))
print(f"downloaded {repo}: {total / 1e9:.2f} GB")
PY

create_ollama() {  # key label: register the GGUF from the cache in Ollama (Modelfile FROM), no pull
  local key="$1" name rel mf
  name="$(py_common ollama-name "$key")"
  if ollama_made "$key"; then log "exists, reused (not re-created): Ollama model $name"; return 0; fi
  step md_ollama "Models: creating the Ollama model $name from the GGUF"
  if [ "$DRY" = "1" ]; then log "DRY RUN: would create $name"; return 0; fi
  [ "$RT_STATUS" = "ready" ] || { log "Ollama is not ready: cannot create $name"; return 1; }
  rel="$(py_common gguf "$key")" || return 1
  docker exec "$OL_CONT" test -r "/hf/$rel" || { log "the container cannot read /hf/$rel"; return 1; }
  mf="$VP/docker/Modelfile.$key"
  printf 'FROM /hf/%s\n' "$rel" >"$mf"
  # extra Modelfile lines (template, renderer, parameters) can be kept next to it
  [ -f "$mf.extra" ] && cat "$mf.extra" >>"$mf"
  log "+ ollama create $name (FROM /hf/$rel)"
  docker exec -i "$OL_CONT" sh -c "cat > /tmp/Modelfile && ollama create '$name' -f /tmp/Modelfile" <"$mf" >>"$LOGF" 2>&1 \
    || return 1
  ollama_made "$key" || return 1
  OLLAMA_CREATED=$((OLLAMA_CREATED+1))
}

models() {
  step md_check "Models: checking $HF_ROOT"
  local key kind repo bytes label file got=0 failed="" total=0
  while IFS='|' read -r key kind repo bytes label <&3; do
    total=$((total+1))
    if model_present "$key"; then log "exists, reused (not re-downloaded): $label"
    else
      step "$key" "Downloading model onto E: (not into Docker): $label (~$(awk "BEGIN{printf \"%.1f\", $bytes/1e9}") GB)"
      if [ "$DRY" = "1" ]; then log "DRY RUN: would download $repo into $HF_ROOT with the host Python"; continue; fi
      file="$(py_common file "$key")"
      log "+ host python download $repo -> $HF_ROOT"
      # shellcheck disable=SC2086
      HF_HOME="$HF_ROOT" HF_HUB_DISABLE_TELEMETRY=1 DL_OUT="$DLF" \
        "$PY" "$HF_DL_PY" "$repo" "$key" $file >>"$LOGF" 2>&1 || { failed+=" $label"; continue; }
      model_present "$key" && { got=$((got+1)); DOWNLOADED_GB="$(awk "BEGIN{print $DOWNLOADED_GB+$bytes/1e9}")"; } \
        || { failed+=" $label"; continue; }
    fi
    if [ "$kind" = "gguf" ]; then create_ollama "$key" || failed+=" $label(Ollama)"; fi
  done 3< <(py_common models)
  : >"$DLF"
  if [ -n "$failed" ]; then MD_STATUS="failed"; MD_DETAIL="could not prepare:$failed (see log; re-run resumes)"
  else MD_STATUS="ready"; MD_DETAIL="$got downloaded this run, all $total present in $HF_ROOT"; fi
}

# ── 3. HyperFrames toolbox ──────────────────────────────────────────────
hyperframes() {
  step hf_image "HyperFrames: checking image"
  local NODE_VERSION="22.23.5"
  local DF="$VP/docker/hyperframes.Dockerfile"
  [ -f "$DF" ] || cat >"$DF" <<'DOCKERFILE'
ARG NODE_VERSION=22.23.5
FROM node:${NODE_VERSION}-bookworm-slim
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      chromium ffmpeg fonts-noto-core fonts-noto-color-emoji ca-certificates git \
    && rm -rf /var/lib/apt/lists/*
ENV CHROME_PATH=/usr/bin/chromium PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium DO_NOT_TRACK=1
RUN npm install -g hyperframes && npm cache clean --force
WORKDIR /work
EXPOSE 3002
CMD ["sleep", "infinity"]
DOCKERFILE
  if image_exists "$HF_IMAGE"; then log "exists, reused (not rebuilt): $HF_IMAGE"
  else
    step hf_build "HyperFrames: building image (only because it does not exist yet)"
    act docker build --progress=plain -t "$HF_IMAGE" --build-arg "NODE_VERSION=$NODE_VERSION" \
        -f "$DF" "$VP/docker" || { HF_STATUS="failed"; HF_DETAIL="docker build failed (see log)"; return; }
    clear_build_cache hf_cache
  fi

  step hf_start "HyperFrames: starting container"
  local state; state="$(cont_state "$HF_CONT")"
  case "$state" in
    running) HF_STATUS="running"; HF_DETAIL="already running"; log "HyperFrames container already running"; return ;;
    exited|created|paused) act docker start "$HF_CONT" || { HF_STATUS="failed"; HF_DETAIL="docker start failed"; return; } ;;
    *) act docker run -d --name "$HF_CONT" --restart unless-stopped -e HOME=/tmp --shm-size=1g \
          -p 127.0.0.1:3002:3002 -v "$VP:/work" -w /work "$HF_IMAGE" \
          || { HF_STATUS="failed"; HF_DETAIL="docker run failed (see log)"; return; } ;;
  esac
  [ "$DRY" = "1" ] && { HF_STATUS="would start"; HF_DETAIL="would build/start $HF_CONT"; return; }
  step hf_verify "HyperFrames: verifying CLI"
  local v; v="$(docker exec "$HF_CONT" hyperframes --version 2>/dev/null | head -1 | tr -d '\r')"
  if [ -n "$v" ]; then HF_STATUS="started"; HF_DETAIL="hyperframes $v in container $HF_CONT"
  else HF_STATUS="failed"; HF_DETAIL="container is up but 'hyperframes --version' failed"; fi
}

# SKIP_* are for testing one part on its own
[ "${SKIP_RUNTIMES:-0}" = "1" ] || runtimes
[ "${SKIP_MODELS:-0}" = "1" ] || models
[ "${SKIP_HYPERFRAMES:-0}" = "1" ] || hyperframes
[ "$DRY" = "1" ] && for x in RT MD; do v="${x}_STATUS"; [ "${!v}" = "ready" ] || printf -v "$v" "would start"; done
finish
