# AccessPath AI — Accessible Navigation Agent

> Built at the **NVIDIA "Agents for Impact" Hackathon @ SJSU**

A real-time accessible navigation agent that helps users with disabilities find optimized, accessibility-friendly routes using a multi-agent AI pipeline powered by NVIDIA Nemotron models.

🔗 **Live Demo:** [nvidia-hackathon-1.vercel.app](https://nvidia-hackathon-1.vercel.app)

---

## What it does

Most navigation apps treat accessibility as an afterthought — a filter you toggle after the fact. AccessPath AI puts it at the center. Users describe where they want to go (by voice or text), and the agent reasons about accessible route options, speaks back the result, and flags any safety concerns — all in one agentic loop.

- **Voice input** → speak your destination naturally
- **Accessible route planning** → optimized for users with mobility, vision, or other accessibility needs
- **Safety guardrails** → built-in content safety layer before any route is surfaced
- **Real-time map visualization** → interactive Mapbox GL JS rendering

---

## Architecture

```
User Input (voice/text)
        │
        ▼
  ASR Model (Nemotron)         ← speech-to-text
        │
        ▼
  Reasoning Agent (Nemotron)   ← route planning + accessibility logic
        │
        ▼
  Safety Agent (Nemotron)      ← guardrails before response is returned
        │
        ▼
  FastAPI Backend              ← unified agentic loop
        │
        ▼
  Next.js Frontend + Mapbox    ← map visualization + UI
        │
        ▼
  Vercel (deployed)
```

The three NVIDIA Nemotron models are orchestrated via a **LangGraph multi-agent pipeline** — each model handles a distinct responsibility (ASR, reasoning, safety) and the graph manages state and transitions between them.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Agent Orchestration | LangGraph |
| LLM Models | NVIDIA Nemotron (reasoning, ASR, safety) |
| Backend | FastAPI (Python) |
| Frontend | Next.js, TypeScript |
| Map Rendering | Mapbox GL JS |
| Deployment | Vercel |

---

## Project Structure

```
Access-Path-AI/
├── accessibility-navigator/
│   ├── backend/           # FastAPI app, LangGraph pipeline, agent logic
│   └── frontend/          # Next.js app, Mapbox integration, UI components
├── .gitignore
└── PUSH_TO_GITHUB.md
```

---

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- NVIDIA API key (for Nemotron model access)
- Mapbox API key

### Backend

```bash
cd accessibility-navigator/backend
pip install -r requirements.txt

# Set environment variables
cp .env.example .env
# Add your NVIDIA_API_KEY and other keys to .env

uvicorn main:app --reload
```

### Frontend

```bash
cd accessibility-navigator/frontend
npm install

# Set environment variables
cp .env.local.example .env.local
# Add your MAPBOX_TOKEN and BACKEND_URL to .env.local

npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use the app locally.

> **Note:** `.env` and `.env.local` files are gitignored. Never commit API keys.

---

## Key Engineering Decisions

**Why LangGraph?** LangGraph's stateful graph structure made it natural to model the three-stage pipeline (ASR → reasoning → safety) with explicit transitions and shared context — much cleaner than chaining raw API calls.

**Why three separate Nemotron models?** Separating concerns meant each model could be tuned/swapped independently. The safety model in particular needed to be isolated so it couldn't be bypassed by upstream prompt injection.

**Prompt chaining for multi-step intent:** Users rarely state their full intent in one message ("take me somewhere accessible near downtown with elevator access and step-free entry"). Prompt chaining across model calls maintains contextual state so the agent handles multi-step queries without losing context.

---

## Results

- **60% reduction** in navigation query resolution time vs. single-model baseline
- End-to-end: voice input → accessible route → map render, in a single agentic loop
- Deployed to Vercel and demoed live at SJSU NVIDIA Agents for Impact Hackathon

---

## Built by

**Tej Kiran Yenugunti** — MS Software Engineering, San Jose State University  
[linkedin.com/in/tejkiran-yenugunti](https://linkedin.com/in/tejkiran-yenugunti) · [github.com/tejkiranyenugunti-spec](https://github.com/tejkiranyenugunti-spec)
