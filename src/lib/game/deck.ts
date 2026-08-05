/**
 * Knowledge Deck system — build, validate and evaluate a battle deck.
 */
import type { KnowledgeCard, KnowledgeDomain } from "@/lib/knowledgeCards";
import { readSlot, writeSlot } from "./storage";
import { isOwned } from "./collection";

export const DECK_SIZE = 5;

export type DeckStore = { cardIds: string[] };

export function loadDeck(): DeckStore {
  return readSlot<DeckStore>("deck", { cardIds: [] });
}

export function saveDeck(deck: DeckStore) {
  writeSlot("deck", deck);
}

export function toggleDeckCard(deck: DeckStore, cardId: string): DeckStore {
  if (deck.cardIds.includes(cardId)) {
    return { cardIds: deck.cardIds.filter((id) => id !== cardId) };
  }
  if (deck.cardIds.length >= DECK_SIZE) return deck;
  return { cardIds: [...deck.cardIds, cardId] };
}

export type DeckStats = {
  cards: KnowledgeCard[];
  totalPower: number;
  averagePower: number;
  averageLevel: number;
  domains: { domain: KnowledgeDomain; count: number }[];
  genres: { genre: string; count: number }[];
  abilities: { name: string; detail: string }[];
  isComplete: boolean;
  slotsLeft: number;
};

export function deckStats(deck: DeckStore, collection: KnowledgeCard[]): DeckStats {
  const cards = deck.cardIds
    .map((id) => collection.find((c) => c.cardId === id))
    .filter((c): c is KnowledgeCard => Boolean(c) && isOwned(c!));

  const totalPower = cards.reduce((sum, c) => sum + c.knowledgePower, 0);
  const domainMap = new Map<KnowledgeDomain, number>();
  const genreMap = new Map<string, number>();
  for (const c of cards) {
    domainMap.set(c.domain, (domainMap.get(c.domain) ?? 0) + 1);
    genreMap.set(c.genre, (genreMap.get(c.genre) ?? 0) + 1);
  }

  return {
    cards,
    totalPower,
    averagePower: cards.length ? Math.round(totalPower / cards.length) : 0,
    averageLevel: cards.length
      ? Math.round((cards.reduce((s, c) => s + c.cardLevel, 0) / cards.length) * 10) / 10
      : 0,
    domains: [...domainMap.entries()]
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count),
    genres: [...genreMap.entries()]
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count),
    abilities: cards.map((c) => c.passiveAbility),
    isComplete: cards.length === DECK_SIZE,
    slotsLeft: Math.max(0, DECK_SIZE - cards.length),
  };
}

/** Suggests the strongest legal deck from what the player owns. */
export function autoBuildDeck(collection: KnowledgeCard[]): DeckStore {
  const owned = collection.filter(isOwned).sort((a, b) => b.knowledgePower - a.knowledgePower);
  return { cardIds: owned.slice(0, DECK_SIZE).map((c) => c.cardId) };
}
