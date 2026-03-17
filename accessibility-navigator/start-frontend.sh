#!/usr/bin/env bash
cd "$(dirname "$0")/frontend"
[ -f .env.local ] || {
  echo "NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=" > .env.local
  echo "NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000" >> .env.local
}
npm install
echo "Frontend: http://localhost:3000"
exec npx next dev
