import { Coins, Flame, Sparkles } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { xpProgress, nextRank } from "@/lib/profile";

export function HUD() {
  const { profile } = usePlayer();
  if (!profile) return null;

  const { pct, into, need } = xpProgress(profile.xp);
  const upcoming = nextRank(profile.xp);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        {/* Top left: rank */}
        <div className="glass-strong animate-rise-in flex min-w-0 items-center gap-3 rounded-2xl px-3 py-2">
          <div
            className="animate-pulse-glow grid h-10 w-10 shrink-0 place-items-center rounded-xl"
            style={{ background: "var(--gradient-forest)" }}
          >
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
              Explorer Rank
            </p>
            <p className="gold-text truncate text-sm font-semibold">{profile.rank}</p>
            <p className="truncate text-[10px] text-muted-foreground">{profile.currentLibrary}</p>
          </div>
        </div>

        {/* Top right: coins */}
        <div className="glass-strong animate-rise-in flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2.5">
          <Coins className="h-4 w-4 shrink-0 text-primary" />
          <span className="text-sm font-bold text-foreground tabular-nums">{profile.coins}</span>
        </div>
      </div>

      {/* Below: XP bar */}
      <div className="glass-panel animate-rise-in mt-3 rounded-2xl px-3 py-2.5">
        <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase">
          <span className="text-muted-foreground">XP {profile.xp}</span>
          <span className="flex items-center gap-1 text-primary">
            <Flame className="h-3 w-3" /> {profile.streak.count}d streak
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="shimmer h-full rounded-full transition-[width] duration-700 ease-out"
            style={{ width: `${pct}%`, background: "var(--gradient-gold)" }}
          />
        </div>
        <p className="mt-1.5 text-[10px] text-muted-foreground">
          {upcoming ? `${need - into} XP to ${upcoming.title}` : "Highest rank attained"}
        </p>
      </div>
    </div>
  );
}
