import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useCompanion } from "@/hooks/useCompanion";
import { useGeo } from "@/hooks/useGeo";
import {
  applyLibraryRewards,
  libraryByName,
  loadLibraryStore,
  nearestLibrary,
  saveLibraryStore,
  sortedByDistance,
  type LibraryDef,
  type LibraryProgress,
  type LibraryStore,
  type NearbyLibrary,
} from "@/lib/libraries";
import {
  addQuestProgress,
  claimHiddenNode as claimHiddenNodeIn,
  claimQuest,
  DAILY_BONUS,
  DAILY_QUESTS,
  emptyDailyState,
  loadDailyState,
  saveDailyState,
  type DailyState,
  type QuestDef,
  type QuestProgressKind,
} from "@/lib/quests";
import {
  grantCard,
  loadCardStore,
  resolveCollection,
  saveCardStore,
  type CardStore,
  type KnowledgeCard,
} from "@/lib/knowledgeCards";
import { emitCompanionEvent } from "@/lib/companions";

type GeoStatus = "idle" | "locating" | "ready" | "denied" | "unsupported";

type LibraryContextValue = {
  geoStatus: GeoStatus;
  position: { lat: number; lng: number } | null;
  nearby: NearbyLibrary[];
  currentLibrary: LibraryDef | null;
  progress: LibraryProgress | null;
  discovery: LibraryDef | null;
  confirmDiscovery: () => void;
  enterLibrary: (def: LibraryDef) => void;
  notice: string | null;
  notify: (message: string) => void;
  quests: QuestDef[];
  daily: DailyState;
  completeQuest: (id: string) => void;
  /** Records real in-game progress for a quest requirement. Grants nothing. */
  recordQuestProgress: (kind: QuestProgressKind, amount?: number) => void;
  /** Claims a hidden AR node once per day. False when already claimed. */
  claimHiddenNode: (nodeId: string) => boolean;
  claimDailyBonus: () => void;

  collection: KnowledgeCard[];
  awardCard: (
    cardId: string,
    bookSource?: KnowledgeCard["bookSource"],
  ) => { card: KnowledgeCard; isNew: boolean } | null;
  /** Adds reputation to the current library (used by the Knowledge Challenge). */
  awardLibraryReputation: (amount: number) => void;
  /** Re-reads the persisted stores (used by the developer Debug Panel). */
  reloadStores: () => void;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { profile, update, gainXp, gainCoins } = usePlayer();
  const { bond, celebrate } = useCompanion();

  // Position + accuracy come from the shared smoothed GPS source.
  const { status: geoStatus, position } = useGeo();
  const [store, setStore] = useState<LibraryStore | null>(null);
  const [cardStore, setCardStore] = useState<CardStore>({ byCard: {} });
  const [daily, setDaily] = useState<DailyState>(emptyDailyState);
  /** Synchronous guards so rapid taps can never grant a reward twice. */
  const claimGuard = useRef<Set<string>>(new Set());
  const claimedNodes = useRef<Set<string>>(new Set());
  /** Libraries already counted for the travel quest this session. */
  const travelled = useRef<Set<string>>(new Set());

  const [discovery, setDiscovery] = useState<LibraryDef | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastDetected = useRef<string | null>(null);

  useEffect(() => {
    setStore(loadLibraryStore());
    setCardStore(loadCardStore());
    setDaily(loadDailyState());
  }, []);

  const reloadStores = useCallback(() => {
    setStore(loadLibraryStore());
    setCardStore(loadCardStore());
    setDaily(loadDailyState());
  }, []);

  const persist = useCallback((next: LibraryStore) => {
    saveLibraryStore(next);
    setStore(next);
  }, []);

  const notify = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 2800);
  }, []);

  useEffect(
    () => () => void (noticeTimer.current && clearTimeout(noticeTimer.current)),
    [],
  );

  const currentLibrary = profile ? libraryByName(profile.currentLibrary) : null;

  /* --------------------- detect entering a library radius ------------------ */
  useEffect(() => {
    if (!position || !profile) return;
    const near = nearestLibrary(position);
    if (!near?.inside) return;
    if (near.def.name === profile.currentLibrary) return;
    if (lastDetected.current === near.def.id) return;
    lastDetected.current = near.def.id;
    setDiscovery(near.def);
  }, [position, profile]);

  const enterLibrary = useCallback(
    (def: LibraryDef) => {
      lastDetected.current = def.id;
      // Travelling only counts when the explorer genuinely moves to a
      // different branch, and each branch counts at most once per session.
      const isTravel =
        !!profile && def.name !== profile.currentLibrary && !travelled.current.has(def.id);
      if (isTravel) travelled.current.add(def.id);
      update((p) => ({ ...p, currentLibrary: def.name }));
      setStore((prev) => {
        if (!prev) return prev;
        const cur = prev.byLibrary[def.id];
        if (!cur) return prev;
        const next: LibraryStore = {
          byLibrary: {
            ...prev.byLibrary,
            [def.id]: {
              ...cur,
              discovered: true,
              visits: cur.visits + 1,
              lastVisit: new Date().toISOString(),
            },
          },
        };
        saveLibraryStore(next);
        return next;
      });
      if (isTravel) {
        setDaily((prev) => {
          const next = addQuestProgress(prev, "travel");
          if (next === prev) return prev;
          saveDailyState(next);
          return next;
        });
      }
      notify("Exploration Progress Updated");
    },
    [update, notify, profile],
  );


  const confirmDiscovery = useCallback(() => {
    if (!discovery) return;
    enterLibrary(discovery);
    setDiscovery(null);
  }, [discovery, enterLibrary]);

  /* ------------------------------- rewards -------------------------------- */

  const awardCard = useCallback(
    (cardId: string, bookSource?: KnowledgeCard["bookSource"]) => {
      // Grant synchronously against the persisted store so callers get the card back.
      const res = grantCard(loadCardStore(), cardId, profile?.explorerName ?? "Explorer", bookSource);
      if (!res.card) return null;
      saveCardStore(res.store);
      setCardStore(res.store);
      emitCompanionEvent({ type: "card" });
      notify("Knowledge Card Acquired");
      return { card: res.card, isNew: res.isNew };
    },
    [profile, notify],
  );

  const awardLibraryReputation = useCallback(
    (amount: number) => {
      if (!currentLibrary || amount <= 0) return;
      setStore((prev) => {
        if (!prev) return prev;
        const cur = prev.byLibrary[currentLibrary.id];
        if (!cur) return prev;
        const updated = applyLibraryRewards(cur, { reputation: amount, guardian: 0 });
        const next: LibraryStore = {
          byLibrary: { ...prev.byLibrary, [currentLibrary.id]: updated },
        };
        saveLibraryStore(next);
        return next;
      });
      update((p) => ({
        ...p,
        reputation: {
          ...p.reputation,
          [currentLibrary.name]: (p.reputation[currentLibrary.name] ?? 0) + amount,
        },
      }));
    },
    [currentLibrary, update],
  );


  /** Records real quest progress. Never grants a reward on its own. */
  const recordQuestProgress = useCallback((kind: QuestProgressKind, amount = 1) => {
    setDaily((prev) => {
      const next = addQuestProgress(prev, kind, amount);
      if (next === prev) return prev;
      saveDailyState(next);
      return next;
    });
  }, []);

  /** Claims a hidden AR node exactly once per day. Returns false if already claimed. */
  const claimHiddenNode = useCallback((nodeId: string) => {
    if (claimedNodes.current.has(nodeId)) return false;
    claimedNodes.current.add(nodeId);
    let granted = false;
    setDaily((prev) => {
      const next = claimHiddenNodeIn(prev, nodeId);
      if (!next) return prev;
      granted = true;
      saveDailyState(next);
      return next;
    });
    return granted;
  }, []);

  const completeQuest = useCallback(
    (id: string) => {
      const quest = DAILY_QUESTS.find((q) => q.id === id);
      if (!quest) return;
      if (claimGuard.current.has(id)) return;
      const next = claimQuest(daily, quest);
      if (!next) return;
      claimGuard.current.add(id);
      saveDailyState(next);
      setDaily(next);


      gainXp(quest.reward.xp);
      gainCoins(quest.reward.coins);
      bond(quest.reward.friendship);

      if (currentLibrary) {
        setStore((prev) => {
          if (!prev) return prev;
          const cur = prev.byLibrary[currentLibrary.id];
          if (!cur) return prev;
          const updated = applyLibraryRewards(cur, {
            reputation: quest.reward.reputation,
            guardian: quest.reward.guardian,
          });
          const store2: LibraryStore = {
            byLibrary: { ...prev.byLibrary, [currentLibrary.id]: updated },
          };
          saveLibraryStore(store2);
          if (updated.guardianStatus === "unlocked" && cur.guardianStatus === "locked") {
            emitCompanionEvent({ type: "guardian" });
          }
          return store2;
        });
        update((p) => ({
          ...p,
          reputation: {
            ...p.reputation,
            [currentLibrary.name]: (p.reputation[currentLibrary.name] ?? 0) + quest.reward.reputation,
          },
        }));
      }
      celebrate();
      notify("Exploration Progress Updated");
    },
    [daily, gainXp, gainCoins, bond, currentLibrary, update, celebrate, notify],
  );

  const claimDailyBonus = useCallback(() => {
    if (daily.bonusClaimed) return;
    const next: DailyState = { ...daily, bonusClaimed: true };
    saveDailyState(next);
    setDaily(next);
    gainXp(DAILY_BONUS.xp);
    gainCoins(DAILY_BONUS.coins);
    notify("Daily Bonus Claimed");
  }, [daily, gainXp, gainCoins, notify]);

  const nearby = useMemo(
    () => (position ? sortedByDistance(position) : []),
    [position],
  );
  const collection = useMemo(() => resolveCollection(cardStore), [cardStore]);
  const progress =
    currentLibrary && store ? (store.byLibrary[currentLibrary.id] ?? null) : null;

  const value = useMemo(
    () => ({
      geoStatus,
      position,
      nearby,
      currentLibrary,
      progress,
      discovery,
      confirmDiscovery,
      enterLibrary,
      notice,
      notify,
      quests: DAILY_QUESTS,
      daily,
      completeQuest,
      recordQuestProgress,
      claimHiddenNode,
      claimDailyBonus,
      collection,
      awardCard,
      awardLibraryReputation,
      reloadStores,
    }),
    [
      geoStatus,
      position,
      nearby,
      currentLibrary,
      progress,
      discovery,
      confirmDiscovery,
      enterLibrary,
      notice,
      notify,
      daily,
      completeQuest,
      recordQuestProgress,
      claimHiddenNode,
      claimDailyBonus,
      collection,
      awardCard,
      awardLibraryReputation,
      reloadStores,
    ],
  );


  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside LibraryProvider");
  return ctx;
}
