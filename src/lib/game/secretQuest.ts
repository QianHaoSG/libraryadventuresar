/**
 * The Secret Questline — "The Hidden Library".
 *
 * Completely hidden until every unlock requirement is met. Nothing in this
 * module should ever be surfaced in menus, the Profile or the Journal while
 * `stage === "hidden"`. It is an easter egg, not a mission.
 *
 * Flow:
 *   hidden  → requirements not met, the game must not acknowledge it exists
 *   whispers→ every companion starts speaking mysteriously
 *   trail   → clue chain, one library at a time, in a fixed order
 *   reveal  → cinematic transition + Secret Guardian
 *   complete→ rewards granted, stored forever in local storage
 */
import { CARD_CATALOGUE, isHiddenLibraryCard } from "@/lib/knowledgeCards";
import { RANKS } from "@/lib/profile";
import { GUARDIANS, type BattleStore } from "./guardians";
import type { PassportSummary } from "./reputation";
import { readSlot, writeSlot } from "./storage";

/* ------------------------------- unlocking -------------------------------- */

/** Minimum Explorer Rank required before the libraries begin to whisper. */
export const SECRET_MIN_RANK_INDEX = 4; // Archive Knight

export type SecretRequirement = {
  id: string;
  label: string;
  value: number;
  target: number;
  met: boolean;
};

export type SecretUnlockContext = {
  battles: BattleStore;
  passport: PassportSummary;
  rankIndex: number;
  ownedCardIds: string[];
};

/**
 * Legendary cards required BEFORE the questline unlocks: normal + existing
 * library Guardian legendaries only. Hidden Library rewards (including the
 * Secret Guardian's "Sigil of the Unwritten") are excluded — they are granted
 * by the questline itself and would make it impossible to unlock.
 */
export const LEGENDARY_CARD_IDS = CARD_CATALOGUE.filter(
  (c) => c.rarity === "Legendary" && !isHiddenLibraryCard(c),
).map((c) => c.cardId);

export function secretRequirements(ctx: SecretUnlockContext): SecretRequirement[] {
  const guardiansBeaten = GUARDIANS.filter(
    (g) => (ctx.battles.byGuardian[g.id]?.wins ?? 0) > 0,
  ).length;
  const owned = new Set(ctx.ownedCardIds);
  const legendaries = LEGENDARY_CARD_IDS.filter((id) => owned.has(id)).length;

  const rows: SecretRequirement[] = [
    {
      id: "guardians",
      label: "Every Library Guardian defeated",
      value: guardiansBeaten,
      target: GUARDIANS.length,
      met: guardiansBeaten >= GUARDIANS.length,
    },
    {
      id: "legendaries",
      label: "Every Guardian Legendary card obtained",
      value: legendaries,
      target: Math.max(1, LEGENDARY_CARD_IDS.length),
      met: LEGENDARY_CARD_IDS.length > 0 && legendaries >= LEGENDARY_CARD_IDS.length,
    },
    {
      id: "rank",
      label: `Explorer Rank ${RANKS[SECRET_MIN_RANK_INDEX]?.title ?? "Archive Knight"}`,
      value: ctx.rankIndex,
      target: SECRET_MIN_RANK_INDEX,
      met: ctx.rankIndex >= SECRET_MIN_RANK_INDEX,
    },
    {
      id: "stamps",
      label: "Every Library Passport stamp",
      value: ctx.passport.stamps,
      target: Math.max(1, ctx.passport.totalLibraries),
      met: ctx.passport.totalLibraries > 0 && ctx.passport.stamps >= ctx.passport.totalLibraries,
    },
  ];
  return rows;
}

export function requirementsMet(ctx: SecretUnlockContext) {
  return secretRequirements(ctx).every((r) => r.met);
}

/* --------------------------------- trail ---------------------------------- */

export type SecretClue = {
  /** Library that must be visited to solve this clue. */
  library: string;
  /** Mysterious hint shown before the library is reached. */
  riddle: string;
  /** Line spoken once the clue is solved. */
  resolution: string;
};

/** The libraries must be visited in exactly this order. */
export const SECRET_TRAIL: SecretClue[] = [
  {
    library: "National Library, Bugis",
    riddle:
      "Where the realm keeps its oldest breath, a tower of a thousand quiet floors. Begin where everything was first written down.",
    resolution: "The Archive Sentinel steps aside. A seam of light opens in the marble.",
  },
  {
    library: "Bishan Public Library",
    riddle:
      "Follow the light to the grove of glass pods, where readers nest in the branches.",
    resolution: "A pod glows amber. Inside, a single page with no words — only a direction.",
  },
  {
    library: "Woodlands Regional Library",
    riddle: "North, to the hall of embers, where the shelves keep their heat after dark.",
    resolution: "Ash arranges itself into a sigil. It points west, and it will not be argued with.",
  },
  {
    library: "Jurong Regional Library",
    riddle: "West, to the foundry of turning gears, where knowledge is assembled rather than found.",
    resolution: "The gears halt. In the silence, a key is machined from nothing.",
  },
  {
    library: "Tampines Regional Library",
    riddle: "East, to the still pond, where the last reflection is not your own.",
    resolution: "The water parts. Beneath it: a stair, and a door that was never on any map.",
  },
];

