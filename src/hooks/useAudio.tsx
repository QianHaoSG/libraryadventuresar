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
import { readSlot, writeSlot } from "@/lib/game/storage";
import explorationTrack from "@/assets/audio/exploration.mp3.asset.json";
import battleTrack from "@/assets/audio/guardian-battle.mp3.asset.json";
import secretTrack from "@/assets/audio/secret-quest.mp3.asset.json";
import clickSfx from "@/assets/audio/button-click.mp3.asset.json";
import victorySfx from "@/assets/audio/victory.mp3.asset.json";
import loseSfx from "@/assets/audio/lose.mp3.asset.json";
import cardRevealSfx from "@/assets/audio/card-reveal.mp3.asset.json";

export type MusicScene = "explore" | "battle" | "secret";
export type Sfx = "click" | "victory" | "lose" | "card-reveal";

/** The only audio assets in the game. */
const MUSIC_SRC: Record<MusicScene, string> = {
  explore: explorationTrack.url,
  battle: battleTrack.url,
  secret: secretTrack.url,
};

const SFX_SRC: Record<Sfx, string> = {
  click: clickSfx.url,
  victory: victorySfx.url,
  lose: loseSfx.url,
  "card-reveal": cardRevealSfx.url,
};

type Settings = {
  music: boolean;
  sfx: boolean;
  musicVolume: number;
  sfxVolume: number;
};

const DEFAULTS: Settings = { music: true, sfx: true, musicVolume: 0.6, sfxVolume: 0.8 };

type AudioValue = Settings & {
  scene: MusicScene;
  toggleMusic: () => void;
  toggleSfx: () => void;
  setMusicVolume: (v: number) => void;
  setSfxVolume: (v: number) => void;
  /** Base ambience: "explore" or "secret". Battle overrides it. */
  setScene: (scene: MusicScene) => void;
  setBattleActive: (active: boolean) => void;
  /** Fire a one-shot effect. Safe to call rapidly — never stacks. */
  play: (kind: Sfx) => void;
  /** Stop a one-shot effect early (its UI disappeared). */
  stop: (kind: Sfx) => void;
  /** Master mute for the floating sound button: covers music AND effects. */
  muted: boolean;
  toggleMuted: () => void;
};

const AudioCtx = createContext<AudioValue | null>(null);

const FALLBACK: AudioValue = {
  ...DEFAULTS,
  scene: "explore",
  toggleMusic: () => {},
  toggleSfx: () => {},
  setMusicVolume: () => {},
  setSfxVolume: () => {},
  setScene: () => {},
  setBattleActive: () => {},
  play: () => {},
  stop: () => {},
  muted: false,
  toggleMuted: () => {},
};

