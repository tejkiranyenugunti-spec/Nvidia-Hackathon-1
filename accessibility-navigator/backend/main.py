from dotenv import load_dotenv
import os as _os
# Load .env from backend directory so it works whether run from backend/ or project root
_backend_dir = _os.path.dirname(_os.path.abspath(__file__))
load_dotenv(_os.path.join(_backend_dir, ".env"))

from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, Any
from agent.graph import build_agent_graph, AgentState
from services.asr_service import transcribe_audio
from models.database import save_barrier_report


def _json_safe(obj: Any) -> Any:
    """Ensure object is JSON-serializable (avoid invalid response)."""
    if obj is None or isinstance(obj, (bool, int, float, str)):
        return obj
    if isinstance(obj, dict):
        return {str(k): _json_safe(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_json_safe(x) for x in obj]
    return str(obj)

app = FastAPI(title="Accessibility Navigator Agent")


@app.exception_handler(Exception)
async def global_exception_handler(request, exc: Exception):
    """Always return 200 with error in body so the frontend can show the message."""
    msg = str(exc)
    if "nvidia" in msg.lower() or "api_key" in msg.lower() or "api key" in msg.lower():
        msg = "NVIDIA API key is missing or invalid. Check backend/.env (get a key at build.nvidia.com)."
    elif "mapbox" in msg.lower() or "access_token" in msg.lower():
        msg = "Mapbox token is missing. Check backend/.env (get a token at account.mapbox.com)."
    return JSONResponse(
        status_code=200,
        content={
            "directions": None,
            "voice_text": None,
            "route": None,
            "accessibility_features": [],
            "barriers": [],
            "error": msg,
            "safety_result": None,
        },
    )

# Allow all origins so Vercel (and other) deployments work without CORS config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

agent = build_agent_graph()


class NavigationRequest(BaseModel):
    user_input: str
    origin: Optional[dict] = None
    accessibility_profile: Optional[dict] = None


class BarrierReportRequest(BaseModel):
    location: dict  # {lat, lon} or {lat, lon, name}
    barrier_type: str
    description: str
    severity: str = "major"


def _friendly_error(e: Exception) -> str:
    msg = str(e).lower()
    if "nvidia_nim_api_key" in msg or "api_key" in msg or "api key" in msg:
        return "NVIDIA API key is missing or invalid. Add NVIDIA_NIM_API_KEY to backend/.env (get one at build.nvidia.com)."
    if "mapbox" in msg or "access_token" in msg:
        return "Mapbox token is missing. Add MAPBOX_ACCESS_TOKEN to backend/.env (get one at account.mapbox.com)."
    return str(e)


@app.post("/api/navigate")
async def navigate(request: NavigationRequest):
    """Main navigation endpoint. Runs the full LangGraph agent."""
    initial_state: AgentState = {
        "user_input": request.user_input,
        "origin": request.origin,
        "destination": None,
        "accessibility_profile": request.accessibility_profile or {"needs": [], "avoid": []},
        "safety_result": None,
        "accessibility_features": [],
        "barriers": [],
        "raw_route": None,
        "accessible_route": None,
        "directions": None,
        "voice_text": None,
        "barrier_report": None,
        "error": None,
    }

    try:
        result = await agent.ainvoke(initial_state)
    except Exception as e:
        return JSONResponse(
            status_code=200,
            content={
                "directions": None,
                "voice_text": None,
                "route": None,
                "accessibility_features": [],
                "barriers": [],
                "error": _friendly_error(e),
                "safety_result": None,
            },
        )

    out = {
        "directions": result.get("directions"),
        "voice_text": result.get("voice_text"),
        "route": result.get("accessible_route"),
        "accessibility_features": result.get("accessibility_features") or [],
        "barriers": result.get("barriers") or [],
        "error": result.get("error"),
        "safety_result": result.get("safety_result"),
    }
    return JSONResponse(status_code=200, content=_json_safe(out))


@app.post("/api/voice-input")
async def voice_input(audio: UploadFile = File(...)):
    """Transcribe voice input using NVIDIA nemotron-asr-streaming, then navigate."""
    audio_bytes = await audio.read()
    transcription = await transcribe_audio(audio_bytes)
    if not transcription.strip():
        return {"directions": "I couldn't hear that. Please try again or type your request.", "voice_text": "I couldn't hear that. Please try again.", "route": None, "accessibility_features": [], "barriers": [], "error": None, "safety_result": None}
    request = NavigationRequest(user_input=transcription)
    return await navigate(request)


@app.post("/api/report-barrier")
async def report_barrier(report: BarrierReportRequest):
    """Report a new accessibility barrier (saved to DB; future routes will avoid)."""
    loc = report.location
    await save_barrier_report({
        "lat": loc.get("lat"),
        "lon": loc.get("lon"),
        "barrier_type": report.barrier_type,
        "description": report.description,
        "severity": report.severity,
    })
    return {
        "directions": f"Thank you for reporting: {report.description}. This has been saved and future routes will avoid this area.",
        "voice_text": f"Thank you for reporting the barrier. Saved.",
        "route": None,
        "accessibility_features": [],
        "barriers": [],
        "error": None,
        "safety_result": None,
    }


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "nvidia_models": {
            "agent_llm": "mistralai/mistral-nemotron",
            "asr": "nvidia/nemotron-asr-streaming",
            "safety": "nvidia/nemotron-content-safety-reasoning-4b",
        },
    }
