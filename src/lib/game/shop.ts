/**
 * Explorer Shop — cosmetic-only catalogue and ownership store.
 * Cosmetics never affect gameplay balance: they are pure presentation.
 */
import { readSlot, writeSlot } from "./storage";

export type CosmeticKind =
  | "banner"
  | "frame"
  | "title"
  | "sleeve"
  | "companion-skin"
  | "background"
  | "achievement-frame";

export const COSMETIC_KINDS: { kind: CosmeticKind; label: string }[] = [
  { kind: "banner", label: "Explorer Banners" },
  { kind: "frame", label: "Avatar Frames" },
  { kind: "title", label: "Player Titles" },
  { kind: "sleeve", label: "Card Sleeves" },
  { kind: "companion-skin", label: "Companion Skins" },
  { kind: "background", label: "Profile Backgrounds" },
  { kind: "achievement-frame", label: "Achievement Frames" },
];

export type Cosmetic = {
  id: string;
  kind: CosmeticKind;
  name: string;
  description: string;
  price: number;
  /** CSS background used for the preview swatch and, where relevant, the UI. */
  preview: string;
  /** Ring / accent colour applied by frames. */
  accent?: string;
  /** Hidden from the shop catalogue — granted only by secret content. */
  secret?: boolean;
};

const G = (v: string) => v;

