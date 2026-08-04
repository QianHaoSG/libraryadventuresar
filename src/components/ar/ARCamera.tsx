import { useEffect, useRef, useState } from "react";

type CamState = "idle" | "starting" | "live" | "denied" | "unsupported";

export function ARCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CamState>("idle");

  const start = async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setState("live");
    } catch {
      setState("denied");
    }
  };

  useEffect(() => {
    void start();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden bg-background">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-label="Live augmented reality camera view of your library surroundings"
        className={`h-full w-full object-cover transition-opacity duration-700 ${
          state === "live" ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Magical world overlay on top of the feed */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 80% at 50% 20%, transparent 30%, oklch(0.15 0.03 58 / 55%) 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-40"
          style={{ background: "linear-gradient(oklch(0.15 0.03 58 / 78%), transparent)" }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-56"
          style={{ background: "linear-gradient(transparent, oklch(0.15 0.03 58 / 82%))" }}
        />
        <Motes />
      </div>

      {state !== "live" && (
        <div className="absolute inset-0 grid place-items-center px-8 text-center">
          <div className="animate-rise-in glass-strong max-w-sm rounded-3xl px-6 py-8">
            <p className="font-display gold-text text-2xl">Libraries Adventure</p>
            {state === "starting" || state === "idle" ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Opening the portal… allow camera access to enter the adventure world.
              </p>
            ) : state === "unsupported" ? (
              <p className="mt-3 text-sm text-muted-foreground">
                This device cannot open the AR portal. The realm is shown in spirit form instead.
              </p>
            ) : (
              <>
                <p className="mt-3 text-sm text-muted-foreground">
                  The portal stayed shut. Grant camera permission to see the magic layered over your
                  library.
                </p>
                <button
                  onClick={() => void start()}
                  className="gold-fill animate-pulse-glow mt-5 rounded-full px-6 py-2.5 text-sm font-semibold tracking-wide"
                >
                  Reopen Portal
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Motes() {
  const motes = Array.from({ length: 14 }, (_, i) => i);
  return (
    <div className="absolute inset-0 overflow-hidden">
      {motes.map((i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${(i * 37) % 100}%`,
            bottom: "-10px",
            width: `${4 + (i % 3) * 3}px`,
            height: `${4 + (i % 3) * 3}px`,
            background: "var(--gold-soft)",
            filter: "blur(1px)",
            opacity: 0.7,
            animation: `drift-up ${7 + (i % 5)}s linear ${i * 0.7}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
