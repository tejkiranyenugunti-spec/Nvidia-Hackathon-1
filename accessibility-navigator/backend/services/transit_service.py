import httpx
import os

# 511.org API for Bay Area transit - optional for hackathon
TRANSIT_511_BASE = "https://api.511.org/transit"


async def get_transit_accessibility_near(lat: float, lon: float) -> list:
    """Get real-time transit accessibility (elevator status, bus kneeling) near location.
    Placeholder for 511.org integration; returns empty list if no key."""
    api_key = os.getenv("TRANSIT_511_API_KEY")
    if not api_key:
        return []
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            # Example: elevator status endpoint (adjust to actual 511 API)
            response = await client.get(
                f"{TRANSIT_511_BASE}/StopMonitoring",
                params={"api_key": api_key, "lat": lat, "lon": lon},
            )
            if response.status_code == 200:
                data = response.json()
                return data.get("accessible_stops", [])
    except Exception:
        pass
    return []
