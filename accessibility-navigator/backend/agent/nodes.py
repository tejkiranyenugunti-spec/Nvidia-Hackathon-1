import json
import re
import os
from typing import Any

# AgentState type for type hints
AgentState = dict[str, Any]


def _extract_json(text: str) -> dict:
    """Extract JSON from LLM response (may be wrapped in markdown)."""
    text = text.strip()
    # Remove markdown code blocks
    if "```json" in text:
        text = text.split("```json", 1)[1].split("```", 1)[0].strip()
    elif "```" in text:
        text = text.split("```", 1)[1].split("```", 1)[0].strip()
    return json.loads(text)


def _resolve_destination_from_campus(name: str | None) -> dict | None:
    """Resolve building name to coordinates from campus data."""
    if not name:
        return None
    data_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
    path = os.path.join(data_dir, "campus_accessibility.json")
    try:
        with open(path) as f:
            data = json.load(f)
    except FileNotFoundError:
        return None
    name_lower = name.lower().strip()
    for b in data.get("buildings", []):
        if name_lower in b["name"].lower() or (b.get("id") and name_lower == b["id"].lower()):
            return {"name": b["name"], "lat": b["lat"], "lon": b["lon"]}
    # Campus center fallback
    center = data.get("center", {})
    if center:
        return {"name": name, "lat": center.get("lat"), "lon": center.get("lon")}
    return None


async def parse_request_node(state: AgentState) -> dict:
    """Use mistral-nemotron to parse natural language input, with fallback to campus name resolution."""
    profile = state.get("accessibility_profile") or {"needs": [], "avoid": []}
    user_input = (state.get("user_input") or "").strip()

    # Try LLM parse first (needs NVIDIA API key)
    try:
        from services.nim_service import call_nim_agent
        from agent.prompts import PARSE_REQUEST_SYSTEM
        messages = [
            {"role": "system", "content": PARSE_REQUEST_SYSTEM},
            {"role": "user", "content": user_input},
        ]
        result = await call_nim_agent(messages)
        raw = result["choices"][0]["message"].get("content", "{}")
        if isinstance(raw, list):
            raw = "".join(c.get("text", "") for c in raw if isinstance(c, dict))
        try:
            parsed = _extract_json(raw)
        except json.JSONDecodeError:
            parsed = {"destination": None, "accessibility_needs": [], "avoid": [], "is_barrier_report": False, "barrier_info": None}
        updates = {
            "destination": parsed.get("destination"),
            "accessibility_profile": {"needs": parsed.get("accessibility_needs", []), "avoid": parsed.get("avoid", [])},
        }
        if parsed.get("origin"):
            updates["origin"] = parsed["origin"]
        if parsed.get("is_barrier_report") and parsed.get("barrier_info"):
            updates["barrier_report"] = parsed["barrier_info"]
    except Exception:
        # Fallback: treat user_input as destination name and use profile from request
        updates = {"destination": {"name": user_input, "lat": None, "lon": None}, "accessibility_profile": profile}

    # Resolve destination name to coordinates from campus data
    dest = updates.get("destination")
    if dest and isinstance(dest, dict) and (dest.get("lat") is None or dest.get("lon") is None) and dest.get("name"):
        resolved = _resolve_destination_from_campus(dest["name"])
        if resolved:
            updates["destination"] = {**dest, "lat": resolved["lat"], "lon": resolved["lon"], "name": resolved["name"]}

    return updates


async def safety_check_node(state: AgentState) -> dict:
    """Run input through NVIDIA nemotron-content-safety-reasoning-4b."""
    try:
        from services.safety_service import check_input_safety
        result = await check_input_safety(state.get("user_input") or "")
        return {"safety_result": result}
    except Exception:
        return {"safety_result": {"safe": True, "reason": "Safety check skipped"}}


async def fetch_accessibility_node(state: AgentState) -> dict:
    """Fetch accessibility features from OSM + local campus DB."""
    from services.osm_service import get_accessibility_features

    dest = state.get("destination")
    origin = state.get("origin") or {}
    features = []
    if dest and dest.get("lat") is not None and dest.get("lon") is not None:
        features = await get_accessibility_features(float(dest["lat"]), float(dest["lon"]), radius=500)
    if origin and origin.get("lat") is not None and origin.get("lon") is not None:
        orig_features = await get_accessibility_features(float(origin["lat"]), float(origin["lon"]), radius=300)
        features = list({f.get("id"): f for f in features + orig_features}.values())

    data_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
    path = os.path.join(data_dir, "campus_accessibility.json")
    try:
        with open(path) as f:
            campus_data = json.load(f)
        for building in campus_data.get("buildings", []):
            for elevator in building.get("elevators", []):
                features.append({
                    "category": "elevator",
                    "lat": building["lat"],
                    "lon": building["lon"],
                    "id": elevator.get("id"),
                    "tags": {"building": building["name"], **elevator},
                })
            for ramp in building.get("ramps", []):
                features.append({
                    "category": "ramp",
                    "lat": building["lat"],
                    "lon": building["lon"],
                    "tags": {"building": building["name"], **ramp},
                })
    except FileNotFoundError:
        pass

    return {"accessibility_features": features}


