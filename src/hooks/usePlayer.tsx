import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  clearProfile,
  createProfile,
  loadProfile,
  rankFor,
  saveProfile,
  type PlayerProfile,
} from "@/lib/profile";

type PlayerContextValue = {
  profile: PlayerProfile | null;
  update: (fn: (p: PlayerProfile) => PlayerProfile) => void;
  gainXp: (amount: number) => void;
  gainCoins: (amount: number) => void;
  reset: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);

  useEffect(() => {
    setProfile(loadProfile());
  }, []);

  const update = useCallback((fn: (p: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      saveProfile(next);
      return next;
    });
  }, []);

  const gainXp = useCallback(
    (amount: number) =>
      update((p) => {
        const xp = p.xp + amount;
        return { ...p, xp, rank: rankFor(xp).title };
      }),
    [update],
  );

  const gainCoins = useCallback(
    (amount: number) => update((p) => ({ ...p, coins: p.coins + amount })),
    [update],
  );

  const reset = useCallback(() => {
    clearProfile();
    const fresh = createProfile();
    saveProfile(fresh);
    setProfile(fresh);
  }, []);

  const value = useMemo(
    () => ({ profile, update, gainXp, gainCoins, reset }),
    [profile, update, gainXp, gainCoins, reset],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
