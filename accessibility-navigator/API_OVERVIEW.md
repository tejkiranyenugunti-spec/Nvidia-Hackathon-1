# API Overview: Purpose and How We Use Them

This doc explains **what APIs exist** in the Accessibility Navigator and **how they are used**.

---

## 1. Our own APIs (app backend + frontend proxy)

### Purpose

- **Backend (FastAPI)** runs the navigation agent, voice, and barrier reporting. It is the only place that talks to external services (NVIDIA, Mapbox, OSM).
- **Frontend (Next.js)** never calls external APIs directly. It only calls its own **Next.js API routes** (`/api/navigate`, `/api/voice-input`, `/api/report-barrier`), which **proxy** to the backend. That way:
  - The backend URL is hidden (only `NEXT_PUBLIC_BACKEND_URL` is needed in the frontend).
  - We avoid CORS and browser security issues.
  - Secrets (NVIDIA key, Mapbox token) stay on the backend.

### Flow

```
User action in browser
    → Frontend calls /api/navigate (or /api/voice-input, /api/report-barrier)
    → Next.js API route forwards request to BACKEND (e.g. http://127.0.0.1:8000)
    → Backend runs agent / ASR / DB and calls external APIs
    → Backend returns JSON
    → Next.js returns that JSON to the frontend
    → UI updates (map, directions, voice text)
```

### Backend endpoints (FastAPI)

| Endpoint | Purpose | How it's used |
|----------|---------|----------------|
| **POST /api/navigate** | Get an accessible route and directions | Frontend sends `user_input`, optional `origin`, `accessibility_profile`. Backend runs the LangGraph agent (parse → safety → OSM → Mapbox → barriers → directions → voice text) and returns directions, route geometry, voice text, barriers, accessibility features. |
| **POST /api/voice-input** | Voice-based navigation request | Frontend uploads an audio file. Backend transcribes with **NVIDIA ASR**, then runs the same flow as `/api/navigate` with the transcribed text. Returns same shape as navigate. |
| **POST /api/report-barrier** | Report an accessibility barrier | Frontend sends `location`, `barrier_type`, `description`, `severity`. Backend saves to SQLite; no external API. Returns a thank-you message. |
| **GET /api/health** | Check backend and models | Used to verify backend is up and which NVIDIA models are configured. |

### Frontend API routes (Next.js)

| Route | Purpose | How it's used |
|-------|---------|----------------|
| **POST /api/navigate** | Proxy to backend navigate | `app/page.tsx` calls `fetch("/api/navigate", { body: { user_input, origin, accessibility_profile } })`. Next.js route forwards to `BACKEND/api/navigate` and returns the JSON. |
| **POST /api/voice-input** | Proxy to backend voice | User holds mic; frontend sends the audio blob to `/api/voice-input`. Next.js forwards to `BACKEND/api/voice-input` (multipart). Backend transcribes and runs navigate. |
| **POST /api/report-barrier** | Proxy to backend report | When user submits a barrier report, frontend POSTs to `/api/report-barrier`; Next.js forwards to backend. |

So: **purpose** of our APIs is to handle all navigation, voice, and reporting in one backend and expose them to the UI through simple proxy routes. **How we use them**: frontend only talks to `/api/*`; those routes call the backend; the backend uses the external APIs below.

---

## 2. External APIs we use (backend only)

These are called **only from the backend** (in `backend/services/` and `backend/agent/nodes.py`).

### Voice: Voice-to-Text (ASR) and Text-to-Voice (TTS)

| Feature | Where | How we use it |
|--------|--------|----------------|
| **Voice-to-text (ASR)** | Backend → **NVIDIA NIM** | User holds the mic and speaks (e.g. “Take me to the Library”). Frontend sends the audio to `/api/voice-input` → backend calls **NVIDIA Audio Transcriptions** (`nvidia/nemotron-asr-streaming`). We get back text and run the same navigate flow as for typed input. So: **voice → text → route + directions**. |
| **Text-to-voice (TTS)** | Frontend only (browser) | We do **not** use an external TTS API. The backend returns `voice_text` (natural-language directions). The frontend uses the **browser’s Web Speech API** (`window.speechSynthesis`) in `VoiceGuidance.tsx` to speak that text when the user taps “Play route”. The same API is used for “How to use” instructions. So: **text (from backend) → spoken aloud in the browser**. |

