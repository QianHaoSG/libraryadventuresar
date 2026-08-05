import { BadgeCheck, Stamp } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { useGame } from "@/hooks/useGame";
import { Meter, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import { REPUTATION_TIERS, nextTier, tierFor, tierProgress } from "@/lib/game/reputation";
import { cn } from "@/lib/utils";

export function PassportPanel() {
  const { profile } = usePlayer();
  const { passport } = useGame();
  if (!profile) return null;

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Explorer Passport"
        hint={`${passport.stamps}/${passport.totalLibraries} stamps`}
      />

      <RuneCard glow>
        <p className="font-display gold-text text-xl">{profile.explorerName}</p>
        <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
          {profile.rank}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <StatPill label="Libraries visited" value={`${passport.visited}/${passport.totalLibraries}`} />
          <StatPill label="Total reputation" value={passport.totalReputation} />
        </div>
      </RuneCard>

      <SectionTitle title="Library Reputation" />
      <div className="space-y-2.5">
        {passport.records.map((r) => {
          const tier = tierFor(r.reputation);
          const next = nextTier(r.reputation);
          const progress = tierProgress(r.reputation);
          const active = r.library === profile.currentLibrary;
          return (
            <RuneCard key={r.library} glow={active}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{r.library}</p>
                  <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                    {tier.title} · {r.reputation} rep
                  </p>
                </div>
                {r.stamped ? (
                  <span className="gold-text flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase">
                    <Stamp className="h-3.5 w-3.5" /> Stamped
                  </span>
                ) : (
                  <span className="shrink-0 text-[10px] text-muted-foreground uppercase">
                    Unstamped
                  </span>
                )}
              </div>

              <div className="mt-2.5">
                <Meter value={progress.pct} />
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {next ? `${next.min - r.reputation} rep to ${next.title}` : "Highest tier reached"}
              </p>

              <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10px] text-muted-foreground sm:grid-cols-3">
                <span>Visits {r.visits}</span>
                <span>Books {r.booksScanned}</span>
                <span>Quizzes {r.quizzesPassed}</span>
                <span>Guardians {r.guardiansDefeated}</span>
                <span>Cards {r.cardsFound}</span>
                <span>Friendship {r.friendship}%</span>
              </div>
              <p className="mt-2 text-[11px] text-primary">{tier.perk}</p>
            </RuneCard>
          );
        })}
      </div>

      <SectionTitle title="Reputation Tiers" />
      <RuneCard>
        <ul className="space-y-1.5">
          {REPUTATION_TIERS.map((t) => (
            <li
              key={t.title}
              className={cn(
                "flex items-start gap-2 text-[11px] text-muted-foreground",
                passport.records.some((r) => tierFor(r.reputation).title === t.title) &&
                  "gold-text font-semibold",
              )}
            >
              <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                {t.title} — {t.min} rep · {t.perk}
              </span>
            </li>
          ))}
        </ul>
      </RuneCard>
    </div>
  );
}
