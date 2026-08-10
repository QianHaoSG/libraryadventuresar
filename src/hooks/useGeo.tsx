import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { smoothPosition, smoothHeading, type LatLng } from "@/lib/geo";
import { readSlot, writeSlot } from "@/lib/game/storage";

export type GeoStatus = "idle" | "locating" | "ready" | "denied" | "unsupported";

type GeoValue = {
  status: GeoStatus;
  /** Smoothed position used by gameplay + the map marker. */
  position: LatLng | null;
  /** Latest raw fix, unsmoothed. */
  raw: LatLng | null;
  accuracy: number | null;
  /** Compass heading in degrees, when the device exposes one. */
  heading: number | null;
  /** True while a manual (tapped) location overrides GPS. */
  manual: boolean;
  setManualPosition: (p: LatLng | null) => void;
  /** Battery saver: coarse fixes, slower updates. */
  batterySaver: boolean;
  setBatterySaver: (v: boolean) => void;
  retry: () => void;
  /** Ask iOS Safari for motion/compass permission. */
  requestHeadingPermission: () => Promise<boolean>;
};

const GeoContext = createContext<GeoValue | null>(null);

type PersistedGeo = { batterySaver: boolean; manual: LatLng | null };

export function GeoProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<GeoStatus>("idle");
  const [raw, setRaw] = useState<LatLng | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [smoothed, setSmoothed] = useState<LatLng | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [manualPos, setManualPos] = useState<LatLng | null>(null);
  const [batterySaver, setBatterySaverState] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const smoothRef = useRef<LatLng | null>(null);

  /* ---------------------------- persistence ---------------------------- */
  useEffect(() => {
    const saved = readSlot<PersistedGeo>("geo", { batterySaver: false, manual: null });
    setBatterySaverState(saved.batterySaver);
    setManualPos(saved.manual ?? null);
  }, []);

  const persist = useCallback((next: Partial<PersistedGeo>) => {
    const saved = readSlot<PersistedGeo>("geo", { batterySaver: false, manual: null });
    writeSlot("geo", { ...saved, ...next });
  }, []);

  const setBatterySaver = useCallback(
    (v: boolean) => {
      setBatterySaverState(v);
      persist({ batterySaver: v });
    },
    [persist],
  );

  const setManualPosition = useCallback(
    (p: LatLng | null) => {
      setManualPos(p);
      persist({ manual: p });
    },
    [persist],
  );

  /* --------------------------- geolocation ----------------------------- */
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unsupported");
      return;
    }
    setStatus("locating");
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const next = { lat: p.coords.latitude, lng: p.coords.longitude };
        const acc = p.coords.accuracy ?? 999;
        setStatus("ready");
        setRaw(next);
        setAccuracy(acc);
        const blended = smoothPosition(smoothRef.current, next, acc);
        smoothRef.current = blended;
        setSmoothed(blended);
        if (typeof p.coords.heading === "number" && !Number.isNaN(p.coords.heading)) {
          setHeading((h) => smoothHeading(h, p.coords.heading as number));
        }

      },
      () => setStatus("denied"),
      {
        enableHighAccuracy: !batterySaver,
        maximumAge: batterySaver ? 30000 : 5000,
        timeout: 20000,
      },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [batterySaver, attempt]);

  /* ------------------------------ compass ------------------------------ */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOrient = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const webkit = e.webkitCompassHeading;
      if (typeof webkit === "number" && !Number.isNaN(webkit)) {
        setHeading((h) => smoothHeading(h, webkit));
      } else if (typeof e.alpha === "number") {
        const deg = (360 - e.alpha) % 360;
        setHeading((h) => smoothHeading(h, deg));
      }
    };

    window.addEventListener("deviceorientationabsolute", onOrient as EventListener);
    window.addEventListener("deviceorientation", onOrient as EventListener);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onOrient as EventListener);
      window.removeEventListener("deviceorientation", onOrient as EventListener);
    };
  }, []);

  const requestHeadingPermission = useCallback(async () => {
    type Requestable = { requestPermission?: () => Promise<"granted" | "denied"> };
    const dev = (typeof window !== "undefined"
      ? (window.DeviceOrientationEvent as unknown as Requestable | undefined)
      : undefined);
    if (!dev?.requestPermission) return true; // no gate on this platform
    try {
      return (await dev.requestPermission()) === "granted";
    } catch {
      return false;
    }
  }, []);

  const retry = useCallback(() => {
    smoothRef.current = null;
    setSmoothed(null);
    setStatus("locating");
    setAttempt((a) => a + 1);
  }, []);

  const value = useMemo<GeoValue>(
    () => ({
      status: manualPos ? "ready" : status,
      position: manualPos ?? smoothed,
      raw,
      accuracy: manualPos ? 5 : accuracy,
      heading,
      manual: !!manualPos,
      setManualPosition,
      batterySaver,
      setBatterySaver,
      retry,
      requestHeadingPermission,
    }),
    [
      manualPos,
      status,
      smoothed,
      raw,
      accuracy,
      heading,
      setManualPosition,
      batterySaver,
      setBatterySaver,
      retry,
      requestHeadingPermission,
    ],
  );

  return <GeoContext.Provider value={value}>{children}</GeoContext.Provider>;
}

export function useGeo(): GeoValue {
  const ctx = useContext(GeoContext);
  if (!ctx) throw new Error("useGeo must be used inside GeoProvider");
  return ctx;
}
