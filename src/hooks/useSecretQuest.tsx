import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useLibrary } from "@/hooks/useLibrary";
import { useGame } from "@/hooks/useGame";
import { RANKS } from "@/lib/profile";
import { isOwned } from "@/lib/game/collection";
import {
  awaken,
  completeSecret,
  currentClue,
  currentWhisper,
  hearWhisper,
  loadSecretStore,
  requirementsMet,
  saveSecretStore,
  secretRequirements,
  SECRET_REWARD_COINS,
  SECRET_REWARD_XP,
  SECRET_TITLE,
  trailProgress,
  visitLibrary,
  type SecretClue,
  type SecretRequirement,
  type SecretStore,
} from "@/lib/game/secretQuest";

type SecretContextValue = {
  /** Never render anything about the questline while this is false. */
  visible: boolean;
  store: SecretStore;
  requirements: SecretRequirement[];
  clue: SecretClue | null;
  whisper: string;
  progress: { solved: number; total: number; percent: number };
  nextWhisper: () => void;
  finishReveal: () => void;
  title: string | null;
  /** Re-reads the persisted questline (used by the developer Debug Panel). */
  reloadStore: () => void;
};

const SecretContext = createContext<SecretContextValue | null>(null);

export function SecretQuestProvider({ children }: { children: ReactNode }) {
  const { profile, gainXp, gainCoins } = usePlayer();
  const { currentLibrary } = useLibrary();
  const { battles, passport, collection, addEntry } = useGame();

  const [store, setStore] = useState<SecretStore>(loadSecretStore);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setStore(loadSecretStore());
    setHydrated(true);
  }, []);

  const persist = useCallback((next: SecretStore) => {
    setStore((prev) => {
      if (next === prev) return prev;
      saveSecretStore(next);
      return next;
    });
  }, []);

  const ownedCardIds = useMemo(
    () => collection.filter(isOwned).map((c) => c.cardId),
    [collection],
  );

  const rankIndex = useMemo(
    () => Math.max(0, RANKS.findIndex((r) => r.title === profile?.rank)),
    [profile?.rank],
  );

  const ctx = useMemo(
    () => ({ battles, passport, rankIndex, ownedCardIds }),
    [battles, passport, rankIndex, ownedCardIds],
  );

  const requirements = useMemo(() => secretRequirements(ctx), [ctx]);

  /* The moment every requirement is satisfied, the libraries begin to whisper. */
  useEffect(() => {
    if (!hydrated) return;
    if (store.stage !== "hidden") return;
    if (!requirementsMet(ctx)) return;
    persist(awaken(store));
  }, [hydrated, store, ctx, persist]);

  /* Standing inside the right library, in the right order, solves a clue. */
  useEffect(() => {
    if (store.stage !== "trail" || !currentLibrary) return;
    persist(visitLibrary(store, currentLibrary.name));
  }, [store, currentLibrary, persist]);

  const reloadStore = useCallback(() => setStore(loadSecretStore()), []);

  const nextWhisper = useCallback(() => {
    persist(hearWhisper(store));
  }, [store, persist]);

  const finishReveal = useCallback(() => {
    if (store.stage === "complete") return;
    const next = completeSecret(store);
    persist(next);
    if (!store.rewarded) {
      gainXp(SECRET_REWARD_XP);
      gainCoins(SECRET_REWARD_COINS);
      addEntry({
        section: "secrets",
        title: "The Hidden Library",
        text: "Today you found the room between the rooms, and The Unwritten allowed you in.",
        dedupeKey: "secret-hidden-library",
      });
    }
  }, [store, persist, gainXp, gainCoins, addEntry]);

  const value = useMemo<SecretContextValue>(
    () => ({
      visible: hydrated && store.stage !== "hidden",
      store,
      requirements,
      clue: currentClue(store),
      whisper: currentWhisper(store),
      progress: trailProgress(store),
      nextWhisper,
      finishReveal,
      title: store.stage === "complete" ? SECRET_TITLE : null,
      reloadStore,
    }),
    [hydrated, store, requirements, nextWhisper, finishReveal, reloadStore],
  );

  return <SecretContext.Provider value={value}>{children}</SecretContext.Provider>;
}

export function useSecretQuest() {
  const ctx = useContext(SecretContext);
  if (!ctx) throw new Error("useSecretQuest must be used inside SecretQuestProvider");
  return ctx;
}
