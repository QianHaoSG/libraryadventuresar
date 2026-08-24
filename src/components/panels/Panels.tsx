import { Check, Lock, Sparkles } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { useLibrary } from "@/hooks/useLibrary";
import { LIBRARIES, RANKS, rankFor } from "@/lib/profile";
import { libraryByName } from "@/lib/libraries";

import { isQuestClaimed, questProgress } from "@/lib/quests";
import { useCompanion } from "@/hooks/useCompanion";

import { Meter, QuestButton, RuneCard, SectionTitle } from "@/components/ar/Primitives";
import { QuestCard } from "@/components/ar/QuestCard";
import { cn } from "@/lib/utils";
import { DeveloperAccess } from "@/components/debug/DeveloperAccess";

export function ExplorePanel({ onOpenCompanions }: { onOpenCompanions?: () => void } = {}) {
  const { profile } = usePlayer();
  // Explorer and Adventure share one authoritative quest state.
  const { quests, daily, completeQuest } = useLibrary();
  // Companion display comes straight from the companion system source of truth.
  const { def, state } = useCompanion();
  if (!profile) return null;

  return (
    <div className="space-y-4">
      <SectionTitle title="Active Quests" hint={profile.currentLibrary} />
      <div className="space-y-2.5">
        {quests.map((q) => {
          const p = questProgress(daily, q);
          return (
            <QuestCard
              key={q.id}
              quest={q}
              claimed={isQuestClaimed(daily, q)}
              value={p.value}
              target={p.target}
              onClaim={completeQuest}
            />
          );
        })}
      </div>

      <SectionTitle title="Companion" />
      <RuneCard>
        <button
          type="button"
          onClick={onOpenCompanions}
          disabled={!onOpenCompanions}
          className="flex w-full items-center gap-3 text-left transition-transform active:scale-[0.98] disabled:active:scale-100"
        >
          <div
            className="animate-float-soft grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl"
            style={{ background: "var(--gradient-gold)" }}
          >
            {def?.art ? (
              <img src={def.art} alt="" className="h-full w-full object-cover" />
            ) : (
              <Sparkles className="h-6 w-6 text-primary-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{def?.name ?? profile.companion}</p>
            <p className="text-[11px] text-muted-foreground">
              Bonded companion · Lv. {state?.level ?? 1}
            </p>
          </div>
          {onOpenCompanions && (
            <span className="ml-auto shrink-0 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
              Change
            </span>
          )}
        </button>
      </RuneCard>
    </div>
  );
}



export function MapPanel() {
  const { profile, update } = usePlayer();
  // Travelling goes through the single enterLibrary event so visits and the
  // travel quest stay in sync with the rest of the game.
  const { enterLibrary } = useLibrary();
  if (!profile) return null;

  return (
    <div className="space-y-4">
      <SectionTitle title="Realm Map" hint="Singapore public libraries" />
      <div className="space-y-2.5">
        {LIBRARIES.map((lib) => {
          const active = lib === profile.currentLibrary;
          const rep = profile.reputation[lib] ?? 0;
          return (
            <RuneCard key={lib} glow={active}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{lib}</p>
                  <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
                    Reputation {rep}
                  </p>
                </div>
                {active ? (
                  <span className="gold-text text-[11px] font-semibold">Current</span>
                ) : (
                  <QuestButton
                    variant="forest"
                    onClick={() => {
                      const def = libraryByName(lib);
                      if (def) enterLibrary(def);
                      else update((p) => ({ ...p, currentLibrary: lib }));
                    }}
                  >


                    Travel
                  </QuestButton>
                )}
              </div>
              <div className="mt-2.5">
                <Meter value={rep} max={100} />
              </div>
            </RuneCard>
          );
        })}
      </div>
    </div>
  );
}

export function SettingsPanel() {
  const { profile, update, reset } = usePlayer();
  const { catalogue, isUnlocked, selectedId, selectCompanion, def } = useCompanion();
  if (!profile) return null;
  const activeId = selectedId ?? def?.id ?? null;
  return (
    <div className="space-y-4">
      <SectionTitle title="Settings" hint="Stored locally on this device" />
      <RuneCard>
        <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">Companion</p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Companions unlock as you visit their libraries. Some are hidden.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {catalogue.map((c) => {
            const unlocked = isUnlocked(c.id);
            const active = activeId === c.id;
            return (
              <button
                key={c.id}
                disabled={!unlocked}
                onClick={() => {
                  if (!unlocked) return;
                  selectCompanion(c.id);
                  update((p) => ({ ...p, companion: c.name }));
                }}
                title={unlocked ? c.library : `Locked — ${c.library}`}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
                  active
                    ? "gold-fill"
                    : unlocked
                      ? "glass-panel text-muted-foreground"
                      : "glass-panel text-muted-foreground/50",
                )}
              >
                {unlocked ? (
                  active ? (
                    <Check className="h-3 w-3" />
                  ) : null
                ) : (
                  <Lock className="h-3 w-3" />
                )}
                {c.name}
              </button>
            );
          })}
        </div>
        {selectedId && (
          <button
            onClick={() => selectCompanion(null)}
            className="mt-2 text-[11px] text-muted-foreground underline"
          >
            Follow the current library instead
          </button>
        )}
      </RuneCard>


      <RuneCard>
        <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">Rank ladder</p>
        <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
          {RANKS.map((r) => (
            <li
              key={r.title}
              className={cn(rankFor(profile.xp).title === r.title && "gold-text font-semibold")}
            >
              {r.title} — {r.minXp} XP
            </li>
          ))}
        </ul>
      </RuneCard>

      <RuneCard>
        <p className="text-sm font-semibold">Reforge Explorer</p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Erases your local save and generates a brand new explorer.
        </p>
        <div className="mt-3">
          <QuestButton variant="forest" onClick={reset}>
            Start a new legend
          </QuestButton>
        </div>
      </RuneCard>

      <DeveloperAccess />
    </div>
  );
}
