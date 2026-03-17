import httpx
import os
import json

NVIDIA_NIM_BASE_URL = "https://integrate.api.nvidia.com/v1"
PRIMARY_MODEL = "mistralai/mistral-nemotron"


async def call_nim_agent(messages: list[dict], tools: list[dict] = None) -> dict:
    """Call NVIDIA NIM mistral-nemotron for agent reasoning and tool calling."""
    api_key = os.getenv("NVIDIA_NIM_API_KEY")
    if not api_key:
        raise ValueError("NVIDIA_NIM_API_KEY not set")

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": PRIMARY_MODEL,
        "messages": messages,
        "max_tokens": 1024,
        "temperature": 0.3,
    }
    if tools:
        payload["tools"] = tools
        payload["tool_choice"] = "auto"

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            f"{NVIDIA_NIM_BASE_URL}/chat/completions",
            headers=headers,
            json=payload,
        )
        response.raise_for_status()
        return response.json()


async def generate_accessible_directions(
    route_data: dict, accessibility_profile: dict
) -> str:
    """Generate natural language accessible directions using mistral-nemotron."""
    system_prompt = """You are an Accessibility Navigation Agent. Your job is to generate
    clear, safe, step-by-step accessible navigation directions for people with disabilities.

    Rules:
    - Always reference specific accessible features (ramps, elevators, tactile paths, curb cuts)
    - Include distance estimates in both feet and approximate walking minutes
    - Warn about any potential obstacles or difficult terrain
    - For visually impaired users: include tactile/audio landmarks, describe turns precisely
    - For wheelchair users: mention surface types, grade changes, door widths
    - For mobility aid users: flag uneven surfaces, long distances, rest areas
    - Be conversational, reassuring, and specific
    - Explain WHY you chose this route (e.g. "I'm routing you via the east entrance because it has a ramp")
    """

    user_prompt = f"""Generate accessible step-by-step directions for this route.

User's accessibility needs: {accessibility_profile}
Route waypoints: {route_data.get('waypoints', [])}
Known barriers to avoid: {route_data.get('barriers', [])}
Available accessible features on route: {route_data.get('accessible_features', [])}
Campus building data: {route_data.get('building_data', {})}
"""

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]

    result = await call_nim_agent(messages)
    content = result["choices"][0]["message"].get("content", "")
    if isinstance(content, list):
        content = "".join(
            c.get("text", "") for c in content if isinstance(c, dict)
        )
    return content or "No directions generated."
