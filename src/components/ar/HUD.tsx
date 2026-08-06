import { ChevronUp, Coins, Flame, Sparkles } from "lucide-react";
import { useState } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { xpProgress, nextRank } from "@/lib/profile";
import { useChrome } from "@/hooks/useChrome";
import { MiniMap } from "@/components/ar/MiniMap";
import { cn } from "@/lib/utils";

export function HUD() {
  const { profile } = usePlayer();
  const { hidden } = useChrome();
  const [collapsed, setCollapsed] = useState(false);
  if (!profile) return null;

  const { pct, into, need } = xpProgress(profile.xp);
  const upcoming = nextRank(profile.xp);
  const away = hidden || collapsed;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div
        className={cn(
          "transition-all duration-500 ease-out",
          away ? "pointer-events-none -translate-y-4 opacity-0" : "translate-y-0 opacity-100",
        )}
        aria-hidden={away}
      >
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

          {/* Top right: coins + mini map */}
          <div className="flex shrink-0 flex-col items-end gap-2">
            <div className="glass-strong animate-rise-in flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2.5">
              <Coins className="h-4 w-4 shrink-0 text-primary" />
              <span className="text-sm font-bold text-foreground tabular-nums">{profile.coins}</span>
            </div>
            <MiniMap />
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

      {/* Collapse / restore tab for the top HUD */}
      {!hidden && (
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            "glass-strong pointer-events-auto mx-auto flex items-center gap-1 rounded-full px-3 py-1 text-[10px] tracking-[0.18em] text-muted-foreground uppercase transition-all duration-300 active:scale-95",
            collapsed ? "mt-0" : "mt-2",
          )}
          style={{ display: "flex", marginLeft: "auto", marginRight: "auto" }}
          aria-label={collapsed ? "Show explorer status" : "Hide explorer status"}
        >
          <ChevronUp className={cn("h-3 w-3 transition-transform", collapsed && "rotate-180")} />
          {collapsed ? "Status" : "Hide"}
        </button>
      )}
    </div>
  );
}
