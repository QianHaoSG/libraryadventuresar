import { LIBRARY_DEFS, type LibraryDef } from "@/lib/libraries";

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

/** Guardian cards drop only from Guardian Battles, Secret cards from secret quests. */
export type CardType = "Normal" | "Guardian" | "Secret";

export const CARD_TYPES: CardType[] = ["Normal", "Guardian", "Secret"];


export type KnowledgeCard = {
  cardId: string;
  cardName: string;
  domain: KnowledgeDomain;
  genre: string;
  /** Primary battle stat used in Guardian Battles. */
  knowledgePower: number;
  passiveAbility: { name: string; detail: string };
  lore: string;
  /** Optional learning note shown in the Card Detail view. Not required on every card. */
  knowledgeInsight?: string;
  rarity: CardRarity;
  cardLevel: number;
  experience: number;
  /** Collection Set — always the owning library's pack name. */
  collectionSet: string;
  /** Library where this card can be obtained. */
  libraryOrigin: string;
  /** Pack this card belongs to (see lib/cardPacks). */
  packId: string;
  /** Human-readable pack code, e.g. JUR-001. */
  cardCode: string;
  /** Normal cards drop from Knowledge Challenges; Guardian cards never do. */
  cardType: CardType;

  /** Optional future expansion: the scanned book that produced this card. */
  bookSource: { isbn: string; title: string } | null;
  /**
   * Card artwork. `image` is the optional generated illustration; when it is
   * absent the gradient + icon fallback is used (all existing cards).
   */
  artwork: { image?: string; gradient: string; icon: string; alt?: string };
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
    | "packId"
    | "cardCode"
    | "cardType"
  > & {
    bookSource?: KnowledgeCard["bookSource"];
    packId?: string;
    cardCode?: string;
    cardType?: CardType;
  },
): KnowledgeCard {
  return {
    ...partial,
    packId: partial.packId ?? "",
    cardCode: partial.cardCode ?? "",
    cardType: partial.cardType ?? "Normal",
    bookSource: partial.bookSource ?? null,
    artwork: { ...DOMAIN_ART[partial.domain] },
    cardFrame: RARITY_STYLE[partial.rarity].frame,

    cardLevel: 1,
    experience: 0,
    dateObtained: null,
    firstOwner: null,
    duplicateCount: 0,
    collectionStatus: "unowned",
  };
}

/** Legendary trophy card granted only for defeating the Secret Guardian. */
export const SECRET_GUARDIAN_CARD_ID = "kc-guardian-unwritten";

/** Collection Set every Secret Questline reward belongs to. */
export const HIDDEN_LIBRARY_SET = "The Hidden Library";

/**
 * Secret Questline rewards (card or Guardian relic). These are granted BY the
 * questline, so they must never count toward its unlock requirements.
 */
export function isHiddenLibraryCard(card: { collectionSet: string; cardType: CardType }) {
  return card.collectionSet === HIDDEN_LIBRARY_SET || card.cardType === "Secret";
}

/** Hand-authored signature cards. Never remove entries — only append. */
const SIGNATURE_CARDS: KnowledgeCard[] = [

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
  /**
   * Secret Questline reward — never rollable from packs or Guardian battles.
   * Granted only by completing "The Hidden Library" questline.
   */
  makeCard({
    cardId: "card-secret-unwritten",
    cardName: "The Unwritten Page",
    domain: "Fantasy",
    genre: "Secret Lore",
    knowledgePower: 999,
    passiveAbility: {
      name: "Blank. Warm. Waiting.",
      detail: "Write what happens next yourself: +50 Knowledge Power in every battle.",
    },
    lore: "The last page of the room between the rooms. It has been waiting for your handwriting.",
    rarity: "Epic",
    collectionSet: "The Hidden Library",
    libraryOrigin: "The Hidden Library",
    packId: "pack-hidden-library",
    cardCode: "HID-001",
    cardType: "Secret",
  }),
  /**
   * Secret Guardian trophy — the ONLY drop for defeating "The Unwritten".
   * Guardian type + Hidden Library origin keeps it out of every pack roll,
   * Knowledge Challenge reward and random award path.
   */
  makeCard({
    cardId: SECRET_GUARDIAN_CARD_ID,
    cardName: "Sigil of the Unwritten",
    domain: "Fantasy",
    genre: "Guardian Relic",
    knowledgePower: 1200,
    passiveAbility: {
      name: "Authorship",
      detail:
        "You wrote the ending: +75 Knowledge Power against every Guardian and one free revive per battle.",
    },
    lore:
      "Pressed from the ink The Unwritten bled when it finally bowed. Proof that the room between the rooms opened for you — and closed behind you.",
    rarity: "Legendary",
    collectionSet: "The Hidden Library",
    libraryOrigin: "The Hidden Library",
    packId: "pack-hidden-library",
    cardCode: "HID-G01",
    cardType: "Guardian",
  }),
];



