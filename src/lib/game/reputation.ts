/**
 * Library Reputation & Explorer Passport.
 */
import { LIBRARY_DEFS } from "@/lib/libraries";
import { readSlot, writeSlot } from "./storage";

export type ReputationTier = {
  title: string;
  min: number;
  perk: string;
};

export const REPUTATION_TIERS: ReputationTier[] = [
  { title: "Visitor", min: 0, perk: "Welcome to the halls." },
  { title: "Regular", min: 40, perk: "+5% XP at this library." },
  { title: "Patron", min: 100, perk: "Unlocks a Rare card from this library's set." },
  { title: "Honoured Scholar", min: 200, perk: "Guardian rematches cost no resolve." },
  { title: "Keeper of the Hall", min: 350, perk: "Passport stamp of mastery." },
];

export type LibraryRecord = {
  library: string;
  reputation: number;
  visits: number;
  booksScanned: number;
  quizzesPassed: number;
  guardiansDefeated: number;
  cardsFound: number;
  friendship: number;
  stamped: boolean;
  firstVisit: string | null;
  lastVisit: string | null;
};

export type ReputationStore = { byLibrary: Record<string, LibraryRecord> };

export function emptyRecord(library: string): LibraryRecord {
  return {
    library,
    reputation: 0,
    visits: 0,
    booksScanned: 0,
    quizzesPassed: 0,
    guardiansDefeated: 0,
    cardsFound: 0,
    friendship: 0,
    stamped: false,
    firstVisit: null,
    lastVisit: null,
  };
}

export function loadReputation(): ReputationStore {
  const store = readSlot<ReputationStore>("reputation", { byLibrary: {} });
  const byLibrary = { ...store.byLibrary };
  for (const lib of LIBRARY_DEFS) {
    byLibrary[lib.name] = { ...emptyRecord(lib.name), ...byLibrary[lib.name] };
  }
  return { byLibrary };
}

export function saveReputation(store: ReputationStore) {
  writeSlot("reputation", store);
}

export function tierFor(reputation: number): ReputationTier {
  let tier = REPUTATION_TIERS[0]!;
  for (const t of REPUTATION_TIERS) if (reputation >= t.min) tier = t;
  return tier;
}

export function nextTier(reputation: number): ReputationTier | null {
  return REPUTATION_TIERS.find((t) => t.min > reputation) ?? null;
}

export function tierProgress(reputation: number) {
  const cur = tierFor(reputation);
  const next = nextTier(reputation);
  if (!next) return { pct: 100, into: reputation - cur.min, need: reputation - cur.min };
  const into = reputation - cur.min;
  const need = next.min - cur.min;
  return { pct: Math.min(100, Math.round((into / need) * 100)), into, need };
}

export type ReputationEvent =
  | { type: "visit" }
  | { type: "book-scanned" }
  | { type: "quiz-passed" }
  | { type: "guardian-defeated" }
  | { type: "card-found" }
  | { type: "quest-completed" }
  | { type: "reputation"; amount: number };

const GAIN: Record<string, number> = {
  visit: 5,
  "book-scanned": 8,
  "quiz-passed": 10,
  "guardian-defeated": 25,
  "card-found": 12,
  "quest-completed": 15,
};

export function applyReputationEvent(
  store: ReputationStore,
  library: string,
  event: ReputationEvent,
): ReputationStore {
  const prev = store.byLibrary[library] ?? emptyRecord(library);
  const now = new Date().toISOString();
  const gain = event.type === "reputation" ? event.amount : (GAIN[event.type] ?? 0);

  const next: LibraryRecord = {
    ...prev,
    reputation: Math.max(0, prev.reputation + gain),
    visits: prev.visits + (event.type === "visit" ? 1 : 0),
    booksScanned: prev.booksScanned + (event.type === "book-scanned" ? 1 : 0),
    quizzesPassed: prev.quizzesPassed + (event.type === "quiz-passed" ? 1 : 0),
    guardiansDefeated: prev.guardiansDefeated + (event.type === "guardian-defeated" ? 1 : 0),
    cardsFound: prev.cardsFound + (event.type === "card-found" ? 1 : 0),
    friendship: Math.min(100, prev.friendship + (event.type === "reputation" ? 0 : 3)),
    firstVisit: prev.firstVisit ?? now,
    lastVisit: now,
  };
  next.stamped = next.reputation >= REPUTATION_TIERS[2]!.min;

  return { byLibrary: { ...store.byLibrary, [library]: next } };
}

export type PassportSummary = {
  stamps: number;
  totalLibraries: number;
  totalReputation: number;
  visited: number;
  records: LibraryRecord[];
};

export function passportSummary(store: ReputationStore): PassportSummary {
  const records = LIBRARY_DEFS.map(
    (l) => store.byLibrary[l.name] ?? emptyRecord(l.name),
  ).sort((a, b) => b.reputation - a.reputation);
  return {
    stamps: records.filter((r) => r.stamped).length,
    totalLibraries: records.length,
    totalReputation: records.reduce((s, r) => s + r.reputation, 0),
    visited: records.filter((r) => r.visits > 0 || r.reputation > 0).length,
    records,
  };
}
