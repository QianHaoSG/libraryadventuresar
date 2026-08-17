import { useEffect, useRef, useState } from "react";
import { Bird, Bot, Flame, PawPrint, Shell, Sparkles, Worm, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCompanion } from "@/hooks/useCompanion";
import type { CompanionKind } from "@/lib/companions";
import { Meter, QuestButton } from "@/components/ar/Primitives";
import { useCosmetics } from "@/components/cosmetics/CosmeticVisuals";
import { skinStyle } from "@/lib/game/cosmetics";
import { GameModal } from "@/components/ui/GameModal";
import { cn } from "@/lib/utils";

const ICONS: Record<CompanionKind, LucideIcon> = {
  owl: Bird,
  robot: Bot,
  dragon: Flame,
  fox: PawPrint,
  turtle: Shell,
  bookworm: Worm,
  lion: PawPrint,
  otter: Sparkles,
};


/** World anchor (percentage of the viewport) the companion is pinned to. */
const ANCHOR = { left: 26, top: 62 };

/**
 * Reusable AR companion. Renders the sprite anchored to the AR scene plus
 * RPG dialogue / quest popups. Future systems can drive it through
 * `useCompanion()` or `emitCompanionEvent()`.
 */
export function Companion({ size = 96 }: { size?: number }) {
  const {
    def,
    state,
    mood,
    speakIdle,
    dialogueOpen,
    setDialogueOpen,
    questOpen,
    setQuestOpen,
    completeQuest,
  } = useCompanion();
  const offset = useSceneAnchor();
  const { skin: skinCosmetic } = useCosmetics();
  const skin = skinStyle(skinCosmetic);

  if (!def || !state) return null;
  const Icon = ICONS[def.kind];
  const quest = def.quests.find((q) => q.id === state.questId) ?? def.quests[0] ?? null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* Scene-anchored sprite */}
      <div
        className="absolute transition-transform duration-150 ease-out"
        style={{
          left: `${ANCHOR.left}%`,
          top: `${ANCHOR.top}%`,
          transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
        }}
      >
        <button
          onClick={() => (dialogueOpen ? setDialogueOpen(false) : speakIdle())}
          aria-label={`Talk to ${def.name}`}
          className={cn(
            "pointer-events-auto grid place-items-center transition-transform duration-200 active:scale-95",
            mood === "idle" ? "animate-companion-idle" : "animate-float-soft",
          )}
        >
          {/* Skin aura — a soft coloured light the companion stands in. */}
          <span
            aria-hidden
            className="animate-aura absolute rounded-full blur-2xl"
            style={{
              width: size * 1.35,
              height: size * 1.35,
              background: skin.tint ?? def.aura,
              opacity: 0.5,
            }}
          />
          {/* ground shadow keeps the sprite grounded in the scene */}
          <span
            className="absolute -bottom-3 h-3 rounded-[100%] blur-[3px]"
            style={{ width: size * 0.6, background: "oklch(0.12 0.02 55 / 55%)" }}
          />
          <span
            aria-hidden
            className="cosmetic-halo absolute rounded-full"
            style={{
              width: size * 1.12,
              height: size * 1.12,
              background: `conic-gradient(from 0deg, transparent, ${skin.ring}, transparent 68%)`,
            }}
          />
          <span
            className={cn(
              "animate-pulse-glow relative grid place-items-center overflow-hidden rounded-full ring-2",
              mood === "celebrate" && "animate-wave",
            )}
            style={{
              width: size,
              height: size,
              background: def.aura,
              // Equipped Companion Skin — appearance only, identity untouched.
              ["--tw-ring-color" as string]: skin.ring,
              boxShadow: `0 0 26px -4px ${skin.ring}`,
              transform: `rotateY(${offset.face}deg) rotate(${mood === "celebrate" ? -6 : 0}deg)`,
              transition: "transform 300ms ease-out",
            }}
          >
            {def.art ? (
              <img
                src={def.art}
                alt={def.name}
                className="h-full w-full object-cover"
                style={skin.filter ? { filter: skin.filter } : undefined}
                draggable={false}
              />
            ) : (
              <Icon
                className="text-primary-foreground"
                style={{ width: size * 0.42, height: size * 0.42 }}
              />
            )}
            {skin.tint && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-full mix-blend-overlay"
                style={{ background: skin.tint, opacity: skin.tintOpacity }}
              />
            )}
            {/* Rim light so the sprite reads against any camera feed. */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  "radial-gradient(120% 90% at 30% 15%, oklch(1 0 0 / 22%), transparent 60%)",
              }}
            />
          </span>

          {/* Drifting motes — three cheap, transform-only particles. */}
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden
              className="animate-float-soft pointer-events-none absolute rounded-full"
              style={{
                width: 5 - i,
                height: 5 - i,
                background: skin.ring,
                opacity: 0.75,
                left: `${18 + i * 30}%`,
                top: `${8 + i * 22}%`,
                animationDelay: `${i * 0.8}s`,
                filter: "blur(0.4px)",
              }}
            />
          ))}

          {mood === "celebrate" && (
            <Sparkles className="text-gold absolute -top-3 -right-2 h-6 w-6 animate-ping" />
          )}
          <span className="glass-strong mt-3 block rounded-full px-3 py-1 text-[10px] font-semibold tracking-wide">
            {def.name.split(" ")[0]} · Lv {state.level}
          </span>
        </button>
      </div>

      {dialogueOpen && (
        <DialogueBox
          name={def.name}
          theme={def.theme}
          personality={def.personality}
          text={state.dialogue}
          friendship={state.friendship}
          friendshipLevel={state.friendshipLevel}
          hasQuest={Boolean(quest) && !state.questDone}
          onQuest={() => setQuestOpen(true)}
          onClose={() => setDialogueOpen(false)}
        />
      )}

      {questOpen && quest && (
        <QuestPopup
          title={quest.title}
          detail={quest.detail}
          reward={quest.reward}
          done={state.questDone}
          onAccept={completeQuest}
          onClose={() => setQuestOpen(false)}
        />
      )}
    </div>
  );
}

