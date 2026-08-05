/**
 * Knowledge Tree — the explorer's learning journey per knowledge domain.
 * Progress is part persisted (books + challenges) and part derived from
 * the card collection and guardian record.
 */
import type { KnowledgeCard, KnowledgeDomain } from "@/lib/knowledgeCards";
import { CARD_CATALOGUE } from "@/lib/knowledgeCards";
import { isOwned } from "./collection";
import { GUARDIANS, type BattleStore } from "./guardians";
import { readSlot, writeSlot } from "./storage";

export const KNOWLEDGE_DOMAINS: KnowledgeDomain[] = [
  "Fantasy",
  "Science",
  "History",
  "Technology",
  "Nature",
  "Business",
  "Biography",
  "Arts",
  "Languages",
];

export type DomainRecord = { books: number; challenges: number; xp: number };

export type TreeStore = { byDomain: Record<string, DomainRecord> };

export function emptyDomainRecord(): DomainRecord {
  return { books: 0, challenges: 0, xp: 0 };
}

export function loadTree(): TreeStore {
  const store = readSlot<TreeStore>("tree", { byDomain: {} });
  const byDomain: Record<string, DomainRecord> = {};
  for (const d of KNOWLEDGE_DOMAINS) {
    byDomain[d] = { ...emptyDomainRecord(), ...(store.byDomain?.[d] ?? {}) };
  }
  return { byDomain };
}

export function saveTree(store: TreeStore) {
  writeSlot("tree", store);
}

export type TreeEvent =
  | { type: "book-read" }
  | { type: "challenge-completed" }
  | { type: "xp"; amount: number };

export function applyTreeEvent(
  store: TreeStore,
  domain: KnowledgeDomain,
  event: TreeEvent,
): TreeStore {
  const prev = store.byDomain[domain] ?? emptyDomainRecord();
  const next: DomainRecord = {
    books: prev.books + (event.type === "book-read" ? 1 : 0),
    challenges: prev.challenges + (event.type === "challenge-completed" ? 1 : 0),
    xp:
      prev.xp +
      (event.type === "xp" ? event.amount : event.type === "challenge-completed" ? 15 : 10),
  };
  return { byDomain: { ...store.byDomain, [domain]: next } };
}

export type DomainProgress = {
  domain: KnowledgeDomain;
  books: number;
  challenges: number;
  xp: number;
  cardsOwned: number;
  cardsTotal: number;
  highestCardLevel: number;
  guardianVictories: number;
  /** 0-100 */
  percent: number;
};

const BOOK_TARGET = 10;
const CHALLENGE_TARGET = 10;
const VICTORY_TARGET = 3;

export function domainProgress(
  domain: KnowledgeDomain,
  input: { store: TreeStore; collection: KnowledgeCard[]; battles: BattleStore },
): DomainProgress {
  const record = input.store.byDomain[domain] ?? emptyDomainRecord();
  const inDomain = input.collection.filter((c) => c.domain === domain);
  const owned = inDomain.filter(isOwned);
  const cardsTotal = CARD_CATALOGUE.filter((c) => c.domain === domain).length;

  const guardianVictories = GUARDIANS.filter((g) => g.weakness === domain).reduce(
    (sum, g) => sum + (input.battles.byGuardian[g.id]?.wins ?? 0),
    0,
  );

  const cardPct = cardsTotal ? owned.length / cardsTotal : 0;
  const bookPct = Math.min(1, record.books / BOOK_TARGET);
  const challengePct = Math.min(1, record.challenges / CHALLENGE_TARGET);
  const victoryPct = Math.min(1, guardianVictories / VICTORY_TARGET);

  return {
    domain,
    books: record.books,
    challenges: record.challenges,
    xp: record.xp,
    cardsOwned: owned.length,
    cardsTotal,
    highestCardLevel: owned.reduce((m, c) => Math.max(m, c.cardLevel), 0),
    guardianVictories,
    percent: Math.round(
      (cardPct * 0.5 + challengePct * 0.25 + bookPct * 0.15 + victoryPct * 0.1) * 100,
    ),
  };
}

export type TreeSummary = {
  domains: DomainProgress[];
  primary: DomainProgress | null;
  secondary: DomainProgress | null;
  overall: number;
};

export function treeSummary(input: {
  store: TreeStore;
  collection: KnowledgeCard[];
  battles: BattleStore;
}): TreeSummary {
  const domains = KNOWLEDGE_DOMAINS.map((d) => domainProgress(d, input));
  const ranked = [...domains].sort((a, b) => b.percent - a.percent || b.xp - a.xp);
  return {
    domains,
    primary: ranked[0] ?? null,
    secondary: ranked[1] ?? null,
    overall: domains.length
      ? Math.round(domains.reduce((s, d) => s + d.percent, 0) / domains.length)
      : 0,
  };
}
