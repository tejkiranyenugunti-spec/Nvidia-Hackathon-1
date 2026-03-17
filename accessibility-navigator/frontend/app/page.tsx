"use client";

import { useState, useCallback } from "react";
import SearchBar from "@/components/SearchBar";
import AccessibilityProfile, {
  profileToApi,
  type AccessibilityProfileState,
} from "@/components/AccessibilityProfile";
import RouteSteps from "@/components/RouteSteps";
import VoiceGuidance from "@/components/VoiceGuidance";
import BarrierReport from "@/components/BarrierReport";
import MapView from "@/components/MapView";

const defaultProfile: AccessibilityProfileState = {
  needs: [],
  avoidStairs: true,
  avoidSteepSlopes: true,
  avoidGravel: true,
  needElevator: false,
};

interface RouteStateItem {
  route?: { routes?: Array<{ geometry?: { coordinates: [number, number][] } }> };
  barriers_avoided?: Array<{ lat: number; lon: number }>;
  accessible_features_on_route?: Array<{ lat: number; lon: number; category?: string }>;
}
type RouteState = RouteStateItem | null;

export default function Home() {
  const [profile, setProfile] = useState<AccessibilityProfileState>(defaultProfile);
  const [directions, setDirections] = useState<string | null>(null);
  const [voiceText, setVoiceText] = useState<string | null>(null);
  const [route, setRoute] = useState<RouteState>(null);
  const [accessibilityFeatures, setAccessibilityFeatures] = useState<
    Array<{ lat: number; lon: number; category?: string }>
  >([]);
  const [barriers, setBarriers] = useState<Array<{ lat: number; lon: number }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showBarrierReport, setShowBarrierReport] = useState(false);
  const [mapLongPressLocation, setMapLongPressLocation] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [locationStatus, setLocationStatus] = useState<"idle" | "getting" | "ok" | "denied" | "error">("idle");
  const [locationError, setLocationError] = useState<string | null>(null);
  const [routeStartLabel, setRouteStartLabel] = useState<string | null>(null);
  const [routeDestinationLabel, setRouteDestinationLabel] = useState<string | null>(null);

  const runNavigate = useCallback(
    async (userInput: string, origin?: { lat: number; lon: number; name: string }) => {
      setLoading(true);
      setError(null);
      setDirections(null);
      setVoiceText(null);
      setRoute(null);
      setAccessibilityFeatures([]);
      setBarriers([]);
      try {
        const res = await fetch("/api/navigate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_input: userInput,
            origin: origin
              ? { lat: origin.lat, lon: origin.lon, name: origin.name }
              : undefined,
            accessibility_profile: profileToApi(profile),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const errMsg = data.error || data.details || data.detail || data.message || "Request failed";
          setError(Array.isArray(errMsg) ? errMsg.join(" ") : errMsg);
          setDirections(null);
          return;
        }
        setDirections(data.directions ?? null);
        setVoiceText(data.voice_text ?? null);
        setRoute(data.route ?? null);
        setAccessibilityFeatures(Array.isArray(data.accessibility_features) ? data.accessibility_features : []);
        setBarriers((Array.isArray(data.barriers) ? data.barriers : []).map((b: { lat?: number; lon?: number }) => ({ lat: b.lat ?? 0, lon: b.lon ?? 0 })));
        setError(data.error || null);
        if (!data.error && data.directions) {
          setRouteStartLabel(origin ? "Your location" : "SJSU Campus (default start)");
          setRouteDestinationLabel(userInput);
        }
      } catch (e) {
        setError("Could not reach the server. Is the backend running?");
      } finally {
        setLoading(false);
      }
    },
    [profile]
  );

  const handleVoiceInput = useCallback(
    async (audioBlob: Blob) => {
      setLoading(true);
      setError(null);
      try {
        const form = new FormData();
        form.append("audio", audioBlob, "audio.wav");
        const res = await fetch("/api/voice-input", {
          method: "POST",
          body: form,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Voice request failed");
          setLoading(false);
          return;
        }
        setDirections(data.directions ?? null);
        setVoiceText(data.voice_text ?? null);
        setRoute(data.route ?? null);
        setAccessibilityFeatures(data.accessibility_features ?? []);
        setBarriers(
          (data.barriers ?? []).map((b: { lat: number; lon: number }) => ({
            lat: b.lat,
            lon: b.lon,
          }))
        );
      } catch (e) {
        setError("Could not reach the server.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleReportBarrier = useCallback(
    async (report: {
      location: { lat: number; lon: number; name?: string };
      barrier_type: string;
      description: string;
      severity: string;
    }) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/report-barrier", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            location: report.location,
            barrier_type: report.barrier_type,
            description: report.description,
            severity: report.severity,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Report failed");
          setLoading(false);
          return;
        }
        setDirections(data.directions ?? null);
        setVoiceText(data.voice_text ?? null);
        setShowBarrierReport(false);
        setMapLongPressLocation(null);
      } catch (e) {
        setError("Could not reach the server.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const routeGeometry = route?.route?.routes?.[0]?.geometry
    ? { coordinates: route.route.routes[0].geometry!.coordinates }
    : null;
  const destinationPoint =
    routeGeometry?.coordinates?.length &&
    (routeStartLabel || routeDestinationLabel)
      ? {
          lat: routeGeometry.coordinates[routeGeometry.coordinates.length - 1][1],
          lon: routeGeometry.coordinates[routeGeometry.coordinates.length - 1][0],
        }
      : null;

  return (
    <main className="min-h-screen flex flex-col lg:flex-row">
      <aside className="w-full lg:w-[400px] lg:min-h-screen flex flex-col gap-4 p-4 bg-[var(--bg)] border-r border-[var(--border)]">
        <h1 className="text-xl font-bold text-[var(--fg)]">
          Accessibility Navigator
        </h1>
        <SearchBar
          onSearch={runNavigate}
          disabled={loading}
          userLocation={userLocation}
        />
        {(routeStartLabel || routeDestinationLabel) && (
          <div className="p-3 rounded-lg bg-[#1a1a1a] border border-[var(--border)]">
            <p className="text-xs text-gray-500 mb-1.5 uppercase tracking-wide">Shortest accessible route</p>
            <p className="text-[var(--fg)] flex items-center gap-2">
              <span className="text-[var(--accent)]" aria-hidden="true">📍</span>
              <strong>Start:</strong> {routeStartLabel ?? "—"}
            </p>
            <p className="text-[var(--fg)] flex items-center gap-2 mt-1">
              <span className="text-[var(--accent)]" aria-hidden="true">🏁</span>
              <strong>Destination:</strong> {routeDestinationLabel ?? "—"}
            </p>
          </div>
        )}
        <AccessibilityProfile
          value={profile}
          onChange={setProfile}
          disabled={loading}
        />
        <RouteSteps
          directions={directions}
          error={error}
          loading={loading}
          routeStart={routeStartLabel}
          routeDestination={routeDestinationLabel}
        />
        <VoiceGuidance
          voiceText={voiceText}
          onVoiceInput={handleVoiceInput}
          disabled={loading}
        />
        <button
          type="button"
          onClick={() => {
            if (!navigator.geolocation) {
              setLocationStatus("error");
              setUserLocation(null);
              setLocationError("Geolocation not supported by this browser.");
              return;
            }
            setLocationStatus("getting");
            setUserLocation(null);
            setLocationError(null);
            const opts: PositionOptions = {
              enableHighAccuracy: true,
              timeout: 20000,
              maximumAge: 0,
            };
            navigator.geolocation.getCurrentPosition(
              (p) => {
                const lat = p.coords.latitude;
                const lon = p.coords.longitude;
                if (lat === 0 && lon === 0) {
                  setLocationStatus("error");
                  setLocationError("Invalid position (0,0). Enable device location and try again.");
                  return;
                }
                setUserLocation({ lat, lon });
                setLocationStatus("ok");
                setLocationError(null);
              },
              (err) => {
                setUserLocation(null);
                setLocationStatus(err.code === 1 ? "denied" : "error");
                const msg =
                  err.code === 1
                    ? "Location denied. Click the lock/location icon in the address bar and allow location, then try again."
                    : err.code === 2
                      ? "Location unavailable. Turn on device location (GPS/Wi‑Fi) and try again."
                      : err.code === 3
                        ? "Location timed out. Check that location is enabled and try again."
                        : "Could not get location. Use the app on https or localhost and allow location.";
                setLocationError(msg);
              },
              opts
            );
          }}
          disabled={locationStatus === "getting"}
          className="min-h-[44px] px-3 py-2 rounded-lg bg-[#1a1a1a] border border-[var(--border)] text-sm disabled:opacity-60"
        >
          {locationStatus === "getting"
            ? "Getting location…"
            : locationStatus === "ok"
              ? "✓ Location set"
              : "Use my location"}
        </button>
        {locationStatus === "ok" && userLocation && (
          <p className="text-xs text-[var(--accent)]">
            Route will start from your location ({userLocation.lat.toFixed(4)}°, {userLocation.lon.toFixed(4)}°)
          </p>
        )}
        {(locationStatus === "denied" || locationStatus === "error") && locationError && (
          <p className="text-xs text-amber-500">{locationError}</p>
        )}
        <button
          type="button"
          onClick={() => setShowBarrierReport(true)}
          disabled={loading}
          className="min-h-[48px] px-4 py-2 rounded-lg border-2 border-[var(--warn)] text-[var(--warn)] hover:bg-[var(--warn)] hover:text-black transition-colors focus:outline-none focus:border-[var(--accent)]"
        >
          Report a barrier
        </button>
        {showBarrierReport && (
          <BarrierReport
            onReport={handleReportBarrier}
            onCancel={() => {
              setShowBarrierReport(false);
              setMapLongPressLocation(null);
            }}
            location={mapLongPressLocation}
            disabled={loading}
          />
        )}
      </aside>
      <section className="flex-1 min-h-[50vh] lg:min-h-screen p-4">
        <MapView
          routeGeoJSON={routeGeometry}
          barriers={barriers}
          accessibilityFeatures={accessibilityFeatures}
          userLocation={userLocation}
          destination={destinationPoint ? { ...destinationPoint, name: routeDestinationLabel ?? undefined } : null}
          onLongPress={() => {
            setShowBarrierReport(true);
            setMapLongPressLocation(null);
          }}
        />
      </section>
    </main>
  );
}
