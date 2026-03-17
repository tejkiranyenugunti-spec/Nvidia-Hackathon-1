import sqlite3
from datetime import datetime, timedelta
import os

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "accessibility_navigator.db")

# Seed barriers so the DB has sample data (optional, for demo)
SEED_BARRIERS = [
    (37.3350, -121.8835, "construction", "Sidewalk repair near Admin building", "major"),
    (37.3348, -121.8815, "blocked_ramp", "Temporary closure east ramp Engineering", "minor"),
]


def init_db():
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()

        c.execute(
            """
            CREATE TABLE IF NOT EXISTS barrier_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                lat REAL NOT NULL,
                lon REAL NOT NULL,
                barrier_type TEXT NOT NULL,
                description TEXT,
                severity TEXT DEFAULT 'major',
                reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                resolved BOOLEAN DEFAULT 0,
                resolved_at TIMESTAMP
            )
        """
        )

        c.execute(
            """
            CREATE TABLE IF NOT EXISTS accessibility_cache (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                lat REAL NOT NULL,
                lon REAL NOT NULL,
                radius INTEGER,
                data TEXT,
                fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """
        )

        conn.commit()
        c.execute("SELECT COUNT(*) FROM barrier_reports")
        if c.fetchone()[0] == 0:
            for row in SEED_BARRIERS:
                c.execute(
                    "INSERT INTO barrier_reports (lat, lon, barrier_type, description, severity) VALUES (?, ?, ?, ?, ?)",
                    row,
                )
            conn.commit()
        conn.close()
    except Exception:
        pass  # Don't crash app if DB fails (e.g. read-only dir)


async def save_barrier_report(barrier: dict):
    try:
        loc = barrier.get("location", barrier)
        lat = loc.get("lat", barrier.get("lat", 0))
        lon = loc.get("lon", barrier.get("lon", 0))
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute(
            "INSERT INTO barrier_reports (lat, lon, barrier_type, description, severity) VALUES (?, ?, ?, ?, ?)",
            (lat, lon, barrier.get("barrier_type", "other"), barrier.get("description", ""), barrier.get("severity", "major")),
        )
        conn.commit()
        conn.close()
    except Exception:
        pass


async def get_active_barriers(lat: float, lon: float, radius_meters: int = 500) -> list:
    """Get unresolved barriers within radius. Simple distance approximation."""
    try:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        degree_radius = radius_meters / 111000
        cutoff = (datetime.utcnow() - timedelta(days=30)).isoformat()
        c.execute(
            """
            SELECT lat, lon, barrier_type, description, severity, reported_at
            FROM barrier_reports
            WHERE resolved = 0
            AND lat BETWEEN ? AND ?
            AND lon BETWEEN ? AND ?
            AND reported_at > ?
        """,
            (lat - degree_radius, lat + degree_radius, lon - degree_radius, lon + degree_radius, cutoff),
        )
        barriers = [
            {"lat": row[0], "lon": row[1], "barrier_type": row[2], "description": row[3], "severity": row[4], "reported_at": row[5]}
            for row in c.fetchall()
        ]
        conn.close()
        return barriers
    except Exception:
        return []


# Initialize DB on import
init_db()
