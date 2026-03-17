# Accessibility Navigator Agent

**NVIDIA Agents for Impact Hackathon @ SJSU (March 16, 2026)**

An agentic AI system that generates **personalized, step-by-step accessible navigation routes** based on destination and accessibility needs (wheelchair, visual impairment, mobility aid, etc.).

## Features

- **Natural language input**: "Take me from Engineering to the Library; I use a wheelchair."
- **Safety guardrail**: NVIDIA `nemotron-content-safety-reasoning-4b` filters off-topic or unsafe requests.
- **Accessibility-aware routing**: Elevators, ramps, curb cuts, tactile paths (OSM + SJSU campus data).
- **Barrier avoidance**: User-reported barriers (broken elevator, construction) stored in SQLite and used when planning.
- **Voice input**: NVIDIA `nemotron-asr-streaming` for speech-to-text; Web Speech API for text-to-speech directions.
- **Map**: Mapbox GL with route overlay, barriers (red), accessibility features (blue), user location.

## Tech Stack

| Layer | Stack |
|-------|--------|
| Frontend | Next.js 14 (App Router), Tailwind, Mapbox GL JS |
| Backend | FastAPI, Python 3.11+ |
| Agent | LangGraph (LangChain) |
| LLM | NVIDIA NIM — `mistralai/mistral-nemotron` |
| STT | NVIDIA NIM — `nvidia/nemotron-asr-streaming` |
| Safety | NVIDIA NIM — `nvidia/nemotron-content-safety-reasoning-4b` |
| Maps | Mapbox Directions API, OpenStreetMap (Overpass) |
| DB | SQLite |

## Quick Start (make it work)

**Terminal 1 – Backend:**
```bash
cd accessibility-navigator
chmod +x start-backend.sh
./start-backend.sh
```

**Terminal 2 – Frontend:**
```bash
cd accessibility-navigator
chmod +x start-frontend.sh
./start-frontend.sh
```

Then open **http://localhost:3000**. Ensure `backend/.env` has `NVIDIA_NIM_API_KEY` and `MAPBOX_ACCESS_TOKEN` (see below).

---

### 1. Backend (manual)

```bash
cd accessibility-navigator/backend
python -m venv .venv
source .venv/bin/activate   # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
cp .env.example .env
# Edit .env: set NVIDIA_NIM_API_KEY and MAPBOX_ACCESS_TOKEN
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Run from the `backend` directory so that `data/campus_accessibility.json` and `models/database.py` resolve correctly.

### 2. Frontend

```bash
cd accessibility-navigator/frontend
npm install
echo "NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=your_mapbox_token" > .env.local
echo "NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000" >> .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 3. Environment Variables

**Backend (`.env`):**

- `NVIDIA_NIM_API_KEY` — [NVIDIA API key](https://build.nvidia.com/) (NIM / Nemotron).
- `MAPBOX_ACCESS_TOKEN` — [Mapbox token](https://account.mapbox.com/) for directions and map.
- `TRANSIT_511_API_KEY` — (Optional) 511.org for Bay Area transit.

**Frontend (`.env.local`):**

- `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` — Same Mapbox token for the map.
- `NEXT_PUBLIC_BACKEND_URL` — Backend URL (default `http://127.0.0.1:8000`).

## API

- `POST /api/navigate` — Body: `{ "user_input": "...", "origin": {...}, "accessibility_profile": {...} }`. Returns directions, route GeoJSON, barriers, accessibility features.
- `POST /api/voice-input` — Form data: `audio` (file). Transcribes then runs navigation.
- `POST /api/report-barrier` — Body: `{ "location": { "lat", "lon" }, "barrier_type", "description", "severity" }`.
- `GET /api/health` — Lists NVIDIA models in use.

## Agent Flow (LangGraph)

1. **parse_request** — Extract destination, origin, accessibility needs (mistral-nemotron).
2. **safety_check** — nemotron-content-safety-reasoning-4b; if unsafe → return “I can only help with accessible navigation.”
3. **fetch_accessibility_data** — OSM Overpass + `data/campus_accessibility.json`.
4. **check_barriers** — SQLite barrier_reports near route.
5. **plan_route** — Mapbox walking directions; combine with barriers/accessibility.
6. **generate_guidance** — mistral-nemotron natural language step-by-step directions.
7. **voice_output** — Format for TTS.

Barrier report path: `parse_request` → `safety_check` → `save_barrier` → end.

## Demo Script

1. Say or type: *"I need to get from the Engineering Building to the Library. I use a wheelchair."*
2. Show the map with green route and accessible features.
3. Press **Play** to hear directions.
4. Report a barrier (e.g. “MLK Library north elevator is broken”), then request the route again to show re-routing.
5. Call `GET /api/health` to show the three NVIDIA models.

## Project Layout

```
accessibility-navigator/
├── frontend/          # Next.js 14
├── backend/           # FastAPI + LangGraph
│   ├── agent/         # graph, nodes, prompts
│   ├── data/          # campus_accessibility.json
│   ├── models/        # schemas, SQLite
│   └── services/      # NIM, OSM, Mapbox, safety, ASR
├── data/              # Seed SQL (optional)
├── README.md
└── docker-compose.yml
```

## License

MIT (hackathon project).