---

### NVIDIA NIM (NVIDIA AI APIs)

**Purpose:** LLM for parsing requests and generating directions, **ASR (voice-to-text)** for voice input, and a safety model for content filtering.

| Service / model | Purpose | How we use it |
|------------------|--------|----------------|
| **Chat completions** (`integrate.api.nvidia.com/v1/chat/completions`) | **mistral-nemotron** | Parse natural language: extract destination, accessibility needs, avoid list from the user’s message. Also used to generate step-by-step accessible directions and voice-friendly text from route data. |
| **Same endpoint, different model** | **nemotron-content-safety-reasoning-4b** | Classify user input as safe/unsafe (navigation vs harmful or off-topic). Used before running the rest of the agent. |
| **Audio transcriptions** (`integrate.api.nvidia.com/v1/audio/transcriptions`) — **Voice-to-text (ASR)** | **nvidia/nemotron-asr-streaming** | Turn the user’s voice recording into text. That text is then sent through the same navigate flow as if they had typed it. |

**Auth:** `NVIDIA_NIM_API_KEY` in `backend/.env`. Sent as `Authorization: Bearer <key>`.

---

### Mapbox

**Purpose:** Get a walking route (geometry and steps) between two points so we can draw it on the map and use it for directions.

| API | Purpose | How we use it |
|-----|--------|----------------|
| **Mapbox Directions v5** (`api.mapbox.com/directions/v5/mapbox/walking`) | Walking route | Backend calls it with origin and destination coordinates (from campus data or user location). We request GeoJSON geometry and steps. Result is used for the green route line, step-by-step directions, and voice text. |

**Auth:** `MAPBOX_ACCESS_TOKEN` in `backend/.env`. Sent as query param `access_token`.  
**Frontend:** The map tiles and GL JS also use a token via `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` (optional; if missing, OSM fallback is used).

---

### OpenStreetMap (Overpass)

**Purpose:** Get real-world accessibility data (ramps, elevators, curb cuts, tactile paving, etc.) around the route area.

| API | Purpose | How we use it |
|-----|--------|----------------|
| **Overpass API** (`overpass-api.de/api/interpreter`) | Accessibility features | Backend sends an Overpass QL query for nodes/ways tagged with wheelchair, elevator, ramp, tactile_paving, kerb, etc. in a radius around the route. We use this to show accessibility features and enrich directions (e.g. “use the ramp here”). |

**Auth:** None. Public Overpass endpoint.

---

### Local data (no external API)

- **Campus buildings:** `backend/data/campus_accessibility.json` — building names and coordinates. Used to resolve “Library” or “Engineering” to lat/lon.
- **Barriers:** SQLite DB — user-reported barriers; agent considers them when planning routes.

---

## 3. Summary table

| API | Where used | Purpose |
|-----|------------|--------|
| **Our backend** (FastAPI) | Frontend → Next.js → Backend | Run agent, voice, barrier report; single place that calls external APIs. |
| **Our Next.js API routes** | Frontend only | Proxy to backend so the app works with one backend URL and no CORS. |
| **Voice-to-text (ASR)** | Backend → NVIDIA NIM | Transcribe user voice to text; then run navigate with that text. |
| **Text-to-voice (TTS)** | Frontend (browser) | Speak `voice_text` and “How to use” via Web Speech API; no external TTS API. |
| **NVIDIA NIM (chat)** | Backend | Parse user text, generate directions/voice text, safety check. |
| **NVIDIA NIM (ASR)** | Backend | Transcribe voice to text for voice-input flow. |
| **Mapbox Directions** | Backend | Get walking route geometry and steps. |
| **Mapbox (frontend)** | Frontend (optional) | Map tiles and GL JS; token in env. |
| **OSM Overpass** | Backend | Fetch accessibility features (ramps, elevators, etc.) near the route. |

So: **purpose** of APIs in this project is to power accessible navigation (routes, directions, voice, barriers) and keep secrets and external calls on the backend. **How we use them**: frontend → our API routes → backend → external APIs (NVIDIA, Mapbox, OSM) and local data/DB.
