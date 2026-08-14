import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { readSlot, writeSlot } from "@/lib/game/storage";

export type MusicScene = "explore" | "battle" | "secret";
type Sfx = "tap" | "reward" | "alert" | "select" | "unlock";

type AudioValue = {
  muted: boolean;
  toggleMuted: () => void;
  /** Background score on/off, independent from the UI blips. */
  music: boolean;
  toggleMusic: () => void;
  scene: MusicScene;
  /** Switches the score. Safe to call from effects — repeats are ignored. */
  setScene: (scene: MusicScene) => void;
  /**
   * Battle overrides whatever ambience is playing, and releases back to it
   * when the encounter ends. Repeat calls with the same value are no-ops.
   */
  setBattleActive: (active: boolean) => void;
  /** Short interaction blip; silent while muted. */
  play: (kind: Sfx) => void;
};

const AudioContext_ = createContext<AudioValue | null>(null);

const TONES: Record<Sfx, number[]> = {
  tap: [520],
  select: [620, 780],
  reward: [660, 880],
  unlock: [523, 659, 784],
  alert: [400, 320],
};

/**
 * Royalty-free by construction: the score is generated live with oscillators,
 * so no third-party audio files or licences are involved.
 * Each scene is a slow chord loop in a different mode.
 */
const SCENES: Record<MusicScene, { chords: number[][]; beat: number; wave: OscillatorType; gain: number }> = {
  explore: {
    // Warm library pad — A minor 9 / F / C / G
    chords: [
      [220, 261.63, 329.63],
      [174.61, 220, 261.63],
      [196, 246.94, 293.66],
      [164.81, 207.65, 246.94],
    ],
    beat: 4.2,
    wave: "sine",
    gain: 0.05,
  },
  battle: {
    // Driving, low and tense — D minor with a fifth pulse
    chords: [
      [146.83, 220, 293.66],
      [138.59, 207.65, 277.18],
      [155.56, 233.08, 311.13],
      [130.81, 196, 261.63],
    ],
    beat: 2.1,
    wave: "triangle",
    gain: 0.055,
  },
  secret: {
    // Whispering, unresolved — whole-tone shimmer
    chords: [
      [164.81, 233.08, 329.63],
      [155.56, 220, 311.13],
      [174.61, 246.94, 349.23],
      [146.83, 207.65, 293.66],
    ],
    beat: 5.4,
    wave: "sine",
    gain: 0.042,
  },
};

function createCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useState(true);
  const [music, setMusic] = useState(true);
  const [baseScene, setSceneState] = useState<MusicScene>("explore");
  const [battleActive, setBattleActiveState] = useState(false);
  const scene: MusicScene = battleActive ? "battle" : baseScene;

  useEffect(() => {
    const saved = readSlot<{ muted?: boolean; music?: boolean }>("audio", {});
    setMuted(saved.muted ?? true);
    setMusic(saved.music ?? true);
  }, []);

  const persist = useCallback((patch: { muted?: boolean; music?: boolean }) => {
    const prev = readSlot<{ muted?: boolean; music?: boolean }>("audio", {});
    writeSlot("audio", { ...prev, ...patch });
  }, []);

  const toggleMuted = useCallback(() => {
    setMuted((m) => {
      persist({ muted: !m });
      return !m;
    });
  }, [persist]);

  const toggleMusic = useCallback(() => {
    setMusic((m) => {
      persist({ music: !m });
      return !m;
    });
  }, [persist]);

  const setScene = useCallback((next: MusicScene) => {
    setSceneState((prev) => (prev === next ? prev : next));
  }, []);

  const setBattleActive = useCallback((active: boolean) => {
    setBattleActiveState((prev) => (prev === active ? prev : active));
  }, []);

  const play = useCallback(
    (kind: Sfx) => {
      if (muted) return;
      const ctx = createCtx();
      if (!ctx) return;
      try {
        TONES[kind].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          gain.gain.value = 0.05;
          osc.connect(gain).connect(ctx.destination);
          const start = ctx.currentTime + i * 0.09;
          osc.start(start);
          osc.stop(start + 0.11);
        });
        setTimeout(() => void ctx.close(), 700);
      } catch {
        /* audio unavailable */
      }
    },
    [muted],
  );

  /* ------------------------------- the score ------------------------------ */

  const engine = useRef<{ ctx: AudioContext; master: GainNode; timer: number } | null>(null);

  useEffect(() => {
    const stop = () => {
      const live = engine.current;
      if (!live) return;
      engine.current = null;
      window.clearInterval(live.timer);
      try {
        live.master.gain.setTargetAtTime(0, live.ctx.currentTime, 0.4);
        setTimeout(() => void live.ctx.close(), 1200);
      } catch {
        /* already closed */
      }
    };

    if (muted || !music) {
      stop();
      return;
    }

    const ctx = createCtx();
    if (!ctx) return;
    const preset = SCENES[scene];
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    master.gain.setTargetAtTime(preset.gain, ctx.currentTime, 1.2);

    let index = 0;
    const voice = () => {
      const chord = preset.chords[index % preset.chords.length]!;
      index += 1;
      const now = ctx.currentTime;
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = preset.wave;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.35 / (i + 1), now + preset.beat * 0.35);
        gain.gain.linearRampToValueAtTime(0, now + preset.beat * 0.98);
        osc.connect(gain).connect(master);
        osc.start(now);
        osc.stop(now + preset.beat);
      });
    };

    voice();
    const timer = window.setInterval(voice, preset.beat * 1000);
    engine.current = { ctx, master, timer };
    void ctx.resume?.();

    return stop;
  }, [muted, music, scene]);

  const value = useMemo(
    () => ({ muted, toggleMuted, music, toggleMusic, scene, setScene, setBattleActive, play }),
    [muted, toggleMuted, music, toggleMusic, scene, setScene, setBattleActive, play],
  );
  return <AudioContext_.Provider value={value}>{children}</AudioContext_.Provider>;
}

export function useAudio(): AudioValue {
  return (
    useContext(AudioContext_) ?? {
      muted: true,
      toggleMuted: () => {},
      music: true,
      toggleMusic: () => {},
      scene: "explore",
      setScene: () => {},
      setBattleActive: () => {},
      play: () => {},
    }
  );
}
