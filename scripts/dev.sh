#!/usr/bin/env bash
# Starts the admin API (8000) and the admin panel (3000). Ctrl+C stops both.
set -u
cd "$(dirname "$0")/.."

(cd api && exec .venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000) &
API=$!
(cd admin && exec npm run dev -- --hostname 127.0.0.1 --port 3000) &
WEB=$!

trap 'kill $API $WEB 2>/dev/null; wait 2>/dev/null' INT TERM EXIT
echo "Admin: http://127.0.0.1:3000   API: http://127.0.0.1:8000"
wait -n
