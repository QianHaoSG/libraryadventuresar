/**
 * Knowledge Card Collection logic — pure functions, no UI.
 * Consumed by the Collection page, Deck Builder and Guardian Battles.
 */
import {
  CARD_CATALOGUE,
  RARITY_ORDER,
  resolveCollection,
  type CardRarity,
  type KnowledgeCard,
  type KnowledgeDomain,
  type CardType,
} from "@/lib/knowledgeCards";
import type { CardStore } from "@/lib/knowledgeCards";

export type CollectionFilter = {
  search: string;
  domain: KnowledgeDomain | "All";
  rarity: CardRarity | "All";
  library: string | "All";
  cardType: CardType | "All";
  set: string | "All";
  /** "all" | "owned" | "missing" — owned/missing collection state. */
  ownership: "all" | "owned" | "missing";
  ownedOnly: boolean;
};

export type CollectionSort = "rarity" | "power" | "name" | "recent" | "level";

export const DEFAULT_FILTER: CollectionFilter = {
  search: "",
  domain: "All",
  rarity: "All",
  library: "All",
  cardType: "All",
  set: "All",
  ownership: "all",
  ownedOnly: false,
};

export const NEW_CARD_WINDOW_MS = 1000 * 60 * 60 * 24; // 24h

export function isNewCard(card: KnowledgeCard) {
  if (!card.dateObtained) return false;
  return Date.now() - new Date(card.dateObtained).getTime() < NEW_CARD_WINDOW_MS;
}

export function isUpgraded(card: KnowledgeCard) {
  return card.cardLevel > 1;
}

export function isOwned(card: KnowledgeCard) {
  return card.collectionStatus !== "unowned";
}

export function allSets(): string[] {
  return Array.from(new Set(CARD_CATALOGUE.map((c) => c.collectionSet))).sort();
}

export function allLibraries(): string[] {
  return Array.from(new Set(CARD_CATALOGUE.map((c) => c.libraryOrigin))).sort();
}

export function allDomains(): KnowledgeDomain[] {
  return Array.from(new Set(CARD_CATALOGUE.map((c) => c.domain))).sort();
}

export function filterCards(cards: KnowledgeCard[], filter: CollectionFilter) {
  const q = filter.search.trim().toLowerCase();
  return cards.filter((c) => {
    if (filter.ownedOnly && !isOwned(c)) return false;
    if (filter.ownership === "owned" && !isOwned(c)) return false;
    if (filter.ownership === "missing" && isOwned(c)) return false;
    if (filter.cardType !== "All" && c.cardType !== filter.cardType) return false;
    if (filter.set !== "All" && c.collectionSet !== filter.set) return false;
    if (filter.domain !== "All" && c.domain !== filter.domain) return false;
    if (filter.rarity !== "All" && c.rarity !== filter.rarity) return false;
    if (filter.library !== "All" && c.libraryOrigin !== filter.library) return false;
    if (!q) return true;
    return (
      c.cardName.toLowerCase().includes(q) ||
      c.genre.toLowerCase().includes(q) ||
      c.collectionSet.toLowerCase().includes(q) ||
      c.lore.toLowerCase().includes(q)
    );
  });
}

export function sortCards(cards: KnowledgeCard[], sort: CollectionSort) {
  const copy = [...cards];
  switch (sort) {
    case "power":
      return copy.sort((a, b) => b.knowledgePower - a.knowledgePower);
    case "name":
      return copy.sort((a, b) => a.cardName.localeCompare(b.cardName));
    case "level":
      return copy.sort((a, b) => b.cardLevel - a.cardLevel);
    case "recent":
      return copy.sort(
        (a, b) =>
          new Date(b.dateObtained ?? 0).getTime() - new Date(a.dateObtained ?? 0).getTime(),
      );
    case "rarity":
    default:
      return copy.sort(
        (a, b) =>
          RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) ||
          b.knowledgePower - a.knowledgePower,
      );
  }
}

export type CollectionStats = {
  owned: number;
  total: number;
  completion: number;
  byRarity: Record<CardRarity, { owned: number; total: number }>;
  bySet: { set: string; owned: number; total: number }[];
  strongest: KnowledgeCard | null;
};

export function collectionStats(cards: KnowledgeCard[]): CollectionStats {
  const owned = cards.filter(isOwned);
  const byRarity = Object.fromEntries(
    RARITY_ORDER.map((r) => [
      r,
      {
        owned: owned.filter((c) => c.rarity === r).length,
        total: cards.filter((c) => c.rarity === r).length,
      },
    ]),
  ) as CollectionStats["byRarity"];

  const bySet = allSets().map((set) => ({
    set,
    owned: owned.filter((c) => c.collectionSet === set).length,
    total: cards.filter((c) => c.collectionSet === set).length,
  }));

  return {
    owned: owned.length,
    total: cards.length,
    completion: cards.length ? Math.round((owned.length / cards.length) * 100) : 0,
    byRarity,
    bySet,
    strongest: owned.length
      ? owned.reduce((best, c) => (c.knowledgePower > best.knowledgePower ? c : best))
      : null,
  };
}

/** Convenience: the player's full, resolved collection. */
export function playerCollection(store: CardStore) {
  return resolveCollection(store);
}
