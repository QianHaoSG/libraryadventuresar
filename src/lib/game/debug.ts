/**
 * Developer Debug Mode — local testing tools.
 *
 * NOTE: this is a client-side development convenience for a school prototype.
 * It is deliberately NOT authentication and provides no security guarantee; the
 * gate only stops ordinary players from wandering into the testing tools.
 *
 * All debug state lives in sessionStorage so it never persists for normal
 * players, and every action re-uses the existing save modules so the real
 * player save layout is never corrupted.
 */
import {
  CARD_CATALOGUE,
  catalogueCard,
  grantCard,
  loadCardStore,
  saveCardStore,
  type CardStore,
} from "@/lib/knowledgeCards";
import { COMPANION_DEFS, companionForLibrary, createCompanionState, loadCompanionStore, saveCompanionStore } from "@/lib/companions";
import {
  LIBRARY_DEFS,
  libraryByName,
  loadLibraryStore,
  saveLibraryStore,
  type LibraryStore,
} from "@/lib/libraries";
import { ACHIEVEMENTS, loadAchievements, markUnlocked, saveAchievements } from "./achievements";
import { GUARDIANS, guardianForLibrary, loadBattleStore, recordBattle, saveBattleStore } from "./guardians";
import { emptyRecord, loadReputation, REPUTATION_TIERS, saveReputation } from "./reputation";
import {
  emptySecretStore,
  loadSecretStore,
  saveSecretStore,
  SECRET_TRAIL,
  SECRET_WHISPERS,
  type SecretStage,
  type SecretStore,
} from "./secretQuest";
import { loadCompletedBooks, recordCompletion, saveCompletedBooks } from "./bookCompletion";
import { SAVE_NAMESPACE } from "./storage";

/* ------------------------------ session state ----------------------------- */

const SESSION_KEY = "libraries-adventure:debug-session";

export type DebugSession = {
  /** Debug Mode is on for this browser session only. */
  debugMode: boolean;
  /** Library name currently simulated, or null for real GPS behaviour. */
  debugLocationOverride: string | null;
  /** The real library the explorer was in before the override was applied. */
  realLibrary: string | null;
};

export function emptyDebugSession(): DebugSession {
  return { debugMode: false, debugLocationOverride: null, realLibrary: null };
}

export function loadDebugSession(): DebugSession {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return emptyDebugSession();
    return { ...emptyDebugSession(), ...(JSON.parse(raw) as DebugSession) };
  } catch {
    return emptyDebugSession();
  }
}

export function saveDebugSession(session: DebugSession) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* storage unavailable */
  }
}

export function clearDebugSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/** Developer access code check. Never render the expected value anywhere. */
export function checkAccessCode(input: string) {
  return input.trim() === atob("UWlhbmhhb01vZGU=");
}

/* --------------------------------- cards ---------------------------------- */

const OWNER = "Debug Explorer";

function persistCards(store: CardStore) {
  saveCardStore(store);
}

function grantMany(cardIds: string[]) {
  let store = loadCardStore();
  for (const id of cardIds) store = grantCard(store, id, OWNER).store;
  persistCards(store);
}

export function debugGiveAllNormalCards() {
  grantMany(CARD_CATALOGUE.filter((c) => c.cardType === "Normal").map((c) => c.cardId));
}

export function debugGiveLibraryCards(library: string) {
  grantMany(
    CARD_CATALOGUE.filter((c) => c.libraryOrigin === library && c.cardType === "Normal").map(
      (c) => c.cardId,
    ),
  );
}

export function debugGiveAllGuardianCards() {
  grantMany(CARD_CATALOGUE.filter((c) => c.cardType === "Guardian").map((c) => c.cardId));
}

export function debugGiveAllSecretCards() {
  grantMany(CARD_CATALOGUE.filter((c) => c.cardType === "Secret").map((c) => c.cardId));
}

export function debugGiveCard(cardId: string) {
  grantMany([cardId]);
}

export function debugGiveRandomCard(library?: string | null) {
  const pool = CARD_CATALOGUE.filter(
    (c) => c.cardType === "Normal" && (!library || c.libraryOrigin === library),
  );
  const pick = pool[Math.floor(Math.random() * pool.length)];
  if (!pick) return null;
  grantMany([pick.cardId]);
  return pick;
}

export function debugAddDuplicates(cardId: string, count: number) {
  let store = loadCardStore();
  for (let i = 0; i < Math.max(1, count); i += 1) {
    store = grantCard(store, cardId, OWNER).store;
  }
  persistCards(store);
}

export function debugSetCardLevel(cardId: string, level: number) {
  const base = catalogueCard(cardId);
  if (!base) return;
  const store = loadCardStore();
  const lvl = Math.max(1, Math.min(9, Math.round(level)));
  const existing = store.byCard[cardId];
  persistCards({
    byCard: {
      ...store.byCard,
      [cardId]: {
        ...base,
        ...(existing ?? {}),
        dateObtained: existing?.dateObtained ?? new Date().toISOString(),
        firstOwner: existing?.firstOwner ?? OWNER,
        experience: (lvl - 1) * 100,
        cardLevel: lvl,
        knowledgePower: base.knowledgePower + (lvl - 1) * 25,
        collectionStatus: lvl >= 5 ? "maxed" : lvl > 1 ? "duplicate" : "owned",
      },
    },
  });
}

