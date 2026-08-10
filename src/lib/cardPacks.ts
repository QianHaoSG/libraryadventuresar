/**
 * Library Card Packs — one pack per library, many Knowledge Cards per pack.
 *
 * Everything here is derived from LIBRARY_DEFS + the card catalogue, so adding
 * a new library (with its companion, guardian and cards) requires no new logic.
 */
import { LIBRARY_DEFS, libraryByName, type LibraryDef } from "@/lib/libraries";
import {
  CARD_CATALOGUE,
  RARITY_ORDER,
  packIdForLibrary,
  packNameForLibrary,
  packCodeForLibrary,
  type CardRarity,
  type KnowledgeCard,
} from "@/lib/knowledgeCards";

export type CardPack = {
  packId: string;
  packName: string;
  packCode: string;
  libraryId: string;
  libraryName: string;
  theme: string;
  guardianName: string;
  cards: KnowledgeCard[];
  totalCards: number;
};

function buildPack(def: LibraryDef): CardPack {
  const cards = CARD_CATALOGUE.filter((c) => c.libraryOrigin === def.name);
  return {
    packId: packIdForLibrary(def),
    packName: packNameForLibrary(def),
    packCode: packCodeForLibrary(def),
    libraryId: def.id,
    libraryName: def.name,
    theme: def.theme,
    guardianName: def.guardianName,
    cards,
    totalCards: cards.length,
  };
}

export const CARD_PACKS: CardPack[] = LIBRARY_DEFS.map(buildPack);

export function packForLibrary(libraryName: string): CardPack | null {
  return CARD_PACKS.find((p) => p.libraryName === libraryName) ?? null;
}

export function packById(packId: string): CardPack | null {
  return CARD_PACKS.find((p) => p.packId === packId) ?? null;
}

export function allPackNames(): string[] {
  return CARD_PACKS.map((p) => p.packName);
}

/** Normal, non-Legendary cards — the only cards a book reward may grant. */
export function packRewardPool(libraryName: string): KnowledgeCard[] {
  const pack = packForLibrary(libraryName);
  if (!pack) return [];
  return pack.cards.filter((c) => c.cardType === "Normal" && c.rarity !== "Legendary");
}

/** Picks one eligible normal card from the library's pack, favouring missing cards. */
export function rollPackCard(
  libraryName: string,
  ownedIds: string[] = [],
  rng: () => number = Math.random,
): KnowledgeCard | null {
  const pool = packRewardPool(libraryName);
  if (pool.length === 0) return null;
  const missing = pool.filter((c) => !ownedIds.includes(c.cardId));
  const source = missing.length > 0 ? missing : pool;
  return source[Math.floor(rng() * source.length)] ?? null;
}

export function packGuardianCard(libraryName: string): KnowledgeCard | null {
  const pack = packForLibrary(libraryName);
  return pack?.cards.find((c) => c.cardType === "Guardian") ?? null;
}

export type PackProgress = {
  pack: CardPack;
  owned: number;
  total: number;
  missing: number;
  duplicates: number;
  completion: number;
  byRarity: Record<CardRarity, { owned: number; total: number }>;
  guardianOwned: boolean;
};

/**
 * Progress for one pack, measured against the player's resolved collection.
 */
export function packProgress(pack: CardPack, collection: KnowledgeCard[]): PackProgress {
  const resolved = pack.cards.map(
    (c) => collection.find((x) => x.cardId === c.cardId) ?? c,
  );
  const owned = resolved.filter((c) => c.collectionStatus !== "unowned");
  const byRarity = Object.fromEntries(
    RARITY_ORDER.map((r) => [
      r,
      {
        owned: owned.filter((c) => c.rarity === r).length,
        total: resolved.filter((c) => c.rarity === r).length,
      },
    ]),
  ) as PackProgress["byRarity"];

  return {
    pack,
    owned: owned.length,
    total: resolved.length,
    missing: resolved.length - owned.length,
    duplicates: owned.reduce((n, c) => n + c.duplicateCount, 0),
    completion: resolved.length ? Math.round((owned.length / resolved.length) * 100) : 0,
    byRarity,
    guardianOwned: resolved.some(
      (c) => c.cardType === "Guardian" && c.collectionStatus !== "unowned",
    ),
  };
}

export function allPackProgress(collection: KnowledgeCard[]): PackProgress[] {
  return CARD_PACKS.map((p) => packProgress(p, collection));
}

/** Convenience for callers that only hold a library name. */
export function packProgressForLibrary(
  libraryName: string,
  collection: KnowledgeCard[],
): PackProgress | null {
  const def = libraryByName(libraryName);
  const pack = def ? packForLibrary(def.name) : null;
  return pack ? packProgress(pack, collection) : null;
}
