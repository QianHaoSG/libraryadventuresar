/**
 * Explorer identity settings — the customisable parts of the profile that
 * are not cosmetics (which live in shop.ts) and not progression (profile.ts).
 */
import { readSlot, writeSlot } from "./storage";

export type ExplorerSettings = {
  explorerName: string | null;
  favouriteCardId: string | null;
  favouriteGuardianId: string | null;
  /** Achievement shown inside the equipped achievement frame on the profile. */
  showcasedAchievementId: string | null;
};

export function emptyExplorerSettings(): ExplorerSettings {
  return {
    explorerName: null,
    favouriteCardId: null,
    favouriteGuardianId: null,
    showcasedAchievementId: null,
  };
}

export function loadExplorerSettings(): ExplorerSettings {
  return { ...emptyExplorerSettings(), ...readSlot<ExplorerSettings>("explorer", emptyExplorerSettings()) };
}

export function saveExplorerSettings(settings: ExplorerSettings) {
  writeSlot("explorer", settings);
}
