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
  DAILY_BONUS,
  DAILY_QUESTS,
  loadDailyState,
  saveDailyState,
  type DailyState,
  type QuestDef,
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
  claimDailyBonus: () => void;
  collection: KnowledgeCard[];
  awardCard: (cardId: string, bookSource?: KnowledgeCard["bookSource"]) => KnowledgeCard | null;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { profile, update, gainXp, gainCoins } = usePlayer();
  const { bond, celebrate } = useCompanion();

  const [geoStatus, setGeoStatus] = useState<GeoStatus>("idle");
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [store, setStore] = useState<LibraryStore | null>(null);
  const [cardStore, setCardStore] = useState<CardStore>({ byCard: {} });
  const [daily, setDaily] = useState<DailyState>({
    date: new Date().toISOString().slice(0, 10),
    done: [],
    bonusClaimed: false,
  });
  const [discovery, setDiscovery] = useState<LibraryDef | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastDetected = useRef<string | null>(null);

  useEffect(() => {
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

  /* --------------------------- geolocation watch -------------------------- */
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus("unsupported");
      return;
    }
    setGeoStatus("locating");
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setGeoStatus("ready");
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude });
      },
      () => setGeoStatus("denied"),
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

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
      notify("Exploration Progress Updated");
    },
    [update, notify],
  );

  const confirmDiscovery = useCallback(() => {
    if (!discovery) return;
    enterLibrary(discovery);
    setDiscovery(null);
  }, [discovery, enterLibrary]);

  /* ------------------------------- rewards -------------------------------- */

  const awardCard = useCallback(
    (cardId: string, bookSource?: KnowledgeCard["bookSource"]) => {
      let granted: KnowledgeCard | null = null;
      setCardStore((prev) => {
        const res = grantCard(prev, cardId, profile?.explorerName ?? "Explorer", bookSource);
        granted = res.card;
        if (res.card) saveCardStore(res.store);
        return res.card ? res.store : prev;
      });
      emitCompanionEvent({ type: "card" });
      notify("Knowledge Card Acquired");
      return granted;
    },
    [profile, notify],
  );

  const completeQuest = useCallback(
    (id: string) => {
      const quest = DAILY_QUESTS.find((q) => q.id === id);
      if (!quest || daily.done.includes(id)) return;
      const next: DailyState = { ...daily, done: [...daily.done, id] };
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
      claimDailyBonus,
      collection,
      awardCard,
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
      claimDailyBonus,
      collection,
      awardCard,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside LibraryProvider");
  return ctx;
}
