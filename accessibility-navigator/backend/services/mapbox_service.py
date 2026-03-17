import httpx
import os

MAPBOX_BASE_URL = "https://api.mapbox.com/directions/v5/mapbox/walking"


async def get_walking_route(
    origin: tuple[float, float],
    destination: tuple[float, float],
    waypoints: list[tuple[float, float]] | None = None,
) -> dict:
    """Get walking route from Mapbox. Returns GeoJSON route with steps."""
    token = os.getenv("MAPBOX_ACCESS_TOKEN")
    if not token:
        raise ValueError("MAPBOX_ACCESS_TOKEN not set")

    coords = [f"{origin[0]},{origin[1]}"]
    if waypoints:
        for wp in waypoints:
            coords.append(f"{wp[0]},{wp[1]}")
    coords.append(f"{destination[0]},{destination[1]}")

    coordinates = ";".join(coords)

    params = {
        "access_token": token,
        "geometries": "geojson",
        "steps": "true",
        "overview": "full",
        "alternatives": "true",
    }

    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.get(
            f"{MAPBOX_BASE_URL}/{coordinates}",
            params=params,
        )
        response.raise_for_status()
        return response.json()
