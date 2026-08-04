import { useState } from "react";
import { Check, Lock, Sparkles, Star } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { COMPANIONS, LIBRARIES, RANKS, rankFor, xpProgress } from "@/lib/profile";
import { Meter, QuestButton, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import { cn } from "@/lib/utils";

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

const RARITY_STYLE: Record<string, string> = {
  common: "text-muted-foreground",
  rare: "text-[color:var(--arcane)]",
  epic: "text-[color:var(--ember)]",
  legendary: "gold-text",
};

export function CollectionPanel() {
  const { profile } = usePlayer();
  if (!profile) return null;
  const owned = profile.cards.filter((c) => c.owned).length;

  return (
    <div className="space-y-4">
      <SectionTitle title="Card Collection" hint={`${owned}/${profile.cards.length} discovered`} />
      <div className="grid grid-cols-2 gap-2.5">
        {profile.cards.map((c) => (
          <RuneCard key={c.id} glow={c.owned} className={cn(!c.owned && "opacity-55")}>
            <div className="flex h-28 flex-col justify-between">
              <div
                className="grid h-10 w-10 place-items-center rounded-xl"
                style={{ background: c.owned ? "var(--gradient-gold)" : "var(--gradient-forest)" }}
              >
                {c.owned ? (
                  <Star className="h-5 w-5 text-primary-foreground" />
                ) : (
                  <Lock className="h-4 w-4 text-primary" />
                )}
              </div>
              <div>
                <p className="text-xs leading-tight font-semibold">{c.name}</p>
                <p className={cn("mt-1 text-[10px] uppercase", RARITY_STYLE[c.rarity])}>
                  {c.rarity} · {c.element}
                </p>
              </div>
            </div>
          </RuneCard>
        ))}
      </div>
    </div>
  );
}

export function ProfilePanel() {
  const { profile, update } = usePlayer();
  if (!profile) return null;
  const { pct } = xpProgress(profile.xp);

  return (
    <div className="space-y-4">
      <SectionTitle title="Explorer Profile" />
      <RuneCard glow>
        <input
          value={profile.explorerName}
          onChange={(e) => update((p) => ({ ...p, explorerName: e.target.value }))}
          aria-label="Explorer name"
          className="font-display gold-text w-full bg-transparent text-xl outline-none"
        />
        <p className="mt-1 text-[11px] text-muted-foreground">{profile.rank}</p>
        <div className="mt-3">
          <Meter value={pct} />
        </div>
      </RuneCard>

      <div className="grid grid-cols-2 gap-2.5">
        <StatPill label="XP" value={profile.xp} />
        <StatPill label="Coins" value={profile.coins} />
        <StatPill label="Companion" value={profile.companion} />
        <StatPill label="Daily Streak" value={`${profile.streak.count} days`} />
      </div>

      <SectionTitle title="Knowledge Tree" />
      <div className="space-y-2.5">
        {profile.knowledgeTree.map((n) => (
          <RuneCard key={n.id}>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{n.name}</p>
                <p className="text-[10px] tracking-wide text-muted-foreground uppercase">
                  {n.branch} branch · Lv {n.level}/{n.maxLevel}
                </p>
              </div>
              <QuestButton
                onClick={() =>
                  update((p) => ({
                    ...p,
                    knowledgeTree: p.knowledgeTree.map((k) =>
                      k.id === n.id ? { ...k, level: Math.min(k.maxLevel, k.level + 1) } : k,
                    ),
                  }))
                }
              >
                Grow
              </QuestButton>
            </div>
            <div className="mt-2.5">
              <Meter value={n.level} max={n.maxLevel} />
            </div>
          </RuneCard>
        ))}
      </div>
    </div>
  );
}

export function JournalPanel() {
  const { profile } = usePlayer();
  if (!profile) return null;
  return (
    <div className="space-y-4">
      <SectionTitle title="Adventure Journal" hint={`${profile.journal.length} entries`} />
      <div className="space-y-2.5">
        {profile.journal.map((j) => (
          <RuneCard key={j.id}>
            <p className="text-sm leading-relaxed">{j.text}</p>
            <p className="mt-2 text-[10px] text-muted-foreground">
              {new Date(j.at).toLocaleString()}
            </p>
          </RuneCard>
        ))}
      </div>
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

export function AchievementsPanel() {
  const { profile } = usePlayer();
  if (!profile) return null;
  const unlocked = profile.achievements.filter((a) => a.unlocked).length;
  return (
    <div className="space-y-4">
      <SectionTitle
        title="Achievements"
        hint={`${unlocked}/${profile.achievements.length} unlocked`}
      />
      <div className="space-y-2.5">
        {profile.achievements.map((a) => (
          <RuneCard key={a.id} glow={a.unlocked} className={cn(!a.unlocked && "opacity-60")}>
            <div className="flex items-center gap-3">
              <div
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                style={{
                  background: a.unlocked ? "var(--gradient-gold)" : "var(--gradient-forest)",
                }}
              >
                {a.unlocked ? (
                  <Check className="h-4 w-4 text-primary-foreground" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-primary" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{a.name}</p>
                <p className="text-[11px] text-muted-foreground">{a.detail}</p>
              </div>
            </div>
          </RuneCard>
        ))}
      </div>
    </div>
  );
}

export function SettingsPanel() {
  const { profile, update, reset } = usePlayer();
  if (!profile) return null;
  return (
    <div className="space-y-4">
      <SectionTitle title="Settings" hint="Stored locally on this device" />
      <RuneCard>
        <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">Companion</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {COMPANIONS.map((c) => (
            <button
              key={c}
              onClick={() => update((p) => ({ ...p, companion: c }))}
              className={cn(
                "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
                profile.companion === c ? "gold-fill" : "glass-panel text-muted-foreground",
              )}
            >
              {c}
            </button>
          ))}
        </div>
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
    </div>
  );
}
