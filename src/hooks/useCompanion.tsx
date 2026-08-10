import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import {
  activeCompanionDef,
  companionForLibrary,
  isCompanionUnlocked,
  selectCompanion as selectCompanionInStore,
  unlockedCompanionDefs,
  ALL_COMPANION_DEFS,
  companionLevelUp,
  createCompanionState,
  loadCompanionStore,
  onCompanionEvent,
  pickLine,
  saveCompanionStore,
  type CompanionDef,
  type CompanionState,
  type CompanionStore,
} from "@/lib/companions";
import { readSlot, writeSlot } from "@/lib/game/storage";

type Mood = "idle" | "talking" | "celebrate";

type CompanionContextValue = {
  def: CompanionDef | null;
  state: CompanionState | null;
  mood: Mood;
  say: (line: string, mood?: Mood) => void;
  speakIdle: () => void;
  greet: () => void;
  celebrate: (line?: string) => void;
  bond: (amount: number) => void;
  completeQuest: () => void;
  dialogueOpen: boolean;
  setDialogueOpen: (open: boolean) => void;
  questOpen: boolean;
  setQuestOpen: (open: boolean) => void;
  /** Re-reads the persisted companions (used by the developer Debug Panel). */
  reloadStore: () => void;
  /** Full catalogue, including secret companions. */
  catalogue: CompanionDef[];
  /** Companions the player has actually unlocked. */
  unlocked: CompanionDef[];
  isUnlocked: (id: string) => boolean;
  /** Currently equipped companion id (null = follows the current library). */
  selectedId: string | null;
  /** Equips an unlocked companion; null returns to the library default. */
  selectCompanion: (id: string | null) => void;
};

const CompanionContext = createContext<CompanionContextValue | null>(null);