/* ------------------------- generated library packs ------------------------ */

/**
 * Every library owns a Knowledge Pack made of MANY cards.
 * The rarity mix below is configuration — change the numbers and every
 * library pack resizes. Adding a new library to LIBRARY_DEFS automatically
 * produces its pack, its cards and its Guardian Legendary card.
 */
export const PACK_RARITY_MIX: Record<Exclude<CardRarity, "Legendary">, number> = {
  Common: 5,
  Uncommon: 3,
  Rare: 2,
  Epic: 2,
};

/** Each library also gets exactly this many Guardian Legendary cards. */
export const GUARDIAN_CARDS_PER_PACK = 1;

export function packNameForLibrary(def: LibraryDef) {
  const base = def.shortName.replace(/\s+(Public|Regional)(\s+Library)?$/i, "").replace(/\s+Library$/i, "");
  return `${base} Knowledge Pack`;
}

export function packIdForLibrary(def: LibraryDef) {
  return `pack-${def.id.replace(/^lib-/, "")}`;
}

/** Short uppercase code used in card codes, e.g. JUR-001. */
export function packCodeForLibrary(def: LibraryDef) {
  return def.id.replace(/^lib-/, "").replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase();
}

const RARITY_NOUNS: Record<Exclude<CardRarity, "Legendary">, string[]> = {
  Common: ["Primer", "Reading Slip", "Shelf Marker", "Margin Note", "Borrowed Leaf", "Index Card"],
  Uncommon: ["Compendium", "Cipher Wheel", "Lantern Sketch", "Field Journal"],
  Rare: ["Codex", "Astrolabe", "Reliquary", "Sunken Chart"],
  Epic: ["Grand Atlas", "Sealed Manuscript", "Oracle Lens", "Riddle Engine"],
};

const RARITY_POWER: Record<CardRarity, number> = {
  Common: 110,
  Uncommon: 175,
  Rare: 250,
  Epic: 320,
  Legendary: 480,
};

const ABILITIES: Record<Exclude<CardRarity, "Legendary">, { name: string; detail: string }[]> = {
  Common: [
    { name: "Steady Reader", detail: "+3% XP from Knowledge Challenges." },
    { name: "Quiet Focus", detail: "+2 coins per quest completed." },
  ],
  Uncommon: [
    { name: "Shelf Sense", detail: "+8% Library Reputation at this library." },
    { name: "Marginalia", detail: "+10 Knowledge Power while defending." },
  ],
  Rare: [
    { name: "Deep Index", detail: "Reveals one extra hidden AR object per visit." },
    { name: "Bound Insight", detail: "+15 Knowledge Power in Guardian Battles." },
  ],
  Epic: [
    { name: "Archive Surge", detail: "+20% coins from book rewards." },
    { name: "Living Pages", detail: "Guardian progress gains +12%." },
  ],
};

