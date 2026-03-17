"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { MAPBOX_TOKEN, SJSU_CENTER, DEFAULT_ZOOM, getMapStyle } from "@/lib/mapbox";

type MapViewProps = {
  routeGeoJSON?: { coordinates: [number, number][] } | null;
  barriers?: Array<{ lat: number; lon: number; barrier_type?: string }>;
  /** Not drawn on map to avoid clutter; kept for future use (e.g. "show along route only") */
  accessibilityFeatures?: Array<{ lat: number; lon: number; category?: string }>;
  userLocation?: { lat: number; lon: number } | null;
  /** Single destination marker (e.g. end of route) — shown as green pin */
  destination?: { lat: number; lon: number; name?: string } | null;
  onStepClick?: (index: number) => void;
  onLongPress?: () => void;
  highlightedStepIndex?: number | null;
};

export default function MapView({
  routeGeoJSON,
  barriers,
  accessibilityFeatures: _accessibilityFeatures,
  userLocation,
  destination,
  onLongPress,
  highlightedStepIndex,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("mapbox-gl").Map | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current) return;
    let cancelled = false;
    import("mapbox-gl").then((mapboxgl) => {
      if (cancelled || !containerRef.current) return;
      mapboxgl.default.accessToken = MAPBOX_TOKEN;
      const map = new mapboxgl.default.Map({
      container: containerRef.current,
      style: getMapStyle(),
      center: [SJSU_CENTER[0], SJSU_CENTER[1]],
      zoom: DEFAULT_ZOOM,
    });
    map.addControl(new mapboxgl.default.NavigationControl(), "top-right");
      map.on("load", () => setLoaded(true));
      mapRef.current = map;
    });
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Fit bounds to route + start + destination only (keeps map neat)
  useEffect(() => {
    if (!loaded || !mapRef.current) return;
    const map = mapRef.current;
    const coords: [number, number][] = [];
    if (routeGeoJSON?.coordinates?.length) {
      routeGeoJSON.coordinates.forEach((c) => coords.push([c[0], c[1]]));
    }
    if (userLocation) coords.push([userLocation.lon, userLocation.lat]);
    if (destination) coords.push([destination.lon, destination.lat]);
    if (coords.length >= 2) {
      const lngs = coords.map((c) => c[0]);
      const lats = coords.map((c) => c[1]);
      map.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: 80, maxZoom: 18, duration: 800 }
      );
    }
  }, [loaded, routeGeoJSON, userLocation, destination]);

  // Route layer
  useEffect(() => {
    if (!loaded || !mapRef.current) return;
    const map = mapRef.current;
    const id = "route-layer";
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(id)) map.removeSource(id);
    if (routeGeoJSON?.coordinates?.length) {
      map.addSource(id, {
        type: "geojson",
        data: { type: "LineString", coordinates: routeGeoJSON.coordinates },
      });
      map.addLayer({
        id,
        type: "line",
        source: id,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#22c55e", "line-width": 5 },
      });
    }
  }, [loaded, routeGeoJSON]);

  // Barriers (red X)
  useEffect(() => {
    if (!loaded || !mapRef.current || !barriers?.length) return;
    const map = mapRef.current;
    const id = "barriers-layer";
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(id)) map.removeSource(id);
    map.addSource(id, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: barriers.map((b) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [b.lon, b.lat] },
          properties: {},
        })),
      },
    });
    map.addLayer({
      id,
      type: "circle",
      source: id,
      paint: {
        "circle-radius": 10,
        "circle-color": "#ef4444",
        "circle-stroke-width": 2,
        "circle-stroke-color": "#fff",
      },
    });
  }, [loaded, barriers]);

  // Destination marker (green pin) — one clear marker for end point
  useEffect(() => {
    if (!loaded || !mapRef.current) return;
    const map = mapRef.current;
    const id = "destination-layer";
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(id)) map.removeSource(id);
    if (destination) {
      map.addSource(id, {
        type: "geojson",
        data: {
          type: "Feature",
          geometry: { type: "Point", coordinates: [destination.lon, destination.lat] },
          properties: {},
        },
      });
      map.addLayer({
        id,
        type: "circle",
        source: id,
        paint: {
          "circle-radius": 14,
          "circle-color": "#22c55e",
          "circle-stroke-width": 3,
          "circle-stroke-color": "#fff",
        },
      });
    }
  }, [loaded, destination]);

  // User location (pulsing blue dot)
  useEffect(() => {
    if (!loaded || !mapRef.current) return;
    const map = mapRef.current;
    const id = "user-location-layer";
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(id)) map.removeSource(id);
    if (userLocation) {
      map.addSource(id, {
        type: "geojson",
        data: {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [userLocation.lon, userLocation.lat],
          },
          properties: {},
        },
      });
      map.addLayer({
        id,
        type: "circle",
        source: id,
        paint: {
          "circle-radius": 12,
          "circle-color": "#3b82f6",
          "circle-stroke-width": 3,
          "circle-stroke-color": "#fff",
        },
      });
    }
  }, [loaded, userLocation]);

  // Long-press for barrier report
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlePointerDown = useCallback(() => {
    longPressTimer.current = setTimeout(() => {
      onLongPress?.();
    }, 600);
  }, [onLongPress]);
  const handlePointerUp = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  // When no Mapbox token, show OpenStreetMap so a map is always visible
  if (!MAPBOX_TOKEN) {
    const lat = userLocation?.lat ?? SJSU_CENTER[1];
    const lon = userLocation?.lon ?? SJSU_CENTER[0];
    const bbox = `${lon - 0.008},${lat - 0.006},${lon + 0.008},${lat + 0.006}`;
    const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`;
    return (
      <div className="w-full h-full min-h-[300px] rounded-lg overflow-hidden bg-[#1a1a1a] flex flex-col">
        <iframe
          title="Campus map (OpenStreetMap)"
          src={osmUrl}
          className="w-full h-full min-h-[300px] border-0"
          allowFullScreen
        />
        <p className="text-xs text-gray-500 p-2 text-center">
          {userLocation ? "Map centered on your location." : "Campus map (OSM)."} Add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN for route overlay.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full min-h-[300px] rounded-lg overflow-hidden bg-[#1a1a1a]"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
      role="application"
      aria-label="Map showing route and accessibility features"
    />
  );
}
