/**
 * Cosmetic presentation layer.
 *
 * The shop already owns the catalogue + ownership/equip state; this module is
 * the single place that turns an equipped `Cosmetic` into concrete CSS so every
 * surface (profile, HUD, cards, companion) renders it identically.
 */
import { cosmeticById, DEFAULT_EQUIPPED, type Cosmetic, type CosmeticKind } from "./shop";

export type CosmeticTier = "common" | "rare" | "epic" | "legendary";

/** Price is the catalogue's existing prestige signal — reuse it as the tier. */
export function cosmeticTier(cosmetic: Cosmetic): CosmeticTier {
  if (cosmetic.price <= 0) return "common";
  if (cosmetic.price < 300) return "rare";
  if (cosmetic.price < 500) return "epic";
  return "legendary";
}

export const TIER_LABEL: Record<CosmeticTier, string> = {
  common: "Common",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

export function defaultCosmetic(kind: CosmeticKind): Cosmetic {
  return cosmeticById(DEFAULT_EQUIPPED[kind])!;
}

/* --------------------------------- frames -------------------------------- */

export type FrameStyle = {
  tier: CosmeticTier;
  /** Border thickness in px. */
  pad: number;
  /** Border fill (the cosmetic gradient). */
  background: string;
  /** Outer glow. */
  glow: string;
  /** Slow rotating halo behind the frame (epic + legendary only). */
  halo: string | null;
  /** Gentle breathing glow. */
  pulse: boolean;
  /** Small decorative sparkle in the corner. */
  sparkle: boolean;
};

export function frameStyle(cosmetic: Cosmetic): FrameStyle {
  const tier = cosmeticTier(cosmetic);
  const accent = cosmetic.accent ?? "var(--gold)";
  const base: FrameStyle = {
    tier,
    pad: 2,
    background: cosmetic.preview,
    glow: `0 0 0 1px ${accent}`,
    halo: null,
    pulse: false,
    sparkle: false,
  };

  if (tier === "rare") {
    return { ...base, pad: 3, glow: `0 0 0 1px ${accent}, 0 0 12px oklch(0.79 0.135 84 / 22%)` };
  }
  if (tier === "epic") {
    return {
      ...base,
      pad: 3,
      glow: `0 0 0 1px ${accent}, 0 0 18px oklch(0.72 0.11 190 / 35%)`,
      halo: `conic-gradient(from 0deg, transparent, ${accent}, transparent 65%)`,
      pulse: true,
    };
  }
  if (tier === "legendary") {
    return {
      ...base,
      pad: 4,
      glow: `0 0 0 1px var(--gold), 0 0 24px oklch(0.79 0.135 84 / 55%)`,
      halo: "conic-gradient(from 0deg, transparent, var(--gold-soft), var(--ember), transparent 70%)",
      pulse: true,
      sparkle: true,
    };
  }
  return base;
}

/* -------------------------------- banners -------------------------------- */

export type BannerStyle = { background: string; veil: string; accent: string };

export function bannerStyle(cosmetic: Cosmetic): BannerStyle {
  return {
    background: cosmetic.preview,
    /** Keeps text legible on top of bright banners without hiding the art. */
    veil: "linear-gradient(180deg, oklch(0.16 0.03 55 / 25%), oklch(0.16 0.03 55 / 82%))",
    accent: cosmetic.accent ?? "var(--gold)",
  };
}

/* -------------------------------- sleeves --------------------------------- */

export type SleeveStyle = { background: string; opacity: number; ring: string; shimmer: boolean };

export function sleeveStyle(cosmetic: Cosmetic): SleeveStyle {
  const tier = cosmeticTier(cosmetic);
  return {
    background: cosmetic.preview,
    // Higher contrast so a purchased sleeve is unmistakable on a card.
    opacity: tier === "common" ? 0.2 : tier === "rare" ? 0.3 : tier === "epic" ? 0.4 : 0.48,
    ring: cosmetic.accent ?? "oklch(0.79 0.135 84 / 55%)",
    shimmer: tier === "epic" || tier === "legendary",
  };
}

/* ---------------------------- companion skins ----------------------------- */

export type SkinStyle = {
  /** CSS filter applied to the companion artwork. */
  filter: string | undefined;
  /** Optional tint laid over the sprite. */
  tint: string | null;
  tintOpacity: number;
  ring: string;
};

const SKINS: Record<string, SkinStyle> = {
  "skin-natural": { filter: undefined, tint: null, tintOpacity: 0, ring: "var(--gold)" },
  "skin-moonlit": {
    filter: "saturate(0.75) brightness(1.08)",
    tint: "linear-gradient(160deg, oklch(0.82 0.06 220 / 70%), transparent 70%)",
    tintOpacity: 0.55,
    ring: "var(--arcane)",
  },
  "skin-gilded": {
    filter: "saturate(1.15) brightness(1.05)",
    tint: "linear-gradient(160deg, oklch(0.88 0.09 88 / 75%), transparent 72%)",
    tintOpacity: 0.5,
    ring: "var(--gold)",
  },
};

export function skinStyle(cosmetic: Cosmetic): SkinStyle {
  return (
    SKINS[cosmetic.id] ?? {
      filter: undefined,
      tint: cosmetic.preview,
      tintOpacity: 0.35,
      ring: cosmetic.accent ?? "var(--gold)",
    }
  );
}
