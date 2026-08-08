import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import {
  AlertTriangle,
  BatteryCharging,
  Camera,
  Compass,
  Crosshair,
  Flag,
  MapPin,
  Satellite,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useGeo } from "@/hooks/useGeo";
import { useLibrary } from "@/hooks/useLibrary";
import { useARView } from "@/hooks/useARView";
import { useAudio } from "@/hooks/useAudio";
import { useAnnouncer } from "@/hooks/useAnnouncer";
import { LOW_ACCURACY_THRESHOLD, signalLevel } from "@/lib/geo";
import { cn } from "@/lib/utils";

const ExplorationMap = lazy(() => import("@/components/map/ExplorationMap"));

const SIGNAL_LABEL = {
  none: "No GPS",
  weak: "Weak GPS",
  fair: "Fair GPS",
  strong: "Strong GPS",
} as const;

/** Full-screen exploration map: the default home view. */
export function MapScene() {
  const { position, accuracy, heading, manual, batterySaver, setBatterySaver, setManualPosition, status } =
    useGeo();
  const { currentLibrary, quests, daily, enterLibrary } = useLibrary();
  const { openAR } = useARView();
  const { muted, toggleMuted, play } = useAudio();
  const { announce } = useAnnouncer();
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [bearing, setBearing] = useState(0);
  const [picking, setPicking] = useState(false);

  const level = signalLevel(accuracy);
  const lowAccuracy = !manual && accuracy != null && accuracy > LOW_ACCURACY_THRESHOLD;
  const openQuests = quests.filter((q) => !daily.done.includes(q.id)).length;

  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 overflow-hidden">
        <ClientOnly fallback={<div className="h-full w-full" style={{ background: "var(--gradient-forest)" }} />}>
          <Suspense fallback={<div className="h-full w-full" style={{ background: "var(--gradient-forest)" }} />}>
            <ExplorationMap
              position={position}
              accuracy={accuracy}
              heading={heading}
              radius={120}
              recenterNonce={recenterNonce}
              bearing={bearing}
              pickingLocation={picking}
              onPick={(p) => {
                setManualPosition(p);
                setPicking(false);
                announce("Manual location set");
              }}
              onSelectLibrary={(id) => {
                const def = LIBRARY_LOOKUP(id);
                if (def) {
                  enterLibrary(def);
                  play("tap");
                  announce(`${def.name} selected`);
                }
              }}
              activeLibraryId={null}
            />
          </Suspense>
        </ClientOnly>
      </div>

      {/* Status indicators */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap justify-center gap-2 px-3 pt-[max(11.5rem,calc(env(safe-area-inset-top)+11.5rem))]">
        <Chip icon={Satellite} tone={level === "strong" ? "good" : level === "none" ? "bad" : "warn"}>
          {SIGNAL_LABEL[level]}
          {accuracy != null && ` ±${Math.round(accuracy)}m`}
        </Chip>
        <Chip icon={BatteryCharging} tone={batterySaver ? "warn" : "neutral"}>
          {batterySaver ? "Battery saver" : "Full tracking"}
        </Chip>
        <Chip icon={Flag} tone={openQuests ? "good" : "neutral"}>
          {openQuests} quest{openQuests === 1 ? "" : "s"}
        </Chip>
        <Chip icon={MapPin} tone="neutral">
          {currentLibrary?.shortName ?? "Uncharted"}
        </Chip>
      </div>

      {/* Low accuracy banner */}
      {(lowAccuracy || status === "denied") && (
        <div className="absolute inset-x-0 top-[16rem] z-20 px-3">
          <div className="animate-rise-in mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-background/85 p-3 backdrop-blur-md">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">
                {status === "denied" ? "Location unavailable" : `Low accuracy · ±${Math.round(accuracy ?? 0)}m`}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Indoor walls scatter GPS. Tap the map to place yourself manually.
              </p>
            </div>
            <button
              onClick={() => {
                setPicking((p) => !p);
                announce(picking ? "Manual placement cancelled" : "Tap the map to place your location");
              }}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold active:scale-95",
                picking ? "gold-fill" : "glass-strong",
              )}
            >
              {picking ? "Tap map…" : "Set manually"}
            </button>
          </div>
        </div>
      )}

      {/* Floating actions */}
      <div className="absolute right-3 bottom-[13rem] z-20 flex flex-col gap-2.5">
        <FabButton label="Mute or unmute sound" onClick={toggleMuted} active={!muted}>
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </FabButton>
        <FabButton
          label="Rotate map"
          onClick={() => setBearing((b) => (b + 45) % 360)}
          active={bearing !== 0}
        >
          <Compass className="h-5 w-5" style={{ transform: `rotate(${-bearing}deg)` }} />
        </FabButton>
        <FabButton
          label="Toggle battery optimisation"
          onClick={() => setBatterySaver(!batterySaver)}
          active={batterySaver}
        >
          <BatteryCharging className="h-5 w-5" />
        </FabButton>
        <FabButton
          label="Re-center map on my location"
          onClick={() => {
            setRecenterNonce((n) => n + 1);
            play("tap");
          }}
          active
        >
          <Crosshair className="h-5 w-5" />
        </FabButton>
        <button
          onClick={openAR}
          className="gold-fill flex h-14 w-14 items-center justify-center rounded-full shadow-[var(--glow-gold)] active:scale-95"
          aria-label="Open AR view and scan a marker"
        >
          <Camera className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}

function Chip({
  icon: Icon,
  tone,
  children,
}: {
  icon: typeof Satellite;
  tone: "good" | "warn" | "bad" | "neutral";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 rounded-full bg-background/80 px-2.5 py-1 text-[10px] font-semibold backdrop-blur-md drop-shadow-lg",
        tone === "good" && "text-primary",
        tone === "warn" && "text-accent-foreground",
        tone === "bad" && "text-destructive",
        tone === "neutral" && "text-muted-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {children}
    </span>
  );
}

function FabButton({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        "grid h-11 w-11 place-items-center rounded-full backdrop-blur-md transition-colors active:scale-95",
        active ? "bg-background/85 text-primary" : "bg-background/70 text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Small helper so the map can hand back a library definition by id. */
function LIBRARY_LOOKUP(id: string) {
  return LIBRARY_INDEX[id] ?? null;
}

import { LIBRARY_DEFS } from "@/lib/libraries";
const LIBRARY_INDEX = Object.fromEntries(LIBRARY_DEFS.map((d) => [d.id, d]));
