import { useState } from "react";
import { Check, Lock, Sparkles } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { LIBRARIES, RANKS, rankFor, xpProgress } from "@/lib/profile";
import { useCompanion } from "@/hooks/useCompanion";

import { Meter, QuestButton, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import { cn } from "@/lib/utils";
import { DeveloperAccess } from "@/components/debug/DeveloperAccess";

const QUESTS = [
  { id: "q1", name: "Scan the Shelf of Whispers", xp: 30, coins: 15 },
  { id: "q2", name: "Summon a Story Spirit", xp: 45, coins: 25 },
  { id: "q3", name: "Return a Lost Tome", xp: 20, coins: 10 },
];

export function ExplorePanel() {
  const { profile, gainXp, gainCoins, update } = usePlayer();
  const [done, setDone] = useState<string[]>([]);
  if (!profile) return null;

  const complete = (q: (typeof QUESTS)[number]) => {
    if (done.includes(q.id)) return;
    setDone((d) => [...d, q.id]);
    gainXp(q.xp);
    gainCoins(q.coins);
    update((p) => ({
      ...p,
      reputation: {
        ...p.reputation,
        [p.currentLibrary]: (p.reputation[p.currentLibrary] ?? 0) + 8,
      },
      journal: [
        { id: `${Date.now()}`, text: `Completed quest: ${q.name}.`, at: new Date().toISOString() },
        ...p.journal,
      ],
    }));
  };

  return (
    <div className="space-y-4">
      <SectionTitle title="Active Quests" hint={profile.currentLibrary} />
      <div className="space-y-2.5">
        {QUESTS.map((q) => {
          const cleared = done.includes(q.id);
          return (
            <RuneCard key={q.id} glow={!cleared}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{q.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    +{q.xp} XP · +{q.coins} coins
                  </p>
                </div>
                <QuestButton
                  variant={cleared ? "forest" : "gold"}
                  onClick={() => complete(q)}
                >
                  {cleared ? "Cleared" : "Complete"}
                </QuestButton>
              </div>
            </RuneCard>
          );
        })}
      </div>

      <SectionTitle title="Companion" />
      <RuneCard>
        <div className="flex items-center gap-3">
          <div
            className="animate-float-soft grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
            style={{ background: "var(--gradient-gold)" }}
          >
            <Sparkles className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{profile.companion}</p>
            <p className="text-[11px] text-muted-foreground">Bonded companion · Lv. 3</p>
          </div>
        </div>
      </RuneCard>
    </div>
  );
}

export function MapPanel() {
  const { profile, update } = usePlayer();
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
                    onClick={() => update((p) => ({ ...p, currentLibrary: lib }))}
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
