import { Lock, Sparkles } from "lucide-react";
import { RARITY_STYLE, type KnowledgeCard } from "@/lib/knowledgeCards";
import { isNewCard, isOwned, isUpgraded } from "@/lib/game/collection";
import { CardSleeveLayer } from "@/components/cosmetics/CosmeticVisuals";
import type { Cosmetic } from "@/lib/game/shop";
import { CardArtworkImage, hasCardImage } from "@/components/cards/CardArtworkImage";
import { cn } from "@/lib/utils";

/**
 * Reusable Knowledge Card view — shared by Collection, Deck Builder,
 * Guardian Battles, Library Rewards, Trading and Achievements.
 * The equipped Card Sleeve is a purely cosmetic layer behind the artwork.
 */
export function KnowledgeCardView({
  card,
  compact,
  selected,
  badge,
  sleeve,
  onClick,
}: {
  card: KnowledgeCard;
  compact?: boolean | undefined;
  selected?: boolean | undefined;
  badge?: string | undefined;
  sleeve?: Cosmetic | undefined;
  onClick?: (card: KnowledgeCard) => void;
}) {
  const owned = isOwned(card);
  const style = RARITY_STYLE[card.rarity];

  const tag = badge ?? (!owned ? "Locked" : isNewCard(card) ? "New" : isUpgraded(card) ? "Upgraded" : null);

  return (
    <button
      onClick={() => onClick?.(card)}
      className={cn(
        "glass-panel relative w-full overflow-hidden rounded-2xl p-3 text-left transition-all duration-300 active:scale-[0.98]",
        !owned && "opacity-55",
        selected && "rune-ring",
      )}
      style={{ boxShadow: owned ? `0 0 0 1px ${style.ring}` : undefined }}
    >
      <CardSleeveLayer cosmetic={sleeve} />
      {tag && (
        <span
          className={cn(
            "absolute top-2 right-2 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] uppercase",
            tag === "Locked" ? "glass-panel text-muted-foreground" : "gold-fill",
          )}
        >
          {tag}
        </span>
      )}
      <div className="relative flex items-start gap-3">
        <span
          className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl"
          style={{ background: card.artwork.gradient }}
        >
          <CardArtworkImage card={card} />
          {owned ? (
            hasCardImage(card) ? null : (
              <Sparkles className="relative h-5 w-5 text-primary-foreground" />
            )
          ) : (
            <Lock className="relative h-5 w-5 text-primary-foreground" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate pr-14 text-sm font-semibold text-foreground">{card.cardName}</p>
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {card.rarity}
            {card.cardType !== "Normal" ? ` · ${card.cardType}` : ""} · {card.domain} · Lv{" "}
            {card.cardLevel}
          </p>
          {!compact && (
            <>
              <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground italic">
                {card.lore}
              </p>
              <p className="mt-1 text-[11px] text-primary">
                {card.passiveAbility.name} — {card.passiveAbility.detail}
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {card.collectionSet} · {card.libraryOrigin}
                {card.duplicateCount > 0 ? ` · x${card.duplicateCount + 1}` : ""}
              </p>
            </>
          )}
        </div>
        <span className="gold-text shrink-0 text-sm font-bold tabular-nums">
          {card.knowledgePower}
        </span>
      </div>
    </button>
  );
}
