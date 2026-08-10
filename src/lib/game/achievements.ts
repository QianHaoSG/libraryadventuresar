/**
 * Achievement system — declarative definitions evaluated against a snapshot.
 * Adding a new achievement means adding a row here; nothing else changes.
 */
import { CARD_CATALOGUE, type KnowledgeDomain } from "@/lib/knowledgeCards";
import { GUARDIANS, type BattleStore } from "./guardians";
import type { PassportSummary } from "./reputation";
import type { ExplorerStats } from "./stats";
import { readSlot, writeSlot } from "./storage";

export type AchievementCategory =
  | "Explorer"
  | "Collector"
  | "Scholar"
  | "Guardian"
  | "Companion"
  | "Secrets";

export const ACHIEVEMENT_CATEGORIES: AchievementCategory[] = [
  "Explorer",
  "Collector",
  "Scholar",
  "Guardian",
  "Companion",
  "Secrets",
];

export type AchievementReward = {
  xp: number;
  coins: number;
  /** Cosmetic id granted on completion. */
  cosmeticId?: string;
  /** Human readable reward line. */
  label: string;
};

export type AchievementContext = {
  stats: ExplorerStats;
  rankIndex: number;
  rankTitle: string;
  passport: PassportSummary;
  battles: BattleStore;
  ownedByDomain: Record<string, number>;
  totalByDomain: Record<string, number>;
  secretsFound: number;
  /** 1 once the Secret Questline has been completed and its rewards granted. */
  secretComplete: number;
};

export type AchievementDef = {
  id: string;
  category: AchievementCategory;
  title: string;
  description: string;
  icon: string;
  target: number;
  reward: AchievementReward;
  value: (ctx: AchievementContext) => number;
};

const domainTotal = (d: KnowledgeDomain) =>
  CARD_CATALOGUE.filter((c) => c.domain === d).length;

