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

/** Blip distance from centre, as a % of the radar's own size (so it scales). */
const RADIUS_PCT = 40;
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
          x: Math.sin(angle) * clamped * RADIUS_PCT,
          y: -Math.cos(angle) * clamped * RADIUS_PCT,
        };
      });
  }, [position, heading]);

  const nearest = blips[0];
  const locating = geoStatus === "locating" || geoStatus === "idle";
  const unavailable = geoStatus === "denied" || geoStatus === "unsupported";

  return (
    <div className="pointer-events-auto flex w-[68px] shrink-0 flex-col items-center gap-1 sm:w-24">
      <div
        className="@container relative aspect-square w-full overflow-hidden rounded-full border border-primary/30"
        style={{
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
        <span className="absolute left-1/2 top-0.5 -translate-x-1/2 text-[8px] font-bold tracking-widest text-primary/70">
          N
        </span>

        {!unavailable &&
          blips.map((b) => (
            <span
              key={b.id}
              title={b.name}
              className={cn(
                "absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2",
                b.inside ? "animate-pulse-glow bg-primary" : "bg-primary/50",
              )}
              style={{ transform: `translate(calc(-50% + ${b.x}cqw), calc(-50% + ${b.y}cqw))` }}
            />
          ))}

        {/* the player */}
        <span className="absolute left-1/2 top-1/2 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center sm:h-6 sm:w-6">
          {unavailable ? (
            <LocateOff className="h-3.5 w-3.5 text-muted-foreground sm:h-4 sm:w-4" />
          ) : locating ? (
            <LocateFixed className="h-3.5 w-3.5 animate-pulse text-primary sm:h-4 sm:w-4" />
          ) : (
            <Navigation
              className="h-3.5 w-3.5 text-primary drop-shadow sm:h-4 sm:w-4"
              style={{
                transform: nearest ? `rotate(${(Math.atan2(nearest.x, -nearest.y) * 180) / Math.PI}deg)` : undefined,
                transition: "transform 400ms ease-out",
              }}
              fill="currentColor"
            />
          )}
        </span>
      </div>

      <p className="w-full truncate text-center text-[9px] leading-tight tracking-wide text-muted-foreground">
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

