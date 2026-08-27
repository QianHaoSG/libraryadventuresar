import { useEffect, useRef, useState } from "react";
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

/** CARTO Basemaps key from env (VITE_CARTO_API_KEY); appended to raster tile requests. */
const CARTO_API_KEY = import.meta.env.VITE_CARTO_API_KEY as string | undefined;
const CARTO_TILE_URL = `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png${CARTO_API_KEY ? `?api_key=${CARTO_API_KEY}` : ""}`;

type DraggableLike = { _startPos: L.Point; _newPos: L.Point; _updatePosition: () => void };


function avatarIcon() {
  return L.divIcon({
    className: "",
    iconSize: [46, 46],
    iconAnchor: [23, 23],
    html: `
      <div class="player-marker">
        <span class="player-marker__pulse"></span>
        <span class="player-marker__cone" style="transform: rotate(0deg)"></span>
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
  const followRef = useRef(true);
  /** Live rotation of the map surface, read by the drag correction below. */
  const bearingRef = useRef(bearing);
  bearingRef.current = bearing;
  /** Removes the pointer listeners used to counter-rotate drags. */
  const cleanupRef = useRef<(() => void) | null>(null);
  const [mapReady, setMapReady] = useState(0);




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
    });
    mapRef.current = map;
    setMapReady((n) => n + 1);


    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 20,
      subdomains: "abcd",
      attribution: "&copy; OpenStreetMap &copy; CARTO",
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (pickRef.current) onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    // Panning by hand releases follow-mode until the user re-centres.
    map.on("dragstart", () => {
      followRef.current = false;
    });

    /**
     * The compass rotates (and scales) the map surface with CSS, but Leaflet
     * still reads raw screen deltas — so dragging felt rotated after using the
     * compass. Track the pointer ourselves and rebuild the pane position from
     * the counter-rotated gesture, so a swipe always moves the map the way it
     * looks on screen (idempotent: safe if Leaflet re-applies the position).
     */
    const draggable = (map.dragging as unknown as { _draggable?: DraggableLike })?._draggable;

    if (draggable) {
      const original = draggable._updatePosition.bind(draggable);
      let start: { x: number; y: number } | null = null;
      let current: { x: number; y: number } | null = null;

      const point = (e: Event) => {
        const t = (e as TouchEvent).touches?.[0] as Touch | undefined;
        const src = t ?? (e as PointerEvent);
        return { x: src.clientX, y: src.clientY };
      };
      const onDown = (e: Event) => {
        start = point(e);
        current = start;
      };
      const onMove = (e: Event) => {
        if (start) current = point(e);
      };
      const opts = { capture: true, passive: true } as const;
      window.addEventListener("pointerdown", onDown, opts);
      window.addEventListener("touchstart", onDown, opts);
      window.addEventListener("pointermove", onMove, opts);
      window.addEventListener("touchmove", onMove, opts);
      cleanupRef.current = () => {
        window.removeEventListener("pointerdown", onDown, true);
        window.removeEventListener("touchstart", onDown, true);
        window.removeEventListener("pointermove", onMove, true);
        window.removeEventListener("touchmove", onMove, true);
      };

      draggable._updatePosition = function patched(this: DraggableLike) {
        const deg = bearingRef.current;
        if (deg && start && current) {
          const scale = 1.45;
          const rad = (-deg * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          const dx = current.x - start.x;
          const dy = current.y - start.y;
          this._newPos = this._startPos.add(
            L.point((dx * cos - dy * sin) / scale, (dx * sin + dy * cos) / scale),
          );
        }
        original();
      };
    }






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
      cleanupRef.current?.();
      cleanupRef.current = null;
      map.remove();
      mapRef.current = null;
      poisRef.current = {};
      // Layers belong to the destroyed map — drop them so they are rebuilt.
      playerRef.current = null;
      radiusRef.current = null;
      accuracyRef.current = null;
    };


    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------------------------- player + circles -------------------------- */
  const targetRef = useRef<LatLng | null>(null);
  const animRef = useRef<LatLng | null>(null);
  const rafRef = useRef<number | null>(null);
  const radiusValRef = useRef(radius);
  const accValRef = useRef(accuracy ?? 0);
  radiusValRef.current = radius;
  accValRef.current = accuracy ?? 0;

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !position) return;
    targetRef.current = position;

    if (!playerRef.current) {
      animRef.current = position;
      playerRef.current = L.marker([position.lat, position.lng], {
        icon: avatarIcon(),
        zIndexOffset: 1000,
        interactive: false,
        alt: "Your position",
      }).addTo(map);
      map.setView([position.lat, position.lng], 17, { animate: true });
    }

    if (!radiusRef.current) {
      radiusRef.current = L.circle([position.lat, position.lng], {
        radius,
        color: "#e8c97a",
        weight: 1.5,
        fillColor: "#e8c97a",
        fillOpacity: 0.08,
        interactive: false,
      }).addTo(map);
    }

    if (!accuracyRef.current) {
      accuracyRef.current = L.circle([position.lat, position.lng], {
        radius: accuracy ?? 0,
        color: "#7fd1a6",
        weight: 1,
        opacity: 0.5,
        fillColor: "#7fd1a6",
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);
    }

    // Glide toward the newest fix instead of snapping to it each update.
    if (rafRef.current != null) return;
    const step = () => {
      const target = targetRef.current;
      const cur = animRef.current;
      if (!target || !cur) {
        rafRef.current = null;
        return;
      }
      const next = {
        lat: cur.lat + (target.lat - cur.lat) * 0.12,
        lng: cur.lng + (target.lng - cur.lng) * 0.12,
      };
      const done =
        Math.abs(target.lat - next.lat) < 1e-7 && Math.abs(target.lng - next.lng) < 1e-7;
      const p = done ? target : next;
      animRef.current = p;
      const ll: L.LatLngExpression = [p.lat, p.lng];
      playerRef.current?.setLatLng(ll);
      radiusRef.current?.setLatLng(ll).setRadius(radiusValRef.current);
      accuracyRef.current?.setLatLng(ll).setRadius(accValRef.current);
      // Keep the player in frame while following, without animated pan queues.
      if (followRef.current && !map.getBounds().pad(-0.25).contains(ll)) {
        map.setView(ll, map.getZoom(), { animate: false });
      }
      rafRef.current = done ? null : requestAnimationFrame(step);

    };
    rafRef.current = requestAnimationFrame(step);
  }, [position, radius, accuracy, mapReady]);

  useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  /* ------------------------- heading (cone only) ------------------------ */
  useEffect(() => {
    const el = playerRef.current?.getElement()?.querySelector<HTMLElement>(".player-marker__cone");
    if (el) el.style.transform = `rotate(${heading ?? 0}deg)`;
  }, [heading, position]);


  /* ------------------------------ recenter ------------------------------ */
  useEffect(() => {
    const map = mapRef.current;
    const here = animRef.current ?? targetRef.current;
    if (!map || !here || recenterNonce === 0) return;
    followRef.current = true;
    map.flyTo([here.lat, here.lng], Math.max(map.getZoom(), 17), { duration: 0.8 });
    // Only react to explicit re-centre taps, never to every GPS tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterNonce]);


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