export const ACHIEVEMENTS: AchievementDef[] = [
  /* ------------------------------- Explorer ------------------------------- */
  {
    id: "ach-visit-5",
    category: "Explorer",
    title: "Five Halls Walked",
    description: "Visit 5 different libraries.",
    icon: "compass",
    target: 5,
    reward: { xp: 120, coins: 60, label: "+120 XP · +60 coins" },
    value: (c) => c.stats.librariesVisited,
  },
  {
    id: "ach-visit-all",
    category: "Explorer",
    title: "Every Door Opened",
    description: "Visit every library in the realm.",
    icon: "map",
    target: 8,
    reward: {
      xp: 400,
      coins: 200,
      cosmeticId: "banner-arcane",
      label: "+400 XP · +200 coins · Arcane Twilight banner",
    },
    value: (c) => c.stats.librariesVisited,
  },
  {
    id: "ach-rank-10",
    category: "Explorer",
    title: "Rune Reader",
    description: "Reach Explorer Rank 3.",
    icon: "star",
    target: 3,
    reward: { xp: 100, coins: 50, label: "+100 XP · +50 coins" },
    value: (c) => c.rankIndex + 1,
  },
  {
    id: "ach-rank-25",
    category: "Explorer",
    title: "Archive Knight",
    description: "Reach Explorer Rank 5.",
    icon: "shield",
    target: 5,
    reward: {
      xp: 250,
      coins: 120,
      cosmeticId: "frame-silver",
      label: "+250 XP · +120 coins · Silverleaf frame",
    },
    value: (c) => c.rankIndex + 1,
  },
  {
    id: "ach-rank-50",
    category: "Explorer",
    title: "Grand Librarian",
    description: "Reach the highest Explorer Rank.",
    icon: "crown",
    target: 6,
    reward: {
      xp: 600,
      coins: 300,
      cosmeticId: "title-keeper",
      label: "+600 XP · +300 coins · Keeper of Halls title",
    },
    value: (c) => c.rankIndex + 1,
  },
  {
    id: "ach-libraries-complete",
    category: "Explorer",
    title: "Realm Complete",
    description: "Clear every library by defeating its Guardian.",
    icon: "flag",
    target: 8,
    reward: {
      xp: 800,
      coins: 400,
      cosmeticId: "bg-golden-stacks",
      label: "+800 XP · +400 coins · Golden Stacks background",
    },
    value: (c) => c.stats.librariesCleared,
  },

  /* ------------------------------ Collector ------------------------------- */
  {
    id: "ach-cards-10",
    category: "Collector",
    title: "Card Hunter",
    description: "Collect 10 Knowledge Cards.",
    icon: "layers",
    target: 10,
    reward: { xp: 100, coins: 50, label: "+100 XP · +50 coins" },
    value: (c) => c.stats.cardsCollected,
  },
  {
    id: "ach-cards-50",
    category: "Collector",
    title: "Deck of Fifty",
    description: "Collect 50 Knowledge Cards.",
    icon: "library",
    target: 50,
    reward: {
      xp: 450,
      coins: 220,
      cosmeticId: "sleeve-runic",
      label: "+450 XP · +220 coins · Runic sleeve",
    },
    value: (c) => c.stats.cardsCollected,
  },
  {
    id: "ach-fantasy-set",
    category: "Collector",
    title: "Fantasy Complete",
    description: "Collect every Fantasy Knowledge Card.",
    icon: "sparkles",
    target: domainTotal("Fantasy"),
    reward: {
      xp: 300,
      coins: 150,
      cosmeticId: "title-cardbound",
      label: "+300 XP · +150 coins · Cardbound title",
    },
    value: (c) => c.ownedByDomain["Fantasy"] ?? 0,
  },
  {
    id: "ach-legendary-3",
    category: "Collector",
    title: "Legend Bearer",
    description: "Own 3 Legendary Knowledge Cards.",
    icon: "gem",
    target: 3,
    reward: {
      xp: 350,
      coins: 180,
      cosmeticId: "achframe-laurel",
      label: "+350 XP · +180 coins · Laurel badge frame",
    },
    value: (c) => c.stats.legendaryCards,
  },

  /* ------------------------------- Scholar -------------------------------- */
  {
    id: "ach-books-10",
    category: "Scholar",
    title: "Ten Tomes",
    description: "Scan 10 books.",
    icon: "book",
    target: 10,
    reward: { xp: 120, coins: 60, label: "+120 XP · +60 coins" },
    value: (c) => c.stats.booksScanned,
  },
  {
    id: "ach-books-100",
    category: "Scholar",
    title: "Hundred Tomes",
    description: "Scan 100 books.",
    icon: "books",
    target: 100,
    reward: {
      xp: 900,
      coins: 450,
      cosmeticId: "banner-gilded",
      label: "+900 XP · +450 coins · Gilded Archive banner",
    },
    value: (c) => c.stats.booksScanned,
  },
  {
    id: "ach-challenges-25",
    category: "Scholar",
    title: "Riddle Keeper",
    description: "Complete 25 Knowledge Challenges.",
    icon: "brain",
    target: 25,
    reward: {
      xp: 400,
      coins: 200,
      cosmeticId: "bg-star-index",
      label: "+400 XP · +200 coins · Star Index background",
    },
    value: (c) => c.stats.challengesCompleted,
  },

  /* ------------------------------- Guardian ------------------------------- */
  {
    id: "ach-guardian-first",
    category: "Guardian",
    title: "First Duel Won",
    description: "Defeat your first Guardian.",
    icon: "swords",
    target: 1,
    reward: { xp: 150, coins: 80, label: "+150 XP · +80 coins" },
    value: (c) => c.stats.guardianWins,
  },
  {
    id: "ach-guardian-all",
    category: "Guardian",
    title: "Guardian's Bane",
    description: "Defeat every Guardian at least once.",
    icon: "shield-check",
    target: GUARDIANS.length,
    reward: {
      xp: 700,
      coins: 350,
      cosmeticId: "title-guardiansbane",
      label: "+700 XP · +350 coins · Guardian's Bane title",
    },
    value: (c) =>
      GUARDIANS.filter((g) => (c.battles.byGuardian[g.id]?.wins ?? 0) > 0).length,
  },
  {
    id: "ach-guardian-power",
    category: "Guardian",
    title: "Deck of Renown",
    description: "Field a deck with 600 total Knowledge Power.",
    icon: "zap",
    target: 600,
    reward: {
      xp: 300,
      coins: 150,
      cosmeticId: "sleeve-emberweave",
      label: "+300 XP · +150 coins · Emberweave sleeve",
    },
    value: (c) => c.stats.deckPower,
  },

  /* ------------------------------- Companion ------------------------------ */
  {
    id: "ach-friendship-max",
    category: "Companion",
    title: "Bonded for Life",
    description: "Reach maximum Companion Friendship at a library.",
    icon: "heart",
    target: 100,
    reward: {
      xp: 400,
      coins: 200,
      cosmeticId: "skin-moonlit",
      label: "+400 XP · +200 coins · Moonlit companion skin",
    },
    value: (c) => c.stats.bestFriendship,
  },
  {
    id: "ach-friendship-halls",
    category: "Companion",
    title: "Friend of Many Halls",
    description: "Earn Passport stamps at 4 libraries.",
    icon: "stamp",
    target: 4,
    reward: {
      xp: 300,
      coins: 150,
      cosmeticId: "skin-gilded",
      label: "+300 XP · +150 coins · Gilded companion skin",
    },
    value: (c) => c.stats.stamps,
  },

  /* -------------------------------- Secrets ------------------------------- */
  {
    id: "ach-secret-first",
    category: "Secrets",
    title: "A Whisper Between Shelves",
    description: "Uncover your first Secret Clue.",
    icon: "key",
    target: 1,
    reward: { xp: 200, coins: 100, label: "+200 XP · +100 coins" },
    value: (c) => c.secretsFound,
  },
  {
    id: "ach-secret-five",
    category: "Secrets",
    title: "Cipher of the Stacks",
    description: "Uncover 5 Secret Clues.",
    icon: "lock",
    target: 5,
    reward: {
      xp: 500,
      coins: 250,
      cosmeticId: "achframe-arcane",
      label: "+500 XP · +250 coins · Arcane badge frame",
    },
    value: (c) => c.secretsFound,
  },
  {
    id: "ach-secret-seal",
    category: "Secrets",
    title: "The Room Between the Rooms",
    description: "Enter The Hidden Library and earn the Seal of the Unwritten.",
    icon: "stamp",
    target: 1,
    reward: {
      xp: 300,
      coins: 150,
      label: "+300 XP · +150 coins · Seal of the Unwritten",
    },
    value: (c) => c.secretComplete,
  },
];

