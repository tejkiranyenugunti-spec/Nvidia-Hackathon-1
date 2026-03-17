from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime


class AccessibilityProfile(BaseModel):
    needs: list[str] = []  # ["wheelchair", "visual_impairment", "mobility_aid", "hearing_impairment", "cognitive"]
    avoid: list[str] = []  # ["stairs", "steep_slopes", "gravel", "construction"]
    wheelchair_type: Optional[Literal["manual", "electric"]] = None
    max_incline_percent: Optional[float] = 8.0  # ADA max is 8.33%


class Location(BaseModel):
    name: str
    lat: float
    lon: float


class BarrierReport(BaseModel):
    location: Location
    barrier_type: Literal[
        "broken_elevator",
        "construction",
        "blocked_ramp",
        "missing_curb_cut",
        "broken_tactile",
        "temporary_closure",
        "other",
    ]
    description: str
    severity: Literal["minor", "major", "impassable"]
    reported_at: datetime = Field(default_factory=datetime.utcnow)
    resolved: bool = False


class NavigationResponse(BaseModel):
    directions: Optional[str] = None
    voice_text: Optional[str] = None
    route_geojson: Optional[dict] = None
    accessibility_features: list = []
    barriers_avoided: list = []
    confidence_score: Optional[float] = None
