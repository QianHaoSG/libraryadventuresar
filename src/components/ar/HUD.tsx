import { AlertTriangle, BatteryCharging, ChevronUp, Coins, Compass, Flag, Flame, MapPin, Satellite, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { usePlayer } from "@/hooks/usePlayer";
import { useGeo } from "@/hooks/useGeo";
import { useLibrary } from "@/hooks/useLibrary";
import { xpProgress, nextRank } from "@/lib/profile";
import { useChrome } from "@/hooks/useChrome";
import { MiniMap } from "@/components/ar/MiniMap";
import { AvatarFrame, PlayerTitleTag, useCosmetics } from "@/components/cosmetics/CosmeticVisuals";
import { bannerStyle } from "@/lib/game/cosmetics";
import { readSlot, writeSlot } from "@/lib/game/storage";
import { signalLevel } from "@/lib/geo";
import { cn } from "@/lib/utils";

const SIGNAL_LABEL = {
  none: "No GPS",
  weak: "Weak GPS",
  fair: "Fair GPS",
  strong: "Strong GPS",
} as const;

type UiSave = { hudCollapsed?: boolean };

export function HUD() {
  const { profile } = usePlayer();
  const { accuracy, manual, batterySaver, status } = useGeo();
  const { currentLibrary, quests, daily } = useLibrary();
  const { hidden, drawerOpen, adventureOpen, setAdventureOpen } = useChrome();
  const [collapsed, setCollapsed] = useState(false);
  const { background } = useCosmetics();
  const surface = bannerStyle(background);

  // Restore the collapsed preference after hydration so SSR stays stable.
  useEffect(() => {
    setCollapsed(Boolean(readSlot<UiSave>("ui", {}).hudCollapsed));
  }, []);

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      const next = !c;
      writeSlot<UiSave>("ui", { ...readSlot<UiSave>("ui", {}), hudCollapsed: next });
      return next;
    });

  if (!profile) return null;

  const { pct, into, need } = xpProgress(profile.xp);
  const upcoming = nextRank(profile.xp);
  const away = hidden || collapsed || drawerOpen;
  const level = signalLevel(accuracy);
  const openQuests = quests.filter((q) => !daily.done.includes(q.id)).length;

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
          {/* One unified status header: rank + coins, XP, radar, and status chips.
              The equipped profile background paints this surface too, so the top
              menu always matches the explorer's profile. */}
          <div
            className="glass-strong animate-rise-in relative overflow-hidden rounded-2xl p-2.5 backdrop-blur-md sm:p-3"
            style={{ boxShadow: `var(--shadow-rune), inset 0 0 0 1px ${surface.accent}` }}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{ background: surface.background }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{ background: surface.veil }}
            />
            <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 sm:gap-4">
              <div className="flex min-w-0 flex-col gap-2 sm:gap-2.5">
                {/* Rank row */}
                <div className="flex min-w-0 items-center gap-2.5">
                  <AvatarFrame size={38} radius={12} className="sm:hidden">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </AvatarFrame>
                  <AvatarFrame size={44} radius={14} className="hidden sm:grid">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </AvatarFrame>
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] leading-tight tracking-[0.16em] text-muted-foreground uppercase sm:text-[10px]">
                      Explorer Rank
                    </p>
                    <p className="gold-text truncate text-sm font-semibold sm:text-base">{profile.rank}</p>
                    <PlayerTitleTag className="block text-[10px]" />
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

            {/* Consolidated status strip */}
            <div className="relative mt-2 flex flex-wrap items-center gap-1.5 border-t border-border/40 pt-2">
              <Chip
                icon={status === "denied" ? AlertTriangle : Satellite}
                tone={status === "denied" || level === "none" ? "bad" : level === "strong" ? "good" : "warn"}
              >
                {status === "denied" ? "No location" : SIGNAL_LABEL[level]}
                {accuracy != null && status !== "denied" && ` ±${Math.round(accuracy)}m`}
              </Chip>
              <Chip icon={BatteryCharging} tone={batterySaver ? "warn" : "neutral"}>
                {batterySaver ? "Battery saver" : manual ? "Manual pin" : "Full tracking"}
              </Chip>
              <Chip icon={Flag} tone={openQuests ? "good" : "neutral"}>
                {openQuests} quest{openQuests === 1 ? "" : "s"}
              </Chip>
              <Chip icon={MapPin} tone="neutral">
                {currentLibrary?.shortName ?? "Uncharted"}
              </Chip>
            </div>
          </div>
        </div>

        {/* Collapse / restore tab for the top HUD */}
        {!hidden && !drawerOpen && (
          <div
            className={cn(
              "relative flex items-center justify-center",
              collapsed ? "mt-0" : "mt-2",
            )}
          >
            {!adventureOpen && (
              <button
                onClick={() => setAdventureOpen(true)}
                className="glass-strong rune-ring pointer-events-auto absolute left-0 top-1/2 z-30 flex -translate-y-1/2 items-center gap-2 rounded-full py-2 pr-3.5 pl-2 transition-all duration-400 active:scale-95"
                aria-label="Open Library Adventure Mode"
              >
                <span
                  className="animate-pulse-glow grid h-8 w-8 place-items-center rounded-full"
                  style={{ background: "var(--gradient-gold)" }}
                >
                  <Compass className="h-4 w-4 text-primary-foreground" />
                </span>
                <span className="text-[11px] font-semibold tracking-wide text-foreground">
                  Adventure
                </span>
              </button>
            )}
            <button
              onClick={toggleCollapsed}
              className="glass-strong pointer-events-auto mx-auto flex items-center gap-1 rounded-full px-3 py-1 text-[10px] tracking-[0.18em] text-muted-foreground uppercase transition-all duration-300 active:scale-95"
              aria-label={collapsed ? "Show explorer status" : "Hide explorer status"}
            >
              <ChevronUp className={cn("h-3 w-3 transition-transform", collapsed && "rotate-180")} />
              {collapsed ? "Status" : "Hide"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({
  icon: Icon,
  tone,
  children,
}: {
  icon: typeof Satellite;
  tone: "good" | "warn" | "bad" | "neutral";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-1 rounded-full bg-muted/40 px-2 py-1 text-[9px] font-semibold whitespace-nowrap sm:text-[10px]",
        tone === "good" && "text-primary",
        tone === "warn" && "text-accent-foreground",
        tone === "bad" && "text-destructive",
        tone === "neutral" && "text-muted-foreground",
      )}
    >
      <Icon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
      <span className="truncate">{children}</span>
    </span>
  );
}