export const COSMETICS: Cosmetic[] = [
  /* ------------------------------- banners ------------------------------- */
  {
    id: "banner-forest",
    kind: "banner",
    name: "Verdant Hall",
    description: "The default banner of every new explorer.",
    price: 0,
    preview: G("var(--gradient-forest)"),
  },
  {
    id: "banner-gilded",
    kind: "banner",
    name: "Gilded Archive",
    description: "Gold leaf pressed into the reading hall walls.",
    price: 240,
    preview: G("var(--gradient-gold)"),
  },
  {
    id: "banner-arcane",
    kind: "banner",
    name: "Arcane Twilight",
    description: "Dusk light through stained-glass index windows.",
    price: 380,
    preview: G("linear-gradient(135deg, var(--arcane), var(--forest-deep))"),
  },
  {
    id: "banner-ember",
    kind: "banner",
    name: "Emberbound Atlas",
    description: "For explorers who read by firelight.",
    price: 520,
    preview: G("linear-gradient(135deg, var(--ember), var(--bark-deep))"),
  },

  /* ------------------------------- frames -------------------------------- */
  {
    id: "frame-wood",
    kind: "frame",
    name: "Bark Ring",
    description: "Simple carved timber around your portrait.",
    price: 0,
    preview: G("linear-gradient(135deg, var(--bark), var(--bark-deep))"),
    accent: "var(--bark)",
  },
  {
    id: "frame-silver",
    kind: "frame",
    name: "Silverleaf Ring",
    description: "Polished silver etched with reading runes.",
    price: 200,
    preview: G("linear-gradient(135deg, var(--arcane), var(--forest))"),
    accent: "var(--arcane)",
  },
  {
    id: "frame-gold",
    kind: "frame",
    name: "Grand Librarian Ring",
    description: "Reserved for explorers of considerable renown.",
    price: 450,
    preview: G("var(--gradient-gold)"),
    accent: "var(--gold)",
  },

  /* ------------------------------- titles -------------------------------- */
  {
    id: "title-wanderer",
    kind: "title",
    name: "Shelf Wanderer",
    description: "Where the aisles go, you follow.",
    price: 0,
    preview: G("var(--gradient-forest)"),
  },
  {
    id: "title-cardbound",
    kind: "title",
    name: "Cardbound",
    description: "Your deck speaks before you do.",
    price: 160,
    preview: G("var(--gradient-gold)"),
  },
  {
    id: "title-guardiansbane",
    kind: "title",
    name: "Guardian's Bane",
    description: "Awarded in spirit to relentless challengers.",
    price: 320,
    preview: G("linear-gradient(135deg, var(--ember), var(--gold))"),
  },
  {
    id: "title-keeper",
    kind: "title",
    name: "Keeper of Halls",
    description: "Every reading room knows your footsteps.",
    price: 600,
    preview: G("linear-gradient(135deg, var(--gold), var(--arcane))"),
  },

  {
    id: "title-hidden-library",
    kind: "title",
    name: "Keeper of the Hidden Library",
    description: "Granted only to those who found the room between the rooms.",
    price: 0,
    preview: G("var(--gradient-secret)"),
    secret: true,
  },

  /* ------------------------------- sleeves ------------------------------- */
  {
    id: "sleeve-linen",
    kind: "sleeve",
    name: "Linen Sleeve",
    description: "Plain, sturdy, library-issued.",
    price: 0,
    preview: G("linear-gradient(135deg, var(--bark), var(--forest-deep))"),
  },
  {
    id: "sleeve-runic",
    kind: "sleeve",
    name: "Runic Sleeve",
    description: "Faint glyphs shift when the card is drawn.",
    price: 220,
    preview: G("linear-gradient(135deg, var(--arcane), var(--gold-soft))"),
  },
  {
    id: "sleeve-emberweave",
    kind: "sleeve",
    name: "Emberweave Sleeve",
    description: "Woven with threads that hold warmth.",
    price: 400,
    preview: G("linear-gradient(135deg, var(--ember), var(--gold))"),
  },

  /* ---------------------------- companion skins --------------------------- */
  {
    id: "skin-natural",
    kind: "companion-skin",
    name: "Natural Coat",
    description: "Your companion, exactly as you met them.",
    price: 0,
    preview: G("var(--gradient-forest)"),
  },
  {
    id: "skin-moonlit",
    kind: "companion-skin",
    name: "Moonlit Coat",
    description: "A soft silver sheen for late-night reading.",
    price: 280,
    preview: G("linear-gradient(135deg, var(--arcane), var(--gold-soft))"),
  },
  {
    id: "skin-gilded",
    kind: "companion-skin",
    name: "Gilded Coat",
    description: "Ceremonial gold, worn only on festival days.",
    price: 500,
    preview: G("var(--gradient-gold)"),
  },

  /* ----------------------------- backgrounds ------------------------------ */
  {
    id: "bg-reading-room",
    kind: "background",
    name: "Reading Room",
    description: "Quiet green light and long tables.",
    price: 0,
    preview: G("linear-gradient(160deg, var(--forest-deep), var(--bark-deep))"),
  },
  {
    id: "bg-star-index",
    kind: "background",
    name: "Star Index",
    description: "A ceiling mapped like a night sky of call numbers.",
    price: 300,
    preview: G("linear-gradient(160deg, var(--arcane), var(--bark-deep))"),
  },
  {
    id: "bg-golden-stacks",
    kind: "background",
    name: "Golden Stacks",
    description: "Late sun across endless shelves.",
    price: 460,
    preview: G("linear-gradient(160deg, var(--gold-soft), var(--bark-deep))"),
  },

  /* -------------------------- achievement frames -------------------------- */
  {
    id: "achframe-plain",
    kind: "achievement-frame",
    name: "Plain Badge Frame",
    description: "Understated, like a good footnote.",
    price: 0,
    preview: G("linear-gradient(135deg, var(--bark), var(--forest))"),
  },
  {
    id: "achframe-laurel",
    kind: "achievement-frame",
    name: "Laurel Badge Frame",
    description: "Woven laurel for a decorated explorer.",
    price: 260,
    preview: G("linear-gradient(135deg, var(--forest), var(--gold-soft))"),
  },
  {
    id: "achframe-arcane",
    kind: "achievement-frame",
    name: "Arcane Badge Frame",
    description: "Softly humming with stored knowledge.",
    price: 540,
    preview: G("linear-gradient(135deg, var(--arcane), var(--gold))"),
  },
];

export function cosmeticById(id: string): Cosmetic | null {
  return COSMETICS.find((c) => c.id === id) ?? null;
}

