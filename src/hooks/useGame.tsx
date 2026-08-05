import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useLibrary } from "@/hooks/useLibrary";
import type { KnowledgeCard } from "@/lib/knowledgeCards";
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
  loadBattleStore,
  recordBattle,
  saveBattleStore,
  type BattleStore,
} from "@/lib/game/guardians";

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
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const { profile } = usePlayer();
  const { collection } = useLibrary();

  const [deck, setDeck] = useState<DeckStore>({ cardIds: [] });
  const [reputation, setReputation] = useState<ReputationStore>({ byLibrary: {} });
  const [battles, setBattles] = useState<BattleStore>({ byGuardian: {} });

  useEffect(() => {
    setDeck(loadDeck());
    setReputation(loadReputation());
    setBattles(loadBattleStore());
  }, []);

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
    (cardId: string) => persistDeck(toggleDeckCard(loadDeckFrom(deck), cardId)),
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

  const stats = useMemo(() => deckStats(deck, collection), [deck, collection]);
  const passport = useMemo(() => passportSummary(reputation), [reputation]);

  const value = useMemo(
    () => ({
      collection,
      deck,
      deckStats: stats,
      toggleCard,
      autoBuild,
      clearDeck,
      reputation,
      passport,
      recordEvent,
      battles,
      logBattle,
    }),
    [
      collection,
      deck,
      stats,
      toggleCard,
      autoBuild,
      clearDeck,
      reputation,
      passport,
      recordEvent,
      battles,
      logBattle,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

function loadDeckFrom(deck: DeckStore): DeckStore {
  return deck;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}
