import { useEffect, useRef } from "react";
import L from "leaflet";
import type { LatLng } from "@/lib/geo";
import { LIBRARY_DEFS } from "@/lib/libraries";

type Props = {
  position: LatLng | null;
  accuracy: number | null;
  heading: number | null;
  /** Discovery radius drawn around the player, in metres. */
  radius: number;
  /** Bump this number to snap the camera back to the player. */
  recenterNonce: number;
  /** Map rotation in degrees (applied to the tile+marker surface). */
  bearing: number;
  /** True while the player is picking their location manually. */
  pickingLocation: boolean;
  onPick: (p: LatLng) => void;
  onSelectLibrary: (id: string) => void;
  activeLibraryId: string | null;
};

const FALLBACK: LatLng = { lat: 1.3521, lng: 103.8198 }; // Singapore

function avatarIcon(heading: number | null) {
  return L.divIcon({
    className: "",
    iconSize: [46, 46],
    iconAnchor: [23, 23],
    html: `
      <div class="player-marker">
        <span class="player-marker__pulse"></span>
        <span class="player-marker__cone" style="transform: rotate(${heading ?? 0}deg)"></span>
        <span class="player-marker__dot"></span>
      </div>`,
  });
}

function poiIcon(active: boolean, hasQuest: boolean) {
  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div class="poi-marker${active ? " poi-marker--active" : ""}">
      <span class="poi-marker__glyph">${hasQuest ? "!" : "\u2726"}</span>
    </div>`,
  });
}

export default function ExplorationMap({
  position,
  accuracy,
  heading,
  radius,
  recenterNonce,
  bearing,
  pickingLocation,
  onPick,
  onSelectLibrary,
  activeLibraryId,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const playerRef = useRef<L.Marker | null>(null);
  const accuracyRef = useRef<L.Circle | null>(null);
  const radiusRef = useRef<L.Circle | null>(null);
  const poisRef = useRef<Record<string, L.Marker>>({});
  const pickRef = useRef(pickingLocation);
  pickRef.current = pickingLocation;

  /* ------------------------------ bootstrap ----------------------------- */
  useEffect(() => {
    if (!hostRef.current || mapRef.current) return;
    const map = L.map(hostRef.current, {
      center: position ?? FALLBACK,
      zoom: 16,
      zoomControl: false,
      attributionControl: true,
      touchZoom: true,
      dragging: true,
      tap: true,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 20,
      subdomains: "abcd",
      attribution: "&copy; OpenStreetMap &copy; CARTO",
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (pickRef.current) onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    LIBRARY_DEFS.forEach((def) => {
      const marker = L.marker([def.coords.lat, def.coords.lng], {
        icon: poiIcon(false, false),
        title: def.name,
        alt: def.name,
      })
        .addTo(map)
        .on("click", () => onSelectLibrary(def.id));
      poisRef.current[def.id] = marker;
    });

    setTimeout(() => map.invalidateSize(), 120);

    return () => {
      map.remove();
      mapRef.current = null;
      poisRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------------------------- player + circles -------------------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !position) return;
    const latlng: L.LatLngExpression = [position.lat, position.lng];

    if (!playerRef.current) {
      playerRef.current = L.marker(latlng, {
        icon: avatarIcon(heading),
        zIndexOffset: 1000,
        interactive: false,
        alt: "Your position",
      }).addTo(map);
      map.setView(latlng, 17, { animate: true });
    } else {
      playerRef.current.setLatLng(latlng);
      playerRef.current.setIcon(avatarIcon(heading));
    }

    if (!radiusRef.current) {
      radiusRef.current = L.circle(latlng, {
        radius,
        color: "#e8c97a",
        weight: 1.5,
        fillColor: "#e8c97a",
        fillOpacity: 0.08,
        interactive: false,
      }).addTo(map);
    } else {
      radiusRef.current.setLatLng(latlng).setRadius(radius);
    }

    const acc = accuracy ?? 0;
    if (!accuracyRef.current) {
      accuracyRef.current = L.circle(latlng, {
        radius: acc,
        color: "#7fd1a6",
        weight: 1,
        opacity: 0.5,
        fillColor: "#7fd1a6",
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);
    } else {
      accuracyRef.current.setLatLng(latlng).setRadius(acc);
    }
  }, [position, heading, accuracy, radius]);

  /* ------------------------------ recenter ------------------------------ */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !position || recenterNonce === 0) return;
    map.flyTo([position.lat, position.lng], Math.max(map.getZoom(), 17), { duration: 0.8 });
  }, [recenterNonce, position]);

  /* ---------------------------- active POI ------------------------------ */
  useEffect(() => {
    Object.entries(poisRef.current).forEach(([id, marker]) => {
      marker.setIcon(poiIcon(id === activeLibraryId, false));
    });
  }, [activeLibraryId]);

  /* ---------------------------- rotation -------------------------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const container = map.getContainer();
    container.style.transformOrigin = "50% 50%";
    container.style.transform = `rotate(${bearing}deg) scale(${bearing === 0 ? 1 : 1.45})`;
    container.style.transition = "transform 300ms ease-out";
  }, [bearing]);

  return (
    <div
      ref={hostRef}
      className="absolute inset-0 h-full w-full"
      style={{ cursor: pickingLocation ? "crosshair" : undefined }}
    />
  );
}