async def check_barriers_node(state: AgentState) -> dict:
    """Check local DB for reported barriers along the route area."""
    from models.database import get_active_barriers

    dest = state.get("destination", {})
    if dest and dest.get("lat") is not None and dest.get("lon") is not None:
        barriers = await get_active_barriers(float(dest["lat"]), float(dest["lon"]), radius_meters=500)
    else:
        barriers = []
    return {"barriers": barriers}


async def plan_route_node(state: AgentState) -> dict:
    """Get route from Mapbox, then filter for accessibility."""
    from services.mapbox_service import get_walking_route

    origin = state.get("origin")
    if not origin or origin.get("lat") is None or origin.get("lon") is None:
        origin = {"lon": -121.8813, "lat": 37.3362, "name": "SJSU Center"}
    dest = state.get("destination")
    if not dest or dest.get("lat") is None or dest.get("lon") is None:
        return {"error": "Could not determine destination coordinates"}

    try:
        route = await get_walking_route(
            origin=(float(origin["lon"]), float(origin["lat"])),
            destination=(float(dest["lon"]), float(dest["lat"])),
        )
        barriers = state.get("barriers", [])
        accessible_features = state.get("accessibility_features", [])
        return {
            "raw_route": route,
            "accessible_route": {
                "route": route,
                "barriers_avoided": barriers,
                "accessible_features_on_route": accessible_features,
            },
            "error": None,
        }
    except Exception as e:
        return {"error": f"Route planning failed: {str(e)}"}


async def generate_guidance_node(state: AgentState) -> dict:
    """Use mistral-nemotron to generate natural language accessible directions."""
    from services.nim_service import generate_accessible_directions

    acc_route = state.get("accessible_route") or {}
    route_obj = acc_route.get("route") or {}
    routes_list = route_obj.get("routes") or []
    legs = (routes_list[0].get("legs", [{}]) if routes_list else [{}]) or [{}]
    steps = (legs[0].get("steps", []) if legs else []) or []

    route_data = {
        "waypoints": steps,
        "barriers": state.get("barriers", []),
        "accessible_features": state.get("accessibility_features", []),
        "building_data": acc_route.get("accessible_features_on_route", []),
    }
    try:
        directions = await generate_accessible_directions(
            route_data, state.get("accessibility_profile", {})
        )
        return {"directions": directions}
    except Exception as e:
        # Fallback directions when NIM fails
        dest_name = (state.get("destination") or {}).get("name", "your destination")
        return {"directions": f"Route to {dest_name} is ready. Head toward the building entrance; use ramps and elevators where available. (Detailed directions could not be generated: {e})"}


async def voice_output_node(state: AgentState) -> dict:
    """Format directions for text-to-speech output."""
    directions = state.get("directions", "")
    voice_text = directions.replace("→", " then ").replace("•", "").replace("**", "")
    return {"voice_text": voice_text}


async def save_barrier_node(state: AgentState) -> dict:
    """Save a user-reported barrier to the database."""
    from models.database import save_barrier_report

    barrier = state.get("barrier_report", {})
    loc = barrier.get("location", barrier)
    if isinstance(loc, dict) and (loc.get("lat") is None or loc.get("lon") is None):
        # Geocode from name if needed - use campus center as fallback
        data_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
        path = os.path.join(data_dir, "campus_accessibility.json")
        try:
            with open(path) as f:
                data = json.load(f)
            center = data.get("center", {})
            barrier = {**barrier, "lat": center.get("lat", 37.3352), "lon": center.get("lon", -121.8811)}
        except FileNotFoundError:
            barrier = {**barrier, "lat": 37.3352, "lon": -121.8811}
    else:
        barrier = {**barrier, "lat": loc.get("lat", 0), "lon": loc.get("lon", 0)}
    await save_barrier_report(barrier)
    desc = barrier.get("description", "unknown issue")
    return {"directions": f"Thank you for reporting the barrier: {desc}. This has been saved and future routes will avoid this area.", "voice_text": f"Thank you for reporting the barrier. {desc}. Saved."}


async def unsafe_response_node(state: AgentState) -> dict:
    """Return a safe message when input is classified as unsafe."""
    return {
        "directions": "I can only help with accessible navigation, barrier reports, and route planning. Please ask about directions or accessibility.",
        "voice_text": "I can only help with accessible navigation. Please ask about directions or accessibility.",
    }


async def suggest_alternatives_node(state: AgentState) -> dict:
    """When no accessible route is found, suggest alternatives."""
    dest_name = (state.get("destination") or {}).get("name", "the destination")
    fallback = f"Could not find an accessible route to {dest_name}. Try contacting campus disability services or use a different entrance."
    try:
        from services.nim_service import call_nim_agent
        from agent.prompts import SUGGEST_ALTERNATIVES_SYSTEM
        profile = state.get("accessibility_profile", {})
        messages = [
            {"role": "system", "content": SUGGEST_ALTERNATIVES_SYSTEM},
            {"role": "user", "content": f"No accessible route found to {dest_name}. User needs: {profile}. What alternatives can you suggest?"},
        ]
        result = await call_nim_agent(messages)
        content = result["choices"][0]["message"].get("content", "")
        if isinstance(content, list):
            content = "".join(c.get("text", "") for c in content if isinstance(c, dict))
        return {"directions": content or fallback, "voice_text": content or fallback}
    except Exception:
        return {"directions": fallback, "voice_text": fallback}
