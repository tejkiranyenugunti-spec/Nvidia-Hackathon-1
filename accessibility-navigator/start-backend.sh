#!/usr/bin/env bash
cd "$(dirname "$0")/backend"
if [ ! -d .venv ]; then
  python3 -m venv .venv
  . .venv/bin/activate
  pip install -r requirements.txt
else
  . .venv/bin/activate
fi
[ -f .env ] || cp .env.example .env
echo "Backend: http://127.0.0.1:8000"
echo "API docs: http://127.0.0.1:8000/docs"
exec uvicorn main:app --host 0.0.0.0 --port 8000