export function cosmeticsOfKind(kind: CosmeticKind, ownedIds: string[] = []): Cosmetic[] {
  // Secret cosmetics stay out of the shop until they have actually been granted.
  return COSMETICS.filter((c) => c.kind === kind && (!c.secret || ownedIds.includes(c.id)));
}

export const DEFAULT_EQUIPPED: Record<CosmeticKind, string> = {
  banner: "banner-forest",
  frame: "frame-wood",
  title: "title-wanderer",
  sleeve: "sleeve-linen",
  "companion-skin": "skin-natural",
  background: "bg-reading-room",
  "achievement-frame": "achframe-plain",
};

const FREE_IDS = COSMETICS.filter((c) => c.price === 0 && !c.secret).map((c) => c.id);

export type ShopStore = {
  owned: string[];
  equipped: Record<CosmeticKind, string>;
};

export function emptyShop(): ShopStore {
  return { owned: [...FREE_IDS], equipped: { ...DEFAULT_EQUIPPED } };
}

export function loadShop(): ShopStore {
  const stored = readSlot<ShopStore>("shop", emptyShop());
  return {
    owned: Array.from(new Set([...FREE_IDS, ...(stored.owned ?? [])])),
    equipped: { ...DEFAULT_EQUIPPED, ...(stored.equipped ?? {}) },
  };
}

/** Readable mirrors of the equipped slots, kept for external/debug inspection. */
const MIRROR_KEYS: Record<CosmeticKind, string> = {
  banner: "equippedBanner",
  frame: "equippedAvatarBorder",
  title: "equippedTitle",
  sleeve: "equippedCardSleeve",
  "companion-skin": "equippedCompanionSkin",
  background: "equippedBackground",
  "achievement-frame": "equippedAchievementFrame",
};

export function saveShop(store: ShopStore) {
  writeSlot("shop", store);
  try {
    for (const [kind, key] of Object.entries(MIRROR_KEYS)) {
      const id = store.equipped[kind as CosmeticKind];
      if (id) localStorage.setItem(key, id);
    }
  } catch {
    /* storage unavailable */
  }
}

export function isOwnedCosmetic(store: ShopStore, id: string) {
  return store.owned.includes(id);
}

export function isEquipped(store: ShopStore, id: string) {
  const c = cosmeticById(id);
  return Boolean(c && store.equipped[c.kind] === id);
}

/** Pure purchase attempt — the caller deducts coins when `ok` is true. */
export function buyCosmetic(
  store: ShopStore,
  id: string,
  coins: number,
): { store: ShopStore; ok: boolean; cost: number; reason?: string } {
  const cosmetic = cosmeticById(id);
  if (!cosmetic) return { store, ok: false, cost: 0, reason: "Unknown item" };
  if (isOwnedCosmetic(store, id)) return { store, ok: false, cost: 0, reason: "Already owned" };
  if (cosmetic.secret)
    return { store, ok: false, cost: 0, reason: "Earned, never bought" };
  if (coins < cosmetic.price)
    return { store, ok: false, cost: cosmetic.price, reason: "Not enough coins" };
  return {
    store: { ...store, owned: [...store.owned, id] },
    ok: true,
    cost: cosmetic.price,
  };
}

export function equipCosmetic(store: ShopStore, id: string): ShopStore {
  const cosmetic = cosmeticById(id);
  if (!cosmetic || !isOwnedCosmetic(store, id)) return store;
  return { ...store, equipped: { ...store.equipped, [cosmetic.kind]: id } };
}

/** Grants a cosmetic without spending coins (achievement rewards). */
export function grantCosmetic(store: ShopStore, id: string): ShopStore {
  if (!cosmeticById(id) || isOwnedCosmetic(store, id)) return store;
  return { ...store, owned: [...store.owned, id] };
}

export function equippedCosmetic(store: ShopStore, kind: CosmeticKind): Cosmetic {
  return cosmeticById(store.equipped[kind]) ?? cosmeticById(DEFAULT_EQUIPPED[kind])!;
}
