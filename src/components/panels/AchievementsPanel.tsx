import { useMemo, useState } from "react";
import { Lock, Trophy } from "lucide-react";
import { useGame } from "@/hooks/useGame";
import { Meter, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import {
  ACHIEVEMENT_CATEGORIES,
  type AchievementCategory,
  type AchievementView,
} from "@/lib/game/achievements";
import { cn } from "@/lib/utils";

/** Reusable achievement badge — shared by the panel and unlock celebrations. */
export function AchievementBadge({ view }: { view: AchievementView }) {
  return (
    <div
      className={cn(
        "glass-panel relative rounded-2xl p-3",
        !view.unlocked && "opacity-70",
      )}
    >
      <span
        className={cn(
          "absolute top-2 right-2 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] uppercase",
          view.unlocked ? "gold-fill" : "glass-panel text-muted-foreground",
        )}
      >
        {view.unlocked ? "Unlocked" : "Locked"}
      </span>
      <div className="flex items-start gap-3">
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
          style={{ background: view.unlocked ? "var(--gradient-gold)" : "var(--gradient-forest)" }}
        >
          {view.unlocked ? (
            <Trophy className="h-5 w-5 text-primary-foreground" />
          ) : (
            <Lock className="h-5 w-5 text-primary" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate pr-16 text-sm font-semibold">{view.title}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {view.description}
          </p>
          <div className="mt-2">
            <Meter value={view.progress} />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
            <span className="tabular-nums">
              {Math.min(view.value, view.target)} / {view.target}
            </span>
            <span className="text-primary">{view.reward.label}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AchievementsPanel() {
  const { achievements, achievementCompletion } = useGame();
  const [category, setCategory] = useState<AchievementCategory | "All">("All");

  const visible = useMemo(
    () =>
      achievements
        .filter((a) => category === "All" || a.category === category)
        .sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.progress - a.progress),
    [achievements, category],
  );

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Achievements"
        hint={`${achievementCompletion.unlocked}/${achievementCompletion.total}`}
      />

      <RuneCard glow>
        <div className="flex items-center gap-3">
          <span
            className="animate-pulse-glow grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
            style={{ background: "var(--gradient-gold)" }}
          >
            <Trophy className="h-6 w-6 text-primary-foreground" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display gold-text text-lg">Hall of Deeds</p>
            <p className="text-[11px] text-muted-foreground">
              {achievementCompletion.percent}% of all milestones written.
            </p>
            <div className="mt-2">
              <Meter value={achievementCompletion.percent} />
            </div>
          </div>
        </div>
      </RuneCard>

      <div className="flex flex-wrap gap-2">
        {(["All", ...ACHIEVEMENT_CATEGORIES] as (AchievementCategory | "All")[]).map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
              category === c ? "gold-fill" : "glass-panel text-muted-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatPill label="Unlocked" value={achievementCompletion.unlocked} />
        <StatPill label="Remaining" value={achievementCompletion.total - achievementCompletion.unlocked} />
        <StatPill label="Completion" value={`${achievementCompletion.percent}%`} />
        <StatPill label="Categories" value={ACHIEVEMENT_CATEGORIES.length} />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {visible.map((a) => (
          <AchievementBadge key={a.id} view={a} />
        ))}
      </div>
    </div>
  );
}
