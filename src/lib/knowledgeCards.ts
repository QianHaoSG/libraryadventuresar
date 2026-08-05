/**
 * Knowledge Cards — collectible RPG cards representing knowledge domains.
 * Designed to be reused by Deck Builder, Guardian Battles, Library Rewards,
 * Trading and the Achievement system.
 */

export type KnowledgeDomain =
  | "Fantasy"
  | "Science"
  | "History"
  | "Technology"
  | "Nature"
  | "Business"
  | "Biography"
  | "Arts"
  | "Languages";

export type CardRarity = "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary";

export type CardFrame = "wood" | "bronze" | "silver" | "gold" | "arcane";

export type CollectionStatus = "unowned" | "owned" | "duplicate" | "maxed";

export type KnowledgeCard = {
  cardId: string;
  cardName: string;
  domain: KnowledgeDomain;
  genre: string;
  /** Primary battle stat used in Guardian Battles. */
  knowledgePower: number;
  passiveAbility: { name: string; detail: string };
  lore: string;
  rarity: CardRarity;
  cardLevel: number;
  experience: number;
  collectionSet: string;
  /** Library where this card can be obtained. */
  libraryOrigin: string;
  /** Optional future expansion: the scanned book that produced this card. */
  bookSource: { isbn: string; title: string } | null;
  artwork: { gradient: string; icon: string };
  cardFrame: CardFrame;
  dateObtained: string | null;
  firstOwner: string | null;
  duplicateCount: number;
  collectionStatus: CollectionStatus;
};

export const RARITY_ORDER: CardRarity[] = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
];

export const RARITY_STYLE: Record<CardRarity, { frame: CardFrame; ring: string; label: string }> = {
  Common: { frame: "wood", ring: "var(--bark)", label: "Common" },
  Uncommon: { frame: "bronze", ring: "var(--forest)", label: "Uncommon" },
  Rare: { frame: "silver", ring: "var(--arcane)", label: "Rare" },
  Epic: { frame: "gold", ring: "var(--ember)", label: "Epic" },
  Legendary: { frame: "arcane", ring: "var(--gold)", label: "Legendary" },
};

export const DOMAIN_ART: Record<KnowledgeDomain, { gradient: string; icon: string }> = {
  Fantasy: { gradient: "linear-gradient(150deg, var(--gold-soft), var(--arcane))", icon: "sparkles" },
  Science: { gradient: "linear-gradient(150deg, var(--arcane), var(--forest-deep))", icon: "flask" },
  History: { gradient: "linear-gradient(150deg, var(--bark), var(--gold))", icon: "scroll" },
  Technology: { gradient: "linear-gradient(150deg, var(--arcane), var(--bark-deep))", icon: "cpu" },
  Nature: { gradient: "linear-gradient(150deg, var(--forest), var(--forest-deep))", icon: "leaf" },
  Business: { gradient: "linear-gradient(150deg, var(--gold), var(--bark-deep))", icon: "coins" },
  Biography: { gradient: "linear-gradient(150deg, var(--gold-soft), var(--bark))", icon: "user" },
  Arts: { gradient: "linear-gradient(150deg, var(--ember), var(--gold-soft))", icon: "palette" },
  Languages: { gradient: "linear-gradient(150deg, var(--forest), var(--gold-soft))", icon: "languages" },
};

function makeCard(
  partial: Omit<
    KnowledgeCard,
    | "cardLevel"
    | "experience"
    | "dateObtained"
    | "firstOwner"
    | "duplicateCount"
    | "collectionStatus"
    | "artwork"
    | "cardFrame"
    | "bookSource"
  > & { bookSource?: KnowledgeCard["bookSource"] },
): KnowledgeCard {
  return {
    ...partial,
    bookSource: partial.bookSource ?? null,
    artwork: DOMAIN_ART[partial.domain],
    cardFrame: RARITY_STYLE[partial.rarity].frame,
    cardLevel: 1,
    experience: 0,
    dateObtained: null,
    firstOwner: null,
    duplicateCount: 0,
    collectionStatus: "unowned",
  };
}

