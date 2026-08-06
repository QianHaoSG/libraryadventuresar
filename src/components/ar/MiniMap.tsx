import { useEffect, useMemo, useState } from "react";
import { Navigation, LocateFixed, LocateOff } from "lucide-react";
import { useLibrary } from "@/hooks/useLibrary";
import { sortedByDistance } from "@/lib/libraries";
import { cn } from "@/lib/utils";

/** Great-circle bearing from a -> b, in degrees clockwise from north. */
function bearing(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return (Math.atan2(y, x) * 180) / Math.PI;
}

/** Device compass heading, when the browser exposes it. */
function useHeading() {
  const [heading, setHeading] = useState<number | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOrient = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const webkit = e.webkitCompassHeading;
      if (typeof webkit === "number" && !Number.isNaN(webkit)) {
        setHeading(webkit);
      } else if (typeof e.alpha === "number") {
        setHeading(360 - e.alpha);
      }
    };
    window.addEventListener("deviceorientationabsolute", onOrient as EventListener);
    window.addEventListener("deviceorientation", onOrient as EventListener);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onOrient as EventListener);
      window.removeEventListener("deviceorientation", onOrient as EventListener);
    };
  }, []);
  return heading;
}

const SIZE = 96; // px
const RADIUS = SIZE / 2 - 8;
/** Metres represented by the outer edge of the radar. */
const RANGE = 4000;

/** Circular GPS radar: you at the centre, nearby libraries plotted around you. */
export function MiniMap() {
  const { position, geoStatus } = useLibrary();
  const heading = useHeading();

  const blips = useMemo(() => {
    if (!position) return [];
    return sortedByDistance(position)
      .slice(0, 5)
      .map(({ def, distance, inside }) => {
        const clamped = Math.min(1, Math.log10(1 + distance) / Math.log10(1 + RANGE));
        const angle = ((bearing(position, def.coords) - (heading ?? 0)) * Math.PI) / 180;
        return {
          id: def.id,
          name: def.shortName,
          distance,
          inside,
          x: Math.sin(angle) * clamped * RADIUS,
          y: -Math.cos(angle) * clamped * RADIUS,
        };
      });
  }, [position, heading]);

  const nearest = blips[0];
  const locating = geoStatus === "locating" || geoStatus === "idle";
  const unavailable = geoStatus === "denied" || geoStatus === "unsupported";

  return (
    <div className="glass-strong animate-rise-in pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl p-2">
      <div
        className="relative overflow-hidden rounded-full border border-primary/30"
        style={{
          width: SIZE,
          height: SIZE,
          background:
            "radial-gradient(circle at 50% 50%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 72%), var(--gradient-forest)",
        }}
        role="img"
        aria-label="Mini map of nearby libraries"
      >
        {/* range rings */}
        <span className="absolute inset-[14%] rounded-full border border-primary/20" />
        <span className="absolute inset-[30%] rounded-full border border-primary/15" />

        {/* north marker */}
        <span className="absolute left-1/2 top-1 -translate-x-1/2 text-[8px] font-bold tracking-widest text-primary/70">
          N
        </span>

        {!unavailable &&
          blips.map((b) => (
            <span
              key={b.id}
              title={b.name}
              className={cn(
                "absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full",
                b.inside ? "animate-pulse-glow bg-primary" : "bg-primary/50",
              )}
              style={{ transform: `translate(calc(-50% + ${b.x}px), calc(-50% + ${b.y}px))` }}
            />
          ))}

        {/* the player */}
        <span className="absolute left-1/2 top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center">
          {unavailable ? (
            <LocateOff className="h-4 w-4 text-muted-foreground" />
          ) : locating ? (
            <LocateFixed className="h-4 w-4 animate-pulse text-primary" />
          ) : (
            <Navigation
              className="h-4 w-4 text-primary drop-shadow"
              style={{
                transform: nearest ? `rotate(${(Math.atan2(nearest.x, -nearest.y) * 180) / Math.PI}deg)` : undefined,
                transition: "transform 400ms ease-out",
              }}
              fill="currentColor"
            />
          )}
        </span>
      </div>

      <p className="max-w-[96px] truncate text-center text-[9px] tracking-wide text-muted-foreground">
        {unavailable
          ? "GPS off"
          : locating || !nearest
            ? "Locating…"
            : nearest.inside
              ? nearest.name
              : `${nearest.name} · ${nearest.distance < 1000 ? `${Math.round(nearest.distance)}m` : `${(nearest.distance / 1000).toFixed(1)}km`}`}
      </p>
    </div>
  );
}
