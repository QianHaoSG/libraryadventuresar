import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Camera, FlashlightIcon, HelpCircle, MapPin, RefreshCw, ScanLine, Sparkles } from "lucide-react";
import { ARCamera, type CamState } from "@/components/ar/ARCamera";
import { ARWorldNodes } from "@/components/ar/ARWorldNodes";
import { CameraHelpModal } from "@/components/ar/CameraHelpModal";
import { VirtualLibraryViewer } from "@/components/ar/VirtualLibraryViewer";
import { BookScanner } from "@/components/ar/BookScanner";
import { useGeo } from "@/hooks/useGeo";
import { useLibrary } from "@/hooks/useLibrary";
import { LOW_ACCURACY_THRESHOLD } from "@/lib/geo";
import { useAnnouncer } from "@/hooks/useAnnouncer";
import { useAudio } from "@/hooks/useAudio";
import { cn } from "@/lib/utils";

/** Dedicated full-screen AR scanner, opened only on an explicit user tap. */
export function ARScannerView({ onClose }: { onClose: () => void }) {
  const { requestHeadingPermission, accuracy, status, manual } = useGeo();
  const { currentLibrary } = useLibrary();
  const { announce } = useAnnouncer();
  const { play } = useAudio();
  const [started, setStarted] = useState(false);
  const [calibrated, setCalibrated] = useState(false);
  const [camState, setCamState] = useState<CamState>("idle");
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [torch, setTorch] = useState(false);
  const [help, setHelp] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const failed = camState === "denied" || camState === "unsupported";

  const lowAccuracy = !manual && accuracy != null && accuracy > LOW_ACCURACY_THRESHOLD;
  const locked = manual || (status === "ready" && !lowAccuracy);
  const locationStatus =
    status === "denied" || status === "unsupported"
      ? "Location unavailable"
      : lowAccuracy
        ? "Low accuracy"
        : locked
          ? "Location locked"
          : "Locating…";

  const beginScan = async () => {
    await requestHeadingPermission();
    setStarted(true);
    play("click");
    announce("AR scanner starting. Calibrate your compass.");
  };

  /** Tear the camera down first, then animate back to the map. */
  const exit = useCallback(() => {
    if (leaving) return;
    setLeaving(true);
    setTorch(false);
    setStarted(false); // unmounts ARCamera → every media track is stopped
    announce("Camera closed. Returning to the map.");
    window.setTimeout(onClose, 200);
  }, [leaving, onClose, announce]);

  // Escape key mirrors the hardware back button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exit]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-[60] overflow-hidden bg-background",
        leaving ? "animate-view-out" : "animate-view-in",
      )}
    >
      {started && !failed && <ARCamera active facing={facing} torch={torch} onState={setCamState} />}
      {(!started || failed) && !leaving && <VirtualLibraryViewer />}

      {/* readability scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/70 via-transparent to-background/80" />

      {/* Top bar — persistent exit is always the first thing on screen */}
      <div className="absolute inset-x-0 top-0 z-50 flex items-start justify-between gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button
          onClick={exit}
          className="pointer-events-auto flex shrink-0 items-center gap-1.5 rounded-full bg-black/70 px-4 py-2.5 text-xs font-bold text-white shadow-lg ring-1 ring-white/40 backdrop-blur-md transition-transform active:scale-95"
          aria-label="Exit camera and return to the map"
        >
          <ArrowLeft className="h-4 w-4" /> Exit camera
        </button>
        <div className="rounded-2xl bg-black/40 px-3 py-2 text-right backdrop-blur-md">
          <p className="text-[10px] tracking-[0.2em] text-white/70 uppercase">AR Scanner</p>
          <p className="gold-text text-sm font-semibold">
            {failed ? "Virtual library mode" : started ? "Tracking" : "Standing by"}
          </p>
        </div>
      </div>

      {/* Small AR location HUD — reads the shared GPS/library state only. */}
      <div className="pointer-events-none absolute inset-x-0 top-[4.75rem] z-40 flex justify-center px-3">
        <div className="animate-rise-in flex max-w-[92%] items-center gap-2 rounded-full border border-primary/30 bg-black/55 px-3 py-1.5 backdrop-blur-md">
          <span className="relative grid h-4 w-4 shrink-0 place-items-center">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            {locked && (
              <span className="absolute inset-0 animate-ping rounded-full bg-primary/25" aria-hidden />
            )}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="gold-text truncate text-[10px] font-bold tracking-[0.18em] uppercase">
              {currentLibrary?.name ?? "Unknown location"}
            </p>
            <p className="truncate text-[9px] text-white/70">
              {currentLibrary?.shortName ?? "Singapore"} · {locationStatus}
              {accuracy != null && ` • GPS ±${Math.round(accuracy)}m`}
            </p>
          </div>
        </div>
      </div>

      {/* Targeting reticle + frame */}
      {started && !failed && calibrated && (
        <>
          <div className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute top-1/2 left-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-black/40 backdrop-blur-[1px]">
              {["top-0 left-0 border-t-2 border-l-2", "top-0 right-0 border-t-2 border-r-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map(
                (pos) => (
                  <span key={pos} className={cn("absolute h-8 w-8 rounded-sm border-primary", pos)} />
                ),
              )}
              <span className="absolute top-1/2 left-1/2 h-px w-10 -translate-x-1/2 bg-primary" />
              <span className="absolute top-1/2 left-1/2 h-10 w-px -translate-y-1/2 bg-primary" />
            </div>
          </div>
          <ARWorldNodes />
        </>
      )}

      {/* Calibration overlay */}
      {started && !failed && !calibrated && (
        <div className="absolute inset-0 z-20 grid place-items-center px-8 text-center">
          <div className="animate-rise-in max-w-sm rounded-3xl bg-black/60 px-6 py-8 backdrop-blur-md">
            <Sparkles className="mx-auto h-6 w-6 animate-pulse text-primary" />
            <p className="font-display gold-text mt-3 text-xl">Calibrate your compass</p>
            <p className="mt-2 text-sm text-white/80">
              Move your phone slowly in a figure-8 pattern to align the gyro and compass before objects
              are placed.
            </p>
            <div className="mx-auto mt-4 h-12 w-24 rounded-full border border-primary/40">
              <span className="block h-full w-full animate-[figure-eight_2.4s_ease-in-out_infinite] rounded-full" style={{ background: "radial-gradient(circle at 20% 50%, var(--gold-soft), transparent 60%)" }} />
            </div>
            <button
              onClick={() => {
                setCalibrated(true);
                announce("Calibration complete. AR objects placed.");
              }}
              className="gold-fill mt-5 rounded-full px-6 py-2.5 text-sm font-semibold active:scale-95"
            >
              Done calibrating
            </button>
          </div>
        </div>
      )}

      {/* Start / denied states */}
      {(!started || failed) && !leaving && (
        <div className="absolute inset-0 z-20 grid place-items-center px-8 text-center">
          <div className="animate-rise-in max-w-sm rounded-3xl bg-background/85 px-6 py-8 backdrop-blur-md">
            <p className="font-display gold-text text-2xl">
              {failed ? "Camera unavailable" : "Enter the AR portal"}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              {failed
                ? "No camera access, so you are exploring the virtual library hall instead. Everything else keeps working."
                : "The camera only opens when you ask it to. Grant access to layer the magic over your library."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {!failed ? (
                <button
                  onClick={() => void beginScan()}
                  className="gold-fill animate-pulse-glow flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold active:scale-95"
                >
                  <Camera className="h-4 w-4" /> Start AR Scan
                </button>
              ) : (
                <button
                  onClick={() => {
                    setCamState("idle");
                    setStarted(true);
                  }}
                  className="gold-fill flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold active:scale-95"
                >
                  <RefreshCw className="h-4 w-4" /> Try camera again
                </button>
              )}
              <button
                onClick={() => setHelp(true)}
                className="glass-strong flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold active:scale-95"
              >
                <HelpCircle className="h-4 w-4 text-primary" /> How to unblock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom controls */}
      <div className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-center gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}
          disabled={!started || failed}
          className="grid h-12 w-12 place-items-center rounded-full bg-black/50 backdrop-blur-md active:scale-95 disabled:opacity-40"
          aria-label="Flip camera"
        >
          <RefreshCw className="h-5 w-5 text-primary" />
        </button>
        <button
          onClick={() => setScanning(true)}
          className="gold-fill flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold shadow-[var(--glow-gold)] active:scale-95"
        >
          <ScanLine className="h-4 w-4" /> Scan marker
        </button>
        <button
          onClick={() => setTorch((t) => !t)}
          disabled={!started || failed}
          className={cn(
            "grid h-12 w-12 place-items-center rounded-full backdrop-blur-md active:scale-95 disabled:opacity-40",
            torch ? "gold-fill" : "bg-black/50 text-primary",
          )}
          aria-label="Toggle flashlight"
          aria-pressed={torch}
        >
          <FlashlightIcon className="h-5 w-5" />
        </button>
      </div>

      {scanning && <BookScanner onClose={() => setScanning(false)} />}
      {help && <CameraHelpModal onClose={() => setHelp(false)} />}
    </div>
  );
}
