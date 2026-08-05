import { Trophy } from "lucide-react";
import { useGame } from "@/hooks/useGame";

/** Floating celebration shown whenever an achievement unlocks. */
export function AchievementToast() {
  const { celebration, dismissCelebration } = useGame();
  if (!celebration) return null;

  return (
    <button
      onClick={dismissCelebration}
      className="animate-rise-in absolute inset-x-0 top-[max(7.5rem,calc(env(safe-area-inset-top)+7rem))] z-40 mx-auto flex w-[min(92%,26rem)] items-center gap-3 rounded-2xl px-3 py-2.5 text-left glass-strong"
      style={{ boxShadow: "var(--glow-gold)" }}
      aria-live="polite"
    >
      <span
        className="animate-pulse-glow grid h-11 w-11 shrink-0 place-items-center rounded-xl"
        style={{ background: "var(--gradient-gold)" }}
      >
        <Trophy className="h-5 w-5 text-primary-foreground" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
          Achievement unlocked
        </p>
        <p className="gold-text truncate text-sm font-semibold">{celebration.title}</p>
        <p className="truncate text-[10px] text-muted-foreground">{celebration.reward.label}</p>
      </div>
    </button>
  );
}