/* ------------------------------ persistence ------------------------------ */

export type AchievementRecord = { unlockedAt: string };
export type AchievementStore = { byId: Record<string, AchievementRecord> };

export function loadAchievements(): AchievementStore {
  const store = readSlot<AchievementStore>("achievements", { byId: {} });
  return { byId: store.byId ?? {} };
}

export function saveAchievements(store: AchievementStore) {
  writeSlot("achievements", store);
}

export type AchievementView = Omit<AchievementDef, "value"> & {
  value: number;
  progress: number;
  unlocked: boolean;
  completedAt: string | null;
};

export function evaluateAchievements(
  store: AchievementStore,
  ctx: AchievementContext,
): AchievementView[] {
  return ACHIEVEMENTS.map((def) => {
    const value = Math.max(0, def.value(ctx));
    const record = store.byId[def.id] ?? null;
    return {
      ...def,
      value,
      progress: def.target ? Math.min(100, Math.round((value / def.target) * 100)) : 0,
      unlocked: Boolean(record),
      completedAt: record?.unlockedAt ?? null,
    };
  });
}

/** Returns the achievements newly satisfied but not yet recorded. */
export function pendingUnlocks(
  store: AchievementStore,
  ctx: AchievementContext,
): AchievementDef[] {
  return ACHIEVEMENTS.filter(
    (def) => !store.byId[def.id] && def.value(ctx) >= def.target,
  );
}

export function markUnlocked(store: AchievementStore, ids: string[]): AchievementStore {
  const now = new Date().toISOString();
  const byId = { ...store.byId };
  for (const id of ids) byId[id] = { unlockedAt: now };
  return { byId };
}

export function achievementCompletion(views: AchievementView[]) {
  const unlocked = views.filter((v) => v.unlocked).length;
  return {
    unlocked,
    total: views.length,
    percent: views.length ? Math.round((unlocked / views.length) * 100) : 0,
  };
}
