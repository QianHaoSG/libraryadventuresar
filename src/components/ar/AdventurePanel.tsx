import { useState } from "react";
import { ChevronDown, Compass, Gift, ScanLine, Shield, Sparkles } from "lucide-react";
import { useLibrary } from "@/hooks/useLibrary";
import { usePlayer } from "@/hooks/usePlayer";
import { useCompanion } from "@/hooks/useCompanion";
import { QuestCard } from "@/components/ar/QuestCard";
import { BookScanner } from "@/components/ar/BookScanner";
import { Meter, QuestButton, StatPill } from "@/components/ar/Primitives";
import { DAILY_BONUS } from "@/lib/quests";
import { cardsForLibrary } from "@/lib/knowledgeCards";
import { xpProgress } from "@/lib/profile";
import { useChrome } from "@/hooks/useChrome";
import { cn } from "@/lib/utils";

/**
 * Library Adventure Mode — the main gameplay surface while inside a library.
 * Collapses into a small floating button so the AR camera stays the focus.
 */
export function AdventurePanel() {
  const { currentLibrary, progress, quests, daily, completeQuest, claimDailyBonus, collection } =
    useLibrary();
  const { profile } = usePlayer();
  const { def } = useCompanion();
  const [open, setOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const { drawerOpen } = useChrome();

  if (!profile || !currentLibrary) return null;

  const originCards = cardsForLibrary(currentLibrary.name).map((c) => c.cardId);
  const owned = collection.filter(
    (c) => originCards.includes(c.cardId) && c.collectionStatus !== "unowned",
  ).length;
  const legendary = collection.find(
    (c) => c.rarity === "Legendary" && c.libraryOrigin === currentLibrary.name,
  );
  const guardian = progress?.guardianProgress ?? 0;
  const { pct } = xpProgress(profile.xp);

  if (!open) {
    return (
      <>
        <button
          onClick={() => setOpen(true)}
          className={cn(
            "glass-strong rune-ring animate-rise-in absolute top-[8.5rem] left-3 z-30 flex items-center gap-2 rounded-full py-2 pr-3.5 pl-2 transition-all duration-400 active:scale-95",
            drawerOpen
              ? "pointer-events-none -translate-x-4 opacity-0"
              : "pointer-events-auto translate-x-0 opacity-100",
          )}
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
        {scanning && <BookScanner onClose={() => setScanning(false)} />}
      </>
    );
  }

  return (
    <>
      <div className="pointer-events-auto absolute inset-x-3 top-[8rem] bottom-32 z-30 flex flex-col">
        <div className="glass-strong rune-ring animate-rise-in flex min-h-0 flex-1 flex-col rounded-3xl">
          <div className="flex items-start justify-between gap-3 p-4 pb-2">
            <div className="min-w-0">
              <p className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                Library Adventure Mode
              </p>
              <h2 className="gold-text font-display truncate text-xl leading-tight">
                {currentLibrary.name}
              </h2>
              <p className="truncate text-[11px] text-muted-foreground">
                {currentLibrary.theme} · {def?.name ?? "Companion"}
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Collapse adventure panel"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">
            <div className="grid grid-cols-2 gap-2">
              <StatPill label="Explorer Rank" value={profile.rank} />
              <StatPill label="Current XP" value={`${profile.xp} XP`} />
            </div>
            <div className="glass-panel rounded-xl px-3 py-2">
              <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                Rank Progress
              </p>
              <div className="mt-1.5">
                <Meter value={pct} />
              </div>
            </div>

            <ProgressRow
              icon={<Sparkles className="h-4 w-4 text-primary" />}
              label={`Library Reputation · Level ${progress?.reputationLevel ?? 1}`}
              value={progress?.reputationXp ?? 0}
            />
            <ProgressRow
              icon={<Shield className="h-4 w-4 text-primary" />}
              label={`Guardian Unlock · ${progress?.guardianStatus ?? "locked"}`}
              value={guardian}
              hint={`${currentLibrary.guardianName}`}
            />
            <ProgressRow
              label={`Knowledge Cards · ${owned}/${originCards.length}`}
              value={originCards.length ? (owned / originCards.length) * 100 : 0}
            />

            <div className="glass-panel flex items-center justify-between gap-3 rounded-xl px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                  Legendary Knowledge Card
                </p>
                <p className="truncate text-sm font-semibold text-foreground">
                  {legendary
                    ? legendary.collectionStatus === "unowned"
                      ? `${legendary.cardName} — not obtained`
                      : `${legendary.cardName} — obtained`
                    : "None at this library"}
                </p>
              </div>
            </div>

            <div className="glass-panel flex items-center justify-between gap-3 rounded-xl px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                    Daily Bonus
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {DAILY_BONUS.xp} XP · {DAILY_BONUS.coins} coins
                  </p>
                </div>
              </div>
              <QuestButton
                variant={daily.bonusClaimed ? "forest" : "gold"}
                onClick={claimDailyBonus}
              >
                {daily.bonusClaimed ? "Claimed" : "Claim"}
              </QuestButton>
            </div>

            <button
              onClick={() => setScanning(true)}
              className="gold-fill flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold tracking-wide transition-transform active:scale-[0.98]"
            >
              <ScanLine className="h-4 w-4" /> Scan a Book
            </button>

            <div>
              <p className="mb-2 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                Today's Quests
              </p>
              <div className="space-y-2">
                {quests.map((q) => (
                  <QuestCard
                    key={q.id}
                    quest={q}
                    done={daily.done.includes(q.id)}
                    onComplete={completeQuest}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      {scanning && <BookScanner onClose={() => setScanning(false)} />}
    </>
  );
}

function ProgressRow({
  icon,
  label,
  value,
  hint,
}: {
  icon?: React.ReactNode;
  label: string;
  value: number;
  hint?: string;
}) {
  return (
    <div className={cn("glass-panel rounded-xl px-3 py-2.5")}>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[11px] font-semibold text-foreground">
          {icon}
          {label}
        </p>
        <span className="text-[10px] text-muted-foreground tabular-nums">
          {Math.round(value)}%
        </span>
      </div>
      <div className="mt-2">
        <Meter value={value} />
      </div>
      {hint && <p className="mt-1 text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
