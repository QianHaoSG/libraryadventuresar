import { useEffect, useState } from "react";
import { Coins, Gift, Heart, Sparkles, Star } from "lucide-react";
import { QuestButton } from "@/components/ar/Primitives";
import { KnowledgeCardView } from "@/components/cards/KnowledgeCardView";
import { CardArtworkImage, hasCardImage } from "@/components/cards/CardArtworkImage";
import { RARITY_STYLE, type KnowledgeCard } from "@/lib/knowledgeCards";
import { GameModal } from "@/components/ui/GameModal";
import { useAudio } from "@/hooks/useAudio";

export type RewardSummary = {
  xp: number;
  coins: number;
  reputation: number;
  friendship: number;
};

/**
 * Card reveal / pack opening. Separate from the quiz and the card store so any
 * reward source (books today, Guardians later) can reuse it.
 */
export function CardRevealModal({
  card,
  isNew,
  packName,
  rewards,
  onClose,
}: {
  card: KnowledgeCard;
  isNew: boolean;
  packName: string;
  rewards: RewardSummary;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<"gains" | "pack" | "reveal">("gains");
  const [details, setDetails] = useState(false);
  const style = RARITY_STYLE[card.rarity];
  const { play, stop } = useAudio();

  /* The reveal sting belongs to the reveal itself — closing early cuts it. */
  useEffect(() => {
    if (phase !== "reveal") return;
    play("card-reveal");
    return () => stop("card-reveal");
  }, [phase, play, stop]);

  useEffect(() => {
    if (phase !== "gains") return;
    const t = setTimeout(() => setPhase("pack"), 2200);
    return () => clearTimeout(t);
  }, [phase]);

  return (
    <GameModal label="Card reward" dismissible={false} panelClassName="max-w-sm">
      <div className="glass-strong rune-ring relative max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-3xl p-5 text-center">
        {phase === "gains" && (
          <div className="py-8">
            <Sparkles className="mx-auto h-10 w-10 animate-pulse text-primary" />
            <p className="gold-text font-display mt-3 text-xl">Knowledge gained!</p>
            <div className="mt-4 space-y-1.5 text-sm text-foreground">
              <p className="flex items-center justify-center gap-2">
                <Star className="h-4 w-4 text-primary" /> +{rewards.xp} XP
              </p>
              <p className="flex items-center justify-center gap-2">
                <Coins className="h-4 w-4 text-primary" /> +{rewards.coins} Coins
              </p>
              <p className="flex items-center justify-center gap-2">
                <Gift className="h-4 w-4 text-primary" /> Library Reputation +{rewards.reputation}
              </p>
              <p className="flex items-center justify-center gap-2">
                <Heart className="h-4 w-4 text-primary" /> Companion Friendship +
                {rewards.friendship}
              </p>
            </div>
            <div className="mt-5 flex justify-center">
              <QuestButton onClick={() => setPhase("pack")}>Continue</QuestButton>
            </div>
          </div>
        )}

        {phase === "pack" && (
          <div className="py-8">
            <p className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              {packName} Knowledge Pack
            </p>
            <button
              onClick={() => setPhase("reveal")}
              aria-label="Open knowledge pack"
              className="mx-auto mt-5 grid h-44 w-32 animate-bounce place-items-center rounded-2xl border-2 transition-transform duration-300 active:scale-95"
              style={{ background: "var(--gradient-gold)", borderColor: style.ring }}
            >
              <Sparkles className="h-10 w-10 text-primary-foreground" />
            </button>
            <p className="mt-5 text-sm text-muted-foreground">Tap the pack to open it</p>
          </div>
        )}

        {phase === "reveal" && (
          <div className="py-2">
            <p className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              {packName} Knowledge Pack
            </p>
            <p className="gold-text font-display mt-1 text-xl">Knowledge Card Obtained!</p>

            <div
              className="animate-rise-in mx-auto mt-4 w-full overflow-hidden rounded-2xl border-2 p-4"
              style={{ borderColor: style.ring }}
            >
              <div
                className="relative mx-auto grid h-28 w-24 place-items-center overflow-hidden rounded-xl"
                style={{ background: card.artwork.gradient }}
              >
                <CardArtworkImage card={card} />
                {hasCardImage(card) ? null : (
                  <Sparkles className="relative h-8 w-8 text-primary-foreground" />
                )}
              </div>
              <p className="mt-3 text-base font-semibold text-foreground">{card.cardName}</p>
              <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                {card.rarity} · {card.domain}
              </p>
              <p className="mt-2 text-xs text-foreground">
                Knowledge Power <span className="gold-text font-bold">{card.knowledgePower}</span>
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Library Origin · {card.libraryOrigin}
              </p>
              <p className="mt-2 text-[11px] text-primary">
                {card.passiveAbility.name} — {card.passiveAbility.detail}
              </p>
            </div>

            {!isNew && (
              <div className="mt-3 rounded-2xl border border-border/70 px-3 py-2">
                <p className="gold-text font-display text-sm">DUPLICATE!</p>
                <p className="text-xs text-foreground">{card.cardName}</p>
                <p className="text-[11px] text-muted-foreground">
                  Duplicate Count +1 (now x{card.duplicateCount}) · Card XP +40 · Level{" "}
                  {card.cardLevel}
                </p>
              </div>
            )}

            {details && (
              <div className="mt-3 text-left">
                <KnowledgeCardView card={card} />
                <p className="mt-2 text-[11px] text-muted-foreground italic">{card.lore}</p>
                {card.bookSource && (
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Book Source · {card.bookSource.title}
                  </p>
                )}
              </div>
            )}

            <div className="mt-5 flex justify-center gap-2">
              <QuestButton variant="forest" onClick={() => setDetails((d) => !d)}>
                {details ? "Hide Card" : "View Card"}
              </QuestButton>
              <QuestButton onClick={onClose}>Continue Adventure</QuestButton>
            </div>
          </div>
        )}
      </div>
    </GameModal>
  );
}