export function AudioProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [baseScene, setBaseScene] = useState<MusicScene>("explore");
  const [battleActive, setBattleActiveState] = useState(false);
  const scene: MusicScene = battleActive ? "battle" : baseScene;

  useEffect(() => {
    const saved = readSlot<Partial<Settings>>("audio", {});
    setSettings({ ...DEFAULTS, ...saved });
  }, []);

  const patch = useCallback((next: Partial<Settings>) => {
    setSettings((prev) => {
      const merged = { ...prev, ...next };
      writeSlot("audio", merged);
      return merged;
    });
  }, []);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const toggleMusic = useCallback(
    () => patch({ music: !settingsRef.current.music }),
    [patch],
  );
  const toggleSfx = useCallback(() => patch({ sfx: !settingsRef.current.sfx }), [patch]);
  /**
   * Master mute for the floating sound button: silences music AND effects at
   * once. If either is still audible, tapping mutes both; if both are already
   * silent, tapping restores both. Volumes are untouched either way.
   */
  const toggleMuted = useCallback(() => {
    const { music, sfx } = settingsRef.current;
    const next = !(music && sfx);
    patch({ music: next, sfx: next });
  }, [patch]);
  const setMusicVolume = useCallback((v: number) => patch({ musicVolume: v }), [patch]);
  const setSfxVolume = useCallback((v: number) => patch({ sfxVolume: v }), [patch]);

  const setScene = useCallback((next: MusicScene) => {
    setBaseScene((prev) => (prev === next ? prev : next === "battle" ? prev : next));
  }, []);

  const setBattleActive = useCallback((active: boolean) => {
    setBattleActiveState((prev) => (prev === active ? prev : active));
  }, []);

  /* ------------------------- background music (one) ------------------------ */

  /** Exactly one music element exists for the whole app lifetime. */
  const elRef = useRef<HTMLAudioElement | null>(null);
  const fadeRef = useRef<number | null>(null);
  const blockedRef = useRef(false);

  const ensureEl = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!elRef.current) {
      const el = new Audio();
      el.loop = true;
      el.preload = "auto";
      el.volume = 0;
      elRef.current = el;
    }
    return elRef.current;
  }, []);

  const clearFade = () => {
    if (fadeRef.current != null) {
      window.clearInterval(fadeRef.current);
      fadeRef.current = null;
    }
  };

  const fadeTo = useCallback((el: HTMLAudioElement, target: number, done?: () => void) => {
    clearFade();
    const step = 0.06;
    fadeRef.current = window.setInterval(() => {
      const delta = target - el.volume;
      if (Math.abs(delta) <= step) {
        el.volume = Math.max(0, Math.min(1, target));
        clearFade();
        done?.();
        return;
      }
      el.volume = Math.max(0, Math.min(1, el.volume + Math.sign(delta) * step));
    }, 40);
  }, []);

  // Drives the single element to match {scene, music enabled, volume}.
  useEffect(() => {
    const el = ensureEl();
    if (!el) return;
    const target = settings.musicVolume;

    if (!settings.music) {
      clearFade();
      el.pause();
      el.currentTime = 0;
      el.volume = 0;
      return;
    }

    const src = MUSIC_SRC[scene];
    const changed = !el.src.endsWith(src);

    const start = () => {
      if (changed) {
        el.pause();
        el.currentTime = 0;
        el.src = src;
        el.volume = 0;
      }
      const attempt = el.play();
      if (attempt) {
        attempt
          .then(() => {
            blockedRef.current = false;
            fadeTo(el, target);
          })
          .catch(() => {
            // Autoplay refused — wait for the next real interaction, silently.
            blockedRef.current = true;
          });
      } else {
        fadeTo(el, target);
      }
    };

    if (changed && !el.paused) {
      // Stop the old track completely before the new one starts: never overlap.
      fadeTo(el, 0, start);
    } else {
      start();
      if (!changed) fadeTo(el, target);
    }
  }, [scene, settings.music, settings.musicVolume, ensureEl, fadeTo]);

  // Autoplay recovery: one retry per user gesture, no console spam.
  useEffect(() => {
    const resume = () => {
      const el = elRef.current;
      if (!el || !blockedRef.current || !settingsRef.current.music) return;
      el.play()
        .then(() => {
          blockedRef.current = false;
          fadeTo(el, settingsRef.current.musicVolume);
        })
        .catch(() => {});
    };
    const opts = { passive: true } as const;
    window.addEventListener("pointerdown", resume, opts);
    window.addEventListener("keydown", resume, opts);
    window.addEventListener("touchstart", resume, opts);
    return () => {
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
      window.removeEventListener("touchstart", resume);
    };
  }, [fadeTo]);

  // Release the element when the provider goes away.
  useEffect(
    () => () => {
      clearFade();
      const el = elRef.current;
      if (el) {
        el.pause();
        el.src = "";
      }
      elRef.current = null;
    },
    [],
  );

  /* -------------------------------- effects ------------------------------- */

  /** One reusable element per effect: rapid taps restart, never stack. */
  const sfxRef = useRef<Partial<Record<Sfx, HTMLAudioElement>>>({});

  const stop = useCallback((kind: Sfx) => {
    const el = sfxRef.current[kind];
    if (!el) return;
    el.pause();
    el.currentTime = 0;
  }, []);

  const play = useCallback((kind: Sfx) => {
    if (typeof window === "undefined") return;
    if (!settingsRef.current.sfx) return;
    let el = sfxRef.current[kind];
    if (!el) {
      el = new Audio(SFX_SRC[kind]);
      el.preload = "auto";
      sfxRef.current[kind] = el;
    }
    el.volume = settingsRef.current.sfxVolume;
    try {
      el.currentTime = 0;
    } catch {
      /* not seekable yet */
    }
    void el.play().catch(() => {});
  }, []);

  // Turning effects off silences anything mid-flight immediately.
  useEffect(() => {
    if (settings.sfx) {
      Object.values(sfxRef.current).forEach((el) => {
        if (el) el.volume = settings.sfxVolume;
      });
      return;
    }
    Object.values(sfxRef.current).forEach((el) => {
      if (!el) return;
      el.pause();
      el.currentTime = 0;
    });
  }, [settings.sfx, settings.sfxVolume]);

  /**
   * Global click feedback: one shared "click" effect for deliberate taps on
   * real controls (buttons, links, tabs, cards). Scrolling, dragging, hovering,
   * typing and passive state changes never trigger it. Opt out of any control
   * with `data-no-sfx`.
   */
  const lastClickRef = useRef(0);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || typeof target.closest !== "function") return;

      const control = target.closest<HTMLElement>(
        'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [data-sfx-click]',
      );
      if (!control) return;
      if (control.closest("[data-no-sfx]")) return;
      if (control.hasAttribute("disabled") || control.getAttribute("aria-disabled") === "true") {
        return;
      }
      // Text entry / range controls are not "game actions".
      const tag = control.tagName.toLowerCase();
      if (tag === "input" || tag === "textarea" || control.getAttribute("role") === "slider") return;

      const now = Date.now();
      if (now - lastClickRef.current < 120) return; // never stack rapid taps
      lastClickRef.current = now;
      play("click");
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [play]);

  useEffect(() => {
    const bag = sfxRef.current;
    return () => {
      Object.values(bag).forEach((el) => {
        if (!el) return;
        el.pause();
        el.src = "";
      });
    };
  }, []);

  const value = useMemo<AudioValue>(
    () => ({
      ...settings,
      scene,
      toggleMusic,
      toggleSfx,
      setMusicVolume,
      setSfxVolume,
      setScene,
      setBattleActive,
      play,
      stop,
      muted: !settings.music && !settings.sfx,
      toggleMuted,
    }),
    [
      settings,
      scene,
      toggleMusic,
      toggleSfx,
      toggleMuted,
      setMusicVolume,
      setSfxVolume,
      setScene,
      setBattleActive,
      play,
      stop,
    ],
  );

  return <AudioCtx.Provider value={value}>{children}</AudioCtx.Provider>;
}

export function useAudio(): AudioValue {
  return useContext(AudioCtx) ?? FALLBACK;
}
