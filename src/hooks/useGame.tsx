import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useLibrary } from "@/hooks/useLibrary";
import type { KnowledgeCard, KnowledgeDomain } from "@/lib/knowledgeCards";
import { RANKS } from "@/lib/profile";
import {
  autoBuildDeck,
  deckStats,
  loadDeck,
  saveDeck,
  toggleDeckCard,
  type DeckStats,
  type DeckStore,
} from "@/lib/game/deck";
import {
  applyReputationEvent,
  loadReputation,
  passportSummary,
  saveReputation,
  type PassportSummary,
  type ReputationEvent,
  type ReputationStore,
} from "@/lib/game/reputation";
import {
  GUARDIANS,
  ALL_GUARDIANS,
  loadBattleStore,
  recordBattle,
  saveBattleStore,
  type BattleStore,
} from "@/lib/game/guardians";
import { computeStats, type ExplorerStats } from "@/lib/game/stats";
import {
  addJournalEntry,
  loadJournal,
  saveJournal,
  type JournalDraft,
  type JournalStore,
} from "@/lib/game/journal";
import {
  applyTreeEvent,
  loadTree,
  saveTree,
  treeSummary,
  type TreeEvent,
  type TreeStore,
  type TreeSummary,
} from "@/lib/game/knowledgeTree";
import {
  achievementCompletion,
  evaluateAchievements,
  loadAchievements,
  markUnlocked,
  pendingUnlocks,
  saveAchievements,
  type AchievementContext,
  type AchievementDef,
  type AchievementStore,
  type AchievementView,
} from "@/lib/game/achievements";
import {
  buyCosmetic,
  equipCosmetic,
  equippedCosmetic,
  grantCosmetic,
  loadShop,
  saveShop,
  type Cosmetic,
  type CosmeticKind,
  type ShopStore,
} from "@/lib/game/shop";
import {
  loadExplorerSettings,
  saveExplorerSettings,
  type ExplorerSettings,
} from "@/lib/game/explorer";
import { CARD_CATALOGUE } from "@/lib/knowledgeCards";
import { loadSecretStore } from "@/lib/game/secretQuest";
import { SECRET_REWARDS_EVENT } from "@/lib/game/secretRewards";
import { isOwned } from "@/lib/game/collection";

