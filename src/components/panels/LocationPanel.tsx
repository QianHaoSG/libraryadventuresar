import { useMemo, useState } from "react";
import { Building2, Crosshair, Flag, Layers3, MapPin, Navigation2 } from "lucide-react";
import { useGeo } from "@/hooks/useGeo";
import { useLibrary } from "@/hooks/useLibrary";
import { sortedByDistance } from "@/lib/libraries";
import { bearingBetween, formatDistance } from "@/lib/geo";
import { useAnnouncer } from "@/hooks/useAnnouncer";
import { cn } from "@/lib/utils";

const FLOORS = ["Floor 1", "Floor 2", "Floor 3"] as const;

/** Location details, nearby POIs, quest checkpoints and floor selector. */
export function LocationPanel() {
  const { position, accuracy, manual, retry, batterySaver, setBatterySaver } = useGeo();
  const { currentLibrary, enterLibrary, quests, daily } = useLibrary();
  const { announce } = useAnnouncer();
  const [floor, setFloor] = useState<string>(FLOORS[0]);

  const nearby = useMemo(() => (position ? sortedByDistance(position).slice(0, 6) : []), [position]);
  const checkpoints = quests.filter((q) => !daily.done.includes(q.id)).slice(0, 4);

  return (
    <div className="space-y-4 pb-4">
      {/* Current location */}
      <section className="glass-panel rounded-2xl p-3.5">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: "var(--gradient-forest)" }}>
            <MapPin className="h-4 w-4 text-primary" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] tracking-[0.16em] text-muted-foreground uppercase">Current location</p>
            <p className="gold-text truncate text-sm font-semibold">
              {currentLibrary?.name ?? "Uncharted ground"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {position
                ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)} · ±${Math.round(accuracy ?? 0)}m${manual ? " · manual" : ""}`
                : "Waiting for a GPS fix…"}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={retry}
            className="glass-strong flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold active:scale-95"
          >
            <Crosshair className="h-3.5 w-3.5 text-primary" /> Refresh GPS
          </button>
          <button
            onClick={() => setBatterySaver(!batterySaver)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold active:scale-95",
              batterySaver ? "gold-fill" : "glass-strong",
            )}
          >
            <Navigation2 className="h-3.5 w-3.5" /> Battery saver {batterySaver ? "on" : "off"}
          </button>
        </div>
      </section>

      {/* Floor selector */}
      <section>
        <h3 className="mb-2 flex items-center gap-2 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          <Layers3 className="h-3.5 w-3.5 text-primary" /> Floor plan
        </h3>
        <div className="flex gap-2">
          {FLOORS.map((f) => (
            <button
              key={f}
              onClick={() => {
                setFloor(f);
                announce(`${f} selected`);
              }}
              className={cn(
                "flex-1 rounded-xl px-2 py-2 text-[11px] font-semibold active:scale-95",
                floor === f ? "gold-fill shadow-[var(--glow-gold)]" : "glass-panel text-muted-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </section>

      {/* Nearby POIs */}
      <section>
        <h3 className="mb-2 flex items-center gap-2 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          <Building2 className="h-3.5 w-3.5 text-primary" /> Nearby libraries
        </h3>
        {nearby.length === 0 ? (
          <p className="text-xs text-muted-foreground">No fix yet — nearby points appear once located.</p>
        ) : (
          <ul className="space-y-2">
            {nearby.map(({ def, distance, inside }) => (
              <li key={def.id}>
                <button
                  onClick={() => {
                    enterLibrary(def);
                    announce(`Entered ${def.name}`);
                  }}
                  className="glass-panel flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left active:scale-[0.99]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-foreground">{def.shortName}</span>
                    <span className="block truncate text-[10px] text-muted-foreground">
                      {inside ? "You are inside" : `${formatDistance(distance)} · ${Math.round(position ? bearingBetween(position, def.coords) : 0)}°`}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      inside ? "gold-fill" : "bg-muted/50 text-muted-foreground",
                    )}
                  >
                    {inside ? "Zone" : "Travel"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Quest checkpoints */}
      <section>
        <h3 className="mb-2 flex items-center gap-2 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          <Flag className="h-3.5 w-3.5 text-primary" /> Active checkpoints
        </h3>
        {checkpoints.length === 0 ? (
          <p className="text-xs text-muted-foreground">All checkpoints cleared for today.</p>
        ) : (
          <ul className="space-y-2">
            {checkpoints.map((q) => (
              <li key={q.id} className="glass-panel rounded-2xl px-3 py-2.5">
                <p className="text-xs font-semibold text-foreground">{q.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {q.description} · +{q.reward.xp} XP
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
