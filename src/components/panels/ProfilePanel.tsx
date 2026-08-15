import { useMemo, useState } from "react";
import { Coins, Flame, Music, Shield, Sparkles, Swords, Trophy, UserRound, Volume2 } from "lucide-react";
import { usePlayer } from "@/hooks/usePlayer";
import { useGame } from "@/hooks/useGame";
import { useAudio } from "@/hooks/useAudio";
import { Meter, QuestButton, RuneCard, SectionTitle, StatPill } from "@/components/ar/Primitives";
import { KnowledgeCardView } from "@/components/cards/KnowledgeCardView";
import {
  AchievementFrame,
  AvatarFrame,
  BannerSurface,
  PlayerTitleTag,
} from "@/components/cosmetics/CosmeticVisuals";
import { xpProgress, nextRank } from "@/lib/profile";
import { GUARDIANS } from "@/lib/game/guardians";
import { isOwned } from "@/lib/game/collection";
import { cosmeticsOfKind, type Cosmetic, type CosmeticKind } from "@/lib/game/shop";
import { cn } from "@/lib/utils";

/**
 * Explorer Profile — reusable across the drawer, overlays and future systems.
 * `compact` renders the banner + identity only.
 * The `preview*` props let the shop show an un-equipped cosmetic without
 * touching the saved loadout.
 */
export function ExplorerProfile({
  compact,
  previewBanner,
  previewFrame,
  previewTitle,
  previewBackground,
}: {
  compact?: boolean;
  previewBanner?: Cosmetic | undefined;
  previewFrame?: Cosmetic | undefined;
  previewTitle?: Cosmetic | undefined;
  previewBackground?: Cosmetic | undefined;
}) {
  const { profile } = usePlayer();
  const { stats, explorer, equipped, treeSummary } = useGame();
  if (!profile) return null;

  const banner = previewBanner ?? equipped("banner");
  const frame = previewFrame ?? equipped("frame");
  const title = previewTitle ?? equipped("title");
  const background = previewBackground ?? equipped("background");

  const { pct, into, need } = xpProgress(profile.xp);
  const upcoming = nextRank(profile.xp);
  const name = explorer.explorerName?.trim() || profile.explorerName;

  return (
    <div className="space-y-3">
      <div
        className="relative overflow-hidden rounded-3xl p-4"
        style={{ background: background.preview }}
      >
        {/* Banner sits behind the avatar, name, rank and title. */}
        <BannerSurface cosmetic={banner} className="-m-4 mb-0 rounded-t-3xl p-4 pb-5">
          <div className="flex items-center gap-3">
            <AvatarFrame cosmetic={frame} size={64} radius={18}>
              <UserRound className="h-8 w-8 text-primary" />
            </AvatarFrame>
            <div className="min-w-0">
              <p className="font-display gold-text truncate text-xl">{name}</p>
              <PlayerTitleTag cosmetic={title} className="block" />
              <p className="truncate text-[11px] text-muted-foreground">{profile.rank}</p>
              <p className="truncate text-[10px] text-muted-foreground">{profile.currentLibrary}</p>
            </div>
          </div>
        </BannerSurface>

        <div className="glass-strong relative mt-3 rounded-2xl px-3 py-2.5">
          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase">
            <span className="text-muted-foreground">XP {profile.xp}</span>
            <span className="flex items-center gap-1 text-primary">
              <Flame className="h-3 w-3" /> {profile.streak.count}d streak
            </span>
          </div>
          <div className="mt-2">
            <Meter value={pct} />
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            {upcoming ? `${need - into} XP to ${upcoming.title}` : "Highest rank attained"}
          </p>
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <StatPill label="Coins" value={profile.coins} />
          <StatPill label="Companion" value={profile.companion} />
          <StatPill label="Streak" value={`${profile.streak.count} days`} />
          <StatPill label="Collection" value={`${stats.collectionCompletion}%`} />
          <StatPill label="Guardian Wins" value={stats.guardianWins} />
          <StatPill label="Libraries Cleared" value={`${stats.librariesCleared}/${stats.librariesTotal}`} />
          <StatPill label="Primary Domain" value={treeSummary.primary?.domain ?? "—"} />
          <StatPill label="Knowledge" value={`${treeSummary.overall}%`} />
          <StatPill label="Deck Power" value={stats.deckPower} />
        </div>
      )}
    </div>
  );
}

