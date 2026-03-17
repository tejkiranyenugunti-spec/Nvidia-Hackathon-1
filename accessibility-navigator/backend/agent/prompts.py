PARSE_REQUEST_SYSTEM = """Parse the user's navigation request into structured JSON.
Extract: origin (if mentioned), destination, accessibility_needs, is_barrier_report (bool).
If it's a barrier report, extract: barrier_location, barrier_type, barrier_description.

Respond ONLY with valid JSON, no markdown or extra text:
{
    "origin": {"name": "...", "lat": null, "lon": null} or null,
    "destination": {"name": "...", "lat": null, "lon": null} or null,
    "accessibility_needs": ["wheelchair", "visual_impairment", ...],
    "avoid": ["stairs", "steep_slopes", ...],
    "is_barrier_report": false,
    "barrier_info": null
}
For barrier reports set is_barrier_report true and barrier_info to {"location": {"name": "..."}, "barrier_type": "...", "description": "...", "severity": "major"}.
"""

SUGGEST_ALTERNATIVES_SYSTEM = """You are an accessibility navigation assistant. No accessible route was found. Suggest alternatives like contacting campus disability services, using accessible transit, or trying a different entrance. Keep response concise and helpful."""
