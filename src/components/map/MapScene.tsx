import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import {
  AlertTriangle,
  BatteryCharging,
  Camera,
  Compass,
  Crosshair,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useGeo } from "@/hooks/useGeo";
import { useLibrary } from "@/hooks/useLibrary";
import { useARView } from "@/hooks/useARView";
import { useAudio } from "@/hooks/useAudio";
import { useAnnouncer } from "@/hooks/useAnnouncer";
import { LOW_ACCURACY_THRESHOLD } from "@/lib/geo";
import { LIBRARY_DEFS } from "@/lib/libraries";
import { cn } from "@/lib/utils";

const LIBRARY_INDEX = Object.fromEntries(LIBRARY_DEFS.map((d) => [d.id, d]));

const ExplorationMap = lazy(() => import("@/components/map/ExplorationMap"));

/** Full-screen exploration map: the default home view. */
export function MapScene() {
  const { position, accuracy, heading, manual, batterySaver, setBatterySaver, setManualPosition, status } =
    useGeo();
  const { enterLibrary } = useLibrary();
  const { openAR } = useARView();
  const { muted, toggleMuted, play } = useAudio();
  const { announce } = useAnnouncer();
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [bearing, setBearing] = useState(0);
  const [picking, setPicking] = useState(false);
  const [gpsMinimised, setGpsMinimised] = useState(false);

  const lowAccuracy = !manual && accuracy != null && accuracy > LOW_ACCURACY_THRESHOLD;
  const gpsWarning = lowAccuracy || status === "denied";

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
                  play("click");
                  announce(`${def.name} selected`);
                }
              }}
              activeLibraryId={null}
            />
          </Suspense>
        </ClientOnly>
      </div>

      {/* Low accuracy warning — minimisable, but never disappears on its own. */}
      {gpsWarning && !gpsMinimised && (
        <div className="absolute inset-x-0 top-[19rem] z-20 px-3">
          <div className="animate-rise-in mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-background/85 p-3 backdrop-blur-md">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">
                {status === "denied" ? "Location unavailable" : `Low accuracy · ±${Math.round(accuracy ?? 0)}m`}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Indoor walls scatter GPS. Tap the map to place yourself manually.
              </p>
              <button
                onClick={() => setGpsMinimised(true)}
                className="mt-1.5 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase active:scale-95"
              >
                Minimise
              </button>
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

      {/* Persistent compact indicator once minimised. */}
      {gpsWarning && gpsMinimised && (
        <button
          onClick={() => setGpsMinimised(false)}
          aria-label="Show location accuracy warning"
          className="animate-rise-in absolute top-[19rem] left-3 z-20 flex items-center gap-1.5 rounded-full bg-background/85 px-3 py-1.5 backdrop-blur-md active:scale-95"
        >
          <AlertTriangle className="h-3.5 w-3.5 text-primary" />
          <span className="text-[10px] font-semibold tracking-[0.12em] text-foreground uppercase">
            {status === "denied" ? "No GPS" : `±${Math.round(accuracy ?? 0)}m`}
          </span>
        </button>
      )}

      {/* Floating actions */}
      <div className="absolute right-3 bottom-[13rem] z-40 flex flex-col gap-2.5">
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
            play("click");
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
