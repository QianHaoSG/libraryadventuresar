import { useMemo, useState } from "react";
import { Sprout } from "lucide-react";
import { useGame } from "@/hooks/useGame";
import { Meter, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import type { DomainProgress } from "@/lib/game/knowledgeTree";
import { cn } from "@/lib/utils";

function tierOf(percent: number) {
  if (percent >= 80) return { label: "Mastered", branch: 4 };
  if (percent >= 55) return { label: "Flourishing", branch: 3 };
  if (percent >= 30) return { label: "Growing", branch: 2 };
  if (percent > 0) return { label: "Sprouting", branch: 1 };
  return { label: "Dormant", branch: 0 };
}

/** Reusable branch row — used by the tree panel and future Secret Quest hints. */
export function DomainBranch({
  progress,
  onClick,
  active,
}: {
  progress: DomainProgress;
  onClick?: () => void;
  active?: boolean;
}) {
  const tier = tierOf(progress.percent);
  return (
    <button
      onClick={onClick}
      className={cn(
        "glass-panel w-full rounded-2xl p-3 text-left transition-all active:scale-[0.98]",
        active && "rune-ring",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
            style={{ background: "var(--gradient-forest)" }}
          >
            <Sprout className="h-4 w-4 text-primary" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{progress.domain}</p>
            <p className="truncate text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {tier.label}
            </p>
          </div>
        </div>
        <span className="shrink-0 text-sm font-bold text-primary tabular-nums">
          {progress.percent}%
        </span>
      </div>
      <div className="mt-2">
        <Meter value={progress.percent} />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
        <span>
          Cards {progress.cardsOwned}/{progress.cardsTotal}
        </span>
        <span>Books {progress.books}</span>
        <span>Challenges {progress.challenges}</span>
        <span>Victories {progress.guardianVictories}</span>
      </div>
    </button>
  );
}

export function TreePanel() {
  const { treeSummary } = useGame();
  const [selected, setSelected] = useState<string | null>(null);
  const detail = useMemo(
    () => treeSummary.domains.find((d) => d.domain === selected) ?? null,
    [treeSummary.domains, selected],
  );

  return (
    <div className="space-y-4">
      <SectionTitle title="Knowledge Tree" hint={`${treeSummary.overall}% grown`} />

      <RuneCard glow>
        <div className="flex items-center gap-3">
          <span
            className="animate-pulse-glow grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
            style={{ background: "var(--gradient-forest)" }}
          >
            <Sprout className="h-6 w-6 text-primary" />
          </span>
          <div className="min-w-0">
            <p className="font-display gold-text text-lg">The Growing Canopy</p>
            <p className="text-[11px] text-muted-foreground">
              Every book, challenge and duel feeds a branch of your learning.
            </p>
          </div>
        </div>
        <div className="mt-3">
          <Meter value={treeSummary.overall} />
        </div>
      </RuneCard>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <StatPill label="Primary Domain" value={treeSummary.primary?.domain ?? "—"} />
        <StatPill label="Secondary" value={treeSummary.secondary?.domain ?? "—"} />
        <StatPill label="Strongest Branch" value={`${treeSummary.primary?.percent ?? 0}%`} />
      </div>

      <SectionTitle title="Branches" hint="Tap a branch" />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {treeSummary.domains.map((d) => (
          <DomainBranch
            key={d.domain}
            progress={d}
            active={selected === d.domain}
            onClick={() => setSelected(selected === d.domain ? null : d.domain)}
          />
        ))}
      </div>

      {detail && (
        <RuneCard glow>
          <p className="font-display gold-text text-lg">{detail.domain}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {tierOf(detail.percent).label} branch · {detail.xp} domain XP earned.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <StatPill label="Cards Owned" value={`${detail.cardsOwned}/${detail.cardsTotal}`} />
            <StatPill label="Highest Card Level" value={detail.highestCardLevel || "—"} />
            <StatPill label="Books Read" value={detail.books} />
            <StatPill label="Challenges" value={detail.challenges} />
          </div>
        </RuneCard>
      )}
    </div>
  );
}
