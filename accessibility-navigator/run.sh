#!/usr/bin/env bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

echo "=== Installing backend deps ==="
cd backend
if [ ! -d .venv ]; then
  python3 -m venv .venv
fi
source .venv/bin/activate
pip install -q -r requirements.txt
[ -f .env ] || cp .env.example .env
cd "$ROOT"

echo "=== Installing frontend deps ==="
cd frontend
npm install
[ -f .env.local ] || (echo "NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=" > .env.local && echo "NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000" >> .env.local)
cd "$ROOT"

echo "=== Starting backend on http://127.0.0.1:8000 ==="
cd backend
source .venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
cd "$ROOT"

echo "=== Starting frontend on http://localhost:3000 ==="
cd frontend
export PATH="$PWD/node_modules/.bin:$PATH"
npm run dev &
FRONTEND_PID=$!
cd "$ROOT"

echo ""
echo "Backend PID: $BACKEND_PID   Frontend PID: $FRONTEND_PID"
echo "Open http://localhost:3000 in your browser."
echo "Press Ctrl+C to stop both."
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait
