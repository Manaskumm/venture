"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Activity } from "@/context/TripContext";
import { Compass, ExternalLink, LocateFixed, MapPin } from "lucide-react";

interface TripMapProps {
  destination: string;
  mapQuery: string;
  activities: Activity[];
  focusedQuery: string | null;
  onSelectActivity?: (locationQuery: string) => void;
}

type Coordinate = { lat: number; lng: number };

const geocodeCache = new Map<string, Coordinate>();

async function geocodeQuery(query: string): Promise<Coordinate | null> {
  const normalized = query.trim();
  if (!normalized) return null;
  if (geocodeCache.has(normalized)) {
    return geocodeCache.get(normalized) || null;
  }

  try {
    const cachedSession = window.sessionStorage.getItem(`venture.geo.${normalized}`);
    if (cachedSession) {
      const parsed = JSON.parse(cachedSession) as Coordinate;
      geocodeCache.set(normalized, parsed);
      return parsed;
    }
  } catch {
    // Ignore sessionStorage errors.
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(normalized)}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const results = (await res.json()) as Array<{ lat?: string; lon?: string }>;
    const first = results[0];
    if (first?.lat && first?.lon) {
      const coord = { lat: Number(first.lat), lng: Number(first.lon) };
      if (Number.isFinite(coord.lat) && Number.isFinite(coord.lng)) {
        geocodeCache.set(normalized, coord);
        try {
          window.sessionStorage.setItem(`venture.geo.${normalized}`, JSON.stringify(coord));
        } catch {
          // Ignore storage errors.
        }
        return coord;
      }
    }
  } catch {
    // Network / offline fallback handled by caller.
  }
  return null;
}

