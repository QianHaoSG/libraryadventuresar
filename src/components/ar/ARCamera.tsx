import { useEffect, useRef, useState } from "react";

export type CamState = "idle" | "starting" | "live" | "denied" | "unsupported";

type Props = {
  /** Camera only starts when this is true — never on page load. */
  active: boolean;
  facing: "environment" | "user";
  torch: boolean;
  onState?: (s: CamState) => void;
};

/**
 * Reusable camera feed. Nothing is requested until `active` flips to true,
 * so a denied permission can never block the rest of the app.
 */
export function ARCamera({ active, facing, torch, onState }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CamState>("idle");

  useEffect(() => {
    onState?.(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    let cancelled = false;

    const stop = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };

    const start = async () => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setState("unsupported");
        return;
      }
      setState("starting");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setState("live");
      } catch {
        if (!cancelled) setState("denied");
      }
    };

    if (active) void start();
    else {
      stop();
      setState("idle");
    }

    return () => {
      cancelled = true;
      stop();
    };
  }, [active, facing]);

  /* Flashlight, where the device exposes a torch capability. */
  useEffect(() => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const caps = track.getCapabilities?.() as { torch?: boolean } | undefined;
    if (!caps?.torch) return;
    void track
      .applyConstraints({ advanced: [{ torch } as unknown as MediaTrackConstraintSet] })
      .catch(() => undefined);
  }, [torch, state]);

  return (
    <video
      ref={videoRef}
      playsInline
      muted
      autoPlay
      aria-label="Live augmented reality camera view of your library surroundings"
      className="absolute inset-0 h-full w-full bg-background object-cover transition-opacity duration-500"
      style={{ opacity: state === "live" ? 1 : 0, aspectRatio: "auto" }}
    />
  );
}
