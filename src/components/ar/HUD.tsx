import { ChevronUp, Coins, Flame, Sparkles } from "lucide-react";
import { useState } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { xpProgress, nextRank } from "@/lib/profile";
import { useChrome } from "@/hooks/useChrome";
import { MiniMap } from "@/components/ar/MiniMap";
import { cn } from "@/lib/utils";

export function HUD() {
  const { profile } = usePlayer();
  const { hidden, drawerOpen } = useChrome();
  const [collapsed, setCollapsed] = useState(false);
  if (!profile) return null;

  const { pct, into, need } = xpProgress(profile.xp);
  const upcoming = nextRank(profile.xp);
  const away = hidden || collapsed || drawerOpen;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4 sm:pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="mx-auto w-full max-w-xl sm:max-w-2xl">
        <div
          className={cn(
            "transition-all duration-500 ease-out",
            away ? "pointer-events-none -translate-y-4 opacity-0" : "translate-y-0 opacity-100",
          )}
          aria-hidden={away}
        >
          {/* One unified status card: rank + coins on top, XP below, radar alongside */}
          <div className="glass-strong animate-rise-in grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 rounded-2xl p-2.5 sm:gap-4 sm:p-3">
            <div className="flex min-w-0 flex-col gap-2 sm:gap-2.5">
              {/* Rank row */}
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className="animate-pulse-glow grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-11 sm:w-11"
                  style={{ background: "var(--gradient-forest)" }}
                >
                  <Sparkles className="h-4 w-4 text-primary sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] leading-tight tracking-[0.16em] text-muted-foreground uppercase sm:text-[10px]">
                    Explorer Rank
                  </p>
                  <p className="gold-text truncate text-sm font-semibold sm:text-base">{profile.rank}</p>
                  <p className="truncate text-[9px] leading-tight text-muted-foreground sm:text-[10px]">
                    {profile.currentLibrary}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-muted/40 px-2.5 py-1.5">
                  <Coins className="h-3.5 w-3.5 shrink-0 text-primary sm:h-4 sm:w-4" />
                  <span className="text-xs font-bold text-foreground tabular-nums sm:text-sm">
                    {profile.coins}
                  </span>
                </div>
              </div>

              {/* XP bar */}
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 text-[9px] tracking-[0.14em] uppercase sm:text-[10px]">
                  <span className="truncate text-muted-foreground">XP {profile.xp}</span>
                  <span className="flex shrink-0 items-center gap-1 text-primary">
                    <Flame className="h-3 w-3" /> {profile.streak.count}d
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted sm:h-2.5">
                  <div
                    className="shimmer h-full rounded-full transition-[width] duration-700 ease-out"
                    style={{ width: `${pct}%`, background: "var(--gradient-gold)" }}
                  />
                </div>
                <p className="mt-1 truncate text-[9px] text-muted-foreground sm:text-[10px]">
                  {upcoming ? `${need - into} XP to ${upcoming.title}` : "Highest rank attained"}
                </p>
              </div>
            </div>

            <MiniMap />
          </div>
        </div>

        {/* Collapse / restore tab for the top HUD */}
        {!hidden && !drawerOpen && (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className={cn(
              "glass-strong pointer-events-auto mx-auto flex items-center gap-1 rounded-full px-3 py-1 text-[10px] tracking-[0.18em] text-muted-foreground uppercase transition-all duration-300 active:scale-95",
              collapsed ? "mt-0" : "mt-2",
            )}
            aria-label={collapsed ? "Show explorer status" : "Hide explorer status"}
          >
            <ChevronUp className={cn("h-3 w-3 transition-transform", collapsed && "rotate-180")} />
            {collapsed ? "Status" : "Hide"}
          </button>
        )}
      </div>
    </div>
  );
}