export function TripMap({
  destination,
  mapQuery,
  activities,
  focusedQuery,
  onSelectActivity,
}: TripMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerGroupRef = useRef<import("leaflet").LayerGroup | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const [coordsByKey, setCoordsByKey] = useState<Record<string, Coordinate>>({});
  const [mapReady, setMapReady] = useState(false);

  const displayQuery = focusedQuery || mapQuery || destination || "World";

  const resolvedPoints = useMemo(() => {
    return activities
      .map((activity, idx) => {
        const hasInline =
          typeof activity.lat === "number" &&
          typeof activity.lng === "number" &&
          Number.isFinite(activity.lat) &&
          Number.isFinite(activity.lng);

        const coord = hasInline
          ? { lat: activity.lat as number, lng: activity.lng as number }
          : coordsByKey[activity.locationQuery];

        return coord
          ? {
              index: idx + 1,
              activity,
              coord,
            }
          : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [activities, coordsByKey]);

  // Geocode any activities missing lat/lng coordinates
  useEffect(() => {
    let cancelled = false;

    async function resolveMissing() {
      const missing = activities.filter(
        (act) =>
          (typeof act.lat !== "number" || typeof act.lng !== "number") &&
          act.locationQuery &&
          !coordsByKey[act.locationQuery]
      );

      if (missing.length === 0 && (!mapQuery || coordsByKey[mapQuery])) return;

      const updates: Record<string, Coordinate> = {};
      if (mapQuery && !coordsByKey[mapQuery]) {
        const destCoord = await geocodeQuery(mapQuery);
        if (destCoord) updates[mapQuery] = destCoord;
      }

      for (const act of missing.slice(0, 6)) {
        if (cancelled) return;
        const coord =
          (await geocodeQuery(act.locationQuery)) ||
          (await geocodeQuery(`${act.name}, ${destination}`));
        if (coord) {
          updates[act.locationQuery] = coord;
        }
      }

      if (!cancelled && Object.keys(updates).length > 0) {
        setCoordsByKey((prev) => ({ ...prev, ...updates }));
      }
    }

    resolveMissing();
    return () => {
      cancelled = true;
    };
  }, [activities, destination, mapQuery, coordsByKey]);

  // Initialize Leaflet map once
  useEffect(() => {
    let mounted = true;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!mounted || !containerRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: [20, 0],
        zoom: 2,
        zoomControl: false,
        attributionControl: true,
      });

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      L.control.zoom({ position: "topright" }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
      setMapReady(true);
    }

    initMap();

    return () => {
      mounted = false;
      mapRef.current?.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update markers & polyline when day activities or focus change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !group || !L) return;

    group.clearLayers();

    if (resolvedPoints.length === 0) {
      const fallbackCenter = coordsByKey[mapQuery];
      if (fallbackCenter) {
        map.setView([fallbackCenter.lat, fallbackCenter.lng], 11, { animate: true });
      }
      return;
    }

    const latLngs: [number, number][] = resolvedPoints.map((p) => [p.coord.lat, p.coord.lng]);

    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: "#3b82f6",
        weight: 2.5,
        opacity: 0.7,
        dashArray: "6 8",
      }).addTo(group);
    }

    let focusedCoord: Coordinate | null = null;

    resolvedPoints.forEach(({ index, activity, coord }) => {
      const isFocused = focusedQuery === activity.locationQuery;
      if (isFocused) focusedCoord = coord;

      const icon = L.divIcon({
        className: "venture-map-pin-wrapper",
        html: `<div class="venture-map-pin ${isFocused ? "is-focused" : ""}">${index}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([coord.lat, coord.lng], { icon }).addTo(group);
      const tooltip = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = activity.name;
      const detail = document.createElement("div");
      detail.textContent = `${activity.time} · ${activity.type.toUpperCase()}`;
      tooltip.append(title, detail);
      marker.bindTooltip(
        tooltip,
        {
          direction: "top",
          offset: [0, -12],
          className: "venture-map-tooltip",
        }
      );

      marker.on("click", () => {
        onSelectActivity?.(activity.locationQuery);
      });
    });

    if (focusedCoord) {
      map.flyTo([(focusedCoord as Coordinate).lat, (focusedCoord as Coordinate).lng], 14, {
        duration: 0.8,
      });
    } else if (latLngs.length === 1) {
      map.flyTo(latLngs[0], 13, { duration: 0.8 });
    } else {
      const bounds = L.latLngBounds(latLngs);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13, animate: true });
    }
  }, [mapReady, resolvedPoints, focusedQuery, coordsByKey, mapQuery, onSelectActivity]);

  const handleFitBounds = () => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || resolvedPoints.length === 0) return;
    onSelectActivity?.("");
    if (resolvedPoints.length === 1) {
      map.flyTo([resolvedPoints[0].coord.lat, resolvedPoints[0].coord.lng], 13, { duration: 0.6 });
      return;
    }
    const bounds = L.latLngBounds(resolvedPoints.map((p) => [p.coord.lat, p.coord.lng]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13, animate: true });
  };

  return (
    <div className="relative h-full w-full min-h-[340px] bg-[#0B0D10] overflow-hidden rounded-2xl">
      <div ref={containerRef} className="h-full w-full z-0" />

      {/* Top-left destination / stop indicator */}
      <div className="pointer-events-none absolute left-3.5 top-3.5 z-[400] flex max-w-[calc(100%-5rem)] sm:max-w-[280px] items-center gap-2 rounded-xl border border-white/10 bg-[#13161C]/90 px-3 py-1.5 backdrop-blur-md shadow-lg">
        <MapPin className="h-3.5 w-3.5 text-[#E5C9A0] shrink-0" />
        <span className="truncate text-xs font-medium text-white">
          {displayQuery}
        </span>
      </div>

      {/* Bottom action bar */}
      <div className="absolute bottom-3.5 left-3.5 right-3.5 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#13161C]/90 px-3 py-1.5 text-xs font-medium text-zinc-300 backdrop-blur-md shadow-lg">
          <Compass className="h-3.5 w-3.5 text-[#E5C9A0]" />
          <span className="font-mono text-[11px] tabular-nums">
            {resolvedPoints.length} stop{resolvedPoints.length === 1 ? "" : "s"} mapped
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {resolvedPoints.length > 0 && (
            <button
              type="button"
              onClick={handleFitBounds}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#13161C]/92 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md shadow-lg transition hover:border-white/25 hover:bg-[#191e27]"
            >
              <LocateFixed className="h-3.5 w-3.5 text-[#E5C9A0]" />
              Fit route
            </button>
          )}
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#13161C]/92 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md shadow-lg transition hover:border-white/25 hover:bg-[#191e27]"
          >
            Open Maps
            <ExternalLink className="h-3 w-3 text-zinc-400" />
          </a>
        </div>
      </div>
    </div>
  );
}