export function ProfilePanel() {
  const { profile } = usePlayer();
  const { stats, explorer, setExplorer, collection, shop, equip, equipped, achievements } =
    useGame();
  const { sfx, toggleSfx, music, toggleMusic, musicVolume, sfxVolume, setMusicVolume, setSfxVolume } =
    useAudio();
  const [editing, setEditing] = useState<"card" | "guardian" | "achievement" | null>(null);

  const unlockedAchievements = useMemo(
    () => achievements.filter((a) => a.unlocked),
    [achievements],
  );
  const showcased = useMemo(
    () =>
      unlockedAchievements.find((a) => a.id === explorer.showcasedAchievementId) ??
      unlockedAchievements[0] ??
      null,
    [unlockedAchievements, explorer.showcasedAchievementId],
  );

  const ownedCards = useMemo(() => collection.filter(isOwned), [collection]);
  const favouriteCard = useMemo(
    () => ownedCards.find((c) => c.cardId === explorer.favouriteCardId) ?? null,
    [ownedCards, explorer.favouriteCardId],
  );
  const favouriteGuardian = useMemo(
    () => GUARDIANS.find((g) => g.id === explorer.favouriteGuardianId) ?? null,
    [explorer.favouriteGuardianId],
  );

  if (!profile) return null;

  return (
    <div className="space-y-4">
      <SectionTitle title="Explorer Profile" hint={`${stats.cardsCollected} cards`} />
      <ExplorerProfile />

      <SectionTitle title="Achievement Showcase" hint={`${unlockedAchievements.length} unlocked`} />
      <RuneCard>
        {showcased ? (
          <>
            <AchievementFrame>
              <div className="flex items-center gap-3 p-3">
                <span
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-xl"
                  style={{ background: "var(--gradient-gold)" }}
                >
                  <Trophy className="h-6 w-6 text-primary-foreground" />
                </span>
                <div className="min-w-0">
                  <p className="gold-text font-display truncate text-base">{showcased.title}</p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {showcased.description}
                  </p>
                </div>
              </div>
            </AchievementFrame>
            <p className="mt-2 text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              Frame · {equipped("achievement-frame").name}
            </p>
            <div className="mt-2.5">
              <QuestButton
                variant="forest"
                onClick={() => setEditing(editing === "achievement" ? null : "achievement")}
              >
                {editing === "achievement" ? "Close" : "Choose achievement"}
              </QuestButton>
            </div>
            {editing === "achievement" && (
              <div className="scroll-hidden mt-3 max-h-64 space-y-2 overflow-y-auto">
                {unlockedAchievements.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      setExplorer({ showcasedAchievementId: a.id });
                      setEditing(null);
                    }}
                    className={cn(
                      "glass-panel w-full rounded-xl px-3 py-2 text-left transition-all active:scale-[0.98]",
                      a.id === showcased.id && "rune-ring",
                    )}
                  >
                    <p className="truncate text-sm font-semibold">{a.title}</p>
                    <p className="truncate text-[10px] text-muted-foreground">{a.reward.label}</p>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Unlock an achievement to showcase it inside your equipped frame.
          </p>
        )}
      </RuneCard>

      <SectionTitle title="Identity" hint="Saved on this device" />
      <RuneCard glow>
        <label className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
          Explorer name
        </label>
        <input
          value={explorer.explorerName ?? profile.explorerName}
          onChange={(e) => setExplorer({ explorerName: e.target.value })}
          aria-label="Explorer name"
          className="font-display gold-text mt-1 w-full bg-transparent text-xl outline-none"
        />
      </RuneCard>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <RuneCard>
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Favourite Knowledge Card
          </p>
          <div className="mt-2">
            {favouriteCard ? (
              <KnowledgeCardView card={favouriteCard} compact />
            ) : (
              <p className="text-[11px] text-muted-foreground">None chosen yet.</p>
            )}
          </div>
          <div className="mt-2.5">
            <QuestButton
              variant="forest"
              onClick={() => setEditing(editing === "card" ? null : "card")}
            >
              {editing === "card" ? "Close" : "Choose card"}
            </QuestButton>
          </div>
          {editing === "card" && (
            <div className="scroll-hidden mt-3 max-h-64 space-y-2 overflow-y-auto">
              {ownedCards.length === 0 && (
                <p className="text-[11px] text-muted-foreground">Collect a card first.</p>
              )}
              {ownedCards.map((c) => (
                <KnowledgeCardView
                  key={c.cardId}
                  card={c}
                  compact
                  selected={c.cardId === explorer.favouriteCardId}
                  onClick={() => {
                    setExplorer({ favouriteCardId: c.cardId });
                    setEditing(null);
                  }}
                />
              ))}
            </div>
          )}
        </RuneCard>

        <RuneCard>
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            Favourite Guardian Card
          </p>
          <div className="mt-2 flex items-center gap-3">
            <span
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
              style={{ background: "var(--gradient-forest)" }}
            >
              <Shield className="h-5 w-5 text-primary" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {favouriteGuardian?.name ?? "None chosen yet"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {favouriteGuardian?.library ?? "Pick a Guardian you have faced"}
              </p>
            </div>
          </div>
          <div className="mt-2.5">
            <QuestButton
              variant="forest"
              onClick={() => setEditing(editing === "guardian" ? null : "guardian")}
            >
              {editing === "guardian" ? "Close" : "Choose guardian"}
            </QuestButton>
          </div>
          {editing === "guardian" && (
            <div className="scroll-hidden mt-3 max-h-64 space-y-2 overflow-y-auto">
              {GUARDIANS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    setExplorer({ favouriteGuardianId: g.id });
                    setEditing(null);
                  }}
                  className={cn(
                    "glass-panel w-full rounded-xl px-3 py-2 text-left transition-all active:scale-[0.98]",
                    g.id === explorer.favouriteGuardianId && "rune-ring",
                  )}
                >
                  <p className="truncate text-sm font-semibold">{g.name}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{g.library}</p>
                </button>
              ))}
            </div>
          )}
        </RuneCard>
      </div>

      <SectionTitle title="Settings · Audio" hint="Saved on this device" />
      <RuneCard>
        <div className="flex flex-col gap-2">
          <button
            onClick={toggleMusic}
            aria-pressed={music}
            className="glass-panel flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left active:scale-[0.98]"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Music className="h-4 w-4 text-primary" /> Music
            </span>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.14em] uppercase",
                music ? "gold-fill" : "bg-muted text-muted-foreground",
              )}
            >
              {music ? "On" : "Off"}
            </span>
          </button>
          <label className="glass-panel flex items-center gap-3 rounded-xl px-3 py-2.5">
            <span className="w-24 shrink-0 text-[11px] text-muted-foreground">Music volume</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(musicVolume * 100)}
              onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
              className="h-1.5 w-full accent-[color:var(--primary)]"
              aria-label="Music volume"
            />
          </label>
          <button
            onClick={toggleSfx}
            aria-pressed={sfx}
            className="glass-panel flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left active:scale-[0.98]"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Volume2 className="h-4 w-4 text-primary" /> Sound
            </span>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.14em] uppercase",
                sfx ? "gold-fill" : "bg-muted text-muted-foreground",
              )}
            >
              {sfx ? "On" : "Off"}
            </span>
          </button>
          <label className="glass-panel flex items-center gap-3 rounded-xl px-3 py-2.5">
            <span className="w-24 shrink-0 text-[11px] text-muted-foreground">Effects volume</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(sfxVolume * 100)}
              onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
              className="h-1.5 w-full accent-[color:var(--primary)]"
              aria-label="Sound effects volume"
            />
          </label>
          <p className="text-[10px] text-muted-foreground">
            Music and effects are independent. All choices persist on this device.
          </p>
        </div>
      </RuneCard>

      <SectionTitle title="Appearance" hint="Owned cosmetics" />
      <div className="space-y-2.5">
        {(
          [
            "banner",
            "frame",
            "title",
            "sleeve",
            "companion-skin",
            "background",
            "achievement-frame",
          ] as CosmeticKind[]
        ).map((kind) => (
          <RuneCard key={kind}>
            <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {kind === "frame"
                ? "Avatar frame"
                : kind === "achievement-frame"
                  ? "Achievement frame"
                  : kind}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {cosmeticsOfKind(kind, shop.owned)
                .filter((c) => shop.owned.includes(c.id))
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() => equip(c.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all active:scale-95",
                      equipped(kind).id === c.id ? "gold-fill" : "glass-panel text-muted-foreground",
                    )}
                  >
                    <span className="h-3.5 w-3.5 rounded-full" style={{ background: c.preview }} />
                    {c.name}
                  </button>
                ))}
            </div>
          </RuneCard>
        ))}
      </div>

      <SectionTitle title="Statistics" />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatPill label="Books Scanned" value={stats.booksScanned} />
        <StatPill label="Challenges" value={stats.challengesCompleted} />
        <StatPill label="Cards Collected" value={`${stats.cardsCollected}/${stats.cardsTotal}`} />
        <StatPill label="Legendary Cards" value={stats.legendaryCards} />
        <StatPill label="Deck Power" value={stats.deckPower} />
        <StatPill label="Libraries Visited" value={stats.librariesVisited} />
        <StatPill label="Libraries Cleared" value={stats.librariesCleared} />
        <StatPill label="Guardian Win Rate" value={`${stats.guardianWinRate}%`} />
      </div>

      <RuneCard>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Coins className="h-3.5 w-3.5 text-primary" /> {profile.coins} coins
          </span>
          <span className="flex items-center gap-1.5">
            <Swords className="h-3.5 w-3.5 text-primary" /> {stats.guardianWins}W /{" "}
            {stats.guardianLosses}L
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> {stats.totalReputation} reputation
          </span>
        </div>
      </RuneCard>
    </div>
  );
}
