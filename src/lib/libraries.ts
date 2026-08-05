import { companionForLibrary } from "@/lib/companions";

/** Reusable Library object. Add new entries here — everything else adapts. */
export type LibraryDef = {
  id: string;
  /** Must match the name used by profile.LIBRARIES + companions.library */
  name: string;
  shortName: string;
  theme: string;
  guardianName: string;
  coords: { lat: number; lng: number };
  /** Detection radius in metres. */
  radius: number;
};

export const LIBRARY_DEFS: LibraryDef[] = [
  {
    id: "lib-national",
    name: "National Library, Bugis",
    shortName: "National Library",
    theme: "Ancient Archive",
    guardianName: "The Archive Sentinel",
    coords: { lat: 1.2975, lng: 103.8536 },
    radius: 180,
  },
  {
    id: "lib-jurong",
    name: "Jurong Regional Library",
    shortName: "Jurong Regional",
    theme: "Clockwork Foundry",
    guardianName: "The Knowledge Construct",
    coords: { lat: 1.3399, lng: 103.7059 },
    radius: 160,
  },
  {
    id: "lib-woodlands",
    name: "Woodlands Regional Library",
    shortName: "Woodlands Regional",
    theme: "Ember Hoard",
    guardianName: "The Emberbound Warden",
    coords: { lat: 1.436, lng: 103.7865 },
    radius: 160,
  },
  {
    id: "lib-bishan",
    name: "Bishan Public Library",
    shortName: "Bishan Public",
    theme: "Treehouse Grove",
    guardianName: "The Grove Trickster",
    coords: { lat: 1.3506, lng: 103.8489 },
    radius: 140,
  },
  {
    id: "lib-tampines",
    name: "Tampines Regional Library",
    shortName: "Tampines Regional",
    theme: "Mossy Reading Pond",
    guardianName: "The Still Pondkeeper",
    coords: { lat: 1.354, lng: 103.944 },
    radius: 160,
  },
  {
    id: "lib-orchard",
    name: "library@orchard",
    shortName: "library@orchard",
    theme: "Glass Canopy",
    guardianName: "The Canopy Mirror",
    coords: { lat: 1.3018, lng: 103.836 },
    radius: 120,
  },
  {
    id: "lib-queenstown",
    name: "Queenstown Public Library",
    shortName: "Queenstown Public",
    theme: "Leal Hall of Valour",
    guardianName: "The Gilded Bulwark",
    coords: { lat: 1.2946, lng: 103.806 },
    radius: 140,
  },
  {
    id: "lib-punggol",
    name: "Punggol Regional Library",
    shortName: "Punggol Regional",
    theme: "Deep Starfield",
    guardianName: "The Constellation Weaver",
    coords: { lat: 1.4055, lng: 103.9024 },
    radius: 160,
  },
];

export function libraryByName(name: string): LibraryDef | null {
  return LIBRARY_DEFS.find((l) => l.name === name) ?? null;
}

export function libraryCompanionName(name: string) {
  return companionForLibrary(name).name;
}

/* ------------------------------- geo helpers ------------------------------ */

export function distanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type NearbyLibrary = { def: LibraryDef; distance: number; inside: boolean };

export function nearestLibrary(pos: { lat: number; lng: number }): NearbyLibrary | null {
  let best: NearbyLibrary | null = null;
  for (const def of LIBRARY_DEFS) {
    const distance = distanceMeters(pos, def.coords);
    if (!best || distance < best.distance) {
      best = { def, distance, inside: distance <= def.radius };
    }
  }
  return best;
}

export function sortedByDistance(pos: { lat: number; lng: number }): NearbyLibrary[] {
  return LIBRARY_DEFS.map((def) => {
    const distance = distanceMeters(pos, def.coords);
    return { def, distance, inside: distance <= def.radius };
  }).sort((a, b) => a.distance - b.distance);
}

/* ------------------------- persistent library state ----------------------- */

export type GuardianStatus = "locked" | "unlocked" | "defeated";

export type LibraryProgress = {
  libraryId: string;
  guardianStatus: GuardianStatus;
  /** 0-100 progress toward unlocking the Guardian. */
  guardianProgress: number;
  reputationLevel: number;
  reputationXp: number; // 0-100 within the level
  legendaryCardObtained: boolean;
  cardsFound: number;
  discovered: boolean;
  visits: number;
  lastVisit: string | null;
};

export type LibraryStore = {
  byLibrary: Record<string, LibraryProgress>;
};

const STORAGE_KEY = "libraries-adventure:libraries:v1";

export function createLibraryProgress(def: LibraryDef): LibraryProgress {
  return {
    libraryId: def.id,
    guardianStatus: "locked",
    guardianProgress: 0,
    reputationLevel: 1,
    reputationXp: 0,
    legendaryCardObtained: false,
    cardsFound: 0,
    discovered: false,
    visits: 0,
    lastVisit: null,
  };
}

export function emptyLibraryStore(): LibraryStore {
  return {
    byLibrary: Object.fromEntries(
      LIBRARY_DEFS.map((d) => [d.id, createLibraryProgress(d)]),
    ),
  };
}

export function loadLibraryStore(): LibraryStore {
  const base = emptyLibraryStore();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LibraryStore;
      if (parsed?.byLibrary) {
        return { byLibrary: { ...base.byLibrary, ...parsed.byLibrary } };
      }
    }
  } catch {
    /* fall through */
  }
  return base;
}

export function saveLibraryStore(store: LibraryStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable */
  }
}

/** Applies quest-style rewards to a library's progress. */
export function applyLibraryRewards(
  p: LibraryProgress,
  rewards: { reputation?: number; guardian?: number },
): LibraryProgress {
  let reputationXp = p.reputationXp + (rewards.reputation ?? 0);
  let reputationLevel = p.reputationLevel;
  while (reputationXp >= 100) {
    reputationXp -= 100;
    reputationLevel += 1;
  }
  const guardianProgress = Math.min(100, p.guardianProgress + (rewards.guardian ?? 0));
  const guardianStatus: GuardianStatus =
    p.guardianStatus === "defeated"
      ? "defeated"
      : guardianProgress >= 100
        ? "unlocked"
        : "locked";
  return { ...p, reputationXp, reputationLevel, guardianProgress, guardianStatus };
}
