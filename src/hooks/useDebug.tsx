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
import { useLibrary } from "@/hooks/useLibrary";
import { useGame } from "@/hooks/useGame";
import { useCompanion } from "@/hooks/useCompanion";
import { useSecretQuest } from "@/hooks/useSecretQuest";
import {
  checkAccessCode,
  clearDebugSession,
  emptyDebugSession,
  loadDebugSession,
  saveDebugSession,
  type DebugSession,
} from "@/lib/game/debug";

type DebugContextValue = {
  debugMode: boolean;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  /** Returns false when the access code is wrong. */
  unlock: (code: string) => boolean;
  exitDebugMode: () => void;
  locationOverride: string | null;
  simulateLibrary: (libraryName: string | null) => void;
  /** Removes temporary debug overrides, keeping all player progress. */
  resetDebugChanges: () => void;
  /** Re-reads every persisted store so debug writes appear immediately. */
  refreshAll: () => void;
  toast: string | null;
  say: (message: string) => void;
};

const DebugContext = createContext<DebugContextValue | null>(null);

export function DebugProvider({ children }: { children: ReactNode }) {
  const { profile, update } = usePlayer();
  const { reloadStores: reloadLibrary } = useLibrary();
  const { reloadStores: reloadGame } = useGame();
  const { reloadStore: reloadCompanions } = useCompanion();
  const { reloadStore: reloadSecret } = useSecretQuest();

  const [session, setSession] = useState<DebugSession>(emptyDebugSession);
  const [panelOpen, setPanelOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSession(loadDebugSession());
  }, []);

  useEffect(() => () => void (toastTimer.current && clearTimeout(toastTimer.current)), []);

  const persist = useCallback((next: DebugSession) => {
    saveDebugSession(next);
    setSession(next);
  }, []);

  const say = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const refreshAll = useCallback(() => {
    reloadLibrary();
    reloadGame();
    reloadCompanions();
    reloadSecret();
  }, [reloadLibrary, reloadGame, reloadCompanions, reloadSecret]);

  const unlock = useCallback(
    (code: string) => {
      if (!checkAccessCode(code)) return false;
      persist({ ...loadDebugSession(), debugMode: true });
      setPanelOpen(true);
      return true;
    },
    [persist],
  );

  const simulateLibrary = useCallback(
    (libraryName: string | null) => {
      const current = loadDebugSession();
      if (!libraryName) {
        // Clearing the override returns the explorer to their real library.
        if (current.realLibrary) update((p) => ({ ...p, currentLibrary: current.realLibrary! }));
        persist({ ...current, debugLocationOverride: null, realLibrary: null });
        refreshAll();
        return;
      }
      const realLibrary = current.realLibrary ?? profile?.currentLibrary ?? null;
      update((p) => ({ ...p, currentLibrary: libraryName }));
      persist({ ...current, debugLocationOverride: libraryName, realLibrary });
      refreshAll();
    },
    [persist, profile?.currentLibrary, update, refreshAll],
  );

  const resetDebugChanges = useCallback(() => {
    simulateLibrary(null);
    say("Debug overrides cleared");
  }, [simulateLibrary, say]);

  const exitDebugMode = useCallback(() => {
    simulateLibrary(null);
    clearDebugSession();
    setSession(emptyDebugSession());
    setPanelOpen(false);
  }, [simulateLibrary]);

  const value = useMemo<DebugContextValue>(
    () => ({
      debugMode: session.debugMode,
      panelOpen: session.debugMode && panelOpen,
      setPanelOpen,
      unlock,
      exitDebugMode,
      locationOverride: session.debugLocationOverride,
      simulateLibrary,
      resetDebugChanges,
      refreshAll,
      toast,
      say,
    }),
    [session, panelOpen, unlock, exitDebugMode, simulateLibrary, resetDebugChanges, refreshAll, toast, say],
  );

  return <DebugContext.Provider value={value}>{children}</DebugContext.Provider>;
}

export function useDebug() {
  const ctx = useContext(DebugContext);
  if (!ctx) throw new Error("useDebug must be used inside DebugProvider");
  return ctx;
}

/** Non-throwing accessor for surfaces that may render outside the provider. */
export function useDebugSafe(): DebugContextValue | null {
  return useContext(DebugContext);
}