export function CompanionProvider({ children }: { children: ReactNode }) {
  const { profile, gainXp, gainCoins } = usePlayer();
  const library = profile?.currentLibrary ?? null;
  const [store, setStore] = useState<CompanionStore | null>(null);
  const [mood, setMood] = useState<Mood>("idle");
  const [dialogueOpen, setDialogueOpenState] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  // Restore whether the dialogue card was open before a refresh.
  useEffect(() => {
    setDialogueOpenState(Boolean(readSlot<{ dialogueOpen?: boolean }>("ui", {}).dialogueOpen));
  }, []);

  const setDialogueOpen = useCallback((open: boolean) => {
    setDialogueOpenState(open);
    writeSlot("ui", { ...readSlot<Record<string, unknown>>("ui", {}), dialogueOpen: open });
  }, []);

  const reloadStore = useCallback(() => {
    if (!library) return;
    setStore(loadCompanionStore(library));
  }, [library]);

  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load persisted companions once the player profile is known.
  useEffect(() => {
    if (!library) return;
    setStore((prev) => {
      // Always fold in the persisted store so unlocks written by other
      // systems (Secret Guardian rewards) survive this save.
      const persisted = loadCompanionStore(library);
      const base: CompanionStore = prev
        ? { ...prev, byCompanion: { ...prev.byCompanion, ...persisted.byCompanion } }
        : persisted;
      const def = companionForLibrary(library);
      const next: CompanionStore = {
        ...base,
        activeLibrary: library,
        byCompanion: {
          ...base.byCompanion,
          [def.id]: base.byCompanion[def.id] ?? createCompanionState(def),
        },
      };
      saveCompanionStore(next);
      return next;
    });

  }, [library]);

  const def = library ? activeCompanionDef(store, library) : null;

  const catalogue = ALL_COMPANION_DEFS;
  const unlocked = useMemo(() => (store ? unlockedCompanionDefs(store) : []), [store]);
  const isUnlocked = useCallback(
    (id: string) => (store ? isCompanionUnlocked(store, id) : false),
    [store],
  );
  const selectCompanion = useCallback((id: string | null) => {
    setStore((prev) => {
      if (!prev) return prev;
      const next = selectCompanionInStore(prev, id);
      if (next !== prev) saveCompanionStore(next);
      return next;
    });
  }, []);
  const state = def && store ? (store.byCompanion[def.id] ?? null) : null;

  const patch = useCallback(
    (fn: (s: CompanionState) => CompanionState) => {
      setStore((prev) => {
        if (!prev || !def) return prev;
        // Merge with what is actually on disk so unlocks granted elsewhere
        // (Secret Guardian rewards) are never overwritten by stale state.
        const persisted = loadCompanionStore(prev.activeLibrary);
        const base: CompanionStore = {
          ...prev,
          byCompanion: { ...prev.byCompanion, ...persisted.byCompanion },
          selectedId: persisted.selectedId ?? prev.selectedId ?? null,
        };
        const current = base.byCompanion[def.id] ?? createCompanionState(def);
        const next: CompanionStore = {
          ...base,
          byCompanion: { ...base.byCompanion, [def.id]: fn(current) },
        };
        saveCompanionStore(next);
        return next;
      });
    },
    [def],
  );


  const flashMood = useCallback((m: Mood, ms = 2600) => {
    setMood(m);
    if (moodTimer.current) clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => setMood("idle"), ms);
  }, []);

  const say = useCallback(
    (line: string, m: Mood = "talking") => {
      patch((s) => ({ ...s, dialogue: line, lastSeen: new Date().toISOString() }));
      setDialogueOpen(true);
      flashMood(m);
    },
    [patch, flashMood],
  );

  const speakIdle = useCallback(() => {
    if (!def) return;
    say(pickLine(def.idleLines));
  }, [def, say]);

  const greet = useCallback(() => {
    if (!def) return;
    say(pickLine(def.greetings));
  }, [def, say]);

  const celebrate = useCallback(
    (line?: string) => {
      if (!def) return;
      say(line ?? pickLine(def.celebrateLines), "celebrate");
    },
    [def, say],
  );

  const bond = useCallback((amount: number) => patch((s) => companionLevelUp(s, amount)), [patch]);

  const completeQuest = useCallback(() => {
    if (!def || !state || state.questDone) return;
    const quest = def.quests.find((q) => q.id === state.questId) ?? def.quests[0];
    if (quest) {
      gainXp(quest.reward.xp);
      gainCoins(quest.reward.coins);
    }
    patch((s) => companionLevelUp({ ...s, questDone: true }, 40));
    setQuestOpen(false);
    celebrate();
  }, [def, state, gainXp, gainCoins, patch, celebrate]);

  // React to world events (cards, guardians, rewards) from anywhere in the app.
  useEffect(() => {
    if (!def) return;
    return onCompanionEvent((e) => {
      if (e.type === "card") {
        say(pickLine(def.cardLines), "celebrate");
        bond(12);
      } else if (e.type === "guardian") {
        say(pickLine(def.guardianLines), "celebrate");
        bond(20);
      } else if (e.type === "reward") {
        say(e.label ?? pickLine(def.celebrateLines), "celebrate");
        bond(6);
      } else if (e.type === "speak") {
        say(e.line);
      }
    });
  }, [def, say, bond]);

  // Greet once when a new library companion takes over.
  const greetedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!def || !state) return;
    if (greetedFor.current === def.id) return;
    greetedFor.current = def.id;
    const t = setTimeout(() => greet(), 1400);
    return () => clearTimeout(t);
  }, [def, state, greet]);

  useEffect(() => () => void (moodTimer.current && clearTimeout(moodTimer.current)), []);

  const value = useMemo(
    () => ({
      def,
      state,
      mood,
      say,
      speakIdle,
      greet,
      celebrate,
      bond,
      completeQuest,
      dialogueOpen,
      setDialogueOpen,
      questOpen,
      setQuestOpen,
      reloadStore,
      catalogue,
      unlocked,
      isUnlocked,
      selectedId: store?.selectedId ?? null,
      selectCompanion,
    }),
    [def, state, mood, say, speakIdle, greet, celebrate, bond, completeQuest, dialogueOpen, questOpen, reloadStore, catalogue, unlocked, isUnlocked, store?.selectedId, selectCompanion],
  );


  return <CompanionContext.Provider value={value}>{children}</CompanionContext.Provider>;
}

export function useCompanion() {
  const ctx = useContext(CompanionContext);
  if (!ctx) throw new Error("useCompanion must be used inside CompanionProvider");
  return ctx;
}
