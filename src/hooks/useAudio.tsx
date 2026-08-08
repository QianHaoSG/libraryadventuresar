import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { readSlot, writeSlot } from "@/lib/game/storage";

type AudioValue = {
  muted: boolean;
  toggleMuted: () => void;
  /** Short interaction blip; silent while muted. */
  play: (kind: "tap" | "reward" | "alert") => void;
};

const AudioContext_ = createContext<AudioValue | null>(null);

const TONES: Record<"tap" | "reward" | "alert", number[]> = {
  tap: [520],
  reward: [660, 880],
  alert: [400, 320],
};

export function AudioProvider({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    setMuted(readSlot<{ muted: boolean }>("audio", { muted: true }).muted);
  }, []);

  const toggleMuted = useCallback(() => {
    setMuted((m) => {
      writeSlot("audio", { muted: !m });
      return !m;
    });
  }, []);

  const play = useCallback(
    (kind: "tap" | "reward" | "alert") => {
      if (muted || typeof window === "undefined") return;
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        const ctx = new Ctor();
        TONES[kind].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          gain.gain.value = 0.05;
          osc.connect(gain).connect(ctx.destination);
          const start = ctx.currentTime + i * 0.11;
          osc.start(start);
          osc.stop(start + 0.1);
        });
        setTimeout(() => void ctx.close(), 600);
      } catch {
        /* audio unavailable */
      }
    },
    [muted],
  );

  const value = useMemo(() => ({ muted, toggleMuted, play }), [muted, toggleMuted, play]);
  return <AudioContext_.Provider value={value}>{children}</AudioContext_.Provider>;
}

export function useAudio(): AudioValue {
  return useContext(AudioContext_) ?? { muted: true, toggleMuted: () => {}, play: () => {} };
}