/** Companion whispers, revealed slowly, one per interaction. */
export const SECRET_WHISPERS: string[] = [
  "The libraries have protected one final secret…",
  "The Guardians have recognised your wisdom…",
  "Something has been listening to every page you turned.",
  "There is one final journey.",
  "Ask me again. I am remembering it as you walk.",
];

/* -------------------------------- rewards --------------------------------- */

export const SECRET_COMPANION = {
  name: "Umbra the Marginalia",
  title: "Secret Companion",
  detail:
    "A creature written in the margins of every book ever shelved. It has followed you since your first scan.",
} as const;

export const SECRET_GUARDIAN = {
  name: "The Unwritten",
  library: "The Hidden Library",
  intro: "You found the room between the rooms. Few do. Fewer are welcome.",
  defeatLine: "Then take the last card. Write what happens next yourself.",
} as const;

export const SECRET_CARD = {
  cardId: "card-secret-unwritten",
  cardName: "The Unwritten Page",
  rarity: "Secret" as const,
  domain: "Fantasy" as const,
  knowledgePower: 999,
  flavour: "Blank. Warm. Waiting.",
} as const;

export const SECRET_TITLE = "Keeper of the Hidden Library";
export const SECRET_ACHIEVEMENT = {
  id: "secret-hidden-library",
  title: "The Room Between the Rooms",
  detail: "Found and entered The Hidden Library.",
} as const;
export const SECRET_REWARD_XP = 1200;
export const SECRET_REWARD_COINS = 800;

/* ------------------------------ persistence ------------------------------- */

export type SecretStage = "hidden" | "whispers" | "trail" | "reveal" | "complete";

export type SecretStore = {
  stage: SecretStage;
  /** Libraries of the trail already solved, in order. */
  solved: string[];
  /** How many whispers the companions have revealed. */
  whispersHeard: number;
  unlockedAt: string | null;
  completedAt: string | null;
  /** Reward flags so nothing is granted twice. */
  rewarded: boolean;
};

export function emptySecretStore(): SecretStore {
  return {
    stage: "hidden",
    solved: [],
    whispersHeard: 0,
    unlockedAt: null,
    completedAt: null,
    rewarded: false,
  };
}

export function loadSecretStore(): SecretStore {
  return { ...emptySecretStore(), ...readSlot<SecretStore>("secrets", emptySecretStore()) };
}

export function saveSecretStore(store: SecretStore) {
  writeSlot("secrets", store);
}

/* --------------------------------- logic ---------------------------------- */

/** The clue the explorer is currently chasing, or null when the trail is done. */
export function currentClue(store: SecretStore): SecretClue | null {
  return SECRET_TRAIL[store.solved.length] ?? null;
}

export function trailProgress(store: SecretStore) {
  return {
    solved: store.solved.length,
    total: SECRET_TRAIL.length,
    percent: Math.round((store.solved.length / SECRET_TRAIL.length) * 100),
  };
}

/** Moves from hidden → whispers once every requirement is satisfied. */
export function awaken(store: SecretStore): SecretStore {
  if (store.stage !== "hidden") return store;
  return { ...store, stage: "whispers", unlockedAt: new Date().toISOString() };
}

/** Reveals the next whisper; after the last one the trail begins. */
export function hearWhisper(store: SecretStore): SecretStore {
  if (store.stage !== "whispers") return store;
  const whispersHeard = Math.min(SECRET_WHISPERS.length, store.whispersHeard + 1);
  const stage: SecretStage = whispersHeard >= SECRET_WHISPERS.length ? "trail" : "whispers";
  return { ...store, whispersHeard, stage };
}

export function currentWhisper(store: SecretStore) {
  return SECRET_WHISPERS[Math.min(store.whispersHeard, SECRET_WHISPERS.length - 1)]!;
}

/**
 * Called whenever the explorer stands inside a library. Only the exact next
 * library in the chain advances the quest — order matters.
 */
export function visitLibrary(store: SecretStore, library: string): SecretStore {
  if (store.stage !== "trail") return store;
  const clue = currentClue(store);
  if (!clue || clue.library !== library) return store;
  const solved = [...store.solved, library];
  const stage: SecretStage = solved.length >= SECRET_TRAIL.length ? "reveal" : "trail";
  return { ...store, solved, stage };
}

/** Finishes the cinematic and locks in the rewards. */
export function completeSecret(store: SecretStore): SecretStore {
  if (store.stage === "complete") return store;
  return {
    ...store,
    stage: "complete",
    completedAt: store.completedAt ?? new Date().toISOString(),
    rewarded: true,
  };
}

/** True only when the questline may be referenced anywhere in the UI. */
export function secretVisible(store: SecretStore) {
  return store.stage !== "hidden";
}
