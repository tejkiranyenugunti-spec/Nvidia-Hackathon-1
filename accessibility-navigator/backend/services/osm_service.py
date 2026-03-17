import httpx

OVERPASS_URL = "https://overpass-api.de/api/interpreter"


async def get_accessibility_features(
    lat: float, lon: float, radius: int = 500
) -> list:
    """Query OSM for accessibility features: ramps, elevators, curb cuts, tactile paving, etc."""
    query = f"""
    [out:json][timeout:25];
    (
      node["wheelchair"="yes"](around:{radius},{lat},{lon});
      way["wheelchair"="yes"](around:{radius},{lat},{lon});
      node["highway"="elevator"](around:{radius},{lat},{lon});
      way["ramp"="yes"](around:{radius},{lat},{lon});
      node["ramp"="yes"](around:{radius},{lat},{lon});
      node["tactile_paving"="yes"](around:{radius},{lat},{lon});
      way["tactile_paving"="yes"](around:{radius},{lat},{lon});
      node["kerb"="lowered"](around:{radius},{lat},{lon});
      node["kerb"="flush"](around:{radius},{lat},{lon});
      way["footway"="sidewalk"]["surface"](around:{radius},{lat},{lon});
      node["traffic_signals:sound"="yes"](around:{radius},{lat},{lon});
      node["entrance"]["wheelchair"="yes"](around:{radius},{lat},{lon});
      way["incline"](around:{radius},{lat},{lon});
    );
    out body;
    >;
    out skel qt;
    """
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(OVERPASS_URL, data={"data": query})
            resp.raise_for_status()
            elements = resp.json().get("elements", [])
            return _parse_accessibility_elements(elements)
    except Exception:
        return []


def _parse_accessibility_elements(elements: list) -> list:
    """Parse OSM elements into structured accessibility features."""
    features = []
    for el in elements:
        tags = el.get("tags", {})
        lat = el.get("lat")
        lon = el.get("lon")
        if lat is None and "center" in el:
            lat = el["center"].get("lat")
            lon = el["center"].get("lon")
        if lat is None and "bounds" in el:
            b = el["bounds"]
            lat = (b.get("minlat", 0) + b.get("maxlat", 0)) / 2
            lon = (b.get("minlon", 0) + b.get("maxlon", 0)) / 2
        feature = {
            "id": el.get("id"),
            "type": el.get("type"),
            "lat": lat,
            "lon": lon,
            "tags": tags,
        }

        if tags.get("highway") == "elevator":
            feature["category"] = "elevator"
        elif tags.get("ramp") == "yes":
            feature["category"] = "ramp"
        elif tags.get("tactile_paving") == "yes":
            feature["category"] = "tactile_paving"
        elif tags.get("kerb") in ("lowered", "flush"):
            feature["category"] = "curb_cut"
        elif tags.get("traffic_signals:sound") == "yes":
            feature["category"] = "audible_signal"
        elif tags.get("wheelchair") == "yes":
            feature["category"] = "wheelchair_accessible"
        elif tags.get("incline"):
            feature["category"] = "incline"
            feature["incline_value"] = tags["incline"]
        else:
            feature["category"] = "other"

        features.append(feature)
    return features