/* ------------------------------- libraries -------------------------------- */

export function debugUnlockAllLibraries() {
  const store = loadLibraryStore();
  const byLibrary: LibraryStore["byLibrary"] = { ...store.byLibrary };
  const now = new Date().toISOString();
  for (const def of LIBRARY_DEFS) {
    const cur = byLibrary[def.id];
    if (!cur) continue;
    byLibrary[def.id] = {
      ...cur,
      discovered: true,
      visits: Math.max(1, cur.visits),
      lastVisit: cur.lastVisit ?? now,
    };
  }
  saveLibraryStore({ byLibrary });
}

export function debugSetLibraryReputation(library: string, amount: number) {
  const store = loadReputation();
  const prev = store.byLibrary[library] ?? emptyRecord(library);
  const reputation = Math.max(0, Math.round(amount));
  saveReputation({
    byLibrary: {
      ...store.byLibrary,
      [library]: {
        ...prev,
        reputation,
        visits: Math.max(1, prev.visits),
        stamped: reputation >= REPUTATION_TIERS[2]!.min,
        firstVisit: prev.firstVisit ?? new Date().toISOString(),
        lastVisit: new Date().toISOString(),
      },
    },
  });
}

export function debugAddLibraryReputation(library: string, amount: number) {
  const store = loadReputation();
  const prev = store.byLibrary[library] ?? emptyRecord(library);
  const reputation = Math.max(0, prev.reputation + Math.round(amount));
  saveReputation({
    byLibrary: {
      ...store.byLibrary,
      [library]: {
        ...prev,
        reputation,
        visits: Math.max(1, prev.visits),
        stamped: reputation >= REPUTATION_TIERS[2]!.min,
        firstVisit: prev.firstVisit ?? new Date().toISOString(),
        lastVisit: new Date().toISOString(),
      },
    },
  });
}

/* ------------------------------- companions ------------------------------- */

export function debugUnlockAllCompanions(activeLibrary: string) {
  const store = loadCompanionStore(activeLibrary);
  const byCompanion = { ...store.byCompanion };
  for (const def of COMPANION_DEFS) {
    byCompanion[def.id] = byCompanion[def.id] ?? createCompanionState(def);
  }
  saveCompanionStore({ activeLibrary, byCompanion });
}

export function debugMaxCompanionFriendship(activeLibrary: string) {
  const store = loadCompanionStore(activeLibrary);
  const byCompanion = { ...store.byCompanion };
  for (const def of COMPANION_DEFS) {
    const cur = byCompanion[def.id] ?? createCompanionState(def);
    byCompanion[def.id] = { ...cur, friendship: 100, friendshipLevel: Math.max(5, cur.friendshipLevel) };
  }
  saveCompanionStore({ activeLibrary, byCompanion });
}

export function companionLibraryFor(companionId: string) {
  return COMPANION_DEFS.find((c) => c.id === companionId)?.library ?? null;
}

export function companionNameForLibrary(library: string) {
  return companionForLibrary(library).name;
}

/* ------------------------------ achievements ------------------------------ */

export function debugUnlockAllAchievements() {
  saveAchievements(markUnlocked(loadAchievements(), ACHIEVEMENTS.map((a) => a.id)));
}

export function debugResetAchievements() {
  saveAchievements({ byId: {} });
}

/* --------------------------------- books ---------------------------------- */

export const DEBUG_TEST_BOOK = {
  isbn: "9780439064873",
  title: "Harry Potter and the Chamber of Secrets",
  author: "J. K. Rowling",
};

export function debugMarkTestBookCompleted(library: string) {
  recordCompletion({
    isbn: DEBUG_TEST_BOOK.isbn,
    title: DEBUG_TEST_BOOK.title,
    author: DEBUG_TEST_BOOK.author,
    dateCompleted: new Date().toISOString(),
    score: 5,
    total: 5,
    library,
    domain: "Fantasy",
    cardId: null,
    cardName: null,
  });
}

export function debugClearCompletedBooks() {
  saveCompletedBooks([]);
}

export function debugCompletedBookCount() {
  return loadCompletedBooks().length;
}

/* -------------------------------- guardian -------------------------------- */

export function debugUnlockGuardian(library: string) {
  const def = libraryByName(library);
  if (!def) return;
  const store = loadLibraryStore();
  const cur = store.byLibrary[def.id];
  if (!cur) return;
  saveLibraryStore({
    byLibrary: {
      ...store.byLibrary,
      [def.id]: {
        ...cur,
        guardianProgress: 100,
        guardianStatus: cur.guardianStatus === "defeated" ? "defeated" : "unlocked",
        discovered: true,
      },
    },
  });
}

