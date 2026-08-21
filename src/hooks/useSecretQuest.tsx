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
import { useCompanion } from "@/hooks/useCompanion";
import {
  grantSecretRewards,
  readSecretRewardState,
  secretRewardsGranted,
  SECRET_REWARDS_EVENT,
  type SecretRewardState,
} from "@/lib/game/secretRewards";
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
  /** True when the explorer stands in the library the current clue points to. */
  atClueLibrary: boolean;
  /** Marks the current clue solved — only after its guardian trial is won. */
  solveCurrentClue: () => void;
  title: string | null;
  /** Real ownership state, read from the saved game stores. */
  rewardState: SecretRewardState;
  /** Idempotently (re)grants any missing Secret Questline reward. */
  claimRewards: () => void;
  /** Re-reads the persisted questline (used by the developer Debug Panel). */
  reloadStore: () => void;
};

const SecretContext = createContext<SecretContextValue | null>(null);

export function SecretQuestProvider({ children }: { children: ReactNode }) {
  const { profile, gainXp, gainCoins } = usePlayer();
  const { reloadStore: reloadCompanions } = useCompanion();
  const { currentLibrary } = useLibrary();
  const {
    battles,
    passport,
    collection,
    addEntry,
    hydrated: gameHydrated,
    reloadStores: reloadGameStores,
  } = useGame();
  const { reloadStores: reloadLibraryStores } = useLibrary();

  const [store, setStore] = useState<SecretStore>(loadSecretStore);
  const [hydrated, setHydrated] = useState(false);
  const [rewardState, setRewardState] = useState<SecretRewardState>({
    card: false,
    companion: false,
    title: false,
    guardian: false,
    guardianDefeated: false,
  });

  useEffect(() => {
    setStore(loadSecretStore());
    setRewardState(readSecretRewardState());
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

  /* The moment every requirement is satisfied, the libraries begin to whisper.
     Never evaluated against default/partially loaded stores. */
  useEffect(() => {
    if (!hydrated || !gameHydrated) return;
    if (store.stage !== "hidden") return;
    if (!requirementsMet(ctx)) return;
    persist(awaken(store));
  }, [hydrated, gameHydrated, store, ctx, persist]);


  /* Arriving is no longer enough: the library's guardian must be beaten in its
     Secret Questline form. BattlePanel calls solveCurrentClue() on victory. */
  const clue = useMemo(() => currentClue(store), [store]);
  const atClueLibrary =
    store.stage === "trail" && !!clue && !!currentLibrary && clue.library === currentLibrary.name;

  const solveCurrentClue = useCallback(() => {
    if (store.stage !== "trail" || !clue) return;
    persist(visitLibrary(store, clue.library));
  }, [store, clue, persist]);

  const reloadStore = useCallback(() => {
    setStore(loadSecretStore());
    setRewardState(readSecretRewardState());
  }, []);

  /* Keep the panel honest: reward ownership is re-read from the real stores. */
  useEffect(() => {
    if (!hydrated) return;
    setRewardState(readSecretRewardState());
  }, [hydrated, store.stage, battles, collection]);

  const nextWhisper = useCallback(() => {
    persist(hearWhisper(store));
  }, [store, persist]);

  /**
   * Grants every reward through the existing game systems, then marks the
   * questline complete. Rewards are written BEFORE the "rewards claimed"
   * stage is persisted, and every grant is skipped when already owned.
   */
  const claimRewards = useCallback(() => {
    const result = grantSecretRewards(profile?.explorerName ?? "Explorer");
    setRewardState(result.state);
    if (result.granted.length > 0) {
      reloadLibraryStores();
      reloadCompanions();
      reloadGameStores();
    }
    return result;
  }, [profile?.explorerName, reloadLibraryStores, reloadCompanions, reloadGameStores]);

  const finishReveal = useCallback(() => {
    if (store.stage === "complete" && secretRewardsGranted()) return;

    // 1. Rewards first — the stage only advances once they are on disk.
    const result = claimRewards();
    const firstTime = !store.rewarded;

    // 2. Then persist the completed stage.
    const next = completeSecret(store);
    persist(next);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(SECRET_REWARDS_EVENT));
    }

    // 3. One-off spoils (XP / coins / journal) — guarded by the rewarded flag.
    if (firstTime) {
      gainXp(SECRET_REWARD_XP);
      gainCoins(SECRET_REWARD_COINS);
      addEntry({
        section: "secrets",
        title: "The Hidden Library",
        text: "Today you found the room between the rooms, and The Unwritten allowed you in.",
        dedupeKey: "secret-hidden-library",
      });
    }
    return result;
  }, [store, persist, claimRewards, gainXp, gainCoins, addEntry]);

  /* Heals older saves (and debug stage jumps) that reached "complete"
     without the rewards ever being written. */
  useEffect(() => {
    if (!hydrated) return;
    if (store.stage !== "complete") return;
    if (secretRewardsGranted()) return;
    claimRewards();
    if (!store.rewarded) persist({ ...store, rewarded: true });
  }, [hydrated, store, claimRewards, persist]);

  const value = useMemo<SecretContextValue>(
    () => ({
      visible: hydrated && store.stage !== "hidden",
      store,
      requirements,
      clue,
      whisper: currentWhisper(store),
      progress: trailProgress(store),
      nextWhisper,
      finishReveal,
      atClueLibrary,
      solveCurrentClue,
      title: store.stage === "complete" ? SECRET_TITLE : null,
      rewardState,
      claimRewards,
      reloadStore,
    }),
    [
      hydrated,
      store,
      requirements,
      clue,
      atClueLibrary,
      solveCurrentClue,
      nextWhisper,
      finishReveal,
      rewardState,
      claimRewards,
      reloadStore,
    ],
  );

  return <SecretContext.Provider value={value}>{children}</SecretContext.Provider>;
}

export function useSecretQuest() {
  const ctx = useContext(SecretContext);
  if (!ctx) throw new Error("useSecretQuest must be used inside SecretQuestProvider");
  return ctx;
}