type GameContextValue = {
  collection: KnowledgeCard[];
  deck: DeckStore;
  deckStats: DeckStats;
  toggleCard: (cardId: string) => void;
  autoBuild: () => void;
  clearDeck: () => void;
  reputation: ReputationStore;
  passport: PassportSummary;
  recordEvent: (library: string, event: ReputationEvent) => void;
  battles: BattleStore;
  logBattle: (guardianId: string, won: boolean) => void;

  /* Phase 9-13 */
  stats: ExplorerStats;
  explorer: ExplorerSettings;
  setExplorer: (patch: Partial<ExplorerSettings>) => void;
  journal: JournalStore;
  addEntry: (draft: JournalDraft) => void;
  tree: TreeStore;
  treeSummary: TreeSummary;
  recordTreeEvent: (domain: KnowledgeDomain, event: TreeEvent) => void;
  achievements: AchievementView[];
  achievementCompletion: { unlocked: number; total: number; percent: number };
  shop: ShopStore;
  purchase: (id: string) => { ok: boolean; reason?: string | undefined };
  equip: (id: string) => void;
  equipped: (kind: CosmeticKind) => Cosmetic;
  celebration: AchievementDef | null;
  dismissCelebration: () => void;
  /** True only once every persisted store has been read from disk. */
  hydrated: boolean;
  /** Re-reads every persisted store (used by the developer Debug Panel). */
  reloadStores: () => void;
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const { profile, gainXp, gainCoins } = usePlayer();
  const { collection } = useLibrary();

  const [deck, setDeck] = useState<DeckStore>({ cardIds: [] });
  const [reputation, setReputation] = useState<ReputationStore>({ byLibrary: {} });
  const [battles, setBattles] = useState<BattleStore>({ byGuardian: {} });
  const [journal, setJournal] = useState<JournalStore>({ entries: [] });
  const [tree, setTree] = useState<TreeStore>({ byDomain: {} });
  const [achievementStore, setAchievementStore] = useState<AchievementStore>({ byId: {} });
  const [shop, setShop] = useState<ShopStore>({ owned: [], equipped: {} as ShopStore["equipped"] });
  const [explorer, setExplorerState] = useState<ExplorerSettings>({
    explorerName: null,
    favouriteCardId: null,
    favouriteGuardianId: null,
    showcasedAchievementId: null,
  });
  const [queue, setQueue] = useState<AchievementDef[]>([]);
  // Mirrors the persisted Secret Questline completion so the "Seal of the
  // Unwritten" achievement can unlock through the normal achievement pipeline.
  const [secretComplete, setSecretComplete] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setDeck(loadDeck());
    setReputation(loadReputation());
    setBattles(loadBattleStore());
    setJournal(loadJournal());
    setTree(loadTree());
    setAchievementStore(loadAchievements());
    setShop(loadShop());
    setExplorerState(loadExplorerSettings());
    setSecretComplete(loadSecretStore().rewarded ? 1 : 0);
    setHydrated(true);
  }, []);

  // The Secret Questline announces its reward grant; re-read every store.
  useEffect(() => {
    const handler = () => {
      setShop(loadShop());
      setBattles(loadBattleStore());
      setSecretComplete(loadSecretStore().rewarded ? 1 : 0);
    };
    window.addEventListener(SECRET_REWARDS_EVENT, handler);
    return () => window.removeEventListener(SECRET_REWARDS_EVENT, handler);
  }, []);

  const reloadStores = useCallback(() => {
    setDeck(loadDeck());
    setReputation(loadReputation());
    setBattles(loadBattleStore());
    setJournal(loadJournal());
    setTree(loadTree());
    setAchievementStore(loadAchievements());
    setShop(loadShop());
    setExplorerState(loadExplorerSettings());
    setSecretComplete(loadSecretStore().rewarded ? 1 : 0);
  }, []);

  /* ------------------------------- journal -------------------------------- */

  const addEntry = useCallback((draft: JournalDraft) => {
    setJournal((prev) => {
      const next = addJournalEntry(prev, draft);
      if (next !== prev) saveJournal(next);
      return next;
    });
  }, []);

  /* ----------------------------- reputation ------------------------------- */

  // Register the first visit to whichever library the explorer is standing in.
  useEffect(() => {
    const library = profile?.currentLibrary;
    if (!library) return;
    setReputation((prev) => {
      const record = prev.byLibrary[library];
      if (record && record.visits > 0) return prev;
      const next = applyReputationEvent(prev, library, { type: "visit" });
      saveReputation(next);
      return next;
    });
  }, [profile?.currentLibrary]);

  const persistDeck = useCallback((next: DeckStore) => {
    saveDeck(next);
    setDeck(next);
  }, []);

  const toggleCard = useCallback(
    (cardId: string) => persistDeck(toggleDeckCard(deck, cardId)),
    [deck, persistDeck],
  );

  const autoBuild = useCallback(
    () => persistDeck(autoBuildDeck(collection)),
    [collection, persistDeck],
  );

  const clearDeck = useCallback(() => persistDeck({ cardIds: [] }), [persistDeck]);

  const recordEvent = useCallback((library: string, event: ReputationEvent) => {
    setReputation((prev) => {
      const next = applyReputationEvent(prev, library, event);
      saveReputation(next);
      return next;
    });
  }, []);

  const logBattle = useCallback((guardianId: string, won: boolean) => {
    setBattles((prev) => {
      const next = recordBattle(prev, guardianId, won);
      saveBattleStore(next);
      return next;
    });
  }, []);

  const recordTreeEvent = useCallback((domain: KnowledgeDomain, event: TreeEvent) => {
    setTree((prev) => {
      const next = applyTreeEvent(prev, domain, event);
      saveTree(next);
      return next;
    });
  }, []);

  /* -------------------------------- shop ---------------------------------- */

  const purchase = useCallback(
    (id: string) => {
      const result = buyCosmetic(shop, id, profile?.coins ?? 0);
      if (!result.ok) return { ok: false, reason: result.reason };
      saveShop(result.store);
      setShop(result.store);
      gainCoins(-result.cost);
      addEntry({
        section: "achievements",
        title: "Shop purchase",
        text: `You acquired a new cosmetic for ${result.cost} coins.`,
        dedupeKey: `shop-${id}`,
      });
      return { ok: true };
    },
    [shop, profile?.coins, gainCoins, addEntry],
  );

  const equip = useCallback((id: string) => {
    setShop((prev) => {
      const next = equipCosmetic(prev, id);
      saveShop(next);
      return next;
    });
  }, []);

  const equipped = useCallback((kind: CosmeticKind) => equippedCosmetic(shop, kind), [shop]);

  const setExplorer = useCallback((patch: Partial<ExplorerSettings>) => {
    setExplorerState((prev) => {
      const next = { ...prev, ...patch };
      saveExplorerSettings(next);
      return next;
    });
  }, []);

  /* ------------------------------ derived --------------------------------- */

  const stats0 = useMemo(() => deckStats(deck, collection), [deck, collection]);
  const passport = useMemo(() => passportSummary(reputation), [reputation]);
  const stats = useMemo(
    () => computeStats({ collection, passport, battles, deck: stats0 }),
    [collection, passport, battles, stats0],
  );
  const summary = useMemo(
    () => treeSummary({ store: tree, collection, battles }),
    [tree, collection, battles],
  );

  const achievementCtx = useMemo<AchievementContext>(() => {
    const ownedByDomain: Record<string, number> = {};
    const totalByDomain: Record<string, number> = {};
    for (const card of CARD_CATALOGUE) {
      totalByDomain[card.domain] = (totalByDomain[card.domain] ?? 0) + 1;
    }
    for (const card of collection.filter(isOwned)) {
      ownedByDomain[card.domain] = (ownedByDomain[card.domain] ?? 0) + 1;
    }
    const rankIndex = Math.max(
      0,
      RANKS.findIndex((r) => r.title === profile?.rank),
    );
    return {
      stats,
      rankIndex,
      rankTitle: profile?.rank ?? RANKS[0]!.title,
      passport,
      battles,
      ownedByDomain,
      totalByDomain,
      secretsFound: journal.entries.filter((e) => e.section === "secrets").length,
      secretComplete,
    };
  }, [stats, profile?.rank, passport, battles, collection, journal.entries, secretComplete]);

  const achievements = useMemo(
    () => evaluateAchievements(achievementStore, achievementCtx),
    [achievementStore, achievementCtx],
  );

  const completion = useMemo(() => achievementCompletion(achievements), [achievements]);

  /* ------------------- automatic journal + achievements ------------------- */

  const ready = useRef(false);
  useEffect(() => {
    // Only start generating once the stores have been hydrated.
    if (!ready.current) {
      ready.current = true;
      return;
    }
  }, []);

  // Library discoveries
  useEffect(() => {
    for (const record of passport.records) {
      if (!record.firstVisit) continue;
      addEntry({
        section: "discoveries",
        title: `Discovered ${record.library}`,
        text: `Today you discovered ${record.library}. The doors opened and the hall took your measure.`,
        library: record.library,
        at: record.firstVisit,
        dedupeKey: `visit-${record.library}`,
      });
    }
  }, [passport.records, addEntry]);

  // Cards collected
  useEffect(() => {
    for (const card of collection) {
      if (!isOwned(card) || !card.dateObtained) continue;
      addEntry({
        section: "books",
        title: `Obtained ${card.cardName}`,
        text: `Today you earned the ${card.rarity} card "${card.cardName}" from ${card.libraryOrigin}.`,
        library: card.libraryOrigin,
        at: card.dateObtained,
        dedupeKey: `card-${card.cardId}`,
      });
    }
  }, [collection, addEntry]);

  // Guardian victories
  useEffect(() => {
    for (const guardian of ALL_GUARDIANS) {
      const record = battles.byGuardian[guardian.id];
      if (!record || record.wins < 1) continue;
      addEntry({
        section: "battles",
        title: `Defeated ${guardian.name}`,
        text: `Today you defeated ${guardian.name} of ${guardian.library}.`,
        library: guardian.library,
        ...(record.lastFought ? { at: record.lastFought } : {}),
        dedupeKey: `guardian-${guardian.id}`,
      });
    }
  }, [battles, addEntry]);

  // Companion friendship memories
  useEffect(() => {
    for (const record of passport.records) {
      if (record.friendship < 50) continue;
      addEntry({
        section: "companion",
        title: `A bond deepens at ${record.library}`,
        text: `Your companion settled in at ${record.library}, content among the shelves.`,
        library: record.library,
        dedupeKey: `friend-${record.library}`,
      });
    }
  }, [passport.records, addEntry]);

  // Achievement unlocks — grant rewards, journal it, queue the popup.
  useEffect(() => {
    const pending = pendingUnlocks(achievementStore, achievementCtx);
    if (!pending.length) return;

    const next = markUnlocked(achievementStore, pending.map((p) => p.id));
    saveAchievements(next);
    setAchievementStore(next);

    let xp = 0;
    let coins = 0;
    for (const def of pending) {
      xp += def.reward.xp;
      coins += def.reward.coins;
      if (def.reward.cosmeticId) {
        setShop((prev) => {
          const granted = grantCosmetic(prev, def.reward.cosmeticId!);
          if (granted !== prev) saveShop(granted);
          return granted;
        });
      }
      addEntry({
        section: "achievements",
        title: `Achievement — ${def.title}`,
        text: `Today you completed "${def.title}". ${def.reward.label}.`,
        dedupeKey: `ach-${def.id}`,
      });
    }
    if (xp) gainXp(xp);
    if (coins) gainCoins(coins);
    setQueue((q) => [...q, ...pending]);
  }, [achievementStore, achievementCtx, addEntry, gainXp, gainCoins]);

  const celebration = queue[0] ?? null;
  const dismissCelebration = useCallback(() => setQueue((q) => q.slice(1)), []);

  useEffect(() => {
    if (!celebration) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 4200);
    return () => clearTimeout(t);
  }, [celebration]);

  const value = useMemo(
    () => ({
      collection,
      deck,
      deckStats: stats0,
      toggleCard,
      autoBuild,
      clearDeck,
      reputation,
      passport,
      recordEvent,
      battles,
      logBattle,
      stats,
      explorer,
      setExplorer,
      journal,
      addEntry,
      tree,
      treeSummary: summary,
      recordTreeEvent,
      achievements,
      achievementCompletion: completion,
      shop,
      purchase,
      equip,
      equipped,
      celebration,
      dismissCelebration,
      hydrated,
      reloadStores,
    }),
    [
      collection,
      deck,
      stats0,
      toggleCard,
      autoBuild,
      clearDeck,
      reputation,
      passport,
      recordEvent,
      battles,
      logBattle,
      stats,
      explorer,
      setExplorer,
      journal,
      addEntry,
      tree,
      summary,
      recordTreeEvent,
      achievements,
      completion,
      shop,
      purchase,
      equip,
      equipped,
      celebration,
      dismissCelebration,
      hydrated,
      reloadStores,
    ],

  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}

/** Non-throwing accessor for shared views that may render outside the provider. */
export function useGameSafe(): GameContextValue | null {
  return useContext(GameContext);
}
