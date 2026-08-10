/** Geolocation helpers: EMA smoothing, bearings, formatting. */

export type LatLng = { lat: number; lng: number };

/** Accuracy above this (metres) is treated as unreliable indoors. */
export const LOW_ACCURACY_THRESHOLD = 15;

/** Ignore jitter smaller than this (metres) so the marker stops twitching. */
export const DEADBAND_METRES = 3;

/** Shortest signed angular difference a -> b, in degrees (-180..180). */
export function angleDelta(a: number, b: number) {
  return ((((b - a) % 360) + 540) % 360) - 180;
}

/** Low-pass a compass heading so the cone glides instead of snapping. */
export function smoothHeading(prev: number | null, next: number, alpha = 0.2) {
  if (prev == null || Number.isNaN(prev)) return next;
  const d = angleDelta(prev, next);
  if (Math.abs(d) < 1.5) return prev; // deadband against compass noise
  if (Math.abs(d) > 90) return next; // real turn: snap
  return (prev + d * alpha + 360) % 360;
}


/** Exponential moving average weight for a new fix (0..1). */
export function emaAlpha(accuracy: number) {
  // Confident fixes move the marker fast, fuzzy fixes barely nudge it.
  if (accuracy <= 8) return 0.55;
  if (accuracy <= 20) return 0.3;
  if (accuracy <= 50) return 0.15;
  return 0.08;
}

export function metresBetween(a: LatLng, b: LatLng) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Blend a new fix into the previous smoothed position. */
export function smoothPosition(prev: LatLng | null, next: LatLng, accuracy: number): LatLng {
  if (!prev) return next;
  const moved = metresBetween(prev, next);
  if (moved < DEADBAND_METRES) return prev;
  // A big jump (teleport / tower switch) snaps instead of crawling.
  if (moved > Math.max(60, accuracy * 3)) return next;
  const a = emaAlpha(accuracy);
  return { lat: prev.lat + (next.lat - prev.lat) * a, lng: prev.lng + (next.lng - prev.lng) * a };
}

export function bearingBetween(a: LatLng, b: LatLng) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return (((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
}

export function formatDistance(m: number) {
  return m < 1000 ? `${Math.round(m)}m` : `${(m / 1000).toFixed(1)}km`;
}

export type SignalLevel = "none" | "weak" | "fair" | "strong";

export function signalLevel(accuracy: number | null): SignalLevel {
  if (accuracy == null) return "none";
  if (accuracy <= 12) return "strong";
  if (accuracy <= 35) return "fair";
  return "weak";
}