/** RPG-style dialogue box. Reusable for any speaker. */
export function DialogueBox({
  name,
  theme,
  personality,
  text,
  friendship,
  friendshipLevel,
  hasQuest,
  onQuest,
  onClose,
}: {
  name: string;
  theme: string;
  personality: string;
  text: string;
  friendship: number;
  friendshipLevel: number;
  hasQuest?: boolean;
  onQuest?: () => void;
  onClose: () => void;
}) {
  const typed = useTypewriter(text);
  const drag = useRef<number | null>(null);

  return (
    <div className="animate-sheet-up pointer-events-auto absolute right-[4.5rem] bottom-[calc(170px+0.75rem)] left-3 z-30 sm:right-24 sm:left-auto sm:w-[24rem]">
      <div
        className="glass-strong rune-ring rounded-2xl p-4 backdrop-blur-md"
        onPointerDown={(e) => {
          drag.current = e.clientY;
        }}
        onPointerUp={(e) => {
          // Swipe the card downwards to dismiss it.
          if (drag.current != null && e.clientY - drag.current > 48) onClose();
          drag.current = null;
        }}
      >
        {/* drag affordance */}
        <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-muted-foreground/40" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="gold-text font-display truncate text-base leading-tight">{name}</p>
            <p className="truncate text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {theme} · {personality}
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted/40 text-muted-foreground transition-colors hover:text-foreground active:scale-95"
            aria-label="Dismiss companion dialogue"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>


        <p className="mt-3 min-h-[3.5rem] text-sm leading-relaxed text-foreground">
          {typed}
          <span className="ml-0.5 animate-pulse">▌</span>
        </p>

        <div className="mt-3 flex items-center gap-3">
          <div className="flex-1">
            <p className="mb-1 text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              Friendship · Lv {friendshipLevel}
            </p>
            <Meter value={friendship} />
          </div>
          {hasQuest && onQuest && <QuestButton onClick={onQuest}>View Quest</QuestButton>}
        </div>
      </div>
    </div>
  );
}

function QuestPopup({
  title,
  detail,
  reward,
  done,
  onAccept,
  onClose,
}: {
  title: string;
  detail: string;
  reward: { xp: number; coins: number };
  done: boolean;
  onAccept: () => void;
  onClose: () => void;
}) {
  return (
    <GameModal label="Companion quest" onClose={onClose} panelClassName="max-w-sm">
      <div className="glass-strong rune-ring relative w-full rounded-3xl p-5">
        <p className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          Companion Quest
        </p>
        <h3 className="gold-text font-display mt-1 text-xl">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</p>
        <p className="mt-3 text-xs text-foreground">
          Reward · <span className="gold-text font-semibold">{reward.xp} XP</span> ·{" "}
          <span className="gold-text font-semibold">{reward.coins} coins</span>
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <QuestButton variant="forest" onClick={onClose}>
            Later
          </QuestButton>
          <QuestButton onClick={done ? onClose : onAccept}>
            {done ? "Completed" : "Complete Quest"}
          </QuestButton>
        </div>
      </div>
    </GameModal>
  );
}

/** Keeps the companion pinned to the scene as the device moves. */
function useSceneAnchor() {
  const [offset, setOffset] = useState({ x: 0, y: 0, face: 0 });
  const base = useRef<{ alpha: number; beta: number } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    const onOrient = (e: DeviceOrientationEvent) => {
      const alpha = e.alpha ?? 0;
      const beta = e.beta ?? 0;
      base.current ??= { alpha, beta };
      let dA = alpha - base.current.alpha;
      if (dA > 180) dA -= 360;
      if (dA < -180) dA += 360;
      const dB = beta - base.current.beta;
      setOffset({
        x: clamp(-dA * 6, 160),
        y: clamp(dB * 4, 120),
        face: clamp(dA * 0.6, 22),
      });
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, []);

  return offset;
}

function useTypewriter(text: string, speed = 18) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    setShown("");
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return shown;
}