export function debugDefeatGuardian(library: string) {
  debugUnlockGuardian(library);
  const def = libraryByName(library);
  if (def) {
    const store = loadLibraryStore();
    const cur = store.byLibrary[def.id];
    if (cur) {
      saveLibraryStore({
        byLibrary: { ...store.byLibrary, [def.id]: { ...cur, guardianStatus: "defeated" } },
      });
    }
  }
  const guardian = guardianForLibrary(library);
  saveBattleStore(recordBattle(loadBattleStore(), guardian.id, true));
}

export function debugDefeatAllGuardians() {
  for (const g of GUARDIANS) debugDefeatGuardian(g.library);
}

export function debugGiveGuardianCard(library: string) {
  const card = CARD_CATALOGUE.find((c) => c.libraryOrigin === library && c.cardType === "Guardian");
  if (!card) return null;
  grantMany([card.cardId]);
  const def = libraryByName(library);
  if (def) {
    const store = loadLibraryStore();
    const cur = store.byLibrary[def.id];
    if (cur) {
      saveLibraryStore({
        byLibrary: { ...store.byLibrary, [def.id]: { ...cur, legendaryCardObtained: true } },
      });
    }
  }
  return card;
}

/* ------------------------------ secret quest ------------------------------ */

export const SECRET_STAGE_OPTIONS: { id: SecretStage; label: string; detail: string }[] = [
  { id: "hidden", label: "Stage 0 — Hidden", detail: "Locked, never referenced in the UI" },
  { id: "whispers", label: "Stage 1 — Whispers", detail: "Companions speak in riddles" },
  { id: "trail", label: "Stage 2 — Trail", detail: "Clue chain across the libraries" },
  { id: "reveal", label: "Stage 3 — Reveal", detail: "Cinematic + Secret Guardian" },
  { id: "complete", label: "Stage 4 — Completed", detail: "Rewards granted" },
];

/** Bypasses the normal unlock requirements without touching anything else. */
export function debugUnlockSecretQuest(): SecretStore {
  const store = loadSecretStore();
  const next: SecretStore =
    store.stage === "hidden"
      ? { ...store, stage: "whispers", unlockedAt: new Date().toISOString() }
      : store;
  saveSecretStore(next);
  return next;
}

/** Resets ONLY the Secret Questline. No cards, XP, coins or other progress. */
export function debugResetSecretQuest(): SecretStore {
  const next = emptySecretStore();
  saveSecretStore(next);
  return next;
}

export function debugSetSecretStage(stage: SecretStage): SecretStore {
  const store = loadSecretStore();
  const now = new Date().toISOString();
  let solved = store.solved;
  let whispersHeard = store.whispersHeard;

  if (stage === "hidden") {
    solved = [];
    whispersHeard = 0;
  } else if (stage === "whispers") {
    solved = [];
    whispersHeard = Math.min(store.whispersHeard, SECRET_WHISPERS.length - 1);
  } else if (stage === "trail") {
    whispersHeard = SECRET_WHISPERS.length;
    solved = solved.slice(0, SECRET_TRAIL.length - 1);
  } else {
    whispersHeard = SECRET_WHISPERS.length;
    solved = SECRET_TRAIL.map((c) => c.library);
  }

  const next: SecretStore = {
    ...store,
    stage,
    solved,
    whispersHeard,
    unlockedAt: stage === "hidden" ? null : (store.unlockedAt ?? now),
    completedAt: stage === "complete" ? (store.completedAt ?? now) : null,
    rewarded: stage === "complete" ? store.rewarded : false,
  };
  saveSecretStore(next);
  return next;
}

/** Advances the questline by exactly one step from wherever it currently is. */
export function debugCompleteCurrentSecretStage(): SecretStore {
  const store = loadSecretStore();
  if (store.stage === "hidden") return debugUnlockSecretQuest();
  if (store.stage === "whispers") {
    const whispersHeard = Math.min(SECRET_WHISPERS.length, store.whispersHeard + 1);
    const next: SecretStore = {
      ...store,
      whispersHeard,
      stage: whispersHeard >= SECRET_WHISPERS.length ? "trail" : "whispers",
    };
    saveSecretStore(next);
    return next;
  }
  if (store.stage === "trail") {
    const clue = SECRET_TRAIL[store.solved.length];
    if (!clue) return debugSetSecretStage("reveal");
    const solved = [...store.solved, clue.library];
    const next: SecretStore = {
      ...store,
      solved,
      stage: solved.length >= SECRET_TRAIL.length ? "reveal" : "trail",
    };
    saveSecretStore(next);
    return next;
  }
  if (store.stage === "reveal") return debugSetSecretStage("complete");
  return store;
}

/* --------------------------------- resets --------------------------------- */

/** Wipes every Libraries Adventure key from this device. Destructive. */
export function debugResetEntireSave() {
  try {
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && (key.startsWith(SAVE_NAMESPACE) || key.startsWith("libraries-adventure"))) {
        doomed.push(key);
      }
    }
    for (const key of doomed) localStorage.removeItem(key);
  } catch {
    /* storage unavailable */
  }
  clearDebugSession();
}