const PACK_DOMAINS: KnowledgeDomain[] = [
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

function themeWord(theme: string) {
  return theme.split(" ")[0] ?? theme;
}

function generatedNormals(def: LibraryDef, existing: KnowledgeCard[]): KnowledgeCard[] {
  const out: KnowledgeCard[] = [];
  const packId = packIdForLibrary(def);
  const set = packNameForLibrary(def);
  const word = themeWord(def.theme);
  let seed = LIBRARY_DEFS.findIndex((l) => l.id === def.id);
  if (seed < 0) seed = 0;

  (Object.keys(PACK_RARITY_MIX) as Exclude<CardRarity, "Legendary">[]).forEach((rarity) => {
    const have = existing.filter((c) => c.rarity === rarity && c.cardType === "Normal").length;
    const need = Math.max(0, PACK_RARITY_MIX[rarity] - have);
    for (let i = 0; i < need; i++) {
      const nouns = RARITY_NOUNS[rarity];
      const noun = nouns[i % nouns.length]!;
      const domain = PACK_DOMAINS[(seed * 3 + out.length + i) % PACK_DOMAINS.length]!;
      const ability = ABILITIES[rarity][(seed + i) % ABILITIES[rarity].length]!;
      out.push(
        makeCard({
          cardId: `kc-${def.id.replace(/^lib-/, "")}-${rarity.toLowerCase()}-${i + 1}`,
          cardName: `${word} ${noun}`,
          domain,
          genre: def.theme,
          knowledgePower: RARITY_POWER[rarity] + i * 12,
          passiveAbility: ability,
          lore: `Catalogued deep inside the ${def.theme} of ${def.shortName}.`,
          rarity,
          collectionSet: set,
          libraryOrigin: def.name,
          packId,
          cardType: "Normal",
        }),
      );
    }
  });

  return out;
}

function guardianCard(def: LibraryDef): KnowledgeCard {
  return makeCard({
    cardId: `kc-guardian-${def.id.replace(/^lib-/, "")}`,
    cardName: def.guardianName,
    domain: PACK_DOMAINS[LIBRARY_DEFS.findIndex((l) => l.id === def.id) % PACK_DOMAINS.length]!,
    genre: "Guardian Relic",
    knowledgePower: RARITY_POWER.Legendary,
    passiveAbility: {
      name: "Warden's Mandate",
      detail: `Command the ${def.theme}: +40 Knowledge Power against every Guardian.`,
    },
    lore: `Sealed within ${def.shortName}. Only the Explorer who defeats ${def.guardianName} may carry it.`,
    rarity: "Legendary",
    collectionSet: packNameForLibrary(def),
    libraryOrigin: def.name,
    packId: packIdForLibrary(def),
    cardType: "Guardian",
  });
}

function buildCatalogue(): KnowledgeCard[] {
  const cards: KnowledgeCard[] = [];

  for (const def of LIBRARY_DEFS) {
    const packId = packIdForLibrary(def);
    const set = packNameForLibrary(def);
    // Signature cards keep their identity but join their library's pack.
    const signature = SIGNATURE_CARDS.filter((c) => c.libraryOrigin === def.name).map((c) => ({
      ...c,
      packId,
      collectionSet: set,
    }));
    const packCards = [...signature, ...generatedNormals(def, signature), guardianCard(def)];
    const code = packCodeForLibrary(def);
    packCards.forEach((c, i) => {
      cards.push({ ...c, cardCode: `${code}-${String(i + 1).padStart(3, "0")}` });
    });
  }

  // Any signature card whose library is not in LIBRARY_DEFS still belongs here.
  for (const c of SIGNATURE_CARDS) {
    if (!cards.some((x) => x.cardId === c.cardId)) cards.push(c);
  }

  return cards;
}

/** Master catalogue: signature cards + every generated library pack card. */
export const CARD_CATALOGUE: KnowledgeCard[] = buildCatalogue();

export function catalogueCard(cardId: string) {
  return CARD_CATALOGUE.find((c) => c.cardId === cardId) ?? null;
}

export function cardsForLibrary(library: string) {
  return CARD_CATALOGUE.filter((c) => c.libraryOrigin === library);
}

/** Cards a Knowledge Challenge may award: normal cards only, never Guardian. */
export function rewardableCardsForLibrary(library: string) {
  return cardsForLibrary(library).filter(
    (c) => c.cardType === "Normal" && c.rarity !== "Legendary",
  );
}

export function guardianCardForLibrary(library: string) {
  return CARD_CATALOGUE.find((c) => c.libraryOrigin === library && c.cardType === "Guardian") ?? null;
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
