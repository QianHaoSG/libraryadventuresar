/**
 * Secret Questline reward granting.
 *
 * Every reward is written through the game's EXISTING systems and stores —
 * no parallel inventory exists here. Each grant is idempotent: it checks the
 * real saved state first, so replaying completion (reload, debug stage set,
 * re-entering the panel) can never duplicate a reward.
 */
import {
  grantCard,
  loadCardStore,
  saveCardStore,
  type KnowledgeCard,
} from "@/lib/knowledgeCards";
import {
  emitCompanionEvent,
  isCompanionUnlocked,
  loadCompanionStore,
  saveCompanionStore,
  unlockCompanion,
  SECRET_COMPANION_ID,
  SECRET_COMPANION_LIBRARY,
} from "@/lib/companions";
import {
  grantCosmetic,
  equipCosmetic,
  isOwnedCosmetic,
  loadShop,
  saveShop,
} from "@/lib/game/shop";
import { loadBattleStore, SECRET_GUARDIAN_ID as GUARDIAN_ID } from "@/lib/game/guardians";
import { loadSecretStore, SECRET_CARD } from "@/lib/game/secretQuest";

/** Fired after Secret Questline rewards are written, so contexts can re-read. */
export const SECRET_REWARDS_EVENT = "libraries-adventure:secret-rewards";

/** Cosmetic id backing the Explorer Title reward. */
export const SECRET_TITLE_COSMETIC_ID = "title-hidden-library";
/** Battle-store id under which the Secret Guardian is registered. */
export const SECRET_GUARDIAN_ID = GUARDIAN_ID;

export type SecretRewardState = {
  card: boolean;
  companion: boolean;
  title: boolean;
  /** The Secret Guardian is unlocked as a battle target (not auto-defeated). */
  guardian: boolean;
  /** True once the player has actually beaten the Secret Guardian. */
  guardianDefeated: boolean;
};

/** Reads the player's ACTUAL saved state — never a display-only flag. */
export function readSecretRewardState(): SecretRewardState {
  const cards = loadCardStore();
  const companions = loadCompanionStore(SECRET_COMPANION_LIBRARY);
  const shop = loadShop();
  const battles = loadBattleStore();
  return {
    card: Boolean(cards.byCard[SECRET_CARD.cardId]),
    companion: isCompanionUnlocked(companions, SECRET_COMPANION_ID),
    title: isOwnedCosmetic(shop, SECRET_TITLE_COSMETIC_ID),
    guardian: loadSecretStore().stage === "complete",
    guardianDefeated: (battles.byGuardian[SECRET_GUARDIAN_ID]?.wins ?? 0) > 0,
  };
}

export function secretRewardsGranted() {
  const s = readSecretRewardState();
  return s.card && s.companion && s.title;
}

export type SecretGrantResult = {
  state: SecretRewardState;
  card: KnowledgeCard | null;
  /** Rewards granted by THIS call (empty when everything was already owned). */
  granted: string[];
};

/**
 * Grants every Secret Questline reward through the existing systems.
 * Safe to call repeatedly — already-owned rewards are skipped.
 */
export function grantSecretRewards(owner: string): SecretGrantResult {
  const before = readSecretRewardState();
  const granted: string[] = [];
  let card: KnowledgeCard | null = null;

  /* -------- Knowledge Card → existing card store via grantCard() --------- */
  if (!before.card) {
    const cards = loadCardStore();
    const res = grantCard(cards, SECRET_CARD.cardId, owner);
    if (res.card) {
      saveCardStore(res.store);
      card = res.card;
      granted.push("card");
    }
  }

  /* ------------- Companion → existing companion store ------------------- */
  if (!before.companion) {
    const companions = loadCompanionStore(SECRET_COMPANION_LIBRARY);
    const next = unlockCompanion(companions, SECRET_COMPANION_ID);
    if (next !== companions) {
      saveCompanionStore(next);
      granted.push("companion");
    }
  }

  /* -------- Explorer Title → existing cosmetic (shop) ownership ---------- */
  if (!before.title) {
    const shop = loadShop();
    let next = grantCosmetic(shop, SECRET_TITLE_COSMETIC_ID);
    next = equipCosmetic(next, SECRET_TITLE_COSMETIC_ID);
    if (next !== shop) {
      saveShop(next);
      granted.push("title");
    }
  }

  /* ---------- Secret Guardian → unlocked as a real battle target ---------
     Nothing is written here on purpose: the Guardian is unlocked by the quest
     stage and must be defeated through the normal Guardian Battle flow. */

  if (granted.length > 0) emitCompanionEvent({ type: "reward" });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SECRET_REWARDS_EVENT));
  }

  return { state: readSecretRewardState(), card, granted };
}
