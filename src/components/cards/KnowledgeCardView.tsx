import { Lock, Sparkles } from "lucide-react";
import { RARITY_STYLE, type KnowledgeCard } from "@/lib/knowledgeCards";
import { cn } from "@/lib/utils";

/**
 * Reusable Knowledge Card view — shared by Collection, Deck Builder,
 * Guardian Battles, Library Rewards, Trading and Achievements.
 */
export function KnowledgeCardView({
  card,
  compact,
  onClick,
}: {
  card: KnowledgeCard;
  compact?: boolean;
  onClick?: (card: KnowledgeCard) => void;
}) {
  const owned = card.collectionStatus !== "unowned";
  const style = RARITY_STYLE[card.rarity];

  return (
    <button
      onClick={() => onClick?.(card)}
      className={cn(
        "glass-panel w-full overflow-hidden rounded-2xl p-3 text-left transition-all duration-300 active:scale-[0.98]",
        !owned && "opacity-55",
      )}
      style={{ boxShadow: owned ? `0 0 0 1px ${style.ring}` : undefined }}
    >
      <div className="flex items-start gap-3">
        <span
          className="grid h-12 w-12 shrink-0 place-items-center rounded-xl"
          style={{ background: card.artwork.gradient }}
        >
          {owned ? (
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          ) : (
            <Lock className="h-5 w-5 text-primary-foreground" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{card.cardName}</p>
          <p className="text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {card.rarity} · {card.domain} · Lv {card.cardLevel}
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