/** Master catalogue. New cards can be appended freely. */
export const CARD_CATALOGUE: KnowledgeCard[] = [
  makeCard({
    cardId: "kc-lantern-first-pages",
    cardName: "Lantern of First Pages",
    domain: "Fantasy",
    genre: "Epic Fantasy",
    knowledgePower: 120,
    passiveAbility: { name: "Kindled Focus", detail: "+5% XP from every quest completed." },
    lore: "Lit by the very first story a reader ever finished alone.",
    rarity: "Common",
    collectionSet: "Founding Pages",
    libraryOrigin: "Bishan Public Library",
  }),
  makeCard({
    cardId: "kc-whispering-index",
    cardName: "Whispering Index",
    domain: "Languages",
    genre: "Linguistics",
    knowledgePower: 180,
    passiveAbility: { name: "Tongue of Shelves", detail: "Reveals one hidden AR object per library." },
    lore: "Every entry murmurs the page it points toward.",
    rarity: "Uncommon",
    collectionSet: "Founding Pages",
    libraryOrigin: "library@orchard",
  }),
  makeCard({
    cardId: "kc-gilded-bookmark",
    cardName: "Gilded Bookmark",
    domain: "History",
    genre: "Chronicle",
    knowledgePower: 240,
    passiveAbility: { name: "Held Place", detail: "Streaks survive one missed day." },
    lore: "Pressed flat inside a chronicle no one has closed since 1823.",
    rarity: "Rare",
    collectionSet: "Archive Relics",
    libraryOrigin: "National Library, Bugis",
  }),
  makeCard({
    cardId: "kc-mossbound-atlas",
    cardName: "Mossbound Atlas",
    domain: "Nature",
    genre: "Field Guide",
    knowledgePower: 310,
    passiveAbility: { name: "Green Survey", detail: "+15% Library Reputation from quests." },
    lore: "Its coastlines shift as the seasons redraw them.",
    rarity: "Epic",
    collectionSet: "Wildgrowth",
    libraryOrigin: "Tampines Regional Library",
  }),
  makeCard({
    cardId: "kc-codex-embers",
    cardName: "Codex of Embers",
    domain: "Science",
    genre: "Thermodynamics",
    knowledgePower: 330,
    passiveAbility: { name: "Slow Burn", detail: "+20 Knowledge Power in Guardian Battles." },
    lore: "Warm to the touch. Warmer when you understand it.",
    rarity: "Epic",
    collectionSet: "Ember Hoard",
    libraryOrigin: "Woodlands Regional Library",
  }),
  makeCard({
    cardId: "kc-construct-schematic",
    cardName: "Schematic of the Construct",
    domain: "Technology",
    genre: "Engineering",
    knowledgePower: 290,
    passiveAbility: { name: "Overclock", detail: "Guardian progress gains +10%." },
    lore: "Folded seven times, and still it will not lie flat.",
    rarity: "Rare",
    collectionSet: "Clockwork Foundry",
    libraryOrigin: "Jurong Regional Library",
  }),
  makeCard({
    cardId: "kc-ledger-valour",
    cardName: "Ledger of Quiet Valour",
    domain: "Business",
    genre: "Case Studies",
    knowledgePower: 260,
    passiveAbility: { name: "Compound Interest", detail: "+10% coins from all sources." },
    lore: "Every entry is a decision someone made at 3 a.m.",
    rarity: "Rare",
    collectionSet: "Hall of Valour",
    libraryOrigin: "Queenstown Public Library",
  }),
  makeCard({
    cardId: "kc-portrait-unnamed",
    cardName: "Portrait of the Unnamed Reader",
    domain: "Biography",
    genre: "Memoir",
    knowledgePower: 200,
    passiveAbility: { name: "Kindred", detail: "+25% Companion Friendship gains." },
    lore: "No plaque, no dates — only a face mid-sentence.",
    rarity: "Uncommon",
    collectionSet: "Archive Relics",
    libraryOrigin: "National Library, Bugis",
  }),
  makeCard({
    cardId: "kc-starlit-score",
    cardName: "Starlit Score",
    domain: "Arts",
    genre: "Composition",
    knowledgePower: 300,
    passiveAbility: { name: "Night Chorus", detail: "Daily Bonus doubled once per week." },
    lore: "Play it under a skylight and the notes find their constellation.",
    rarity: "Epic",
    collectionSet: "Deep Starfield",
    libraryOrigin: "Punggol Regional Library",
  }),
  makeCard({
    cardId: "kc-crown-archive",
    cardName: "Crown of the Archive",
    domain: "Fantasy",
    genre: "Mythos",
    knowledgePower: 500,
    passiveAbility: { name: "Sovereign Recall", detail: "Revive once during a Guardian Battle." },
    lore: "Worn only by those who finished the book nobody else would.",
    rarity: "Legendary",
    collectionSet: "Archive Relics",
    libraryOrigin: "National Library, Bugis",
  }),
];

