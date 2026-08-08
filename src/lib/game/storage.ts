/**
 * Namespaced local storage for every game system.
 * All systems must go through here so the save layout stays consistent
 * and future systems (Explorer Profile, Journal, Knowledge Tree, Secret Quests)
 * can be added without touching the rest of the codebase.
 */

export const SAVE_NAMESPACE = "libraries-adventure";
export const SAVE_VERSION = 1;

export type SaveSlot =
  | "profile"
  | "cards"
  | "deck"
  | "companions"
  | "reputation"
  | "battles"
  | "quests"
  | "journal"
  | "tree"
  | "secrets"
  | "explorer"
  | "achievements"
  | "geo"
  | "audio"
  | "shop"
  | "ui";

export function slotKey(slot: SaveSlot) {
  return `${SAVE_NAMESPACE}:${slot}:v${SAVE_VERSION}`;
}

export function readSlot<T>(slot: SaveSlot, fallback: T): T {
  try {
    const raw = localStorage.getItem(slotKey(slot));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeSlot<T>(slot: SaveSlot, value: T) {
  try {
    localStorage.setItem(slotKey(slot), JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export function clearSlot(slot: SaveSlot) {
  try {
    localStorage.removeItem(slotKey(slot));
  } catch {
    /* ignore */
  }
}
