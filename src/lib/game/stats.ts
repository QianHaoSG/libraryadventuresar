/**
 * Aggregated explorer statistics.
 * Single source of truth for numbers shown in the Profile, Journal,
 * Knowledge Tree, Achievements and Shop so no screen recomputes them.
 */
import type { KnowledgeCard } from "@/lib/knowledgeCards";
import type { PassportSummary } from "./reputation";
import type { BattleStore } from "./guardians";
import type { DeckStats } from "./deck";
import { isOwned } from "./collection";

export type ExplorerStats = {
  booksScanned: number;
  challengesCompleted: number;
  cardsCollected: number;
  cardsTotal: number;
  collectionCompletion: number;
  legendaryCards: number;
  deckPower: number;
  librariesVisited: number;
  librariesTotal: number;
  librariesCleared: number;
  guardianWins: number;
  guardianLosses: number;
  guardianWinRate: number;
  bestFriendship: number;
  totalReputation: number;
  stamps: number;
};

export function computeStats(input: {
  collection: KnowledgeCard[];
  passport: PassportSummary;
  battles: BattleStore;
  deck: DeckStats;
}): ExplorerStats {
  const { collection, passport, battles, deck } = input;
  const owned = collection.filter(isOwned);
  const records = passport.records;

  const wins = Object.values(battles.byGuardian).reduce((s, r) => s + r.wins, 0);
  const losses = Object.values(battles.byGuardian).reduce((s, r) => s + r.losses, 0);
  const fought = wins + losses;

  return {
    booksScanned: records.reduce((s, r) => s + r.booksScanned, 0),
    challengesCompleted: records.reduce((s, r) => s + r.quizzesPassed, 0),
    cardsCollected: owned.length,
    cardsTotal: collection.length,
    collectionCompletion: collection.length
      ? Math.round((owned.length / collection.length) * 100)
      : 0,
    legendaryCards: owned.filter((c) => c.rarity === "Legendary").length,
    deckPower: deck.totalPower,
    librariesVisited: passport.visited,
    librariesTotal: passport.totalLibraries,
    librariesCleared: records.filter((r) => r.guardiansDefeated > 0).length,
    guardianWins: wins,
    guardianLosses: losses,
    guardianWinRate: fought ? Math.round((wins / fought) * 100) : 0,
    bestFriendship: records.reduce((m, r) => Math.max(m, r.friendship), 0),
    totalReputation: passport.totalReputation,
    stamps: passport.stamps,
  };
}