export function catalogueCard(cardId: string) {
  return CARD_CATALOGUE.find((c) => c.cardId === cardId) ?? null;
}

export function cardsForLibrary(library: string) {
  return CARD_CATALOGUE.filter((c) => c.libraryOrigin === library);
}

/* ------------------------------ persistence ------------------------------ */

export type CardStore = { byCard: Record<string, KnowledgeCard> };

const STORAGE_KEY = "libraries-adventure:cards:v1";

export function loadCardStore(): CardStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CardStore;
      if (parsed?.byCard) return parsed;
    }
  } catch {
    /* fall through */
  }
  return { byCard: {} };
}

export function saveCardStore(store: CardStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable */
  }
}

/** Merges catalogue definition with the player's persistent card state. */
export function resolveCard(cardId: string, store: CardStore): KnowledgeCard | null {
  const base = catalogueCard(cardId);
  if (!base) return null;
  const owned = store.byCard[cardId];
  return owned ? { ...base, ...owned } : base;
}

export function resolveCollection(store: CardStore): KnowledgeCard[] {
  return CARD_CATALOGUE.map((c) => ({ ...c, ...(store.byCard[c.cardId] ?? {}) }));
}

/** Grants a card, converting repeats into duplicates + card experience. */
export function grantCard(
  store: CardStore,
  cardId: string,
  owner: string,
  bookSource?: KnowledgeCard["bookSource"],
): { store: CardStore; card: KnowledgeCard | null; isNew: boolean } {
  const base = catalogueCard(cardId);
  if (!base) return { store, card: null, isNew: false };
  const existing = store.byCard[cardId];
  const now = new Date().toISOString();

  if (!existing) {
    const card: KnowledgeCard = {
      ...base,
      dateObtained: now,
      firstOwner: owner,
      duplicateCount: 0,
      collectionStatus: "owned",
      bookSource: bookSource ?? base.bookSource,
    };
    return { store: { byCard: { ...store.byCard, [cardId]: card } }, card, isNew: true };
  }

  const experience = existing.experience + 40;
  const cardLevel = Math.max(1, Math.floor(experience / 100) + 1);
  const card: KnowledgeCard = {
    ...base,
    ...existing,
    experience,
    cardLevel,
    knowledgePower: base.knowledgePower + (cardLevel - 1) * 25,
    duplicateCount: existing.duplicateCount + 1,
    collectionStatus: cardLevel >= 5 ? "maxed" : "duplicate",
    bookSource: existing.bookSource ?? bookSource ?? null,
  };
  return { store: { byCard: { ...store.byCard, [cardId]: card } }, card, isNew: false };
}
